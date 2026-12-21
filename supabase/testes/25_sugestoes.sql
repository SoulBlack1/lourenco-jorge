-- As 10 sugestões. Usa as funções do schema `teste` e os usuários de 20_fase1.sql:
-- caio e dora (fisioterapeutas), eva (coordenadora), bia (pendente).
\set ON_ERROR_STOP on
\set caio '00000000-0000-0000-0000-0000000000c1'
\set eva '00000000-0000-0000-0000-0000000000e1'
set role authenticated;

-- A. Duas etapas -----------------------------------------------------------------------------
set request.jwt.claim.sub = :'eva';
set request.jwt.claims = '{"aal":"aal1"}';
select teste.recusa($q$insert into public.pacotes (nome, escalas) values ('Admissão', '{rass}')$q$, '{42501}', 'coordenação sem segundo fator');
select teste.recusa($q$select public.definir_intervalo('rass', 24)$q$, '{42501}', 'intervalo sem segundo fator');
select teste.igual((select count(*) > 0 from public.pacientes), true, 'sem fator cadastrado, continua vendo pacientes');
reset role;
insert into auth.mfa_factors (user_id, status) values (:'caio', 'verified'), (:'eva', 'unverified');
set role authenticated;
set request.jwt.claim.sub = :'caio';
select teste.igual((select count(*)::int from public.pacientes), 0, 'com fator cadastrado, só a senha não abre os dados');
select teste.igual((select count(*)::int from public.profissionais), 1, 'mas lê o próprio cadastro, para o app pedir o código');
set request.jwt.claims = '{"aal":"aal2"}';
select teste.igual((select count(*) > 0 from public.pacientes), true, 'com o código, abre');
select teste.recusa($q$insert into public.pacotes (nome, escalas) values ('Admissão', '{rass}')$q$, '{42501}', 'fisioterapeuta com segundo fator criando pacote');
select teste.recusa($q$select public.definir_intervalo('rass', 24)$q$, '{42501}', 'fisioterapeuta definindo intervalo');
select teste.recusa($q$select public.exportar_pesquisa('CAAE 000', 'teste de exportação')$q$, '{42501}', 'fisioterapeuta exportando');
select teste.recusa($q$insert into public.conferencias_texto (escala_id, escala_versao, item_id, situacao, fonte) values ('rass','1','nivel','confere','ficha oficial')$q$, '{42501}', 'fisioterapeuta conferindo');

-- B. Conferência ------------------------------------------------------------------------------
set request.jwt.claim.sub = :'eva';
select teste.recusa($q$insert into public.conferencias_texto (escala_id, escala_versao, item_id, situacao, fonte) values ('rass','1','nivel','confere','  ')$q$, '{23514}', 'conferência sem fonte');
select teste.recusa($q$insert into public.conferencias_texto (escala_id, escala_versao, item_id, situacao, fonte) values ('rass','1','nivel','diverge','ficha oficial')$q$, '{23514}', 'divergência sem explicação');
insert into public.conferencias_texto (escala_id, escala_versao, item_id, situacao, fonte, observacao) values ('rass','1','nivel','diverge','ficha oficial','falta uma palavra');
select pg_sleep(0.01);
insert into public.conferencias_texto (escala_id, escala_versao, item_id, situacao, fonte) values ('rass','1','nivel','confere','ficha oficial, p. 2');
select teste.igual((select situacao || '/' || conferido_por from public.conferencias_atuais where item_id = 'nivel'), 'confere/eva', 'vale a conferência mais recente');
select teste.recusa('delete from public.conferencias_texto', '{42501}', 'apagar conferência');
select teste.recusa($q$update public.conferencias_texto set situacao = 'confere'$q$, '{42501}', 'mudar conferência');

-- D. Pacotes ----------------------------------------------------------------------------------
insert into public.pacotes (nome, escalas) values ('Admissão', '{rass,perme}');
select teste.recusa($q$insert into public.pacotes (nome, escalas) values (' admissão ', '{ims}')$q$, '{23505}', 'pacote com nome repetido');
select teste.recusa($q$insert into public.pacotes (nome, escalas) values ('Vazio', '{}')$q$, '{23514}', 'pacote sem escala');
select teste.recusa('delete from public.pacotes', '{42501}', 'apagar pacote');

-- E. Reavaliação ------------------------------------------------------------------------------
select public.criar_paciente('S-1', null, 'UTI 1', privado.dia_local(now()) - 10) as pid \gset
insert into public.avaliacoes (escala_id, escala_versao, paciente_id, respostas, pontuacao_total, avaliado_em, duracao_segundos) values
  ('rass', '1', :'pid', '{"nivel":0}', 0, now() - interval '30 hours', 40),
  ('perme', '1', :'pid', '{}', 10, now() - interval '9 days', 300),
  ('perme', '1', :'pid', '{}', 18, now() - interval '30 hours', 100);
