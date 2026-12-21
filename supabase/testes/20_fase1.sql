-- Fase 1: data de registro, internações, resumo, anulação. Cada bloco falha se a regra não valer.
\set ON_ERROR_STOP on
reset role;
create schema teste;
-- Roda o comando e exige que falhe com um dos códigos esperados.
create function teste.recusa(comando text, codigos text[], motivo text) returns void language plpgsql as $$
begin
  begin
    execute comando;
  exception when others then
    if sqlstate = any (codigos) then return; end if;
    raise exception 'esperava % e veio % (%): %', codigos, sqlstate, sqlerrm, motivo;
  end;
  raise exception 'deveria ser recusado: %', motivo;
end $$;
create function teste.igual(obtido anyelement, esperado anyelement, o_que text) returns void language plpgsql as $$
begin
  if obtido is distinct from esperado then raise exception '%: esperado %, obtido %', o_que, esperado, obtido; end if;
end $$;
grant usage on schema teste to authenticated, anon;
grant execute on all functions in schema teste to authenticated, anon;

-- Caio e Dora: fisioterapeutas ativos. Eva: coordenadora ativa. Bia (do teste 10) segue pendente.
insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-0000000000c1', 'caio@hospital.test'),
  ('00000000-0000-0000-0000-0000000000d1', 'dora@hospital.test'),
  ('00000000-0000-0000-0000-0000000000e1', 'eva@hospital.test');
update public.profissionais set ativo = true where email in ('caio@hospital.test', 'dora@hospital.test', 'eva@hospital.test');
update public.profissionais set papel = 'coordenador' where email = 'eva@hospital.test';

set role authenticated;
set request.jwt.claim.sub = '00000000-0000-0000-0000-0000000000c1';

-- 1. Data de registro e permissões -------------------------------------------------------
select public.criar_paciente('R-1', 'RR', 'UTI 1', privado.dia_local(now()) - 40) as pid \gset
select teste.igual((select count(*)::int from public.internacoes where paciente_id = :'pid'), 1, 'cadastro cria uma internação');
select teste.recusa(format($q$insert into public.avaliacoes (escala_id, escala_versao, paciente_id, respostas, pontuacao_total, avaliado_em, criado_em)
  values ('rass','1',%L,'{}',0,now() + interval '30 days',now() + interval '30 days')$q$, :'pid'), '{42501}', 'criado_em enviado pelo cliente');
select teste.recusa('truncate public.avaliacoes', '{42501}', 'truncate');

-- 2. Internações ---------------------------------------------------------------------------
select id as i1 from public.internacoes where paciente_id = :'pid' \gset
-- Avaliação atrasada, dentro do período: aceita e ligada sozinha.
insert into public.avaliacoes (id, escala_id, escala_versao, paciente_id, respostas, pontuacao_total, avaliado_em)
  values ('00000000-0000-0000-0000-0000000000a1', 'rass', '1', :'pid', '{"nivel":0}', 0, now() - interval '35 days');
select teste.igual((select internacao_id from public.avaliacoes where id = '00000000-0000-0000-0000-0000000000a1'), :'i1'::uuid, 'avaliação ligada à internação');
select teste.recusa(format($q$insert into public.avaliacoes (escala_id, escala_versao, paciente_id, respostas, pontuacao_total, avaliado_em)
  values ('rass','1',%L,'{}',0,now() - interval '45 days')$q$, :'pid'), '{23514}', 'avaliação antes da internação');

select teste.recusa(format('update public.internacoes set alta = privado.dia_local(now()) - 38 where id = %L', :'i1'), '{23514}', 'alta antes de avaliação existente');
select teste.recusa(format('update public.internacoes set alta = privado.dia_local(now()) + 1 where id = %L', :'i1'), '{23514}', 'alta no futuro');
select teste.recusa(format('insert into public.internacoes (paciente_id, entrada) values (%L, privado.dia_local(now()))', :'pid'), '{23505,23P01}', 'segunda internação aberta');
update public.internacoes set alta = privado.dia_local(now()) - 20 where id = :'i1';
select teste.igual((select data_alta from public.pacientes where id = :'pid'), privado.dia_local(now()) - 20, 'coluna antiga acompanha a alta');
select teste.recusa(format('update public.internacoes set alta = privado.dia_local(now()) - 19 where id = %L', :'i1'), '{23514}', 'trocar a data da alta direto');
select teste.recusa(format('insert into public.internacoes (paciente_id, entrada) values (%L, privado.dia_local(now()) - 25)', :'pid'), '{23P01}', 'período sobreposto');
select teste.recusa(format($q$insert into public.avaliacoes (escala_id, escala_versao, paciente_id, respostas, pontuacao_total, avaliado_em)
  values ('rass','1',%L,'{}',0,now() - interval '10 days')$q$, :'pid'), '{23514}', 'avaliação depois da alta');

