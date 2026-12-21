import type { DefinicaoEscala, FaixaInterpretacao, ItemEscala, Respostas } from './tipos';

export function todosOsItens(escala: DefinicaoEscala): ItemEscala[] {
  return escala.dominios.flatMap((d) => d.itens);
}

export function pontuacaoMaximaItem(item: ItemEscala): number {
  return Math.max(...item.opcoes.map((o) => o.pontos));
}

export function pontuacaoMinimaItem(item: ItemEscala): number {
  return Math.min(...item.opcoes.map((o) => o.pontos));
}

export function pontuacaoMaxima(escala: DefinicaoEscala): number {
  return todosOsItens(escala).reduce((soma, item) => soma + pontuacaoMaximaItem(item), 0);
}

export function pontuacaoMinima(escala: DefinicaoEscala): number {
  return todosOsItens(escala).reduce((soma, item) => soma + pontuacaoMinimaItem(item), 0);
}

export interface ResultadoPontuacao {
  /** Soma dos pontos dos itens respondidos. */
  total: number;
  maximo: number;
  /** Itens ainda sem resposta. O total só vale como escore da escala quando esta lista está vazia. */
  itensPendentes: string[];
  completa: boolean;
  /** Faixa de interpretação correspondente, se a escala tiver faixas e estiver completa. */
  faixa?: FaixaInterpretacao;
}

export class RespostaInvalidaError extends Error {
  constructor(mensagem: string) {
    super(mensagem);
    this.name = 'RespostaInvalidaError';
  }
}

/**
 * Confere se cada resposta pertence à escala e vale um dos pontos das opções do item.
 * Lança `RespostaInvalidaError` na primeira resposta inválida.
 */
export function validarRespostas(escala: DefinicaoEscala, respostas: Respostas): void {
  const itens = new Map(todosOsItens(escala).map((i) => [i.id, i]));
  for (const [id, pontos] of Object.entries(respostas)) {
    const item = itens.get(id);
    if (!item) {
      throw new RespostaInvalidaError(`Item "${id}" não existe na escala ${escala.id}.`);
    }
    if (!item.opcoes.some((o) => o.pontos === pontos)) {
      throw new RespostaInvalidaError(
        `Valor ${pontos} não é uma opção do item ${item.numero} (${escala.id}).`,
      );
    }
  }
}

/** Calcula o escore total de uma avaliação. Valida as respostas antes. */
export function calcularPontuacao(escala: DefinicaoEscala, respostas: Respostas): ResultadoPontuacao {
  validarRespostas(escala, respostas);
  const itens = todosOsItens(escala);
  let total = 0;
  const itensPendentes: string[] = [];
  for (const item of itens) {
    const pontos = respostas[item.id];
    if (pontos === undefined) {
      itensPendentes.push(item.id);
    } else {
      total += pontos;
    }
  }
  const completa = itensPendentes.length === 0;
  const faixa = completa
    ? escala.interpretacao.faixas.find((f) => total >= f.minimo && total <= f.maximo)
    : undefined;
  return { total, maximo: pontuacaoMaxima(escala), itensPendentes, completa, faixa };
}

/**
 * Confere a coerência interna de uma definição (ids únicos, opções sem pontos repetidos).
 * Retorna a lista de problemas; vazia quando está tudo certo.
 */
export function verificarDefinicao(escala: DefinicaoEscala): string[] {
  const problemas: string[] = [];
  const ids = new Set<string>();
  for (const item of todosOsItens(escala)) {
    if (ids.has(item.id)) problemas.push(`id de item repetido: ${item.id}`);
    ids.add(item.id);
    if (item.opcoes.length < 2) problemas.push(`item ${item.id} tem menos de duas opções`);
    const pontos = item.opcoes.map((o) => o.pontos);
    if (new Set(pontos).size !== pontos.length) {
      problemas.push(`item ${item.id} tem opções com a mesma pontuação`);
    }
    if (pontos.some((p) => !Number.isInteger(p) || p < 0)) {
      problemas.push(`item ${item.id} tem pontuação não inteira ou negativa`);
    }
  }
  return problemas;
}
