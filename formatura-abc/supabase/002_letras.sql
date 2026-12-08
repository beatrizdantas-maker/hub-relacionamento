-- Letras das músicas + links por professora (já aplicado no projeto Abc).
-- letras_musica: uma linha por criança (letra, título, estilo, prompt do Suno). Só admins leem/escrevem direto.
-- prof_links: um token por professora. As professoras só acessam pelas funções abaixo (security definer), com o token.
create table if not exists public.letras_musica (
  ano int not null, crianca_slug text not null, nome text not null, professora text not null,
  titulo text, estilo text, letra text not null default '', letra_original text not null default '', prompt_suno text,
  editado boolean not null default false, atualizado_em timestamptz not null default now(),
  primary key (ano, crianca_slug));
alter table public.letras_musica enable row level security;
create policy "admins gerenciam letras" on public.letras_musica for all to authenticated
  using (exists (select 1 from public.admins a where a.user_id = (select auth.uid())))
  with check (exists (select 1 from public.admins a where a.user_id = (select auth.uid())));
create table if not exists public.prof_links (
  token uuid primary key default gen_random_uuid(), ano int not null, professora text not null,
  criado_em timestamptz not null default now(), unique (ano, professora));
alter table public.prof_links enable row level security;
create policy "admins gerenciam links de professoras" on public.prof_links for all to authenticated
  using (exists (select 1 from public.admins a where a.user_id = (select auth.uid())))
  with check (exists (select 1 from public.admins a where a.user_id = (select auth.uid())));
create or replace function public.prof_letras(p_token uuid)
returns table (crianca_slug text, nome text, titulo text, letra text, editado boolean, atualizado_em timestamptz, professora text)
language sql stable security definer set search_path = '' as $$
  select l.crianca_slug, l.nome, l.titulo, l.letra, l.editado, l.atualizado_em, l.professora
  from public.letras_musica l join public.prof_links p on p.ano = l.ano and p.professora = l.professora
  where p.token = p_token order by l.nome; $$;
create or replace function public.prof_salvar_letra(p_token uuid, p_slug text, p_titulo text, p_letra text)
returns boolean language plpgsql security definer set search_path = '' as $$
begin
  if length(coalesce(p_letra,'')) > 8000 or length(coalesce(p_titulo,'')) > 200 then return false; end if;
  update public.letras_musica l set titulo = left(p_titulo, 200), letra = p_letra, editado = true, atualizado_em = now()
    from public.prof_links p
   where p.token = p_token and p.ano = l.ano and p.professora = l.professora and l.crianca_slug = p_slug;
  return found; end $$;
revoke all on function public.prof_letras(uuid) from public;
revoke all on function public.prof_salvar_letra(uuid, text, text, text) from public;
grant execute on function public.prof_letras(uuid) to anon, authenticated;
grant execute on function public.prof_salvar_letra(uuid, text, text, text) to anon, authenticated;
