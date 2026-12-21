-- Fase 1, passo 4: anulação de avaliação lançada errada.
-- A avaliação continua gravada como está; a anulação é uma linha à parte, só de inserção.

create table public.anulacoes (
  avaliacao_id uuid primary key references public.avaliacoes (id) on delete restrict,   -- no máximo uma por avaliação
  motivo       text        not null constraint anulacoes_motivo_preenchido check (length(btrim(motivo)) between 5 and 500),
  autor_id     uuid        not null default auth.uid() references public.profissionais (id),
  criado_em    timestamptz not null default now()
);
comment on table public.anulacoes is 'Avaliações anuladas, com motivo e autor. Não se edita nem apaga pelo app.';
create index anulacoes_autor_idx on public.anulacoes (autor_id);

create function privado.coordenador_ativo()
returns boolean language sql stable security definer set search_path = ''
as $$
  select exists (
    select 1 from public.profissionais p
    where p.id = (select auth.uid()) and p.ativo and p.papel = 'coordenador'
  );
$$;
revoke all on function privado.coordenador_ativo() from public, anon;
grant execute on function privado.coordenador_ativo() to authenticated;

alter table public.anulacoes enable row level security;
revoke all on public.anulacoes from anon, authenticated;
grant select on public.anulacoes to authenticated;
grant insert (avaliacao_id, motivo) on public.anulacoes to authenticated;

create policy "profissional ativo lê anulações"
  on public.anulacoes for select to authenticated
  using ((select privado.profissional_ativo()));
create policy "avaliador ou coordenador anula em seu nome"
  on public.anulacoes for insert to authenticated
  with check (
    (select privado.profissional_ativo())
    and autor_id = (select auth.uid())
    and (
      (select privado.coordenador_ativo())
      or exists (select 1 from public.avaliacoes a where a.id = avaliacao_id and a.avaliador_id = (select auth.uid()))
    )
  );

-- Avaliação anulada sai do resumo.
create or replace view public.resumo_pacientes with (security_invoker = true) as
select
  p.id, p.prontuario, p.iniciais, p.criado_em,
  i.id as internacao_id, i.leito, i.entrada as data_internacao, i.alta as data_alta,
  a.ultima_avaliacao, a.escalas, a.avaliacoes,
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
  from public.avaliacoes v
  where v.paciente_id = p.id and not exists (select 1 from public.anulacoes n where n.avaliacao_id = v.id)
) a;

-- Avaliação anulada não impede corrigir as datas da internação.
create or replace function privado.conferir_internacao()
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
      and not exists (select 1 from public.anulacoes n where n.avaliacao_id = a.id)
  ) then
    raise exception 'Há avaliações desta internação fora do novo período. Confira as datas.' using errcode = 'check_violation';
  end if;
  return new;
end;
$$;
