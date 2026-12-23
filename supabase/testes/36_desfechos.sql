-- Tipo de desfecho. Usa o schema `teste` e os usuários de 20_fase1.sql.
\set ON_ERROR_STOP on
set role authenticated;
set request.jwt.claim.sub = '00000000-0000-0000-0000-0000000000c1';
select privado.dia_local(now()) as hoje \gset
select public.criar_paciente('DF-1', null, 'UTI 8', :'hoje'::date - 9) as pid \gset
select id as i1 from public.internacoes where paciente_id = :'pid' \gset
select teste.recusa(format('update public.internacoes set desfecho = ''obito'' where id = %L', :'i1'), '{23514}', 'tipo sem data');
select teste.recusa(format('update public.internacoes set alta = %L, desfecho = ''outro'' where id = %L', :'hoje', :'i1'), '{23514}', 'tipo desconhecido');
-- Site anterior: só a data. O tipo é completado depois, uma vez.
update public.internacoes set alta = :'hoje'::date - 5 where id = :'i1';
select teste.igual((select desfecho from public.resumo_pacientes where id = :'pid'), null::text, 'saída sem tipo');
update public.internacoes set desfecho = 'transferencia' where id = :'i1';
select teste.recusa(format('update public.internacoes set desfecho = ''obito'' where id = %L', :'i1'), '{23514}', 'trocar o tipo direto');
select teste.recusa(format('update public.internacoes set desfecho = null where id = %L', :'i1'), '{23514}', 'apagar o tipo direto');
update public.internacoes set alta = null where id = :'i1';
select teste.igual((select desfecho from public.internacoes where id = :'i1'), null::text, 'desfazer limpa o tipo');
select teste.igual((select desfecho_anterior from public.altas_desfeitas where internacao_id = :'i1'), 'transferencia', 'histórico guarda o tipo');
-- Óbito: sem reinternação até desfazer.
update public.internacoes set alta = :'hoje'::date - 5, desfecho = 'obito' where id = :'i1';
select teste.igual((select desfecho from public.resumo_pacientes where id = :'pid'), 'obito', 'resumo mostra o tipo');
select teste.recusa(format('insert into public.internacoes (paciente_id, entrada) values (%L, %L)', :'pid', :'hoje'), '{23514}', 'internar depois do óbito');
update public.internacoes set alta = null where id = :'i1';
update public.internacoes set alta = :'hoje'::date - 5 where id = :'i1';
insert into public.internacoes (paciente_id, entrada) values (:'pid', :'hoje');
select teste.recusa(format('update public.internacoes set desfecho = ''obito'' where id = %L', :'i1'), '{23514}', 'óbito antes de outra internação');
update public.internacoes set desfecho = 'alta_enfermaria' where id = :'i1';
set request.jwt.claim.sub = '00000000-0000-0000-0000-00000000000b';
update public.internacoes set alta = :'hoje' where paciente_id = :'pid';
reset role;
select teste.igual((select count(*)::int from public.internacoes where paciente_id = :'pid' and alta is null), 1, 'pendente não registra desfecho');
select 'ok: desfechos' as resultado;
