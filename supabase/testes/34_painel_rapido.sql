-- O painel novo devolve exatamente o mesmo que o antigo (guardado em teste_antigo por rodar.sh) e aguenta volume.
-- Usa os usuários de 20_fase1.sql. Tudo é desfeito no fim.
\set ON_ERROR_STOP on
reset role;
begin;
set local session_replication_role = replica; -- carga direta, sem gatilhos
insert into public.pacientes (id, prontuario, criado_por)
  select ('00000000-0000-0000-0009-' || lpad(g::text, 12, '0'))::uuid, 'VOL-' || g, '00000000-0000-0000-0000-0000000000c1' from generate_series(1, 400) g;
-- 40 internados e 360 com alta, algumas fora das 12 semanas.
insert into public.internacoes (id, paciente_id, entrada, alta, criado_por)
  select p.id, p.id, privado.dia_local(now()) - 120, case when g > 40 then privado.dia_local(now()) - g % 100 end, p.criado_por
  from generate_series(1, 400) g join public.pacientes p on p.prontuario = 'VOL-' || g;
-- 'nunca' não tem avaliação; os pacientes de número múltiplo de 7 não têm nenhuma.
insert into public.avaliacoes (escala_id, escala_versao, paciente_id, internacao_id, respostas, pontuacao_total, avaliado_em, avaliador_id)
  select (array['ims', 'perme', 'rass'])[1 + k % 3], '1', i.paciente_id, i.id, '{"a":1}', (k * 7 + right(i.id::text, 3)::int) % 23,
    now() - make_interval(days => 120 - k % 120, mins => k), '00000000-0000-0000-0000-0000000000c1'
  from public.internacoes i join public.pacientes p on p.id = i.paciente_id, generate_series(1, 90) k
  where p.prontuario like 'VOL-%' and right(i.id::text, 3)::int % 7 <> 0;
insert into public.anulacoes (avaliacao_id, motivo, autor_id)
  select id, 'erro de digitação', avaliador_id from public.avaliacoes where escala_versao = '1' and respostas = '{"a":1}' and pontuacao_total in (3, 11);
set local session_replication_role = origin;
analyze public.avaliacoes; analyze public.internacoes; analyze public.anulacoes;

create temp table resultados (caso text, antigo jsonb, novo jsonb);
grant all on resultados to authenticated;
grant usage on schema teste_antigo to authenticated;
set local role authenticated;
set local request.jwt.claim.sub = '00000000-0000-0000-0000-0000000000c1';
set local request.jwt.claims = '{"aal":"aal2"}';
insert into resultados
  select c.escalas::text || c.semanas, teste_antigo.painel_unidade(c.escalas, c.semanas), public.painel_unidade(c.escalas, c.semanas)
  from (values (array['ims', 'perme'], 12), (array['rass', 'nunca'], 3), (array['ims'], 1), ('{}'::text[], 12)) c (escalas, semanas);
select teste.igual((select count(*)::int from resultados where antigo is distinct from novo), 0, 'painel novo igual ao antigo');
-- Se os dados de teste não chegassem ao trecho mudado, a igualdade não provaria nada.
select teste.igual((select (novo -> 'na_alta' -> 0 ->> 'n')::int > 200 from resultados where caso = '{ims,perme}12'), true, 'a comparação passa por muitas altas');
-- A versão antiga levava segundos com esta carga.
set local statement_timeout = '2s';
select teste.igual((public.painel_unidade(array['ims', 'perme']) ->> 'altas')::int > 200, true, 'painel com volume dentro do tempo');
rollback;
select 'ok: painel rápido' as resultado;