-- Desfazer a alta guarda a data anterior e quem desfez; a internação volta a ser a mesma.
update public.internacoes set alta = null where id = :'i1';
select teste.igual((select count(*)::int from public.altas_desfeitas where internacao_id = :'i1' and alta_anterior = privado.dia_local(now()) - 20
  and desfeita_por = '00000000-0000-0000-0000-0000000000c1'), 1, 'registro da alta desfeita');
select teste.recusa('delete from public.altas_desfeitas', '{42501}', 'apagar registro de alta desfeita');
select teste.recusa(format('insert into public.altas_desfeitas (internacao_id, alta_anterior) values (%L, current_date)', :'i1'), '{42501}', 'forjar alta desfeita');
update public.internacoes set alta = privado.dia_local(now()) - 20 where id = :'i1';

-- Reinternação no mesmo dia da alta é aceita; a primeira não pode mais ser reaberta.
insert into public.internacoes (paciente_id, leito, entrada) values (:'pid', 'UTI 9', privado.dia_local(now()) - 20) returning id as i2 \gset
select teste.recusa(format('update public.internacoes set alta = null where id = %L', :'i1'), '{23514,23505,23P01}', 'reabrir internação que não é a última');
insert into public.avaliacoes (id, escala_id, escala_versao, paciente_id, respostas, pontuacao_total, avaliado_em)
  values ('00000000-0000-0000-0000-0000000000a2', 'perme', '1', :'pid', '{}', 5, now() - interval '3 days');
select teste.igual((select internacao_id from public.avaliacoes where id = '00000000-0000-0000-0000-0000000000a2'), :'i2'::uuid, 'avaliação nova vai para a segunda internação');
select teste.igual((select array_agg(alta - entrada order by entrada, criado_em) from public.internacoes where paciente_id = :'pid'), array[20, null]::int[], 'dois períodos separados');

-- Internação de outro paciente não serve.
select public.criar_paciente('R-2', null, null, privado.dia_local(now())) as pid2 \gset
select teste.recusa(format($q$insert into public.avaliacoes (escala_id, escala_versao, paciente_id, respostas, pontuacao_total, internacao_id)
  values ('rass','1',%L,'{}',0,%L)$q$, :'pid2', :'i2'), '{23514,23503}', 'internação de outro paciente');
select teste.recusa(format('update public.internacoes set paciente_id = %L where id = %L', :'pid2', :'i2'), '{42501}', 'mover internação de paciente');
select teste.recusa('delete from public.internacoes', '{42501}', 'apagar internação');

-- 3. Resumo --------------------------------------------------------------------------------
select teste.igual((select (leito, escalas, avaliacoes)::text from public.resumo_pacientes where id = :'pid'), '("UTI 9",2,2)', 'resumo do paciente');
select teste.igual((select count(*)::int from public.resumo_pacientes where id = :'pid' and busca like '%uti 9%'), 1, 'busca por leito');

