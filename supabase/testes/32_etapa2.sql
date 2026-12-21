-- Depois da etapa 2, o site novo continua cadastrando, dando alta e reinternando.
set role authenticated;
set request.jwt.claim.sub = '00000000-0000-0000-0000-0000000000c1';
select public.criar_paciente('5', 'AB', 'UTI 2', privado.dia_local(now()) - 3) as pid \gset
update public.internacoes set alta = privado.dia_local(now()) where paciente_id = :'pid';
insert into public.internacoes (paciente_id, leito, entrada) values (:'pid', 'UTI 3', privado.dia_local(now()));
insert into public.avaliacoes (escala_id, escala_versao, paciente_id, respostas, pontuacao_total) values ('rass', '1', :'pid', '{}', 0);
do $$ begin
  if (select (leito, avaliacoes)::text from public.resumo_pacientes where prontuario = '5') <> '("UTI 3",1)' then raise exception 'etapa 2 quebrou o fluxo'; end if;
  begin
    perform public.criar_paciente('5', null, null, null);
    raise exception 'prontuário repetido deveria ser recusado';
  exception when unique_violation then null;
  end;
end $$;
reset role;
select 'ok: etapa 2' as resultado;
