import type { ItemOpcoes, OpcaoResposta } from './tipos';

/** Opção de resposta em uma linha. */
export function op(pontos: number, rotulo: string, descricao?: string): OpcaoResposta {
  return descricao ? { pontos, rotulo, descricao } : { pontos, rotulo };
}

/** Item de opções. `conferido` diz se o texto foi conferido contra a fonte publicada. */
export function item(
  id: string,
  numero: string,
  enunciado: string,
  opcoes: OpcaoResposta[],
  conferido: boolean,
  extra: Partial<Pick<ItemOpcoes, 'instrucao' | 'opcional'>> = {},
): ItemOpcoes {
  return { id, numero, enunciado, opcoes, textoConferido: conferido, ...extra };
}

/** Opções de 0 a `maximo` com rótulos "0 acertos", "1 acerto"... */
export function acertos(maximo: number): OpcaoResposta[] {
  return Array.from({ length: maximo + 1 }, (_, n) => op(n, n === 1 ? '1 acerto' : `${n} acertos`));
}
