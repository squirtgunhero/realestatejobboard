-- Locks the database down for Supabase. Run after the migrations in drizzle/, and again after any migration that adds a table.
--
-- 1. Row level security on every table, with no policies for anon or authenticated:
--    Supabase's public API keys can read and write nothing.
-- 2. The app connects as maverix_app, which can read and write rows in these tables
--    and nothing else: no schema changes, no other schemas, no roles.
-- Set its password separately (never commit it):  alter role maverix_app password '...';

do $$ begin
  if not exists (select from pg_roles where rolname = 'maverix_app') then
    create role maverix_app login noinherit;
  end if;
end $$;

revoke all on all tables in schema public from anon, authenticated;
revoke all on all sequences in schema public from anon, authenticated;
alter default privileges in schema public revoke all on tables from anon, authenticated;

grant usage on schema public to maverix_app;
grant select, insert, update, delete on all tables in schema public to maverix_app;
alter default privileges in schema public grant select, insert, update, delete on tables to maverix_app;

alter table public.users enable row level security;
drop policy if exists maverix_app_all on public.users;
create policy maverix_app_all on public.users for all to maverix_app using (true) with check (true);

alter table public.sessions enable row level security;
drop policy if exists maverix_app_all on public.sessions;
create policy maverix_app_all on public.sessions for all to maverix_app using (true) with check (true);

alter table public.companies enable row level security;
drop policy if exists maverix_app_all on public.companies;
create policy maverix_app_all on public.companies for all to maverix_app using (true) with check (true);

alter table public.images enable row level security;
drop policy if exists maverix_app_all on public.images;
create policy maverix_app_all on public.images for all to maverix_app using (true) with check (true);

alter table public.jobs enable row level security;
drop policy if exists maverix_app_all on public.jobs;
create policy maverix_app_all on public.jobs for all to maverix_app using (true) with check (true);

alter table public.profiles enable row level security;
drop policy if exists maverix_app_all on public.profiles;
create policy maverix_app_all on public.profiles for all to maverix_app using (true) with check (true);

alter table public.applications enable row level security;
drop policy if exists maverix_app_all on public.applications;
create policy maverix_app_all on public.applications for all to maverix_app using (true) with check (true);

alter table public.saved_jobs enable row level security;
drop policy if exists maverix_app_all on public.saved_jobs;
create policy maverix_app_all on public.saved_jobs for all to maverix_app using (true) with check (true);

alter table public.rate_limits enable row level security;
drop policy if exists maverix_app_all on public.rate_limits;
create policy maverix_app_all on public.rate_limits for all to maverix_app using (true) with check (true);
