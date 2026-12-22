-- Simula o mínimo do Supabase num Postgres local vazio (papéis, schema auth, auth.uid()),
-- só para testar as migrations e as políticas de acesso. Não rode isto num projeto Supabase.
-- Papéis existem no servidor inteiro; podem ter sobrado de uma rodada anterior.
do $$ begin create role anon nologin; exception when duplicate_object then null; end $$;
do $$ begin create role authenticated nologin; exception when duplicate_object then null; end $$;
create schema auth;
create table auth.users (
  id uuid primary key default gen_random_uuid(),
  email text,
  raw_user_meta_data jsonb not null default '{}',
  encrypted_password varchar,
  last_sign_in_at timestamptz
);
create schema extensions;
-- Como no Supabase: aceita a variável por campo (testes em SQL) ou o JSON inteiro (PostgREST).
create function auth.uid() returns uuid language sql stable as $$
  select coalesce(
    nullif(current_setting('request.jwt.claim.sub', true), ''),
    nullif(current_setting('request.jwt.claims', true), '')::jsonb ->> 'sub'
  )::uuid
$$;
create function auth.jwt() returns jsonb language sql stable as $$
  select nullif(current_setting('request.jwt.claims', true), '')::jsonb
$$;
create table auth.mfa_factors (id uuid primary key default gen_random_uuid(), user_id uuid not null references auth.users (id), status text not null);
grant execute on function auth.jwt() to anon, authenticated;
grant usage on schema auth to anon, authenticated;
grant execute on function auth.uid() to anon, authenticated;
grant usage on schema public to anon, authenticated;
-- Como no Supabase: tabelas novas do schema public já nascem com permissão para os papéis da API.
alter default privileges in schema public grant all on tables to anon, authenticated;
alter default privileges in schema public grant all on functions to anon, authenticated;
