-- Fase 1, passo 3: resumo por paciente calculado no banco, para a lista não depender de baixar todas as avaliações.
-- security_invoker: a view respeita o RLS de quem consulta.

create view public.resumo_pacientes with (security_invoker = true) as
select
  p.id, p.prontuario, p.iniciais, p.criado_em,
  i.id as internacao_id, i.leito, i.entrada as data_internacao, i.alta as data_alta,
  a.ultima_avaliacao, a.escalas, a.avaliacoes,
  -- Texto da busca: minúsculas, sem acento, um campo por linha.
  translate(
    lower(concat_ws(chr(10), p.prontuario, i.leito, p.iniciais)),
    'áàâãäéèêëíìîïóòôõöúùûüçñ', 'aaaaaeeeeiiiiooooouuuucn'
  ) as busca
from public.pacientes p
left join lateral (
  select x.id, x.leito, x.entrada, x.alta from public.internacoes x
  where x.paciente_id = p.id order by x.entrada desc nulls last, x.criado_em desc limit 1
) i on true
cross join lateral (
  select max(v.avaliado_em) as ultima_avaliacao, count(distinct v.escala_id)::int as escalas, count(*)::int as avaliacoes
  from public.avaliacoes v where v.paciente_id = p.id
) a;
comment on view public.resumo_pacientes is 'Paciente, última internação e contagem de avaliações.';
revoke all on public.resumo_pacientes from anon, authenticated;
grant select on public.resumo_pacientes to authenticated;