-- 4. Anulação ------------------------------------------------------------------------------
-- Colega não anula; motivo é obrigatório; ninguém anula em nome de outro.
set request.jwt.claim.sub = '00000000-0000-0000-0000-0000000000d1';
select teste.recusa($q$insert into public.anulacoes (avaliacao_id, motivo) values ('00000000-0000-0000-0000-0000000000a2', 'não fui eu que lancei')$q$, '{42501}', 'colega anulando');
set request.jwt.claim.sub = '00000000-0000-0000-0000-0000000000c1';
select teste.recusa($q$insert into public.anulacoes (avaliacao_id, motivo) values ('00000000-0000-0000-0000-0000000000a2', '   ')$q$, '{23514}', 'motivo vazio');
select teste.recusa($q$insert into public.anulacoes (avaliacao_id, motivo, autor_id) values ('00000000-0000-0000-0000-0000000000a2', 'paciente errado', '00000000-0000-0000-0000-0000000000d1')$q$, '{42501}', 'autor forjado');
insert into public.anulacoes (avaliacao_id, motivo) values ('00000000-0000-0000-0000-0000000000a2', 'paciente errado');
select teste.recusa($q$insert into public.anulacoes (avaliacao_id, motivo) values ('00000000-0000-0000-0000-0000000000a2', 'de novo aqui')$q$, '{23505}', 'anular duas vezes');
select teste.recusa('delete from public.anulacoes', '{42501}', 'desanular');
select teste.recusa($q$update public.anulacoes set motivo = 'outro motivo'$q$, '{42501}', 'editar anulação');
select teste.igual((select count(*)::int from public.avaliacoes where id = '00000000-0000-0000-0000-0000000000a2'), 1, 'avaliação anulada continua gravada');
select teste.igual((select (escalas, avaliacoes)::text from public.resumo_pacientes where id = :'pid'), '(1,1)', 'anulada sai do resumo');
-- Coordenadora anula avaliação de outra pessoa.
set request.jwt.claim.sub = '00000000-0000-0000-0000-0000000000e1';
set request.jwt.claims = '{"aal":"aal2"}';
insert into public.anulacoes (avaliacao_id, motivo) values ('00000000-0000-0000-0000-0000000000a1', 'escala trocada');
select teste.igual((select ultima_avaliacao from public.resumo_pacientes where id = :'pid'), null::timestamptz, 'sem avaliação válida');

-- Pendente não vê nem grava nada do que é novo.
reset request.jwt.claims;
set request.jwt.claim.sub = '00000000-0000-0000-0000-00000000000b';
select teste.igual((select count(*)::int from public.internacoes) + (select count(*)::int from public.resumo_pacientes)
  + (select count(*)::int from public.anulacoes) + (select count(*)::int from public.altas_desfeitas), 0, 'pendente vê algo');
select teste.recusa($q$select public.criar_paciente('X-9', null, null, null)$q$, '{42501}', 'pendente cadastrando');
select teste.recusa($q$insert into public.anulacoes (avaliacao_id, motivo) values ('00000000-0000-0000-0000-0000000000a1', 'qualquer coisa')$q$, '{42501,23505}', 'pendente anulando');

-- Visitante não acessa nada.
reset role; set role anon;
select teste.recusa('select 1 from public.' || t, '{42501}', 'anônimo lendo ' || t)
from unnest('{pacientes,avaliacoes,profissionais,internacoes,anulacoes,altas_desfeitas,resumo_pacientes}'::text[]) t;
select teste.recusa($q$select public.criar_paciente('X-9', null, null, null)$q$, '{42501}', 'anônimo cadastrando');
reset role;

-- 5. Mais de 1.000 avaliações: última data e contagens certas --------------------------------
insert into public.pacientes (id, prontuario, data_internacao, criado_por)
  select ('00000000-0000-0000-0001-' || lpad(n::text, 12, '0'))::uuid, 'V-' || n, privado.dia_local(now()) - 60, '00000000-0000-0000-0000-0000000000c1'
  from generate_series(1, 120) n;
insert into public.avaliacoes (escala_id, escala_versao, paciente_id, respostas, pontuacao_total, avaliado_em, avaliador_id)
  select (array['rass','perme','ims'])[1 + k % 3], '1', p.id, '{}', 0, date_trunc('hour', now()) - make_interval(hours => k * 12), '00000000-0000-0000-0000-0000000000c1'
  from public.pacientes p cross join generate_series(1, 30) k where p.prontuario like 'V-%';
set role authenticated;
set request.jwt.claim.sub = '00000000-0000-0000-0000-0000000000d1';
select teste.igual((select count(*)::int from public.resumo_pacientes where prontuario like 'V-%'
  and avaliacoes = 30 and escalas = 3 and ultima_avaliacao = date_trunc('hour', now()) - interval '12 hours'), 120, 'resumo com 3.600 avaliações');
reset role;
select 'ok: fase 1' as resultado;
