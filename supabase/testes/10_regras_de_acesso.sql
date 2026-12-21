-- Testes das políticas de acesso. Cada bloco falha (raise exception) se a regra não valer.
\set ON_ERROR_STOP on

-- Usuários: ana (será liberada), bia (continua pendente).
insert into auth.users (id, email, raw_user_meta_data) values
  ('00000000-0000-0000-0000-00000000000a', 'ana@hospital.test', '{"nome": "Ana Fisio"}'),
  ('00000000-0000-0000-0000-00000000000b', 'bia@hospital.test', '{}');

do $$ begin
  if (select count(*) from public.profissionais where not ativo) <> 2 then
    raise exception 'o gatilho deveria criar os 2 cadastros inativos';
  end if;
  if (select nome from public.profissionais where email = 'bia@hospital.test') <> 'bia' then
    raise exception 'sem nome no convite, o nome deveria vir do e-mail';
  end if;
end $$;

-- A coordenação libera a Ana (feito como administrador, fora do app).
update public.profissionais set ativo = true where email = 'ana@hospital.test';

-- Bia (pendente) não vê nem cadastra nada.
set role authenticated;
set request.jwt.claim.sub = '00000000-0000-0000-0000-00000000000b';
do $$ begin
  if (select count(*) from public.profissionais) <> 1 then raise exception 'pendente deveria ver só o próprio cadastro'; end if;
  begin
    insert into public.pacientes (prontuario) values ('X1');
    raise exception 'pendente não deveria cadastrar paciente';
  exception when insufficient_privilege then null;
  end;
end $$;

-- Ana (ativa) cadastra paciente e avaliação.
set request.jwt.claim.sub = '00000000-0000-0000-0000-00000000000a';
insert into public.pacientes (id, prontuario, iniciais, leito, data_internacao)
  values ('00000000-0000-0000-0000-0000000000f1', '12345', 'AS', 'UTI 3', '2026-12-10');

do $$ begin
  begin
    insert into public.pacientes (prontuario) values (' 12345 ');
    raise exception 'prontuário repetido deveria ser recusado';
  exception when unique_violation then null;
  end;
  begin
    insert into public.pacientes (prontuario, iniciais) values ('999', 'Maria');
    raise exception 'iniciais longas (nome) deveriam ser recusadas';
  exception when check_violation then null;
  end;
end $$;

insert into public.avaliacoes (escala_id, escala_versao, paciente_id, respostas, pontuacao_total, pontuacao_maxima, faixa_texto, avaliado_em)
  values ('perme', '1.0.0', '00000000-0000-0000-0000-0000000000f1', '{"item01_alerta": 2}', 20, 32, null, now() - interval '2 hours');

do $$ begin
  begin
    insert into public.avaliacoes (escala_id, escala_versao, paciente_id, respostas, pontuacao_total, pontuacao_maxima, avaliado_em)
      values ('perme', '1.0.0', '00000000-0000-0000-0000-0000000000f1', '{}', 10, 32, now() + interval '1 day');
    raise exception 'avaliação com data no futuro deveria ser recusada';
  exception when check_violation then null;
  end;
  begin
    insert into public.avaliacoes (escala_id, escala_versao, paciente_id, respostas, pontuacao_total, pontuacao_maxima, avaliador_id)
      values ('perme', '1.0.0', '00000000-0000-0000-0000-0000000000f1', '{}', 10, 32, '00000000-0000-0000-0000-00000000000b');
    raise exception 'não deveria registrar avaliação em nome de outro profissional';
  exception when insufficient_privilege then null;
  end;
  begin
    update public.pacientes set prontuario = '777';
    raise exception 'prontuário não deveria ser alterável';
  exception when insufficient_privilege then null;
  end;
  begin
    delete from public.avaliacoes;
    raise exception 'avaliação não deveria ser apagada';
  exception when insufficient_privilege then null;
  end;
end $$;

-- Versão antiga do site: ainda grava a alta em `pacientes`. A data tem de cobrir as avaliações já feitas.
update public.pacientes set data_alta = (now() at time zone 'America/Sao_Paulo')::date, leito = null where prontuario = '12345';

-- A Ana lê a avaliação com o nome do avaliador (o app usa este join).
do $$ begin
  if (select p.nome from public.avaliacoes a join public.profissionais p on p.id = a.avaliador_id limit 1) <> 'Ana Fisio' then
    raise exception 'nome do avaliador deveria aparecer';
  end if;
end $$;

-- Bia, ainda pendente, continua sem ver pacientes e avaliações.
set request.jwt.claim.sub = '00000000-0000-0000-0000-00000000000b';
do $$ begin
  if (select count(*) from public.pacientes) <> 0 then raise exception 'pendente não deveria ver pacientes'; end if;
  if (select count(*) from public.avaliacoes) <> 0 then raise exception 'pendente não deveria ver avaliações'; end if;
end $$;

-- Visitante sem login não vê nada.
reset role;
set role anon;
do $$ begin
  begin
    perform count(*) from public.pacientes;
    if (select count(*) from public.pacientes) <> 0 then raise exception 'anônimo não deveria ver pacientes'; end if;
  exception when insufficient_privilege then null;
  end;
end $$;
reset role;

-- A função usada nas políticas não fica no schema exposto pela API.
do $$ begin
  if to_regprocedure('public.profissional_ativo()') is not null then
    raise exception 'profissional_ativo() não deveria estar no schema public';
  end if;
end $$;

select 'ok: todas as regras de acesso conferem' as resultado;
