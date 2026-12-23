import { apache2 } from './apache2';
import { bps } from './bps';
import { bundlePav } from './bundle-pav';
import { braden } from './braden';
import { camicu } from './camicu';
import { curb65 } from './curb65';
import { glasgow } from './glasgow';
import { nihss } from './nihss';
import { cpax } from './cpax';
import { fssicu } from './fssicu';
import { ims } from './ims';
import { mrc } from './mrc';
import { perme } from './perme';
import { preensao } from './preensao';
import { rass } from './rass';
import { barthel } from './barthel';
import { berg } from './berg';
import { cornell } from './cornell';
import { dorNumerica } from './dor-numerica';
import { fugulin } from './fugulin';
import { katz } from './katz';
import { meem } from './meem';
import { moca } from './moca';
import { perroca } from './perroca';
import { ramsay } from './ramsay';
import { tinetti } from './tinetti';
import { wifi } from './wifi';
import { escalaEditada, escalaNaVersao, type Edicao } from './edicao';
import type { DefinicaoEscala } from './tipos';

/** Todas as escalas disponíveis no app. Para adicionar uma, crie o arquivo de definição e inclua aqui. */
export const escalas: DefinicaoEscala[] = [
  bundlePav,
  perme,
  ims,
  fssicu,
  cpax,
  mrc,
  preensao,
  rass,
  camicu,
  // Escalas das fichas do site Calculadoras de Enfermagem, implementadas a partir das fontes originais.
  glasgow,
  bps,
  braden,
  curb65,
  nihss,
  apache2,
  dorNumerica,
  ramsay,
  fugulin,
  perroca,
  barthel,
  katz,
  berg,
  tinetti,
  meem,
  moca,
  cornell,
  wifi,
];

let edicoes: Edicao[] = [];
let atuais: DefinicaoEscala[] = escalas;

/** Troca os textos em uso pelos editados na coordenação. Chamado ao ler as edições do banco. */
export function usarEdicoes(lidas: Edicao[]): void {
  if (lidas === edicoes) return;
  edicoes = lidas;
  atuais = lidas.length === 0 ? escalas : escalas.map((e) => escalaEditada(e, lidas));
}

/** Escalas com os textos em uso. `escalas` são as do arquivo, sem edição. */
export const escalasEmUso = (): DefinicaoEscala[] => atuais;

export function buscarEscala(id: string): DefinicaoEscala | undefined {
  return atuais.find((e) => e.id === id);
}

export function escalaOriginal(id: string): DefinicaoEscala | undefined {
  return escalas.find((e) => e.id === id);
}

/** Com o texto que estava na tela quando a avaliação foi feita. */
export function buscarEscalaNaVersao(id: string, versao: string): DefinicaoEscala | undefined {
  return escalaNaVersao(escalaOriginal(id), edicoes, versao);
}
