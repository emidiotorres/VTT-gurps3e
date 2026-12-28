-- Handouts: cartas, cartazes e bilhetes que o Mestre mostra aos jogadores (VTT GURPS 3e).
-- Rode no Supabase, DEPOIS do campanhas.sql: SQL Editor -> colar tudo -> Run. Pode rodar mais de uma vez: não apaga nada.
--
-- entregas:            o que o Mestre mostrou, e para quem (para = null: todos da campanha). Só quem recebeu consegue ler.
-- entregas_traducoes:  o texto original de um handout em outra língua, só para quem o Mestre diz que lê.
--                      Os outros recebem apenas o texto embaralhado, que fica em entregas.conteudo.

create table if not exists public.entregas (
  id uuid primary key default gen_random_uuid(),
  campanha_id uuid not null references public.campanhas(id) on delete cascade,
  handout text not null,
  para uuid[],
  conteudo jsonb not null check (octet_length(conteudo::text) < 1500000),
  atualizado_em timestamptz not null default now(),
  unique (campanha_id, handout)
);
create table if not exists public.entregas_traducoes (
  entrega_id uuid not null references public.entregas(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  textos jsonb not null check (octet_length(textos::text) < 100000),
  primary key (entrega_id, user_id)
);

alter table public.entregas enable row level security;
alter table public.entregas_traducoes enable row level security;
revoke all on public.entregas, public.entregas_traducoes from public, anon, authenticated;
grant select, insert, update, delete on public.entregas, public.entregas_traducoes to authenticated;

create or replace function public.mestre_da_entrega(e uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from entregas x join campanhas c on c.id = x.campanha_id where x.id = e and c.dono = auth.uid());
$$;
create or replace function public.recebi_a_entrega(e uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from entregas x join membros m on m.campanha_id = x.campanha_id and m.user_id = auth.uid()
                 where x.id = e and (x.para is null or auth.uid() = any (x.para)));
$$;
revoke all on function public.mestre_da_entrega(uuid), public.recebi_a_entrega(uuid) from public, anon;
grant execute on function public.mestre_da_entrega(uuid), public.recebi_a_entrega(uuid) to authenticated;

drop policy if exists "entregas: quem recebeu le" on public.entregas;
create policy "entregas: quem recebeu le" on public.entregas for select to authenticated
  using (public.e_mestre(campanha_id) or (public.e_membro(campanha_id) and (para is null or (select auth.uid()) = any (para))));
drop policy if exists "entregas: mestre cria" on public.entregas;
create policy "entregas: mestre cria" on public.entregas for insert to authenticated with check (public.e_mestre(campanha_id));
drop policy if exists "entregas: mestre altera" on public.entregas;
create policy "entregas: mestre altera" on public.entregas for update to authenticated using (public.e_mestre(campanha_id)) with check (public.e_mestre(campanha_id));
drop policy if exists "entregas: mestre apaga" on public.entregas;
create policy "entregas: mestre apaga" on public.entregas for delete to authenticated using (public.e_mestre(campanha_id));

drop policy if exists "traducoes: so quem le" on public.entregas_traducoes;
create policy "traducoes: so quem le" on public.entregas_traducoes for select to authenticated
  using (public.mestre_da_entrega(entrega_id) or (user_id = (select auth.uid()) and public.recebi_a_entrega(entrega_id)));
drop policy if exists "traducoes: mestre cria" on public.entregas_traducoes;
create policy "traducoes: mestre cria" on public.entregas_traducoes for insert to authenticated with check (public.mestre_da_entrega(entrega_id));
drop policy if exists "traducoes: mestre altera" on public.entregas_traducoes;
create policy "traducoes: mestre altera" on public.entregas_traducoes for update to authenticated using (public.mestre_da_entrega(entrega_id)) with check (public.mestre_da_entrega(entrega_id));
drop policy if exists "traducoes: mestre apaga" on public.entregas_traducoes;
create policy "traducoes: mestre apaga" on public.entregas_traducoes for delete to authenticated using (public.mestre_da_entrega(entrega_id));

notify pgrst, 'reload schema';
