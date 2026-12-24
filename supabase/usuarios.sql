-- Nome de usuário e convite para a campanha pelo nome (VTT GURPS 3e).
-- Rode no Supabase, DEPOIS do campanhas.sql: SQL Editor -> colar tudo -> Run. Pode rodar mais de uma vez: não apaga nada.
--
-- perfis:            o nome de usuário de cada conta (único, em minúsculas). O e-mail nunca aparece para os outros.
-- convites_campanha: o Mestre chamou essa pessoa para a campanha. Some quando ela entra ou quando o Mestre cancela.
-- Ninguém lê nem grava as tabelas direto: tudo passa pelas funções abaixo.

create table if not exists public.perfis (
  user_id uuid primary key references auth.users(id) on delete cascade,
  usuario text not null unique check (usuario ~ '^[a-z][a-z0-9_]{2,19}$'),
  criado_em timestamptz not null default now()
);

create table if not exists public.convites_campanha (
  id uuid primary key default gen_random_uuid(),
  campanha_id uuid not null references public.campanhas(id) on delete cascade,
  para uuid not null references auth.users(id) on delete cascade,
  recusado boolean not null default false,
  criado_em timestamptz not null default now(),
  unique (campanha_id, para)
);
create index if not exists convites_campanha_para on public.convites_campanha (para);

alter table public.perfis enable row level security;
alter table public.convites_campanha enable row level security;
revoke all on public.perfis, public.convites_campanha from public, anon, authenticated;

-- O meu nome de usuário (null = ainda não escolhi)
create or replace function public.meu_usuario() returns text
language sql stable security definer set search_path = public as $$
  select usuario from perfis where user_id = auth.uid();
$$;

-- Escolher ou trocar o nome
create or replace function public.definir_usuario(nome text) returns text
language plpgsql security definer set search_path = public as $$
declare n text := lower(regexp_replace(trim(coalesce(nome, '')), '^@', ''));
begin
  if auth.uid() is null then raise exception 'sem_login'; end if;
  if n !~ '^[a-z][a-z0-9_]{2,19}$' then raise exception 'usuario_invalido'; end if;
  insert into perfis (user_id, usuario) values (auth.uid(), n)
    on conflict (user_id) do update set usuario = excluded.usuario;
  return n;
exception when unique_violation then raise exception 'usuario_ocupado';
end $$;

-- Procurar pelo começo do nome: pelo menos 3 letras, no máximo 8 resultados. Só devolve os nomes.
create or replace function public.buscar_usuarios(q text) returns table (usuario text)
language sql stable security definer set search_path = public as $$
  select p.usuario from perfis p
  where auth.uid() is not null and p.user_id <> auth.uid()
    and length(regexp_replace(trim(q), '^@', '')) >= 3
    and starts_with(p.usuario, lower(regexp_replace(trim(q), '^@', '')))
  order by length(p.usuario), p.usuario limit 8;
$$;

-- Mestre: chamar alguém. Chamar de novo quem recusou manda o convite outra vez.
create or replace function public.convidar_usuario(campanha uuid, nome text) returns text
language plpgsql security definer set search_path = public as $$
declare alvo perfis;
begin
  if not e_mestre(campanha) then raise exception 'nao_e_mestre'; end if;
  select * into alvo from perfis where usuario = lower(regexp_replace(trim(coalesce(nome, '')), '^@', ''));
  if not found then raise exception 'usuario_nao_existe'; end if;
  if alvo.user_id = auth.uid() then raise exception 'sou_eu'; end if;
  if exists (select 1 from membros m where m.campanha_id = campanha and m.user_id = alvo.user_id) then raise exception 'ja_na_campanha'; end if;
  if (select count(*) from convites_campanha c where c.campanha_id = campanha and c.para <> alvo.user_id) >= 30 then raise exception 'convites_demais'; end if;
  insert into convites_campanha (campanha_id, para) values (campanha, alvo.user_id)
    on conflict (campanha_id, para) do update set recusado = false, criado_em = now();
  return alvo.usuario;
end $$;

-- Mestre: quem foi chamado e ainda não entrou
create or replace function public.convites_enviados(campanha uuid) returns table (id uuid, usuario text, recusado boolean, criado_em timestamptz)
language sql stable security definer set search_path = public as $$
  select c.id, coalesce(p.usuario, ''), c.recusado, c.criado_em
  from convites_campanha c left join perfis p on p.user_id = c.para
  where c.campanha_id = campanha and e_mestre(campanha) order by c.criado_em;
$$;

create or replace function public.cancelar_convite(convite uuid) returns void
language sql security definer set search_path = public as $$
  delete from convites_campanha c where c.id = convite and e_mestre(c.campanha_id);
$$;

-- Jogador: os convites que esperam a minha resposta
create or replace function public.meus_convites() returns table (id uuid, campanha uuid, nome text, mestre text, usuario_mestre text, criado_em timestamptz)
language sql stable security definer set search_path = public as $$
  select v.id, c.id, c.nome, coalesce(c.dados->>'gm', ''), p.usuario, v.criado_em
  from convites_campanha v join campanhas c on c.id = v.campanha_id left join perfis p on p.user_id = c.dono
  where v.para = auth.uid() and not v.recusado order by v.criado_em desc;
$$;

create or replace function public.recusar_convite(convite uuid) returns void
language sql security definer set search_path = public as $$
  update convites_campanha set recusado = true where id = convite and para = auth.uid();
$$;

-- Aceitar: inscreve com UM personagem, como em entrar_na_campanha. Vale mesmo com o link fechado, porque o Mestre chamou pelo nome.
create or replace function public.aceitar_convite(convite uuid, ficha uuid) returns uuid
language plpgsql security definer set search_path = public as $$
declare v convites_campanha; f personagens;
begin
  if auth.uid() is null then raise exception 'sem_login'; end if;
  select * into v from convites_campanha where id = convite and para = auth.uid() and not recusado;
  if not found then raise exception 'convite_invalido'; end if;
  select * into f from personagens where id = ficha and user_id = auth.uid();
  if not found then raise exception 'ficha_invalida'; end if;
  insert into membros (campanha_id, user_id, ficha_id, nome)
  values (v.campanha_id, auth.uid(), f.id, coalesce(nullif(f.dados#>>'{meta,jogador}', ''), meu_usuario(), ''));
  return v.campanha_id;
exception when unique_violation then raise exception 'ja_membro';
end $$;

-- Quem entrou, pelo nome ou pelo link, não tem mais convite esperando
create or replace function public.limpar_convite() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  delete from convites_campanha where campanha_id = new.campanha_id and para = new.user_id;
  return null;
end $$;
drop trigger if exists limpar_convite on public.membros;
create trigger limpar_convite after insert on public.membros for each row execute function public.limpar_convite();

revoke all on function public.meu_usuario(), public.definir_usuario(text), public.buscar_usuarios(text), public.convidar_usuario(uuid, text),
  public.convites_enviados(uuid), public.cancelar_convite(uuid), public.meus_convites(), public.recusar_convite(uuid),
  public.aceitar_convite(uuid, uuid) from public, anon;
revoke all on function public.limpar_convite() from public, anon, authenticated;
grant execute on function public.meu_usuario(), public.definir_usuario(text), public.buscar_usuarios(text), public.convidar_usuario(uuid, text),
  public.convites_enviados(uuid), public.cancelar_convite(uuid), public.meus_convites(), public.recusar_convite(uuid),
  public.aceitar_convite(uuid, uuid) to authenticated;
notify pgrst, 'reload schema';
