-- Edição dos textos dos itens das escalas pela coordenação.
-- Só acrescenta; o site anterior continua funcionando, e sem esta tabela o site novo mostra os textos do app.
--
-- Só inserção: cada edição é uma linha nova, e vale a de maior `ordem` de cada item. As antigas ficam para mostrar o
-- texto que estava na tela em cada avaliação (a versão gravada traz a ordem: "1.0.0+t12").
-- `textos` guarda só a redação trocada; vazio é a volta ao texto original. Pontos não passam por aqui.

create table public.edicoes_escala (
  ordem       bigint      generated always as identity primary key,
  escala_id   text        not null check (length(escala_id) between 1 and 60),
  item_id     text        not null check (length(item_id) between 1 and 80),
  textos      jsonb       not null,
  motivo      text        not null constraint edicoes_motivo_preenchido check (length(btrim(motivo)) between 5 and 300),
  editado_por uuid        not null default auth.uid() references public.profissionais (id),
  editado_em  timestamptz not null default now(),
  constraint edicoes_textos_objeto check (
    jsonb_typeof(textos) = 'object'
    and textos - array['enunciado', 'instrucao', 'opcoes'] = '{}'::jsonb
    and coalesce(jsonb_typeof(textos -> 'enunciado'), 'string') = 'string'
    and coalesce(jsonb_typeof(textos -> 'instrucao'), 'string') = 'string'
    and coalesce(jsonb_typeof(textos -> 'opcoes'), 'object') = 'object'
    and length(btrim(coalesce(textos ->> 'enunciado', 'x'))) > 0
    and length(textos::text) <= 30000
  )
);
comment on table public.edicoes_escala is 'Textos dos itens das escalas trocados pela coordenação. Só inserção: vale a linha mais recente de cada item.';
create index edicoes_item_idx on public.edicoes_escala (escala_id, item_id, ordem desc);
create index edicoes_autor_idx on public.edicoes_escala (editado_por);
alter table public.edicoes_escala enable row level security;
revoke all on public.edicoes_escala from anon, authenticated;
grant select on public.edicoes_escala to authenticated;
grant insert (escala_id, item_id, textos, motivo) on public.edicoes_escala to authenticated;
create policy "profissional ativo lê edições" on public.edicoes_escala for select to authenticated
  using ((select privado.profissional_ativo()));
create policy "coordenação edita em seu nome" on public.edicoes_escala for insert to authenticated
  with check ((select privado.coordenador_ativo()) and editado_por = (select auth.uid()));
