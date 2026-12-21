-- NÃO APLICAR JUNTO COM A FASE 1. Fica fora de migrations/ de propósito.
-- Etapa 2 das internações: rodar alguns dias depois de publicar o site novo, quando ninguém mais usar o antigo.
-- Faça um backup antes: esta etapa apaga colunas de `pacientes` (os dados já estão em `internacoes`).
-- Para aplicar, mova o arquivo para supabase/migrations/ com um número de versão novo.
begin;

do $$ begin
  if exists (select 1 from public.avaliacoes where internacao_id is null) then
    raise exception 'há avaliação sem internação; não continue';
  end if;
  if exists (
    select 1 from public.pacientes p join lateral (
      select * from public.internacoes x where x.paciente_id = p.id order by x.entrada desc nulls last, x.criado_em desc limit 1
    ) i on true
    where (p.leito, p.data_internacao, p.data_alta) is distinct from (i.leito, i.entrada, i.alta)
  ) then
    raise exception 'pacientes e internacoes estão diferentes; não continue';
  end if;
end $$;

drop trigger paciente_cria_internacao on public.pacientes;
drop trigger paciente_atualiza_internacao on public.pacientes;
drop trigger internacao_atualiza_paciente on public.internacoes;
drop function privado.sincronizar_do_paciente();
drop function privado.sincronizar_da_internacao();

create or replace function public.criar_paciente(p_prontuario text, p_iniciais text, p_leito text, p_entrada date)
returns uuid language plpgsql security invoker set search_path = ''
as $$
declare novo uuid;
begin
  insert into public.pacientes (prontuario, iniciais) values (p_prontuario, p_iniciais) returning id into novo;
  insert into public.internacoes (paciente_id, leito, entrada) values (novo, p_leito, p_entrada);
  return novo;
end;
$$;

alter table public.avaliacoes alter column internacao_id set not null;
alter table public.pacientes drop column leito, drop column data_internacao, drop column data_alta;

commit;
