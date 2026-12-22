-- Passagem de plantão: uma ficha por paciente internado, com histórico.
-- Só acrescenta; o site anterior continua funcionando.
--
-- Cada salvamento é uma linha nova que aponta para a anterior. Nada é editado nem apagado, e duas pessoas
-- não conseguem salvar por cima uma da outra: a segunda recebe erro e recarrega.

create table public.fichas_plantao (
  id            uuid primary key default gen_random_uuid(),
  paciente_id   uuid        not null,
  internacao_id uuid        not null,
  anterior_id   uuid,
  dia           date        not null,
  turno         text        not null check (turno in ('dia', 'noite', '24h')),
  dados         jsonb       not null,
  autor_id      uuid        not null default auth.uid() references public.profissionais (id),
  criado_em     timestamptz not null default now(),

  constraint fichas_dados_objeto check (jsonb_typeof(dados) = 'object' and pg_column_size(dados) <= 65536),
  constraint fichas_id_internacao unique (id, internacao_id),
  constraint fichas_internacao_do_paciente foreign key (internacao_id, paciente_id) references public.internacoes (id, paciente_id),
  constraint fichas_anterior_da_internacao foreign key (anterior_id, internacao_id) references public.fichas_plantao (id, internacao_id),
  constraint fichas_sequencia unique nulls not distinct (internacao_id, anterior_id)
);
comment on table public.fichas_plantao is 'Passagem de plantão. Cada salvamento é uma versão nova. Não guardar nome do paciente.';
create index fichas_recentes_idx on public.fichas_plantao (internacao_id, criado_em desc);
create index fichas_paciente_idx on public.fichas_plantao (internacao_id, paciente_id);
create index fichas_autor_idx on public.fichas_plantao (autor_id);

create function privado.conferir_ficha()
returns trigger language plpgsql security definer set search_path = ''
as $$
begin
  if not exists (
    select 1 from public.internacoes i
    where i.id = new.internacao_id and (i.entrada is null or new.dia >= i.entrada) and (i.alta is null or new.dia <= i.alta)
  ) then
    raise exception 'O dia do plantão está fora da internação do paciente.' using errcode = 'check_violation';
  end if;
  if new.dia > privado.dia_local(now()) then
    raise exception 'O dia do plantão não pode estar no futuro.' using errcode = 'check_violation';
  end if;
  return new;
end;
$$;
revoke all on function privado.conferir_ficha() from public, anon, authenticated;
create trigger ficha_confere before insert on public.fichas_plantao for each row execute function privado.conferir_ficha();

alter table public.fichas_plantao enable row level security;
revoke all on public.fichas_plantao from anon, authenticated;
grant select on public.fichas_plantao to authenticated;
grant insert (id, paciente_id, internacao_id, anterior_id, dia, turno, dados) on public.fichas_plantao to authenticated;
create policy "profissional ativo lê fichas" on public.fichas_plantao for select to authenticated
  using ((select privado.profissional_ativo()));
create policy "profissional ativo grava ficha em seu nome" on public.fichas_plantao for insert to authenticated
  with check ((select privado.profissional_ativo()) and autor_id = (select auth.uid()));

-- Pacientes internados com a ficha mais recente e o último resultado de cada escala.
create view public.plantao_atual with (security_invoker = true) as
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
  select * from public.fichas_plantao x where x.internacao_id = i.id order by x.criado_em desc limit 1
) f on true
left join public.profissionais u on u.id = f.autor_id
where i.alta is null;
revoke all on public.plantao_atual from anon, authenticated;
grant select on public.plantao_atual to authenticated;
