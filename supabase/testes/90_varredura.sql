-- Varredura do banco inteiro: vale também para tabela, view ou função que ainda vai ser criada.
-- Um teste por tabela esquece a tabela nova; este não.
--
-- A ideia de `rls_enabled('public')` é de usebasejump/supabase-test-helpers (licença MIT, © 2023 usebasejump.com).
-- Lá é uma função do pgTAP; aqui é SQL puro, para rodar.sh não depender de extensão.
\set ON_ERROR_STOP on
reset role;

create function teste.nenhum(achados text[], regra text) returns void language plpgsql as $$
begin
  if cardinality(achados) > 0 then raise exception '%: %', regra, array_to_string(achados, ', '); end if;
end $$;

select teste.nenhum(array(
  select format('%I.%I', n.nspname, c.relname) from pg_class c join pg_namespace n on n.oid = c.relnamespace
  where n.nspname = 'public' and c.relkind in ('r', 'p') and not c.relrowsecurity
), 'tabela sem RLS');

-- RLS ligada sem política nenhuma bloqueia tudo: ou falta a política, ou a tabela não devia estar em public.
select teste.nenhum(array(
  select c.relname::text from pg_class c
  where c.relnamespace = 'public'::regnamespace and c.relkind in ('r', 'p') and not exists (select 1 from pg_policy p where p.polrelid = c.oid)
), 'tabela sem nenhuma política');

select teste.nenhum(array(
  select c.relname::text from pg_class c
  where c.relnamespace = 'public'::regnamespace and c.relkind = 'v' and not coalesce(c.reloptions @> array['security_invoker=true'], false)
), 'view que ignora o RLS de quem lê');

-- `anon` é quem não entrou no app.
select teste.nenhum(array(
  select c.relname || ' (' || a.privilege_type || ')' from pg_class c cross join lateral aclexplode(c.relacl) a
  where c.relnamespace = 'public'::regnamespace and a.grantee in (0, 'anon'::regrole)
), 'tabela ou view aberta a quem não entrou');
select teste.nenhum(array(
  select c.relname || '.' || t.attname from pg_attribute t join pg_class c on c.oid = t.attrelid cross join lateral aclexplode(t.attacl) a
  where c.relnamespace = 'public'::regnamespace and a.grantee in (0, 'anon'::regrole)
), 'coluna aberta a quem não entrou');
select teste.nenhum(array(
  select p.oid::regprocedure::text from pg_proc p
  where p.pronamespace in ('public'::regnamespace, 'privado'::regnamespace) and has_function_privilege('anon', p.oid, 'execute')
), 'função que quem não entrou pode chamar');
select teste.nenhum(array(
  select p.polrelid::regclass || ' (' || p.polname || ')' from pg_policy p join pg_class c on c.oid = p.polrelid
  where c.relnamespace = 'public'::regnamespace and p.polroles && array[0::oid, 'anon'::regrole::oid]
), 'política que vale para quem não entrou');

-- SECURITY DEFINER sem search_path fixo pode ser enganada por uma função de mesmo nome.
select teste.nenhum(array(
  select p.oid::regprocedure::text from pg_proc p
  where p.pronamespace in ('public'::regnamespace, 'privado'::regnamespace) and p.prosecdef
    and not exists (select 1 from unnest(p.proconfig) x where x like 'search_path=%')
), 'função com poder de dono e sem search_path fixo');
select teste.nenhum(array(
  select p.oid::regprocedure::text from pg_proc p
  where p.pronamespace = 'public'::regnamespace and p.prosecdef and has_function_privilege('authenticated', p.oid, 'execute')
), 'função com poder de dono exposta na API');

-- Registro clínico e trilha de auditoria: ninguém do app edita nem apaga, nem por coluna.
select teste.nenhum(array(
  select t || ' (' || p || ')' from unnest(array['avaliacoes', 'anulacoes', 'fichas_plantao', 'conferencias_texto', 'faixas_referencia', 'exportacoes_pesquisa', 'exportacoes_paciente', 'mudancas_equipe', 'edicoes_escala']) t, unnest(array['UPDATE', 'DELETE', 'TRUNCATE']) p
  where has_table_privilege('authenticated', 'public.' || t, p) or (p = 'UPDATE' and has_any_column_privilege('authenticated', 'public.' || t, p))
), 'registro que deveria ser só inserção');

-- A própria varredura precisa pegar o erro: cria um de cada e confere que ela reclama.
begin;
create table public.esquecida (id int);
select teste.recusa($q$select teste.nenhum(array(select c.relname::text from pg_class c where c.relnamespace = 'public'::regnamespace and c.relkind = 'r' and not c.relrowsecurity), 'x')$q$, '{P0001}', 'a varredura não viu a tabela sem RLS');
create view public.furada as select 1 as x;
select teste.recusa($q$select teste.nenhum(array(select c.relname::text from pg_class c where c.relnamespace = 'public'::regnamespace and c.relkind = 'v' and not coalesce(c.reloptions @> array['security_invoker=true'], false)), 'x')$q$, '{P0001}', 'a varredura não viu a view');
rollback;
select 'ok: varredura das regras de acesso' as resultado;
