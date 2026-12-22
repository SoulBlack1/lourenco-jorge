-- As 10 sugestões, parte do banco. Só acrescenta; o site da fase 1 continua funcionando com ela.
--   A. verificação em duas etapas      B. conferência dos textos     C. tempo de preenchimento
--   D. pacotes de avaliação            E. reavaliação pendente       F. painel da unidade
--   G. exportação para pesquisa

-- A. Verificação em duas etapas ------------------------------------------------------------
-- Quem cadastrou o segundo fator só acessa dados com a sessão confirmada por ele (aal2).
-- As ações da coordenação exigem o segundo fator sempre.

create or replace function privado.profissional_ativo()
returns boolean language sql stable security definer set search_path = ''
as $$
  select exists (
    select 1 from public.profissionais p where p.id = (select auth.uid()) and p.ativo
  ) and (
    coalesce((select auth.jwt()) ->> 'aal', 'aal1') = 'aal2'
    or not exists (select 1 from auth.mfa_factors f where f.user_id = (select auth.uid()) and f.status = 'verified')
  );
$$;

create or replace function privado.coordenador_ativo()
returns boolean language sql stable security definer set search_path = ''
as $$
  select coalesce((select auth.jwt()) ->> 'aal', 'aal1') = 'aal2' and exists (
    select 1 from public.profissionais p
    where p.id = (select auth.uid()) and p.ativo and p.papel = 'coordenador'
  );
$$;

-- B. Conferência dos textos com a ficha oficial ------------------------------------------------
-- Cada conferência é uma linha nova; vale a mais recente do item naquela versão da escala.

create table public.conferencias_texto (
  id            uuid primary key default gen_random_uuid(),
  escala_id     text        not null check (length(escala_id) between 1 and 60),
  escala_versao text        not null check (length(escala_versao) between 1 and 20),
  item_id       text        not null check (length(item_id) between 1 and 80),
  situacao      text        not null check (situacao in ('confere', 'diverge')),
  fonte         text        not null constraint conferencias_fonte_preenchida check (length(btrim(fonte)) between 5 and 300),
  observacao    text        check (length(observacao) <= 1000),
  conferido_por uuid        not null default auth.uid() references public.profissionais (id),
  conferido_em  timestamptz not null default now(),
  constraint conferencias_divergencia_explicada check (situacao = 'confere' or length(btrim(coalesce(observacao, ''))) >= 5)
);
comment on table public.conferencias_texto is 'Quem conferiu o texto de cada item com a ficha oficial, quando e em que fonte. Só inserção.';
create index conferencias_item_idx on public.conferencias_texto (escala_id, escala_versao, item_id, conferido_em desc);
create index conferencias_autor_idx on public.conferencias_texto (conferido_por);
alter table public.conferencias_texto enable row level security;
revoke all on public.conferencias_texto from anon, authenticated;
grant select on public.conferencias_texto to authenticated;
grant insert (escala_id, escala_versao, item_id, situacao, fonte, observacao) on public.conferencias_texto to authenticated;
create policy "profissional ativo lê conferências" on public.conferencias_texto for select to authenticated
  using ((select privado.profissional_ativo()));
create policy "coordenação confere em seu nome" on public.conferencias_texto for insert to authenticated
  with check ((select privado.coordenador_ativo()) and conferido_por = (select auth.uid()));

create view public.conferencias_atuais with (security_invoker = true) as
select distinct on (c.escala_id, c.escala_versao, c.item_id)
  c.escala_id, c.escala_versao, c.item_id, c.situacao, c.fonte, c.observacao, c.conferido_em, p.nome as conferido_por
from public.conferencias_texto c join public.profissionais p on p.id = c.conferido_por
order by c.escala_id, c.escala_versao, c.item_id, c.conferido_em desc;
revoke all on public.conferencias_atuais from anon, authenticated;
grant select on public.conferencias_atuais to authenticated;

-- C. Tempo de preenchimento (piloto) -------------------------------------------------------------

alter table public.avaliacoes add column duracao_segundos integer
  constraint avaliacoes_duracao_valida check (duracao_segundos between 0 and 14400);
comment on column public.avaliacoes.duracao_segundos is 'Da primeira resposta ao salvar. Nulo quando não dá para medir (rascunho recuperado, formulário parado).';
grant insert (duracao_segundos) on public.avaliacoes to authenticated;

create view public.tempo_por_escala with (security_invoker = true) as
select a.escala_id, count(*)::int as medidas,
  round(percentile_cont(0.5) within group (order by a.duracao_segundos))::int as mediana,
  round(percentile_cont(0.9) within group (order by a.duracao_segundos))::int as p90
from public.avaliacoes a
where a.duracao_segundos is not null and not exists (select 1 from public.anulacoes n where n.avaliacao_id = a.id)
group by a.escala_id;
revoke all on public.tempo_por_escala from anon, authenticated;
grant select on public.tempo_por_escala to authenticated;

-- D. Pacotes de avaliação --------------------------------------------------------------------------

