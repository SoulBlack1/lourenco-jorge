-- Ajustes apontados pelos avisos (advisors) do Supabase depois de aplicar as duas migrations anteriores.
-- Aplicada no projeto Supabase lourenco-jorge em 21/12/2026.
--
-- 1. A função profissional_ativo() é security definer e ficava exposta na API (/rest/v1/rpc).
--    Ela passa para o schema `privado`, que a API não expõe; as políticas continuam usando-a.
-- 2. Índices para as chaves estrangeiras usadas nas consultas (avaliador e autor do cadastro).

create schema if not exists privado;
revoke all on schema privado from public, anon;
grant usage on schema privado to authenticated;

create or replace function privado.profissional_ativo()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.profissionais p
    where p.id = (select auth.uid()) and p.ativo
  );
$$;

revoke all on function privado.profissional_ativo() from public, anon;
grant execute on function privado.profissional_ativo() to authenticated;

-- Políticas recriadas apontando para a função nova.
drop policy if exists "profissional lê o próprio cadastro ou a equipe" on public.profissionais;
create policy "profissional lê o próprio cadastro ou a equipe"
  on public.profissionais for select to authenticated
  using (id = (select auth.uid()) or (select privado.profissional_ativo()));

drop policy if exists "profissional ativo lê pacientes" on public.pacientes;
create policy "profissional ativo lê pacientes"
  on public.pacientes for select to authenticated
  using ((select privado.profissional_ativo()));

drop policy if exists "profissional ativo cadastra pacientes" on public.pacientes;
create policy "profissional ativo cadastra pacientes"
  on public.pacientes for insert to authenticated
  with check ((select privado.profissional_ativo()) and criado_por = (select auth.uid()));

drop policy if exists "profissional ativo atualiza leito, internação e alta" on public.pacientes;
create policy "profissional ativo atualiza leito, internação e alta"
  on public.pacientes for update to authenticated
  using ((select privado.profissional_ativo()))
  with check ((select privado.profissional_ativo()));

drop policy if exists "profissional ativo registra avaliações em seu nome" on public.avaliacoes;
create policy "profissional ativo registra avaliações em seu nome"
  on public.avaliacoes for insert to authenticated
  with check ((select privado.profissional_ativo()) and avaliador_id = (select auth.uid()));

drop policy if exists "profissional ativo lê as avaliações da equipe" on public.avaliacoes;
create policy "profissional ativo lê as avaliações da equipe"
  on public.avaliacoes for select to authenticated
  using ((select privado.profissional_ativo()));

drop function if exists public.profissional_ativo();

create index if not exists avaliacoes_avaliador_idx on public.avaliacoes (avaliador_id);
create index if not exists pacientes_criado_por_idx on public.pacientes (criado_por);
