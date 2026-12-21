-- Avaliações de escalas (Perme, IMS, MRC-SS, preensão palmar, FSS-ICU, CPAx, RASS, CAM-ICU e as próximas).
-- Aplicada no projeto Supabase lourenco-jorge em 21/12/2026 (versão 20261221222051).

create table if not exists public.avaliacoes (
  id               uuid primary key default gen_random_uuid(),
  escala_id        text        not null,              -- ex.: 'perme' (id da definição no app)
  escala_versao    text        not null,              -- versão da definição usada no cálculo
  paciente_ref     text        not null,              -- identificador hospitalar (prontuário), sem nome
  respostas        jsonb       not null,              -- { "<id do item>": pontos ou valor medido }
  pontuacao_total  numeric(7,1) not null,             -- escore, ou medida (ex.: kg) quando a escala é uma medida
  pontuacao_maxima integer,                           -- nulo quando a escala não tem teto (ex.: preensão em kg)
  observacoes      text,
  avaliador_id     uuid        not null default auth.uid() references auth.users (id),
  avaliado_em      timestamptz not null default now(),
  criado_em        timestamptz not null default now(),

  constraint avaliacoes_respostas_objeto check (jsonb_typeof(respostas) = 'object'),
  -- O escore pode ser negativo (ex.: RASS vai de -5 a +4); o teto, quando existe, é respeitado.
  constraint avaliacoes_pontuacao_valida check (
    pontuacao_maxima is null or pontuacao_total <= pontuacao_maxima
  ),
  constraint avaliacoes_paciente_ref_preenchido check (length(btrim(paciente_ref)) > 0)
);

comment on table public.avaliacoes is 'Uma aplicação de uma escala a um paciente.';
comment on column public.avaliacoes.paciente_ref is 'Identificador do paciente no hospital (ex.: prontuário). Não guardar nome.';

create index if not exists avaliacoes_paciente_idx on public.avaliacoes (paciente_ref, avaliado_em desc);
create index if not exists avaliacoes_escala_idx on public.avaliacoes (escala_id, avaliado_em desc);

-- Segurança: só usuários autenticados; cada avaliador vê e cria apenas as próprias avaliações.
-- Quando a regra de acesso da equipe estiver definida (ex.: toda a fisioterapia da UTI),
-- trocar a política de leitura.
alter table public.avaliacoes enable row level security;

create policy "avaliador insere as próprias avaliações"
  on public.avaliacoes for insert to authenticated
  with check (avaliador_id = (select auth.uid()));

create policy "avaliador lê as próprias avaliações"
  on public.avaliacoes for select to authenticated
  using (avaliador_id = (select auth.uid()));

-- Sem políticas de update/delete: avaliação registrada não é editada nem apagada pelo app.
