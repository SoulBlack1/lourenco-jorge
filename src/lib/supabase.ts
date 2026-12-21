import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { buscarComPrazo, escolherConexao } from './conexao';

/**
 * Cliente Supabase do app. No site publicado ele sempre existe; em desenvolvimento,
 * só quando as variáveis de ambiente estão preenchidas (senão, modo de demonstração).
 */
const conexao = escolherConexao(
  import.meta.env.VITE_SUPABASE_URL as string | undefined,
  import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined,
  import.meta.env.PROD,
);

export const supabase: SupabaseClient | null = conexao ? createClient(conexao.url, conexao.chave, { global: { fetch: buscarComPrazo } }) : null;

export const supabaseConfigurado = supabase !== null;