create table public.pacotes (
  id         uuid primary key default gen_random_uuid(),
  nome       text        not null constraint pacotes_nome_preenchido check (length(btrim(nome)) between 2 and 60),
  escalas    text[]      not null constraint pacotes_com_escalas check (cardinality(escalas) between 1 and 12),
  ativo      boolean     not null default true,
  criado_por uuid        not null default auth.uid() references public.profissionais (id),
  criado_em  timestamptz not null default now()
);
comment on table public.pacotes is 'Sequências de escalas definidas pela coordenação (ex.: admissão, pré-alta).';
create unique index pacotes_nome_unico on public.pacotes (lower(btrim(nome))) where ativo;
create index pacotes_criado_por_idx on public.pacotes (criado_por);
alter table public.pacotes enable row level security;
revoke all on public.pacotes from anon, authenticated;
grant select on public.pacotes to authenticated;
grant insert (nome, escalas) on public.pacotes to authenticated;
grant update (nome, escalas, ativo) on public.pacotes to authenticated;
create policy "profissional ativo lê pacotes" on public.pacotes for select to authenticated
  using ((select privado.profissional_ativo()));
create policy "coordenação cria pacotes" on public.pacotes for insert to authenticated
  with check ((select privado.coordenador_ativo()) and criado_por = (select auth.uid()));
create policy "coordenação muda pacotes" on public.pacotes for update to authenticated
  using ((select privado.coordenador_ativo())) with check ((select privado.coordenador_ativo()));

-- E. Reavaliação pendente ---------------------------------------------------------------------------
-- Sem intervalo definido, a escala nunca aparece como atrasada.

create table public.intervalos_reavaliacao (
  escala_id    text primary key check (length(escala_id) between 1 and 60),
  horas        integer     not null constraint intervalos_horas_validas check (horas between 1 and 2160),
  definido_por uuid        not null default auth.uid() references public.profissionais (id),
  definido_em  timestamptz not null default now()
);
comment on table public.intervalos_reavaliacao is 'De quantas em quantas horas reavaliar cada escala, definido pela coordenação.';
create index intervalos_autor_idx on public.intervalos_reavaliacao (definido_por);
alter table public.intervalos_reavaliacao enable row level security;
revoke all on public.intervalos_reavaliacao from anon, authenticated;
grant select, delete on public.intervalos_reavaliacao to authenticated;
grant insert (escala_id, horas) on public.intervalos_reavaliacao to authenticated;
create policy "profissional ativo lê intervalos" on public.intervalos_reavaliacao for select to authenticated
  using ((select privado.profissional_ativo()));
create policy "coordenação define intervalos" on public.intervalos_reavaliacao for insert to authenticated
  with check ((select privado.coordenador_ativo()) and definido_por = (select auth.uid()));
create policy "coordenação remove intervalos" on public.intervalos_reavaliacao for delete to authenticated
  using ((select privado.coordenador_ativo()));

-- Definir de novo troca o valor e o autor numa operação só.
create function public.definir_intervalo(p_escala text, p_horas integer)
returns void language plpgsql security invoker set search_path = ''
as $$
begin
  if not privado.coordenador_ativo() then
    raise exception 'Só a coordenação define intervalos.' using errcode = 'insufficient_privilege';
  end if;
  delete from public.intervalos_reavaliacao where escala_id = p_escala;
  if p_horas is not null then
    insert into public.intervalos_reavaliacao (escala_id, horas) values (p_escala, p_horas);
  end if;
end;
$$;
revoke all on function public.definir_intervalo(text, integer) from public, anon;
grant execute on function public.definir_intervalo(text, integer) to authenticated;

-- Última avaliação válida de cada escala na internação aberta, com o prazo.
create view public.reavaliacoes with (security_invoker = true) as
select i.paciente_id, a.escala_id, max(a.avaliado_em) as ultima, v.horas,
  max(a.avaliado_em) + make_interval(hours => v.horas) as vence_em
from public.internacoes i
join public.avaliacoes a on a.internacao_id = i.id
join public.intervalos_reavaliacao v on v.escala_id = a.escala_id
where i.alta is null and not exists (select 1 from public.anulacoes n where n.avaliacao_id = a.id)
group by i.paciente_id, a.escala_id, v.horas;
revoke all on public.reavaliacoes from anon, authenticated;
grant select on public.reavaliacoes to authenticated;

create or replace view public.resumo_pacientes with (security_invoker = true) as
select
  p.id, p.prontuario, p.iniciais, p.criado_em,
  i.id as internacao_id, i.leito, i.entrada as data_internacao, i.alta as data_alta,
  a.ultima_avaliacao, a.escalas, a.avaliacoes,
  translate(
    lower(concat_ws(chr(10), p.prontuario, i.leito, p.iniciais)),
    'áàâãäéèêëíìîïóòôõöúùûüçñ', 'aaaaaeeeeiiiiooooouuuucn'
  ) as busca,
  (select count(*)::int from public.reavaliacoes r where r.paciente_id = p.id and r.vence_em < now()) as atrasadas
