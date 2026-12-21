-- Fase 1, passo 1: fecha brechas no registro das avaliações.
--
-- 1. A data de registro (criado_em) passa a ser sempre a do servidor. Antes, quem chamasse a API direto
--    podia enviar criado_em no futuro e, com isso, gravar avaliação com data futura.
-- 2. Permissões que o app não usa saem dos papéis da API (truncate não passa pelo RLS).
-- O site publicado antes desta migration continua funcionando.

revoke all on public.profissionais, public.pacientes, public.avaliacoes from anon;
revoke truncate, references, trigger on public.profissionais, public.pacientes, public.avaliacoes from authenticated;

revoke insert on public.avaliacoes from authenticated;
grant insert (
  id, escala_id, escala_versao, paciente_id, respostas, pontuacao_total,
  pontuacao_maxima, faixa_texto, observacoes, avaliado_em
) on public.avaliacoes to authenticated;

revoke insert on public.pacientes from authenticated;
grant insert (id, prontuario, iniciais, leito, data_internacao) on public.pacientes to authenticated;
