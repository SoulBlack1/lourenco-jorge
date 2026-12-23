-- Edição dos textos das escalas. Usa o schema `teste` e os usuários de 20_fase1.sql.
\set ON_ERROR_STOP on
\set caio '00000000-0000-0000-0000-0000000000c1'
\set eva '00000000-0000-0000-0000-0000000000e1'
set role authenticated;
set request.jwt.claim.sub = :'caio';
set request.jwt.claims = '{"aal":"aal2"}';
select teste.recusa($q$insert into public.edicoes_escala (escala_id, item_id, textos, motivo) values ('ims','nivel','{"enunciado":"x"}','motivo de teste')$q$, '{42501}', 'fisioterapeuta editando');
set request.jwt.claim.sub = :'eva';
set request.jwt.claims = '{"aal":"aal1"}';
select teste.recusa($q$insert into public.edicoes_escala (escala_id, item_id, textos, motivo) values ('ims','nivel','{"enunciado":"x"}','motivo de teste')$q$, '{42501}', 'edição sem segundo fator');
set request.jwt.claims = '{"aal":"aal2"}';
select teste.recusa(format($q$insert into public.edicoes_escala (escala_id, item_id, textos, motivo) values ('ims','nivel',%L,'motivo de teste')$q$, v), '{23514}', 'textos inválidos: ' || v)
from unnest(array['[]', '{"pontos":3}', '{"enunciado":""}', '{"enunciado":5}', '{"opcoes":[1]}', '{"instrucao":null}']) v;
select teste.recusa($q$insert into public.edicoes_escala (escala_id, item_id, textos, motivo) values ('ims','nivel','{}',' ab ')$q$, '{23514}', 'edição sem motivo');
select teste.recusa($q$insert into public.edicoes_escala (escala_id, item_id, textos, motivo, editado_por) values ('ims','nivel','{}','motivo de teste','00000000-0000-0000-0000-0000000000c1')$q$, '{42501}', 'edição em nome de outro');
insert into public.edicoes_escala (escala_id, item_id, textos, motivo) values ('ims','nivel','{"enunciado":"Um","opcoes":{"0":{"rotulo":"Nada"}}}','correção de tradução');
insert into public.edicoes_escala (escala_id, item_id, textos, motivo) values ('ims','nivel','{}','volta ao original');
select teste.igual((select count(*)::int from public.edicoes_escala where editado_por = :'eva'), 2, 'o histórico inteiro fica');
select teste.recusa('update public.edicoes_escala set motivo = ''outro motivo''', '{42501}', 'mudar edição');
select teste.recusa('delete from public.edicoes_escala', '{42501}', 'apagar edição');
set request.jwt.claim.sub = :'caio';
select teste.igual((select count(*)::int from public.edicoes_escala), 2, 'fisioterapeuta lê os textos');
set request.jwt.claim.sub = '00000000-0000-0000-0000-00000000000b';
select teste.igual((select count(*)::int from public.edicoes_escala), 0, 'pendente vê edições');
reset role; set role anon;
select teste.recusa('select 1 from public.edicoes_escala', '{42501}', 'anônimo');
reset role;
select 'ok: edição dos textos das escalas' as resultado;