select teste.igual((select atrasadas from public.resumo_pacientes where id = :'pid'), 0, 'sem intervalo definido, nada atrasa');
select public.definir_intervalo('rass', 24);
select public.definir_intervalo('perme', 24);
select public.definir_intervalo('perme', 48);
select teste.igual((select horas from public.intervalos_reavaliacao where escala_id = 'perme'), 48, 'definir de novo troca o valor');
select teste.recusa($q$select public.definir_intervalo('ims', 0)$q$, '{23514}', 'intervalo zero');
select teste.igual((select atrasadas from public.resumo_pacientes where id = :'pid'), 1, 'só a RASS passou do prazo');
select public.definir_intervalo('rass', null);
select teste.igual((select atrasadas from public.resumo_pacientes where id = :'pid'), 0, 'tirar o intervalo tira o atraso');
select public.definir_intervalo('rass', 24);

-- C. Tempo ------------------------------------------------------------------------------------
select teste.igual((select (medidas, mediana)::text from public.tempo_por_escala where escala_id = 'perme'), '(2,200)', 'mediana do tempo');
select teste.recusa(format($q$insert into public.avaliacoes (escala_id, escala_versao, paciente_id, respostas, pontuacao_total, duracao_segundos) values ('rass','1',%L,'{}',0,-1)$q$, :'pid'), '{23514}', 'duração negativa');

-- F. Painel (sem os pacientes de volume dos testes anteriores) ----------------------------------
reset role;
begin;
delete from public.anulacoes; delete from public.avaliacoes where paciente_id <> :'pid';
delete from public.altas_desfeitas; delete from public.internacoes where paciente_id <> :'pid';
set role authenticated;
select public.painel_unidade('{perme,ims}', 12) as j \gset
select teste.igual((:'j'::jsonb ->> 'internados')::int, 1, 'internados');
select teste.igual((:'j'::jsonb ->> 'com_atraso')::int, 1, 'com atraso');
select teste.igual((select sum((x ->> 'n')::int)::int from jsonb_array_elements(:'j'::jsonb -> 'semanas') x), 2, 'uma medida por semana');
select teste.igual((:'j'::jsonb ->> 'altas')::int, 0, 'sem altas');
update public.internacoes set alta = privado.dia_local(now()) where paciente_id = :'pid';
select public.painel_unidade('{perme,ims}', 12) as j \gset
select teste.igual((select x::text from jsonb_array_elements(:'j'::jsonb -> 'na_alta') x where x ->> 'escala' = 'perme'),
  '{"n": 1, "escala": "perme", "mediana_ultima": 18, "mediana_primeira": 10}', 'mobilidade na alta');
select teste.igual((select (x ->> 'n')::int from jsonb_array_elements(:'j'::jsonb -> 'na_alta') x where x ->> 'escala' = 'ims'), 0, 'alta sem IMS conta como sem medida');
rollback;
set role authenticated;

-- G. Exportação --------------------------------------------------------------------------------
select teste.recusa($q$select public.exportar_pesquisa('  ', 'estudo de mobilidade na UTI')$q$, '{23514}', 'exportar sem protocolo');
select public.exportar_pesquisa('CAAE 12345', 'estudo de mobilidade na UTI') as j \gset
select teste.igual((select count(*)::int from jsonb_array_elements(:'j'::jsonb)), (select count(*)::int from public.avaliacoes a where not exists (select 1 from public.anulacoes n where n.avaliacao_id = a.id)), 'todas as válidas');
select teste.igual((select string_agg(distinct k, ',' order by k) from jsonb_array_elements(:'j'::jsonb) x, jsonb_object_keys(x) k), 'codigo,dia,escala,internacao,maxima,pontuacao,respostas,versao', 'só campos sem identificação');
select teste.igual(:'j' like '%S-1%' or :'j' like '%' || :'pid' || '%', false, 'prontuário ou id na exportação');
select teste.igual((select linhas from public.exportacoes_pesquisa), (select count(*)::int from jsonb_array_elements(:'j'::jsonb)), 'exportação registrada');
select public.exportar_pesquisa('CAAE 12345', 'estudo de mobilidade na UTI') as j2 \gset
select teste.igual(:'j'::jsonb = :'j2'::jsonb, true, 'o código do paciente não muda entre exportações');
select teste.recusa('select * from privado.codigos_pesquisa', '{42501}', 'ler a ligação código-prontuário');
select teste.recusa('delete from public.exportacoes_pesquisa', '{42501}', 'apagar registro de exportação');

-- Pendente e visitante ----------------------------------------------------------------------------
set request.jwt.claim.sub = '00000000-0000-0000-0000-00000000000b';
select teste.igual((select count(*)::int from public.pacotes) + (select count(*)::int from public.conferencias_atuais) + (select count(*)::int from public.reavaliacoes)
  + (select count(*)::int from public.tempo_por_escala) + (select count(*)::int from public.intervalos_reavaliacao) + (select count(*)::int from public.exportacoes_pesquisa), 0, 'pendente vê algo');
select teste.igual((public.painel_unidade('{perme}', 4) ->> 'internados')::int, 0, 'painel do pendente');
reset request.jwt.claims; reset role; set role anon;
select teste.recusa('select 1 from public.' || t, '{42501}', 'anônimo lendo ' || t)
from unnest('{pacotes,conferencias_texto,conferencias_atuais,intervalos_reavaliacao,reavaliacoes,tempo_por_escala,exportacoes_pesquisa}'::text[]) t;
select teste.recusa($q$select public.painel_unidade('{perme}', 4)$q$, '{42501}', 'painel do anônimo');
reset role;
delete from auth.mfa_factors;
select 'ok: sugestões' as resultado;
