-- Avaliações de escalas fisioterapêuticas (Perme e as próximas).
-- Ainda não aplicada em nenhum banco: o projeto Supabase do app não foi criado.

create table if not exists public.avaliacoes (
  id               uuid primary key default gen_random_uuid(),
  escala_id        text        not null,              -- ex.: 'perme' (id da definição no app)
  escala_versao    text        not null,              -- versão da definição usada no cálculo
  paciente_ref     text        not null,              -- identificador hospitalar (prontuário), sem nome
  respostas        jsonb       not null,              -- { "<id do item>": pontos }
  pontuacao_total  integer     not null,
  pontuacao_maxima integer     not null,
  observacoes      text,
  avaliador_id     uuid        not null default auth.uid() references auth.users (id),
  avaliado_em      timestamptz not null default now(),
  criado_em        timestamptz not null default now(),

  constraint avaliacoes_respostas_objeto check (jsonb_typeof(respostas) = 'object'),
  constraint avaliacoes_pontuacao_valida check (
    pontuacao_maxima > 0 and pontuacao_total between 0 and pontuacao_maxima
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
