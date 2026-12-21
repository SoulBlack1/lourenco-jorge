import { ims } from './ims';
import { mrc } from './mrc';
import { perme } from './perme';
import { preensao } from './preensao';
import type { DefinicaoEscala } from './tipos';

/** Todas as escalas disponíveis no app. Para adicionar uma, crie o arquivo de definição e inclua aqui. */
export const escalas: DefinicaoEscala[] = [perme, ims, mrc, preensao];

export function buscarEscala(id: string): DefinicaoEscala | undefined {
  return escalas.find((e) => e.id === id);
}
