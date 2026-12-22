-- Faixas de referência da unidade e registro da exportação de um paciente.
-- Só acrescenta; o site anterior continua funcionando.

-- A. Faixas de referência ----------------------------------------------------------------------
-- Só inserção: cada mudança é uma linha nova, e vale a mais recente. Assim o histórico de quem mudou, quando e
-- com que fonte nunca se perde. Sem linha, valem as faixas do app (src/formularios/alertas.ts).

create table public.faixas_referencia (
  id            uuid primary key default gen_random_uuid(),
  ordem         bigint      generated always as identity,
  variavel      text        not null check (variavel ~ '^[a-z][a-z0-9]{0,19}$'),
  grupo         text        not null check (grupo in ('todos', 'mulher', 'homem', 'gestante')),
  idade_de      integer     check (idade_de between 18 and 120),
  critico_ate   double precision,
  de            double precision,
  ate           double precision,
  critico_desde double precision,
  removida      boolean     not null default false,
  fonte         text        not null constraint faixas_fonte_preenchida check (length(btrim(fonte)) between 5 and 300),
  definida_por  uuid        not null default auth.uid() references public.profissionais (id),
  definida_em   timestamptz not null default now(),

  constraint faixas_com_limite check (removida or de is not null or ate is not null),
  -- Crítico baixo < mínimo < máximo < crítico alto. NaN fica de fora porque é maior que tudo.
  constraint faixas_em_ordem check (
    coalesce(critico_ate < least(de, ate, critico_desde), true)
    and coalesce(de < least(ate, critico_desde), true)
    and coalesce(ate < critico_desde, true)
    and greatest(critico_ate, de, ate, critico_desde, 0) < 1000000
    and least(critico_ate, de, ate, critico_desde, 0) > -1000000
  )
);
comment on table public.faixas_referencia is 'Faixas de referência definidas pela coordenação. Só inserção: vale a linha mais recente de cada variável, grupo e idade.';
create index faixas_chave_idx on public.faixas_referencia (variavel, grupo, idade_de, ordem desc);
create index faixas_autor_idx on public.faixas_referencia (definida_por);
alter table public.faixas_referencia enable row level security;
revoke all on public.faixas_referencia from anon, authenticated;
grant select on public.faixas_referencia to authenticated;
grant insert (variavel, grupo, idade_de, critico_ate, de, ate, critico_desde, removida, fonte) on public.faixas_referencia to authenticated;
create policy "profissional ativo lê faixas" on public.faixas_referencia for select to authenticated
  using ((select privado.profissional_ativo()));
create policy "coordenação define faixas em seu nome" on public.faixas_referencia for insert to authenticated
  with check ((select privado.coordenador_ativo()) and definida_por = (select auth.uid()));

create view public.faixas_atuais with (security_invoker = true) as
select f.variavel, f.grupo, f.idade_de, f.critico_ate, f.de, f.ate, f.critico_desde, f.fonte, f.definida_em, p.nome as definida_por
from (
  select distinct on (x.variavel, x.grupo, x.idade_de) x.*
  from public.faixas_referencia x
  order by x.variavel, x.grupo, x.idade_de, x.ordem desc
) f
join public.profissionais p on p.id = f.definida_por
where not f.removida;
revoke all on public.faixas_atuais from anon, authenticated;
grant select on public.faixas_atuais to authenticated;

-- B. Exportação de um paciente (FHIR) ----------------------------------------------------------
-- O arquivo é montado no app com o que a pessoa já pode ler. Aqui fica quem exportou, quando e para quê.

create table public.exportacoes_paciente (
  id            uuid primary key default gen_random_uuid(),
  internacao_id uuid        not null references public.internacoes (id),
  finalidade    text        not null constraint exportacoes_paciente_finalidade check (length(btrim(finalidade)) between 10 and 500),
  feita_por     uuid        not null default auth.uid() references public.profissionais (id),
  feita_em      timestamptz not null default now()
);
comment on table public.exportacoes_paciente is 'Registro de cada exportação FHIR de um paciente. Só inserção.';
create index exportacoes_paciente_internacao_idx on public.exportacoes_paciente (internacao_id);
create index exportacoes_paciente_autor_idx on public.exportacoes_paciente (feita_por);
alter table public.exportacoes_paciente enable row level security;
revoke all on public.exportacoes_paciente from anon, authenticated;
grant select on public.exportacoes_paciente to authenticated;
grant insert (internacao_id, finalidade) on public.exportacoes_paciente to authenticated;
create policy "coordenação lê exportações de paciente" on public.exportacoes_paciente for select to authenticated
  using ((select privado.coordenador_ativo()));
create policy "coordenação registra exportação em seu nome" on public.exportacoes_paciente for insert to authenticated
  with check ((select privado.coordenador_ativo()) and feita_por = (select auth.uid()));
