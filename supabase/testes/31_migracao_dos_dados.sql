-- Depois da fase 1, tudo o que havia antes continua igual e ligado a uma internação.
do $$ begin
  if exists (select id, escala_id, respostas, pontuacao_total, observacoes, avaliado_em, avaliador_id, criado_em from public.copia_avaliacoes
             except select id, escala_id, respostas, pontuacao_total, observacoes, avaliado_em, avaliador_id, criado_em from public.avaliacoes) then
    raise exception 'conteúdo de avaliação mudou na migração';
  end if;
  if exists (select * from public.copia_pacientes except select * from public.pacientes) then raise exception 'paciente mudou na migração'; end if;
  if exists (select 1 from public.avaliacoes where internacao_id is null) then raise exception 'avaliação sem internação'; end if;
  if (select count(*) from public.internacoes) <> 3 then raise exception 'deveria haver uma internação por paciente'; end if;
  if exists (select 1 from public.pacientes p join public.internacoes i on i.paciente_id = p.id
             where (p.leito, p.data_internacao, p.data_alta) is distinct from (i.leito, i.entrada, i.alta)) then
    raise exception 'internação diferente do cadastro';
  end if;
end $$;

-- Site antigo ainda aberto: cadastra, avalia, dá alta e reabre pelas colunas antigas.
set role authenticated;
set request.jwt.claim.sub = '00000000-0000-0000-0000-0000000000c1';
insert into public.pacientes (prontuario, leito, data_internacao) values ('4', 'C', privado.dia_local(now()) - 2);
insert into public.avaliacoes (escala_id, escala_versao, paciente_id, respostas, pontuacao_total)
  select 'rass', '1', id, '{}', 0 from public.pacientes where prontuario = '4';
update public.pacientes set data_alta = privado.dia_local(now()) where prontuario = '4';
update public.pacientes set data_alta = null, leito = 'D' where prontuario = '4';
do $$ begin
  if (select (i.leito, i.alta, (select count(*) from public.altas_desfeitas d where d.internacao_id = i.id))::text
      from public.internacoes i join public.pacientes p on p.id = i.paciente_id where p.prontuario = '4') <> '(D,,1)' then
    raise exception 'colunas antigas não sincronizaram';
  end if;
end $$;
reset role;
select 'ok: migração dos dados' as resultado;
