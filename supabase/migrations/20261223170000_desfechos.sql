-- Tipo de desfecho de cada internação: alta para a enfermaria, alta hospitalar, transferência ou óbito.
-- Só acrescenta. O site anterior continua funcionando: a saída sem tipo segue aceita, e as já registradas ficam sem tipo
-- até alguém completar.

alter table public.internacoes add column desfecho text
  constraint internacoes_desfecho_tipo check (desfecho in ('alta_enfermaria', 'alta_hospitalar', 'transferencia', 'obito'));
alter table public.internacoes add constraint internacoes_desfecho_com_data check (desfecho is null or alta is not null);
comment on column public.internacoes.desfecho is 'Como terminou a internação; a data é `alta`. Nulo com alta: tipo não informado.';
grant update (desfecho) on public.internacoes to authenticated;

alter table public.altas_desfeitas add column desfecho_anterior text;
create index internacoes_alta_idx on public.internacoes (alta) where alta is not null;
create index internacoes_entrada_idx on public.internacoes (entrada);

create function privado.conferir_desfecho()
returns trigger language plpgsql security definer set search_path = ''
as $$
begin
  if tg_op = 'INSERT' then
    if exists (select 1 from public.internacoes i where i.paciente_id = new.paciente_id and i.desfecho = 'obito') then
      raise exception 'Este paciente tem óbito registrado. Se foi engano, desfaça o desfecho antes.' using errcode = 'check_violation';
    end if;
    return new;
  end if;
  -- Desfazer a saída desfaz o tipo junto (o site anterior só apaga a data).
  if old.alta is not null and new.alta is null then
    new.desfecho := null;
  elsif old.desfecho is not null and new.desfecho is distinct from old.desfecho then
    raise exception 'Para mudar o tipo, desfaça o desfecho e registre de novo.' using errcode = 'check_violation';
  end if;
  if new.desfecho = 'obito' and old.desfecho is null and exists (
    select 1 from public.internacoes i where i.paciente_id = new.paciente_id and i.id <> new.id
      and (coalesce(i.entrada, '-infinity'::date), i.criado_em) > (coalesce(new.entrada, '-infinity'::date), new.criado_em)
  ) then
    raise exception 'Este paciente tem internação depois desta. Confira o tipo.' using errcode = 'check_violation';
  end if;
  return new;
end;
$$;
revoke all on function privado.conferir_desfecho() from public, anon, authenticated;
create trigger internacao_desfecho before insert or update on public.internacoes
  for each row execute function privado.conferir_desfecho();

-- Roda dentro do BEFORE UPDATE que desfaz a saída, então a linha ainda tem o tipo anterior.
create function privado.guardar_desfecho_anterior()
returns trigger language plpgsql security definer set search_path = ''
as $$
begin
  new.desfecho_anterior := (select i.desfecho from public.internacoes i where i.id = new.internacao_id);
  return new;
end;
$$;
revoke all on function privado.guardar_desfecho_anterior() from public, anon, authenticated;
create trigger alta_desfeita_guarda_desfecho before insert on public.altas_desfeitas
  for each row execute function privado.guardar_desfecho_anterior();

-- Igual à anterior, com `desfecho` no fim.
create or replace view public.resumo_pacientes with (security_invoker = true) as
select
  p.id, p.prontuario, p.iniciais, p.criado_em,
  i.id as internacao_id, i.leito, i.entrada as data_internacao, i.alta as data_alta,
  a.ultima_avaliacao, a.escalas, a.avaliacoes,
  translate(
    lower(concat_ws(chr(10), p.prontuario, i.leito, p.iniciais)),
    'áàâãäéèêëíìîïóòôõöúùûüçñ', 'aaaaaeeeeiiiiooooouuuucn'
  ) as busca,
  (select count(*)::int from public.reavaliacoes r where r.paciente_id = p.id and r.vence_em < now()) as atrasadas,
  i.desfecho
from public.pacientes p
left join lateral (
  select x.id, x.leito, x.entrada, x.alta, x.desfecho from public.internacoes x
  where x.paciente_id = p.id order by x.entrada desc nulls last, x.criado_em desc limit 1
) i on true
cross join lateral (
  select max(v.avaliado_em) as ultima_avaliacao, count(distinct v.escala_id)::int as escalas, count(*)::int as avaliacoes
  from public.avaliacoes v
  where v.paciente_id = p.id and not exists (select 1 from public.anulacoes n where n.avaliacao_id = v.id)
) a;
