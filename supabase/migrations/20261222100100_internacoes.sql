-- Fase 1, passo 2: internações separadas do cadastro do paciente (permite reinternação).
--
-- Etapa 1 de 2. Esta migration só acrescenta: cria `internacoes`, gera uma internação para cada paciente
-- já cadastrado e liga as avaliações existentes a ela. Nenhum conteúdo de avaliação muda.
-- As colunas antigas de `pacientes` (leito, data_internacao, data_alta) continuam e ficam sincronizadas,
-- para quem estiver com a versão anterior do site aberta. A etapa 2 (supabase/pendentes/) remove essas colunas.

create schema if not exists extensions;
create extension if not exists btree_gist with schema extensions;

-- Datas de internação são dias no fuso do hospital.
create or replace function privado.dia_local(instante timestamptz)
returns date language sql stable set search_path = ''
as $$ select (instante at time zone 'America/Sao_Paulo')::date $$;
revoke all on function privado.dia_local(timestamptz) from public, anon;
grant execute on function privado.dia_local(timestamptz) to authenticated;

-- 1. Tabelas --------------------------------------------------------------------------

create table public.internacoes (
  id          uuid primary key default gen_random_uuid(),
  paciente_id uuid        not null references public.pacientes (id) on delete restrict,
  leito       text,
  entrada     date,                                  -- nulo: data não informada no cadastro
  alta        date,                                  -- nulo: internação aberta
  criado_por  uuid        not null default auth.uid() references public.profissionais (id),
  criado_em   timestamptz not null default now(),

  constraint internacoes_alta_depois_entrada check (alta is null or entrada is null or alta >= entrada),
  -- Usada pela chave composta de `avaliacoes`: a internação tem de ser do mesmo paciente.
  constraint internacoes_id_paciente unique (id, paciente_id),
  -- Períodos do mesmo paciente não se sobrepõem. Alta e nova entrada no mesmo dia são aceitas.
  constraint internacoes_sem_sobreposicao exclude using gist (
    paciente_id with =, daterange(entrada, alta, '[)') with &&
  )
);
comment on table public.internacoes is 'Cada período de internação de um paciente. alta nula = internação aberta.';

create unique index internacoes_uma_aberta on public.internacoes (paciente_id) where alta is null;
create index internacoes_paciente_idx on public.internacoes (paciente_id, entrada desc nulls last, criado_em desc);
create index internacoes_criado_por_idx on public.internacoes (criado_por);

create table public.altas_desfeitas (
  id            uuid primary key default gen_random_uuid(),
  internacao_id uuid        not null references public.internacoes (id) on delete restrict,
  alta_anterior date        not null,
  desfeita_por  uuid        references public.profissionais (id),
  desfeita_em   timestamptz not null default now()
);
comment on table public.altas_desfeitas is 'Registro automático de cada alta desfeita: data anterior, quem desfez e quando.';
create index altas_desfeitas_internacao_idx on public.altas_desfeitas (internacao_id);
create index altas_desfeitas_autor_idx on public.altas_desfeitas (desfeita_por);

-- 2. Dados existentes -----------------------------------------------------------------

insert into public.internacoes (paciente_id, leito, entrada, alta, criado_por, criado_em)
select id, leito, data_internacao, data_alta, criado_por, criado_em from public.pacientes;

alter table public.avaliacoes add column internacao_id uuid;
update public.avaliacoes a set internacao_id = i.id
from public.internacoes i where i.paciente_id = a.paciente_id;
alter table public.avaliacoes
  add constraint avaliacoes_internacao_do_paciente
  foreign key (internacao_id, paciente_id) references public.internacoes (id, paciente_id);
create index avaliacoes_internacao_idx on public.avaliacoes (internacao_id, paciente_id);

-- 3. Regras ---------------------------------------------------------------------------

-- Liga a avaliação nova à internação que contém a data do atendimento; recusa data fora de qualquer período.
-- No dia em que houve alta e reinternação, vale a internação mais nova, a não ser que o app informe qual é.
create function privado.vincular_internacao()
returns trigger language plpgsql security definer set search_path = ''
as $$
declare
  dia date := privado.dia_local(new.avaliado_em);
  achada uuid;
begin
  select i.id into achada
  from public.internacoes i
  where i.paciente_id = new.paciente_id
    and (new.internacao_id is null or i.id = new.internacao_id)
    and (i.entrada is null or i.entrada <= dia)
    and (i.alta is null or dia <= i.alta)
  order by i.entrada desc nulls last, i.criado_em desc
  limit 1;
  if achada is null then
    raise exception 'A data da avaliação está fora do período de internação do paciente.' using errcode = 'check_violation';
  end if;
  new.internacao_id := achada;
  return new;
end;
$$;
revoke all on function privado.vincular_internacao() from public, anon, authenticated;
create trigger avaliacao_vincula_internacao before insert on public.avaliacoes
  for each row execute function privado.vincular_internacao();

create function privado.conferir_internacao()
returns trigger language plpgsql security definer set search_path = ''
as $$
declare
  hoje date := privado.dia_local(now());
