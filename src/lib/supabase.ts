import { createClient, type SupabaseClient } from '@supabase/supabase-js';

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const chave = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;

/**
 * Cliente Supabase do app, criado só quando as variáveis de ambiente existem.
 * Sem elas o app funciona para calcular escalas, mas não salva avaliações.
 */
export const supabase: SupabaseClient | null = url && chave ? createClient(url, chave) : null;

export const supabaseConfigurado = supabase !== null;
