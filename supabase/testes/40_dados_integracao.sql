-- Um paciente com 2.500 avaliações, para passar do corte de 1.000 linhas da API. Roda depois de 20_fase1.sql.
insert into public.pacientes (id, prontuario, data_internacao, criado_por)
  values ('00000000-0000-0000-0002-000000000001', 'CHEIO-1', privado.dia_local(now()) - 200, '00000000-0000-0000-0000-0000000000c1');
insert into public.avaliacoes (escala_id, escala_versao, paciente_id, respostas, pontuacao_total, avaliado_em, avaliador_id)
  select 'rass', '1', '00000000-0000-0000-0002-000000000001', '{"nivel":0}', 0, now() - make_interval(hours => k), '00000000-0000-0000-0000-0000000000c1'
  from generate_series(1, 2500) k;
