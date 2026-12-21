import { camicu } from './camicu';
import { cpax } from './cpax';
import { fssicu } from './fssicu';
import { ims } from './ims';
import { mrc } from './mrc';
import { perme } from './perme';
import { preensao } from './preensao';
import { rass } from './rass';
import type { DefinicaoEscala } from './tipos';

/** Todas as escalas disponíveis no app. Para adicionar uma, crie o arquivo de definição e inclua aqui. */
export const escalas: DefinicaoEscala[] = [perme, ims, fssicu, cpax, mrc, preensao, rass, camicu];

export function buscarEscala(id: string): DefinicaoEscala | undefined {
  return escalas.find((e) => e.id === id);
}
