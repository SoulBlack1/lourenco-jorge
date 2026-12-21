import { calcularPontuacao } from '../escalas/pontuacao';
import type { DefinicaoEscala, Respostas } from '../escalas/tipos';
import { supabase } from './supabase';

export interface NovaAvaliacao {
  escala: DefinicaoEscala;
  respostas: Respostas;
  /** Identificador do paciente no hospital (ex.: prontuário). Não use nome. */
  pacienteRef: string;
  observacoes?: string;
}

/** Monta a linha da tabela `avaliacoes`. Separado do envio para poder ser testado. */
export function montarRegistro({ escala, respostas, pacienteRef, observacoes }: NovaAvaliacao) {
  const resultado = calcularPontuacao(escala, respostas);
  if (!resultado.completa) {
    throw new Error(`Avaliação incompleta: faltam ${resultado.itensPendentes.length} itens.`);
  }
  const ref = pacienteRef.trim();
  if (!ref) throw new Error('Informe o identificador do paciente.');
  return {
    escala_id: escala.id,
    escala_versao: escala.versao,
    paciente_ref: ref,
    respostas,
    pontuacao_total: resultado.total,
    pontuacao_maxima: resultado.maximo,
    observacoes: observacoes?.trim() || null,
  };
}

export async function salvarAvaliacao(nova: NovaAvaliacao) {
  if (!supabase) throw new Error('Supabase não configurado (VITE_SUPABASE_URL e VITE_SUPABASE_ANON_KEY).');
  const registro = montarRegistro(nova);
  const { data, error } = await supabase.from('avaliacoes').insert(registro).select('id').single();
  if (error) throw error;
  return data as { id: string };
}
