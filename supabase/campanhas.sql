-- Campanhas na nuvem, convite por link e mesa ao vivo (VTT GURPS 3e, v1.17-teste).
-- Rode uma vez no Supabase, DEPOIS do personagens.sql: SQL Editor -> colar tudo -> Run.
-- Depois, em Realtime -> Settings, desligue "Allow public access" (assim só quem está na campanha entra na mesa).
--
-- campanhas: a campanha inteira do Mestre (configurações, NPCs, mapas, sessões). Só o Mestre lê e grava.
-- membros:   quem entrou pelo convite e com qual ficha. Um personagem por jogador em cada campanha.
-- mesas:     o estado do tabuleiro, para quem entra no meio ou recarrega a página. Só o Mestre grava.

create table public.campanhas (
  id uuid primary key default gen_random_uuid(),
  dono uuid not null default auth.uid() references auth.users(id) on delete cascade,
  nome text not null default '',
  dados jsonb not null,                       -- tudo o que o Mestre tem da campanha
  regras jsonb not null default '{}'::jsonb,  -- só o que os jogadores recebem (o mesmo do arquivo exportado)
  codigo_convite text unique,
  convite_aberto boolean not null default true,
  atualizado_em timestamptz not null default now()
);

create table public.membros (
  campanha_id uuid not null references public.campanhas(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  ficha_id uuid references public.personagens(id) on delete set null,
  nome text not null default '',
  entrou_em timestamptz not null default now(),
  visto_em timestamptz,
  primary key (campanha_id, user_id)
);

create table public.mesas (
  campanha_id uuid primary key references public.campanhas(id) on delete cascade,
  estado jsonb not null default '{}'::jsonb,
  fundo text,                                  -- imagem do mapa aberto
  fotos jsonb not null default '{}'::jsonb,    -- retratos dos personagens na mesa
  atualizado_em timestamptz not null default now()
);

alter table public.campanhas enable row level security;
alter table public.membros enable row level security;
alter table public.mesas enable row level security;
grant select, insert, update, delete on public.campanhas to authenticated;
grant select, delete on public.membros to authenticated;
grant select, insert, update, delete on public.mesas to authenticated;

-- Ajudantes (security definer: leem as tabelas sem passar pelas regras, para as regras não se chamarem em círculo)
create or replace function public.e_mestre(c uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from campanhas where id = c and dono = auth.uid());
$$;
create or replace function public.e_membro(c uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from membros where campanha_id = c and user_id = auth.uid());
$$;

-- campanhas: só o dono
create policy "mestre le" on public.campanhas for select to authenticated using ((select auth.uid()) = dono);
create policy "mestre cria" on public.campanhas for insert to authenticated with check ((select auth.uid()) = dono);
create policy "mestre altera" on public.campanhas for update to authenticated using ((select auth.uid()) = dono) with check ((select auth.uid()) = dono);
create policy "mestre apaga" on public.campanhas for delete to authenticated using ((select auth.uid()) = dono);

-- membros: o jogador vê a própria linha; o Mestre vê todos da campanha. Entrar só pela função entrar_na_campanha.
-- Sair: o Mestre tira qualquer um; o jogador pode sair sozinho.
create policy "membro ou mestre le" on public.membros for select to authenticated
  using (user_id = (select auth.uid()) or public.e_mestre(campanha_id));
create policy "membro sai ou mestre tira" on public.membros for delete to authenticated
  using (user_id = (select auth.uid()) or public.e_mestre(campanha_id));

-- mesas: o Mestre grava; quem está na campanha lê
create policy "mesa: mestre e membros leem" on public.mesas for select to authenticated
  using (public.e_mestre(campanha_id) or public.e_membro(campanha_id));
create policy "mesa: mestre cria" on public.mesas for insert to authenticated with check (public.e_mestre(campanha_id));
create policy "mesa: mestre altera" on public.mesas for update to authenticated using (public.e_mestre(campanha_id)) with check (public.e_mestre(campanha_id));
create policy "mesa: mestre apaga" on public.mesas for delete to authenticated using (public.e_mestre(campanha_id));

-- personagens: o Mestre também LÊ as fichas que entraram na campanha dele (não pode alterar)
create or replace function public.ficha_na_minha_campanha(f uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from membros m join campanhas c on c.id = m.campanha_id where m.ficha_id = f and c.dono = auth.uid());
$$;
create policy "mestre le fichas da campanha" on public.personagens for select to authenticated
  using (public.ficha_na_minha_campanha(id));

-- ---------- Funções chamadas pelo app ----------

-- O que o convite mostra antes de entrar: nome da campanha e do Mestre
create or replace function public.ver_convite(codigo text)
returns table (id uuid, nome text, mestre text, aberto boolean, ja_membro boolean, sou_mestre boolean)
language sql stable security definer set search_path = public as $$
  select c.id, c.nome, coalesce(c.dados->>'gm', ''), c.convite_aberto,
         exists (select 1 from membros m where m.campanha_id = c.id and m.user_id = auth.uid()),
         c.dono = auth.uid()
  from campanhas c where c.codigo_convite = upper(trim(codigo));
$$;

-- Entrar: confere o código e a ficha, e inscreve o jogador com UM personagem
create or replace function public.entrar_na_campanha(codigo text, ficha uuid)
returns uuid language plpgsql security definer set search_path = public as $$
declare c campanhas; f personagens;
begin
  if auth.uid() is null then raise exception 'sem_login'; end if;
  select * into c from campanhas where codigo_convite = upper(trim(codigo));
  if not found then raise exception 'convite_invalido'; end if;
  if not c.convite_aberto then raise exception 'convite_fechado'; end if;
  if c.dono = auth.uid() then raise exception 'sou_mestre'; end if;
  if exists (select 1 from membros where campanha_id = c.id and user_id = auth.uid()) then raise exception 'ja_membro'; end if;
  select * into f from personagens where id = ficha and user_id = auth.uid();
  if not found then raise exception 'ficha_invalida'; end if;
  insert into membros (campanha_id, user_id, ficha_id, nome)
  values (c.id, auth.uid(), f.id,
          coalesce(nullif(f.dados#>>'{meta,jogador}', ''), split_part(coalesce(auth.jwt()->>'email', ''), '@', 1)));
  return c.id;
end $$;

-- As regras para o jogador: só configurações, livros e arsenal (NPCs, mapas, sessões e notas ficam com o Mestre)
create or replace function public.regras_da_campanha(campanha uuid)
returns jsonb language sql stable security definer set search_path = public as $$
  select c.regras from campanhas c
  where c.id = campanha and (c.dono = auth.uid() or exists (select 1 from membros m where m.campanha_id = c.id and m.user_id = auth.uid()));
$$;

-- As campanhas em que o jogador entrou
create or replace function public.minhas_campanhas()
returns table (id uuid, nome text, mestre text, ficha_id uuid, entrou_em timestamptz)
language sql stable security definer set search_path = public as $$
  select c.id, c.nome, coalesce(c.dados->>'gm', ''), m.ficha_id, m.entrou_em
  from membros m join campanhas c on c.id = m.campanha_id where m.user_id = auth.uid() order by m.entrou_em desc;
$$;

-- "visto há 2 dias" na lista do Mestre
create or replace function public.marcar_visto(campanha uuid)
returns void language sql security definer set search_path = public as $$
  update membros set visto_em = now() where campanha_id = campanha and user_id = auth.uid();
$$;

revoke all on function public.ver_convite(text), public.entrar_na_campanha(text, uuid), public.regras_da_campanha(uuid),
  public.minhas_campanhas(), public.marcar_visto(uuid), public.e_mestre(uuid), public.e_membro(uuid), public.ficha_na_minha_campanha(uuid) from public, anon;
grant execute on function public.ver_convite(text), public.entrar_na_campanha(text, uuid), public.regras_da_campanha(uuid),
  public.minhas_campanhas(), public.marcar_visto(uuid), public.e_mestre(uuid), public.e_membro(uuid), public.ficha_na_minha_campanha(uuid) to authenticated;

-- ---------- Mesa ao vivo (Realtime) ----------
-- Canal privado "mesa:<id da campanha>": só o Mestre e quem está na campanha recebem e enviam.
create or replace function public.pode_entrar_na_mesa(topico text) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from campanhas c
    where 'mesa:' || c.id::text = topico
      and (c.dono = auth.uid() or exists (select 1 from membros m where m.campanha_id = c.id and m.user_id = auth.uid()))
  );
$$;
revoke all on function public.pode_entrar_na_mesa(text) from public, anon;
grant execute on function public.pode_entrar_na_mesa(text) to authenticated;

create policy "mesa ao vivo: receber" on realtime.messages for select to authenticated
  using (realtime.messages.extension in ('broadcast', 'presence') and public.pode_entrar_na_mesa((select realtime.topic())));
create policy "mesa ao vivo: enviar" on realtime.messages for insert to authenticated
  with check (realtime.messages.extension in ('broadcast', 'presence') and public.pode_entrar_na_mesa((select realtime.topic())));
