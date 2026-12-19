-- Tabela das fichas na nuvem (VTT GURPS 3e, v1.15).
-- Rode uma vez no Supabase: SQL Editor -> colar -> Run.
-- Cada pessoa só lê, cria, altera e apaga as próprias fichas (Row Level Security).
create table public.personagens (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  nome text not null default '',
  dados jsonb not null,
  atualizado_em timestamptz not null default now()
);
alter table public.personagens enable row level security;
grant select, insert, update, delete on public.personagens to authenticated;
create policy "dono le" on public.personagens for select to authenticated using ((select auth.uid()) = user_id);
create policy "dono cria" on public.personagens for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "dono altera" on public.personagens for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "dono apaga" on public.personagens for delete to authenticated using ((select auth.uid()) = user_id);
