-- Roda logo antes da migration painel_rapido: copia a função como ela está para o schema `teste_antigo`.
create schema teste_antigo;
do $$ begin
  execute replace(pg_get_functiondef('public.painel_unidade(text[], integer)'::regprocedure), 'FUNCTION public.painel_unidade', 'FUNCTION teste_antigo.painel_unidade');
end $$;
