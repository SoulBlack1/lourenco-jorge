-- Ficha atual = dia mais recente. Usa o schema `teste` e os usuários de 20_fase1.sql.
\set ON_ERROR_STOP on
set role authenticated;
set request.jwt.claim.sub = '00000000-0000-0000-0000-0000000000c1';
select public.criar_paciente('FA-1', null, 'UTI 6', privado.dia_local(now()) - 5) as pid \gset
select id as i1 from public.internacoes where paciente_id = :'pid' \gset
insert into public.fichas_plantao (paciente_id, internacao_id, dia, turno, dados) values (:'pid', :'i1', privado.dia_local(now()), '24h', '{"evolucao":"hoje"}') returning id as f1 \gset
insert into public.fichas_plantao (paciente_id, internacao_id, anterior_id, dia, turno, dados) values (:'pid', :'i1', :'f1', privado.dia_local(now()) - 1, 'noite', '{"evolucao":"ontem"}') returning id as f2 \gset
select teste.igual((select dados ->> 'evolucao' from public.plantao_atual where paciente_id = :'pid'), 'hoje', 'completar ontem não esconde a de hoje');
insert into public.fichas_plantao (paciente_id, internacao_id, anterior_id, dia, turno, dados) values (:'pid', :'i1', :'f2', privado.dia_local(now()), '24h', '{"evolucao":"hoje de novo"}');
select teste.igual((select dados ->> 'evolucao' from public.plantao_atual where paciente_id = :'pid'), 'hoje de novo', 'no mesmo dia, a última salva; a corrente segue da última salva');
select teste.igual((select count(*)::int from public.plantao_atual where paciente_id = :'pid'), 1, 'uma linha por internado');
set request.jwt.claim.sub = '00000000-0000-0000-0000-00000000000b';
select teste.igual((select count(*)::int from public.plantao_atual), 0, 'pendente continua sem ver o plantão');
reset role; set role anon;
select teste.recusa('select 1 from public.plantao_atual', '{42501}', 'anônimo');
reset role;
select 'ok: ficha atual' as resultado;
