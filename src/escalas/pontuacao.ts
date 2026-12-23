import type {
  DefinicaoEscala,
  FaixaInterpretacao,
  ItemEscala,
  ItemNumerico,
  ItemOpcoes,
  Respostas,
} from './tipos';

export function ehNumerico(item: ItemEscala): item is ItemNumerico {
  return item.tipo === 'numero';
}

export function ehOpcoes(item: ItemEscala): item is ItemOpcoes {
  return item.tipo !== 'numero';
}

export function todosOsItens(escala: DefinicaoEscala): ItemEscala[] {
  return escala.dominios.flatMap((d) => d.itens);
}

export function pontuacaoMaximaItem(item: ItemEscala): number {
  return ehNumerico(item) ? item.maximo : Math.max(...item.opcoes.map((o) => o.pontos));
}

export function pontuacaoMinimaItem(item: ItemEscala): number {
  return ehNumerico(item) ? item.minimo : Math.min(...item.opcoes.map((o) => o.pontos));
}

function itensQueContam(escala: DefinicaoEscala): ItemEscala[] {
  const modo = escala.pontuacao ?? { modo: 'soma' };
  const itens = todosOsItens(escala);
  return modo.modo === 'item' ? itens.filter((i) => i.id === modo.itemId) : itens;
}

function modoRegra(escala: DefinicaoEscala) {
  return escala.pontuacao?.modo === 'regra' ? escala.pontuacao : undefined;
}

/**
 * Escore máximo possível. `null` quando o escore é uma medida sem teto clínico
 * (ex.: força de preensão em kg).
 */
export function pontuacaoMaxima(escala: DefinicaoEscala): number | null {
  const regra = modoRegra(escala);
  if (regra) return regra.maximo;
  const itens = itensQueContam(escala);
  if (itens.some(ehNumerico)) return null;
  return itens.reduce((soma, item) => soma + pontuacaoMaximaItem(item), 0);
}

export function pontuacaoMinima(escala: DefinicaoEscala): number {
  const regra = modoRegra(escala);
  if (regra) return regra.minimo;
  return itensQueContam(escala).reduce((soma, item) => soma + pontuacaoMinimaItem(item), 0);
}

export interface ResultadoPontuacao {
  /** Escore com os itens respondidos. Só vale como escore da escala quando `completa`. */
  total: number;
  maximo: number | null;
  /** Itens obrigatórios ainda sem resposta. */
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
 * Confere se cada resposta pertence à escala e é um valor aceito pelo item.
 * Lança `RespostaInvalidaError` na primeira resposta inválida.
 */
export function validarRespostas(escala: DefinicaoEscala, respostas: Respostas): void {
  const itens = new Map(todosOsItens(escala).map((i) => [i.id, i]));
  for (const [id, valor] of Object.entries(respostas)) {
    const item = itens.get(id);
    if (!item) {
      throw new RespostaInvalidaError(`Item "${id}" não existe na escala ${escala.id}.`);
    }
    if (ehNumerico(item)) {
      if (!Number.isFinite(valor) || valor < item.minimo || valor > item.maximo) {
        throw new RespostaInvalidaError(
          `Valor ${valor} fora do intervalo ${item.minimo}–${item.maximo} ${item.unidade} (item ${item.numero}).`,
        );
      }
    } else if (!item.opcoes.some((o) => o.pontos === valor)) {
      throw new RespostaInvalidaError(`Valor ${valor} não é uma opção do item ${item.numero} (${escala.id}).`);
    }
  }
}

/** Calcula o escore de uma avaliação. Valida as respostas antes. */
export function calcularPontuacao(escala: DefinicaoEscala, respostas: Respostas): ResultadoPontuacao {
  validarRespostas(escala, respostas);
  const itensPendentes = todosOsItens(escala)
    .filter((i) => !i.opcional && respostas[i.id] === undefined)
    .map((i) => i.id);
  // Escala só de itens opcionais (Cornell) sem nenhuma resposta não é uma avaliação com escore 0.
  const completa = itensPendentes.length === 0 && Object.keys(respostas).length > 0;
  const regra = modoRegra(escala);
  const total = regra
    ? completa
      ? regra.calcular(respostas)
      : 0
    : itensQueContam(escala).reduce((soma, i) => soma + (respostas[i.id] ?? 0), 0);
  const faixa = completa
    ? escala.interpretacao.faixas.find((f) => total >= f.minimo && total <= f.maximo)
    : undefined;
  return { total, maximo: pontuacaoMaxima(escala), itensPendentes, completa, faixa };
}

/**
 * Confere a coerência interna de uma definição (ids únicos, opções sem pontos repetidos,
 * faixas dentro do intervalo). Retorna a lista de problemas; vazia quando está tudo certo.
 */
export function verificarDefinicao(escala: DefinicaoEscala): string[] {
  const problemas: string[] = [];
  const ids = new Set<string>();
  for (const item of todosOsItens(escala)) {
    if (ids.has(item.id)) problemas.push(`id de item repetido: ${item.id}`);
    ids.add(item.id);
    if (ehNumerico(item)) {
      if (!(item.minimo < item.maximo)) problemas.push(`item ${item.id} tem intervalo inválido`);
      if (!(item.passo > 0)) problemas.push(`item ${item.id} tem passo inválido`);
      continue;
    }
    if (item.opcoes.length < 2) problemas.push(`item ${item.id} tem menos de duas opções`);
    const pontos = item.opcoes.map((o) => o.pontos);
    if (new Set(pontos).size !== pontos.length) {
      problemas.push(`item ${item.id} tem opções com a mesma pontuação`);
    }
    if (pontos.some((p) => !Number.isInteger(p))) {
      problemas.push(`item ${item.id} tem pontuação não inteira`);
    }
  }
  const modo = escala.pontuacao;
  if (modo?.modo === 'item') {
    const alvo = todosOsItens(escala).find((i) => i.id === modo.itemId);
    if (!alvo) problemas.push(`pontuação aponta para item inexistente: ${modo.itemId}`);
    else if (alvo.opcional) problemas.push(`pontuação aponta para item opcional: ${modo.itemId}`);
  }
  if (modo?.modo === 'regra' && !(modo.minimo < modo.maximo)) {
    problemas.push('pontuação por regra com intervalo inválido');
  }
  const minimo = pontuacaoMinima(escala);
  const maximo = pontuacaoMaxima(escala);
  for (const f of escala.interpretacao.faixas) {
    if (f.minimo > f.maximo || f.minimo < minimo || (maximo !== null && f.maximo > maximo)) {
      problemas.push(`faixa "${f.texto}" fora do intervalo da escala`);
    }
  }
  return problemas;
}
