-- Passagem de plantão: a ficha atual é a do dia mais recente, e não a última salva.
-- Antes, completar a ficha de ontem depois de salvar a de hoje escondia a de hoje.
-- Só troca a ordem dentro da view; colunas, permissões e dados não mudam. No mesmo dia, vale a última salva.
-- `anterior_id` continua apontando para a última salva, que o app lê em `fichas_plantao`.
-- O app funciona sem esta migration: a página da ficha já escolhe certo; só a lista do plantão espera por ela.

create or replace view public.plantao_atual with (security_invoker = true) as
select i.paciente_id, i.id as internacao_id, p.prontuario, p.iniciais, i.leito, i.entrada,
  f.id as ficha_id, f.dia, f.turno, f.dados, f.criado_em, u.nome as autor,
  coalesce((
    select jsonb_object_agg(s.escala_id, jsonb_build_object('valor', s.valor, 'faixa', s.faixa, 'em', s.em, 'maximo', s.maximo))
    from (
      select a.escala_id,
        (array_agg(a.pontuacao_total order by a.avaliado_em desc))[1] as valor,
        (array_agg(a.faixa_texto order by a.avaliado_em desc))[1] as faixa,
        max(a.avaliado_em) as em, max(a.pontuacao_total) as maximo
      from public.avaliacoes a
      where a.internacao_id = i.id and not exists (select 1 from public.anulacoes n where n.avaliacao_id = a.id)
      group by a.escala_id
    ) s
  ), '{}') as escalas
from public.internacoes i
join public.pacientes p on p.id = i.paciente_id
left join lateral (
  select * from public.fichas_plantao x where x.internacao_id = i.id order by x.dia desc, x.criado_em desc limit 1
) f on true
left join public.profissionais u on u.id = f.autor_id
where i.alta is null;
