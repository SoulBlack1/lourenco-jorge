-- Painel da unidade mais rápido, com o mesmo resultado. O site anterior continua funcionando.
-- Só muda `na_alta`: antes, todas as avaliações eram relidas para cada alta e cada escala (14 s com 50 mil avaliações).
-- Agora é uma junção só. `create or replace` mantém as permissões.

create or replace function public.painel_unidade(p_escalas text[], p_semanas integer default 12)
returns jsonb language sql stable security invoker set search_path = ''
as $$
  with parametros as (
    select privado.dia_local(now()) as hoje, date_trunc('week', privado.dia_local(now())::timestamp)::date - 7 * (least(greatest(p_semanas, 1), 52) - 1) as inicio
  ),
  validas as (
    select a.* from public.avaliacoes a
    where not exists (select 1 from public.anulacoes n where n.avaliacao_id = a.id)
  ),
  -- Uma medida por internação e semana (a última), para quem é avaliado todo dia não pesar mais.
  por_semana as (
    select distinct on (v.escala_id, v.internacao_id, date_trunc('week', privado.dia_local(v.avaliado_em)::timestamp))
      v.escala_id, date_trunc('week', privado.dia_local(v.avaliado_em)::timestamp)::date as semana, v.pontuacao_total
    from validas v, parametros q
    where v.escala_id = any (p_escalas) and privado.dia_local(v.avaliado_em) >= q.inicio
    order by v.escala_id, v.internacao_id, date_trunc('week', privado.dia_local(v.avaliado_em)::timestamp), v.avaliado_em desc
  ),
  altas as (
    select i.id from public.internacoes i, parametros q where i.alta >= q.inicio
  ),
  na_alta as (
    select e.escala_id, x.id,
      (array_agg(v.pontuacao_total order by v.avaliado_em))[1] as primeira,
      (array_agg(v.pontuacao_total order by v.avaliado_em desc))[1] as ultima
    from altas x cross join unnest(p_escalas) as e (escala_id)
    left join validas v on v.internacao_id = x.id and v.escala_id = e.escala_id
    group by e.escala_id, x.id
  )
  select jsonb_build_object(
    'inicio', (select inicio from parametros),
    'internados', (select count(*) from public.internacoes where alta is null),
    'avaliados_hoje', (
      select count(distinct v.paciente_id) from validas v join public.internacoes i on i.id = v.internacao_id, parametros q
      where i.alta is null and privado.dia_local(v.avaliado_em) = q.hoje
    ),
    'com_atraso', (select count(distinct paciente_id) from public.reavaliacoes where vence_em < now()),
    'altas', (select count(*) from altas),
    'semanas', coalesce((
      select jsonb_agg(jsonb_build_object('escala', s.escala_id, 'semana', s.semana, 'media', s.media, 'n', s.n) order by s.escala_id, s.semana)
      from (select escala_id, semana, round(avg(pontuacao_total), 1) as media, count(*) as n from por_semana group by 1, 2) s
    ), '[]'),
    'na_alta', coalesce((
      select jsonb_agg(jsonb_build_object('escala', s.escala_id, 'n', s.n, 'mediana_primeira', s.p, 'mediana_ultima', s.u) order by s.escala_id)
      from (
        select escala_id, count(ultima) as n,
          percentile_cont(0.5) within group (order by primeira) as p, percentile_cont(0.5) within group (order by ultima) as u
        from na_alta group by 1
      ) s
    ), '[]')
  );
$$;