begin
  if new.entrada > hoje and (tg_op = 'INSERT' or new.entrada is distinct from old.entrada) then
    raise exception 'A data de internação não pode estar no futuro.' using errcode = 'check_violation';
  end if;
  if new.alta > hoje and (tg_op = 'INSERT' or new.alta is distinct from old.alta) then
    raise exception 'A data de alta não pode estar no futuro.' using errcode = 'check_violation';
  end if;
  if tg_op = 'INSERT' then return new; end if;

  if old.alta is not null and new.alta is distinct from old.alta then
    if new.alta is not null then
      raise exception 'Para mudar a data da alta, desfaça a alta e registre de novo.' using errcode = 'check_violation';
    end if;
    if exists (
      select 1 from public.internacoes i
      where i.paciente_id = old.paciente_id and i.id <> old.id
        and (coalesce(i.entrada, '-infinity'::date), i.criado_em) > (coalesce(old.entrada, '-infinity'::date), old.criado_em)
    ) then
      raise exception 'Só a alta da última internação pode ser desfeita.' using errcode = 'check_violation';
    end if;
    insert into public.altas_desfeitas (internacao_id, alta_anterior, desfeita_por) values (old.id, old.alta, auth.uid());
  end if;

  if (new.entrada, new.alta) is distinct from (old.entrada, old.alta) and exists (
    select 1 from public.avaliacoes a
    where a.internacao_id = old.id
      and (privado.dia_local(a.avaliado_em) < new.entrada or privado.dia_local(a.avaliado_em) > new.alta)
  ) then
    raise exception 'Há avaliações desta internação fora do novo período. Confira as datas.' using errcode = 'check_violation';
  end if;
  return new;
end;
$$;
revoke all on function privado.conferir_internacao() from public, anon, authenticated;
create trigger internacao_confere before insert or update on public.internacoes
  for each row execute function privado.conferir_internacao();

-- 4. Sincronização com as colunas antigas (sai na etapa 2) -------------------------------
-- pg_trigger_depth() = 0 impede que um lado dispare o outro em círculo.

create function privado.sincronizar_do_paciente()
returns trigger language plpgsql security definer set search_path = ''
as $$
begin
  if tg_op = 'INSERT' then
    insert into public.internacoes (paciente_id, leito, entrada, alta, criado_por)
    values (new.id, new.leito, new.data_internacao, new.data_alta, new.criado_por);
  else
    update public.internacoes set leito = new.leito, entrada = new.data_internacao, alta = new.data_alta
    where id = (
      select i.id from public.internacoes i where i.paciente_id = new.id
      order by i.entrada desc nulls last, i.criado_em desc limit 1
    );
  end if;
  return null;
end;
$$;
revoke all on function privado.sincronizar_do_paciente() from public, anon, authenticated;
create trigger paciente_cria_internacao after insert on public.pacientes
  for each row when (pg_trigger_depth() = 0) execute function privado.sincronizar_do_paciente();
create trigger paciente_atualiza_internacao after update of leito, data_internacao, data_alta on public.pacientes
  for each row when (pg_trigger_depth() = 0) execute function privado.sincronizar_do_paciente();

create function privado.sincronizar_da_internacao()
returns trigger language plpgsql security definer set search_path = ''
as $$
begin
  update public.pacientes p set leito = i.leito, data_internacao = i.entrada, data_alta = i.alta
  from (
    select * from public.internacoes x where x.paciente_id = new.paciente_id
    order by x.entrada desc nulls last, x.criado_em desc limit 1
  ) i
  where p.id = new.paciente_id;
  return null;
end;
$$;
revoke all on function privado.sincronizar_da_internacao() from public, anon, authenticated;
create trigger internacao_atualiza_paciente after insert or update on public.internacoes
  for each row when (pg_trigger_depth() = 0) execute function privado.sincronizar_da_internacao();

-- Cadastro do paciente com a primeira internação, numa operação só. O app usa esta função;
-- a etapa 2 troca só o corpo dela, sem exigir versão nova do site.
create function public.criar_paciente(p_prontuario text, p_iniciais text, p_leito text, p_entrada date)
returns uuid language sql security invoker set search_path = ''
as $$
  insert into public.pacientes (prontuario, iniciais, leito, data_internacao)
  values (p_prontuario, p_iniciais, p_leito, p_entrada)
  returning id;
$$;
revoke all on function public.criar_paciente(text, text, text, date) from public, anon;
grant execute on function public.criar_paciente(text, text, text, date) to authenticated;

-- 5. Acesso -----------------------------------------------------------------------------

alter table public.internacoes enable row level security;
alter table public.altas_desfeitas enable row level security;
revoke all on public.internacoes, public.altas_desfeitas from anon, authenticated;
grant select on public.internacoes, public.altas_desfeitas to authenticated;
grant insert (paciente_id, leito, entrada) on public.internacoes to authenticated;
grant update (leito, entrada, alta) on public.internacoes to authenticated;
grant insert (internacao_id) on public.avaliacoes to authenticated;

create policy "profissional ativo lê internações"
  on public.internacoes for select to authenticated
  using ((select privado.profissional_ativo()));
create policy "profissional ativo abre internação em seu nome"
  on public.internacoes for insert to authenticated
  with check ((select privado.profissional_ativo()) and criado_por = (select auth.uid()));
create policy "profissional ativo atualiza leito, entrada e alta"
  on public.internacoes for update to authenticated
  using ((select privado.profissional_ativo()))
  with check ((select privado.profissional_ativo()));
create policy "profissional ativo lê altas desfeitas"
  on public.altas_desfeitas for select to authenticated
  using ((select privado.profissional_ativo()));
