-- Dados como o site anterior gravava, antes da fase 1.
insert into auth.users (id, email) values ('00000000-0000-0000-0000-0000000000c1', 'caio@hospital.test');
update public.profissionais set ativo = true;
insert into public.pacientes (id, prontuario, leito, data_internacao, data_alta, criado_por) values
  ('00000000-0000-0000-0000-0000000000f1', '1', 'A', current_date - 20, current_date - 5, '00000000-0000-0000-0000-0000000000c1'),
  ('00000000-0000-0000-0000-0000000000f2', '2', 'B', current_date - 3, null, '00000000-0000-0000-0000-0000000000c1'),
  ('00000000-0000-0000-0000-0000000000f3', '3', null, null, null, '00000000-0000-0000-0000-0000000000c1');
-- A última é inconsistente de propósito (antes da internação): a migração não pode perdê-la nem falhar.
insert into public.avaliacoes (escala_id, escala_versao, paciente_id, respostas, pontuacao_total, observacoes, avaliado_em, avaliador_id) values
  ('rass', '1', '00000000-0000-0000-0000-0000000000f1', '{"nivel":-2}', -2, 'obs', now() - interval '10 days', '00000000-0000-0000-0000-0000000000c1'),
  ('rass', '1', '00000000-0000-0000-0000-0000000000f2', '{"nivel":0}', 0, null, now() - interval '1 day', '00000000-0000-0000-0000-0000000000c1'),
  ('ims', '1', '00000000-0000-0000-0000-0000000000f3', '{"nivel":3}', 3, null, now() - interval '1 day', '00000000-0000-0000-0000-0000000000c1'),
  ('ims', '1', '00000000-0000-0000-0000-0000000000f2', '{"nivel":1}', 1, null, now() - interval '9 days', '00000000-0000-0000-0000-0000000000c1');
create table public.copia_avaliacoes as select * from public.avaliacoes;
create table public.copia_pacientes as select * from public.pacientes;