from public.pacientes p
left join lateral (
  select x.id, x.leito, x.entrada, x.alta from public.internacoes x
  where x.paciente_id = p.id order by x.entrada desc nulls last, x.criado_em desc limit 1
) i on true
cross join lateral (
  select max(v.avaliado_em) as ultima_avaliacao, count(distinct v.escala_id)::int as escalas, count(*)::int as avaliacoes
  from public.avaliacoes v
  where v.paciente_id = p.id and not exists (select 1 from public.anulacoes n where n.avaliacao_id = v.id)
) a;

-- F. Painel da unidade ---------------------------------------------------------------------------------
-- Uma resposta só, já somada, sem identificar paciente. security invoker: vale o RLS de quem chama.

create function public.painel_unidade(p_escalas text[], p_semanas integer default 12)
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
      (select v.pontuacao_total from validas v where v.internacao_id = x.id and v.escala_id = e.escala_id order by v.avaliado_em limit 1) as primeira,
      (select v.pontuacao_total from validas v where v.internacao_id = x.id and v.escala_id = e.escala_id order by v.avaliado_em desc limit 1) as ultima
    from altas x cross join unnest(p_escalas) as e (escala_id)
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
revoke all on function public.painel_unidade(text[], integer) from public, anon;
grant execute on function public.painel_unidade(text[], integer) to authenticated;

-- G. Exportação para pesquisa -----------------------------------------------------------------------------
-- Código aleatório por paciente. A ligação código-prontuário fica no schema privado, fora da API.

create table privado.codigos_pesquisa (
  paciente_id uuid primary key references public.pacientes (id) on delete restrict,
  codigo      text not null unique default 'P' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 10))
);
alter table privado.codigos_pesquisa enable row level security;
revoke all on privado.codigos_pesquisa from public, anon, authenticated;

create table public.exportacoes_pesquisa (
  id         uuid primary key default gen_random_uuid(),
  protocolo  text        not null constraint exportacoes_protocolo_preenchido check (length(btrim(protocolo)) between 5 and 60),
  finalidade text        not null constraint exportacoes_finalidade_preenchida check (length(btrim(finalidade)) between 10 and 500),
  linhas     integer     not null,
  feita_por  uuid        not null references public.profissionais (id),
  feita_em   timestamptz not null default now()
);
comment on table public.exportacoes_pesquisa is 'Registro automático de cada exportação para pesquisa.';
create index exportacoes_autor_idx on public.exportacoes_pesquisa (feita_por);
alter table public.exportacoes_pesquisa enable row level security;
revoke all on public.exportacoes_pesquisa from anon, authenticated;
grant select on public.exportacoes_pesquisa to authenticated;
create policy "coordenação lê exportações" on public.exportacoes_pesquisa for select to authenticated
  using ((select privado.coordenador_ativo()));

-- Sem prontuário, iniciais, leito, profissional, observações nem datas: só o dia da internação.
create function privado.exportar_pesquisa(p_protocolo text, p_finalidade text)
returns jsonb language plpgsql security definer set search_path = ''
as $$
declare
  resultado jsonb;
begin
  if not privado.coordenador_ativo() then
    raise exception 'Só a coordenação, com a verificação em duas etapas, exporta dados.' using errcode = 'insufficient_privilege';
  end if;
  insert into privado.codigos_pesquisa (paciente_id)
  select distinct a.paciente_id from public.avaliacoes a on conflict (paciente_id) do nothing;

  select coalesce(jsonb_agg(jsonb_build_object(
    'codigo', x.codigo, 'internacao', x.ordem, 'dia', x.dia, 'escala', x.escala_id, 'versao', x.escala_versao,
    'pontuacao', x.pontuacao_total, 'maxima', x.pontuacao_maxima, 'respostas', x.respostas
  ) order by x.codigo, x.ordem, x.avaliado_em, x.escala_id), '[]') into resultado
  from (
    select c.codigo, i.ordem, privado.dia_local(a.avaliado_em) - i.entrada + 1 as dia, a.escala_id, a.escala_versao,
      a.pontuacao_total, a.pontuacao_maxima, a.respostas, a.avaliado_em
    from public.avaliacoes a
    join privado.codigos_pesquisa c on c.paciente_id = a.paciente_id
    join (
      select y.id, y.entrada, row_number() over (partition by y.paciente_id order by y.entrada nulls first, y.criado_em) as ordem
      from public.internacoes y
    ) i on i.id = a.internacao_id
    where not exists (select 1 from public.anulacoes n where n.avaliacao_id = a.id)
  ) x;

  insert into public.exportacoes_pesquisa (protocolo, finalidade, linhas, feita_por)
  values (btrim(p_protocolo), btrim(p_finalidade), jsonb_array_length(resultado), auth.uid());
  return resultado;
end;
$$;
revoke all on function privado.exportar_pesquisa(text, text) from public, anon;
grant execute on function privado.exportar_pesquisa(text, text) to authenticated;

create function public.exportar_pesquisa(p_protocolo text, p_finalidade text)
returns jsonb language sql security invoker set search_path = ''
as $$ select privado.exportar_pesquisa(p_protocolo, p_finalidade) $$;
revoke all on function public.exportar_pesquisa(text, text) from public, anon;
grant execute on function public.exportar_pesquisa(text, text) to authenticated;
