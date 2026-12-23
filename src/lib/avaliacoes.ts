import { calcularPontuacao } from '../escalas/pontuacao';
import type { DefinicaoEscala, Respostas } from '../escalas/tipos';
import type { AvaliacaoSalva, RegistroAvaliacao } from './tipos-dados';

export interface NovaAvaliacao {
  /** Id desta avaliação, criado ao abrir o formulário. O mesmo id em toda tentativa evita duplicar. */
  id?: string;
  escala: DefinicaoEscala;
  respostas: Respostas;
  /** Id do paciente cadastrado no app. */
  pacienteId: string;
  /** Quando o atendimento foi feito. Padrão: agora. */
  avaliadoEm?: Date;
  observacoes?: string;
  duracaoSegundos?: number | null;
  /** Relógio injetável, para os testes. */
  agora?: Date;
}

/** Tolerância para o relógio do aparelho adiantado em relação ao servidor. */
const TOLERANCIA_FUTURO_MS = 5 * 60 * 1000;

/** Monta a linha da tabela `avaliacoes`. Separado do envio para poder ser testado. */
export function montarRegistro({ id = crypto.randomUUID(), escala, respostas, pacienteId, avaliadoEm, observacoes, duracaoSegundos = null, agora = new Date() }: NovaAvaliacao): RegistroAvaliacao {
  const resultado = calcularPontuacao(escala, respostas);
  if (Object.keys(respostas).length === 0) throw new Error('Responda pelo menos um item.');
  if (!resultado.completa) {
    throw new Error(`Avaliação incompleta: faltam ${resultado.itensPendentes.length} itens.`);
  }
  if (!pacienteId.trim()) throw new Error('Escolha o paciente.');
  const quando = avaliadoEm ?? agora;
  if (Number.isNaN(quando.getTime())) throw new Error('Data da avaliação inválida.');
  if (quando.getTime() > agora.getTime() + TOLERANCIA_FUTURO_MS) {
    throw new Error('A data da avaliação não pode estar no futuro.');
  }
  return {
    id,
    escala_id: escala.id,
    escala_versao: escala.versao,
    paciente_id: pacienteId,
    respostas,
    pontuacao_total: resultado.total,
    pontuacao_maxima: resultado.maximo,
    faixa_texto: resultado.faixa?.texto ?? null,
    observacoes: observacoes?.trim() || null,
    avaliado_em: quando.toISOString(),
    duracao_segundos: duracaoSegundos,
  };
}

const DURACAO_MAXIMA_MS = 4 * 60 * 60 * 1000;

/** Segundos da primeira resposta até salvar; nulo sem início ou quando o formulário ficou esquecido aberto. */
export function duracaoEmSegundos(inicio: number | null, fim: number): number | null {
  if (inicio === null || fim < inicio || fim - inicio > DURACAO_MAXIMA_MS) return null;
  return Math.round((fim - inicio) / 1000);
}

/** A avaliação já gravada tem o mesmo conteúdo da que está sendo enviada? */
export function mesmoConteudo(r: RegistroAvaliacao, salva: AvaliacaoSalva): boolean {
  const chaves = new Set([...Object.keys(r.respostas), ...Object.keys(salva.respostas)]);
  return (
    r.escala_id === salva.escalaId &&
    r.paciente_id === salva.pacienteId &&
    new Date(r.avaliado_em).getTime() === new Date(salva.avaliadoEm).getTime() &&
    r.observacoes === salva.observacoes &&
    [...chaves].every((k) => r.respostas[k] === salva.respostas[k])
  );
}
