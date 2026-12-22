-- Passagem de plantão. Usa o schema `teste` e os usuários de 20_fase1.sql.
\set ON_ERROR_STOP on
set role authenticated;
set request.jwt.claim.sub = '00000000-0000-0000-0000-0000000000c1';
select public.criar_paciente('FP-1', null, 'UTI 4', privado.dia_local(now()) - 5) as pid \gset
select public.criar_paciente('FP-2', null, 'UTI 5', privado.dia_local(now()) - 5) as pid2 \gset
select id as i1 from public.internacoes where paciente_id = :'pid' \gset
select id as i2 from public.internacoes where paciente_id = :'pid2' \gset
insert into public.avaliacoes (escala_id, escala_versao, paciente_id, respostas, pontuacao_total, avaliado_em) values
  ('ims', '1', :'pid', '{}', 3, now() - interval '3 days'), ('ims', '1', :'pid', '{}', 1, now() - interval '1 hour');
insert into public.fichas_plantao (paciente_id, internacao_id, dia, turno, dados) values (:'pid', :'i1', privado.dia_local(now()) - 1, '24h', '{"evolucao":"a"}') returning id as f1 \gset
insert into public.fichas_plantao (paciente_id, internacao_id, anterior_id, dia, turno, dados) values (:'pid', :'i1', :'f1', privado.dia_local(now()), '24h', '{"evolucao":"b"}');
set request.jwt.claim.sub = '00000000-0000-0000-0000-0000000000d1';
select teste.recusa(format($q$insert into public.fichas_plantao (paciente_id, internacao_id, anterior_id, dia, turno, dados) values (%L,%L,%L,privado.dia_local(now()),'24h','{}')$q$, :'pid', :'i1', :'f1'), '{23505}', 'salvar por cima de versão mais nova');
select teste.recusa(format($q$insert into public.fichas_plantao (paciente_id, internacao_id, dia, turno, dados) values (%L,%L,privado.dia_local(now()),'24h','{}')$q$, :'pid', :'i1'), '{23505}', 'segunda ficha sem apontar a anterior');
select teste.recusa(format($q$insert into public.fichas_plantao (paciente_id, internacao_id, anterior_id, dia, turno, dados) values (%L,%L,%L,privado.dia_local(now()),'24h','{}')$q$, :'pid2', :'i2', :'f1'), '{23503}', 'anterior de outro paciente');
select teste.recusa(format($q$insert into public.fichas_plantao (paciente_id, internacao_id, dia, turno, dados) values (%L,%L,privado.dia_local(now()),'24h','{}')$q$, :'pid', :'i2'), '{23503}', 'internação de outro paciente');
select teste.recusa(format($q$insert into public.fichas_plantao (paciente_id, internacao_id, dia, turno, dados) values (%L,%L,privado.dia_local(now()) - 9,'24h','{}')$q$, :'pid2', :'i2'), '{23514}', 'plantão antes da internação');
select teste.recusa(format($q$insert into public.fichas_plantao (paciente_id, internacao_id, dia, turno, dados) values (%L,%L,privado.dia_local(now()) + 1,'24h','{}')$q$, :'pid2', :'i2'), '{23514}', 'plantão no futuro');
select teste.recusa(format($q$insert into public.fichas_plantao (paciente_id, internacao_id, dia, turno, dados, autor_id) values (%L,%L,privado.dia_local(now()),'24h','{}','00000000-0000-0000-0000-0000000000c1')$q$, :'pid2', :'i2'), '{42501}', 'ficha em nome de outro');
select teste.recusa($q$update public.fichas_plantao set dados = '{}'$q$, '{42501}', 'editar ficha');
select teste.recusa('delete from public.fichas_plantao', '{42501}', 'apagar ficha');
select teste.igual((select dados ->> 'evolucao' || '/' || autor || '/' || (escalas -> 'ims' ->> 'valor') || '/' || (escalas -> 'ims' ->> 'maximo') from public.plantao_atual where paciente_id = :'pid'), 'b/caio/1.0/3.0', 'plantão atual com última ficha, IMS do dia e máximo');
select teste.igual((select ficha_id from public.plantao_atual where paciente_id = :'pid2'), null::uuid, 'internado sem ficha aparece');
update public.internacoes set alta = privado.dia_local(now()) where id = :'i2';
select teste.igual((select count(*)::int from public.plantao_atual where paciente_id = :'pid2'), 0, 'alta sai do plantão');
set request.jwt.claim.sub = '00000000-0000-0000-0000-00000000000b';
select teste.igual((select count(*)::int from public.fichas_plantao) + (select count(*)::int from public.plantao_atual), 0, 'pendente vê fichas');
reset role; set role anon;
select teste.recusa('select 1 from public.fichas_plantao', '{42501}', 'anônimo');
select teste.recusa('select 1 from public.plantao_atual', '{42501}', 'anônimo');
reset role;
select 'ok: passagem de plantão' as resultado;
