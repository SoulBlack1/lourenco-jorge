-- Login dos profissionais, cadastro de pacientes e avaliações ligadas ao paciente.
-- Roda depois de 20261221222051_avaliacoes.sql. Aplicada no projeto Supabase lourenco-jorge em 21/12/2026.
--
-- Regras de acesso:
--   * Só entra quem tem usuário no Supabase Auth (a coordenação cria; o app não tem cadastro aberto).
--   * Cada usuário novo ganha uma linha em `profissionais` com ativo = false.
--     A coordenação libera o acesso marcando ativo = true (painel do Supabase ou SQL).
--   * Profissional ativo vê e cadastra todos os pacientes e avaliações da equipe, para acompanhar a evolução.
--   * Avaliação gravada não é editada nem apagada pelo app; paciente não é apagado pelo app.

-- 1. Profissionais ------------------------------------------------------------------

create table if not exists public.profissionais (
  id                    uuid primary key references auth.users (id) on delete cascade,
  nome                  text        not null,
  email                 text        not null,
  registro_profissional text,                                  -- ex.: CREFITO
  papel                 text        not null default 'fisioterapeuta'
                                    check (papel in ('fisioterapeuta', 'coordenador')),
  ativo                 boolean     not null default false,
  criado_em             timestamptz not null default now()
);

comment on table public.profissionais is 'Profissionais com acesso ao app. ativo = false até a coordenação liberar.';

-- Verdadeiro quando quem chama tem cadastro de profissional ativo.
-- security definer para poder ser usada nas políticas sem recursão de RLS.
create or replace function public.profissional_ativo()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.profissionais p
    where p.id = (select auth.uid()) and p.ativo
  );
$$;

revoke all on function public.profissional_ativo() from public, anon;
grant execute on function public.profissional_ativo() to authenticated;

-- Cria o cadastro (inativo) quando um usuário é criado no Supabase Auth.
-- O nome vem de raw_user_meta_data.nome, se a coordenação preencher ao convidar; senão, do e-mail.
create or replace function public.criar_cadastro_profissional()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profissionais (id, nome, email)
  values (
    new.id,
    coalesce(nullif(btrim(new.raw_user_meta_data ->> 'nome'), ''), split_part(coalesce(new.email, ''), '@', 1), 'Profissional'),
    coalesce(new.email, '')
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

revoke all on function public.criar_cadastro_profissional() from public, anon, authenticated;

drop trigger if exists ao_criar_usuario_cria_profissional on auth.users;
create trigger ao_criar_usuario_cria_profissional
  after insert on auth.users
  for each row execute function public.criar_cadastro_profissional();

alter table public.profissionais enable row level security;

-- Cada um lê o próprio cadastro (para saber se já foi liberado); profissional ativo lê os nomes da equipe.
create policy "profissional lê o próprio cadastro ou a equipe"
  on public.profissionais for select to authenticated
  using (id = (select auth.uid()) or (select public.profissional_ativo()));

-- Sem insert/update/delete pelo app: a coordenação gerencia pelo painel do Supabase.
revoke insert, update, delete on public.profissionais from anon, authenticated;

-- 2. Pacientes -----------------------------------------------------------------------

create table if not exists public.pacientes (
  id              uuid primary key default gen_random_uuid(),
  prontuario      text        not null,
  iniciais        text,
  leito           text,
  data_internacao date,
  data_alta       date,
  criado_por      uuid        not null default auth.uid() references public.profissionais (id),
  criado_em       timestamptz not null default now(),

  constraint pacientes_prontuario_preenchido check (length(btrim(prontuario)) between 1 and 40),
  constraint pacientes_iniciais_curtas check (iniciais is null or iniciais ~ '^[[:alpha:]]{1,4}$'),
  constraint pacientes_alta_depois_internacao check (
    data_alta is null or data_internacao is null or data_alta >= data_internacao
  )
);

comment on table public.pacientes is 'Paciente identificado pelo prontuário. Não guardar nome.';
comment on column public.pacientes.iniciais is 'Até 4 letras, opcional, para conferência à beira do leito.';

create unique index if not exists pacientes_prontuario_unico on public.pacientes (lower(btrim(prontuario)));

alter table public.pacientes enable row level security;

create policy "profissional ativo lê pacientes"
  on public.pacientes for select to authenticated
  using ((select public.profissional_ativo()));

create policy "profissional ativo cadastra pacientes"
  on public.pacientes for insert to authenticated
  with check ((select public.profissional_ativo()) and criado_por = (select auth.uid()));

create policy "profissional ativo atualiza leito, internação e alta"
  on public.pacientes for update to authenticated
  using ((select public.profissional_ativo()))
  with check ((select public.profissional_ativo()));

-- Só estes campos podem mudar depois do cadastro (prontuário e autoria ficam como foram gravados).
revoke update on public.pacientes from anon, authenticated;
grant update (iniciais, leito, data_internacao, data_alta) on public.pacientes to authenticated;
revoke delete on public.pacientes from anon, authenticated;

-- 3. Avaliações ligadas ao paciente --------------------------------------------------
-- A tabela `avaliacoes` ainda não tem dados (o banco não existe), então a troca de
-- `paciente_ref` (texto) por `paciente_id` (chave do paciente) é feita direto.

alter table public.avaliacoes
  add column if not exists paciente_id uuid not null references public.pacientes (id) on delete restrict,
  add column if not exists faixa_texto text;

comment on column public.avaliacoes.faixa_texto is 'Faixa de interpretação no momento do registro (histórico fiel mesmo se a definição mudar).';

drop index if exists public.avaliacoes_paciente_idx;
alter table public.avaliacoes drop column if exists paciente_ref;
create index if not exists avaliacoes_paciente_idx on public.avaliacoes (paciente_id, avaliado_em);

-- O avaliador também aponta para `profissionais`, para o app mostrar o nome no histórico.
alter table public.avaliacoes
  add constraint avaliacoes_avaliador_profissional
  foreign key (avaliador_id) references public.profissionais (id);

-- Avaliação pode ser lançada depois do atendimento, mas não com data no futuro.
alter table public.avaliacoes
  add constraint avaliacoes_data_nao_futura check (avaliado_em <= criado_em + interval '5 minutes');

drop policy if exists "avaliador insere as próprias avaliações" on public.avaliacoes;
drop policy if exists "avaliador lê as próprias avaliações" on public.avaliacoes;

create policy "profissional ativo registra avaliações em seu nome"
  on public.avaliacoes for insert to authenticated
  with check ((select public.profissional_ativo()) and avaliador_id = (select auth.uid()));

create policy "profissional ativo lê as avaliações da equipe"
  on public.avaliacoes for select to authenticated
  using ((select public.profissional_ativo()));

revoke update, delete on public.avaliacoes from anon, authenticated;
