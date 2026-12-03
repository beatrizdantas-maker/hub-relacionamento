-- Questionario dos pais (Formatura ABC) — NAO aplicado ainda; revisar antes.
-- Pais: so conseguem ENVIAR (insert). Ninguem de fora consegue ler.
-- Administradores (tabela admins) logados: conseguem LER.

create table if not exists public.fichas_respostas (
  id           uuid primary key default gen_random_uuid(),
  ano          int  not null check (ano between 2020 and 2100),
  crianca_slug text not null check (crianca_slug ~ '^[a-z0-9-]{1,60}$'),
  crianca_nome text not null check (char_length(crianca_nome) between 1 and 80),
  respondente  text check (char_length(respondente) <= 120),
  respostas    jsonb not null check (jsonb_typeof(respostas) = 'object' and pg_column_size(respostas) < 30000),
  criado_em    timestamptz not null default now()
);
create index if not exists fichas_respostas_idx on public.fichas_respostas (ano, crianca_slug, criado_em desc);
alter table public.fichas_respostas enable row level security;

create table if not exists public.admins (
  user_id uuid primary key references auth.users(id) on delete cascade,
  email   text
);
alter table public.admins enable row level security;

create policy "pais enviam respostas" on public.fichas_respostas
  for insert to anon, authenticated with check (true);

create policy "admins leem respostas" on public.fichas_respostas
  for select to authenticated
  using (exists (select 1 from public.admins a where a.user_id = (select auth.uid())));

create policy "admin ve a si mesmo" on public.admins
  for select to authenticated using (user_id = (select auth.uid()));
