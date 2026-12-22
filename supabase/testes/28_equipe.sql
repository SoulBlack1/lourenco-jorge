-- Equipe: só a coordenação com segundo fator vê e muda. Usa os usuários de 20_fase1.sql.
\set ON_ERROR_STOP on
\set caio '00000000-0000-0000-0000-0000000000c1'
\set eva '00000000-0000-0000-0000-0000000000e1'
\set nova '00000000-0000-0000-0000-0000000000a9'
reset role;
begin;
insert into auth.users (id, email, raw_user_meta_data) values (:'nova', 'nova@hospital.test', '{"nome":"Nova Pessoa"}');
set role authenticated;

set request.jwt.claim.sub = :'caio';
set request.jwt.claims = '{"aal":"aal2"}';
select teste.recusa('select * from public.listar_equipe()', '{42501}', 'fisioterapeuta lendo a equipe');
select teste.recusa(format('select public.salvar_profissional(%L, ''Caio'', ''coordenador'', true)', :'caio'), '{42501}', 'fisioterapeuta virando coordenador');
select teste.recusa(format('select public.autorizar_link(%L)', :'nova'), '{42501}', 'fisioterapeuta pedindo link');
select teste.igual((select count(*)::int from public.mudancas_equipe), 0, 'fisioterapeuta não lê o registro');

set request.jwt.claim.sub = :'eva';
set request.jwt.claims = '{"aal":"aal1"}';
select teste.recusa('select * from public.listar_equipe()', '{42501}', 'equipe sem segundo fator');
select teste.recusa(format('select public.salvar_profissional(%L, ''Nova'', ''fisioterapeuta'', true)', :'nova'), '{42501}', 'liberar sem segundo fator');
set request.jwt.claims = '{"aal":"aal2"}';

select teste.recusa(format('select public.autorizar_link(%L)', :'nova'), '{23514}', 'link para quem não foi liberado');
select public.salvar_profissional(:'nova', ' Nova Pessoa ', 'fisioterapeuta', true);
select teste.igual((select count(*)::int from public.listar_equipe() where id = :'nova' and ativo and not criou_senha and nome = 'Nova Pessoa'), 1, 'liberada, sem senha ainda');
select teste.igual((select count(*)::int where public.autorizar_link(:'nova') = 'nova@hospital.test'), 1, 'link autorizado');
select teste.igual((select count(*)::int from public.mudancas_equipe where autor_id = :'eva' and profissional_id = :'nova'), 2, 'mudança e link registrados');
select teste.recusa(format('select public.salvar_profissional(%L, ''Eva'', ''fisioterapeuta'', true)', :'eva'), '{23514}', 'coordenação se rebaixando');
select teste.recusa(format('select public.salvar_profissional(%L, ''Eva'', ''coordenador'', false)', :'eva'), '{23514}', 'coordenação se desligando');
select teste.recusa(format('select public.salvar_profissional(%L, ''Nova'', ''dono'', true)', :'nova'), '{23514}', 'papel inventado');
select teste.recusa(format('update public.profissionais set ativo = true where id = %L', :'nova'), '{42501}', 'mudança direta na tabela');
select teste.recusa(format('insert into public.mudancas_equipe (profissional_id, autor_id, acao) values (%L, %L, ''link'')', :'nova', :'eva'), '{42501}', 'registro forjado');

reset role;
update auth.users set encrypted_password = 'x' where id = :'nova';
set role authenticated;
select teste.recusa(format('select public.autorizar_link(%L)', :'nova'), '{23514}', 'link para quem já tem senha');
rollback;
reset role;
select 'ok: equipe' as resultado;
