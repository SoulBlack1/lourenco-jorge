-- Faixas da unidade e registro da exportação de paciente. Usa o schema `teste` e os usuários de 20_fase1.sql.
\set ON_ERROR_STOP on
\set caio '00000000-0000-0000-0000-0000000000c1'
\set eva '00000000-0000-0000-0000-0000000000e1'
set role authenticated;

-- Fisioterapeuta lê, mas não define.
set request.jwt.claim.sub = :'caio';
set request.jwt.claims = '{"aal":"aal2"}';
select teste.recusa($q$insert into public.faixas_referencia (variavel, grupo, de, ate, fonte) values ('hb','todos',11,17,'Laboratório')$q$, '{42501}', 'fisioterapeuta definindo faixa');
select teste.recusa($q$insert into public.exportacoes_paciente (internacao_id, finalidade) select id, 'integração de teste' from public.internacoes limit 1$q$, '{42501}', 'fisioterapeuta exportando paciente');

-- Coordenação sem o segundo fator também não.
set request.jwt.claim.sub = :'eva';
set request.jwt.claims = '{"aal":"aal1"}';
select teste.recusa($q$insert into public.faixas_referencia (variavel, grupo, de, ate, fonte) values ('hb','todos',11,17,'Laboratório')$q$, '{42501}', 'faixa sem segundo fator');
set request.jwt.claims = '{"aal":"aal2"}';

-- Regras de ordem, uma por par de limites.
select teste.recusa(format($q$insert into public.faixas_referencia (variavel, grupo, critico_ate, de, ate, critico_desde, fonte) values ('hb','todos',%s,'Laboratório')$q$, v), '{23514}', 'faixa inválida: ' || v)
from unnest(array['null,17,11,null', 'null,11,11,null', '11,11,17,null', '18,null,17,null', 'null,11,17,17', 'null,17,null,11', '20,null,null,30', 'null,null,null,null', 'null,''NaN'',null,null', 'null,11,''Infinity'',null', 'null,null,17,''NaN''']) v;
select teste.recusa($q$insert into public.faixas_referencia (variavel, grupo, de, ate, fonte) values ('hb','crianca',11,17,'Laboratório')$q$, '{23514}', 'grupo desconhecido');
select teste.recusa($q$insert into public.faixas_referencia (variavel, grupo, idade_de, de, fonte) values ('hb','todos',12,11,'Laboratório')$q$, '{23514}', 'idade abaixo de 18');
select teste.recusa($q$insert into public.faixas_referencia (variavel, grupo, de, fonte) values ('hb','todos',11,'  ab  ')$q$, '{23514}', 'faixa sem fonte');
select teste.recusa($q$insert into public.faixas_referencia (variavel, grupo, de, fonte, definida_por) values ('hb','todos',11,'Laboratório','00000000-0000-0000-0000-0000000000c1')$q$, '{42501}', 'faixa em nome de outro');

-- Vale a mais recente, mesmo na mesma transação; idade nula é uma chave só.
begin;
insert into public.faixas_referencia (variavel, grupo, de, ate, fonte) values ('hb','todos',11,17,'Laboratório, versão 1');
insert into public.faixas_referencia (variavel, grupo, critico_ate, de, ate, critico_desde, fonte) values ('hb','todos',6.5,11.5,17,20,'Laboratório, versão 2');
insert into public.faixas_referencia (variavel, grupo, idade_de, de, ate, fonte) values ('hb','todos',65,10.5,17,'Protocolo do idoso');
commit;
select teste.igual((select string_agg(coalesce(idade_de::text, '-') || ':' || de || ':' || definida_por, ' ' order by idade_de nulls first) from public.faixas_atuais where variavel = 'hb'), '-:11.5:eva 65:10.5:eva', 'faixas atuais');
insert into public.faixas_referencia (variavel, grupo, removida, fonte) values ('hb','todos',true,'Volta à faixa do app');
select teste.igual((select count(*)::int from public.faixas_atuais where variavel = 'hb'), 1, 'a removida sai, a de idade fica');
select teste.igual((select count(*)::int from public.faixas_referencia where variavel = 'hb'), 4, 'o histórico inteiro continua');
select teste.recusa('delete from public.faixas_referencia', '{42501}', 'apagar faixa');
select teste.recusa('update public.faixas_referencia set de = 1', '{42501}', 'mudar faixa');

-- Exportação de paciente: registra em seu nome, com finalidade, e só a coordenação vê o registro.
insert into public.exportacoes_paciente (internacao_id, finalidade) select id, 'integração de teste' from public.internacoes order by criado_em limit 1;
select teste.igual((select count(*)::int from public.exportacoes_paciente where feita_por = :'eva'), 1, 'exportação registrada');
select teste.recusa($q$insert into public.exportacoes_paciente (internacao_id, finalidade) select id, ' x ' from public.internacoes limit 1$q$, '{23514}', 'exportação sem finalidade');
select teste.recusa('delete from public.exportacoes_paciente', '{42501}', 'apagar registro de exportação');
set request.jwt.claim.sub = :'caio';
select teste.igual((select count(*)::int from public.faixas_atuais where variavel = 'hb'), 1, 'fisioterapeuta lê as faixas');
select teste.igual((select count(*)::int from public.exportacoes_paciente), 0, 'fisioterapeuta não vê exportações');
set request.jwt.claim.sub = '00000000-0000-0000-0000-00000000000b';
select teste.igual((select count(*)::int from public.faixas_atuais) + (select count(*)::int from public.faixas_referencia), 0, 'pendente vê faixas');
reset role; set role anon;
select teste.recusa('select 1 from public.faixas_atuais', '{42501}', 'anônimo');
select teste.recusa('select 1 from public.faixas_referencia', '{42501}', 'anônimo');
select teste.recusa('select 1 from public.exportacoes_paciente', '{42501}', 'anônimo');
reset role;
select 'ok: faixas e exportação de paciente' as resultado;
