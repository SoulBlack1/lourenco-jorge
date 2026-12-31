import type { Ajuste } from './pulmao';

export interface FonteEnsino {
  nome: string;
  url: string;
}

/** Curva desenhada pelo modelo do pulmão. Com `depois`, as duas aparecem juntas. */
export interface Curva {
  antes: Ajuste;
  depois?: Ajuste;
  nomes?: [string, string];
  mostra: ('pressao' | 'fluxo' | 'volume')[];
  legenda: string;
}

/** Régua com a faixa de referência. */
export interface Regua {
  de: number;
  ate: number;
  faixa: [number | null, number | null];
  unidade: string;
  legenda: string;
}

interface Item {
  /** Aparece na tela: serve para apontar uma correção ("F03: ..."). */
  codigo: string;
  fontes: string[];
}

export interface Ficha extends Item {
  id: string;
  sigla: string;
  nome: string;
  oQueE: string;
  referencia: string[];
  /** Quando está alto e quando está baixo, ou o que pesa na decisão. */
  alto?: string[];
  baixo?: string[];
  noLeito: string[];
  armadilha: string;
  exemplo?: string;
  saibaMais: string[];
  curva?: Curva;
  regua?: Regua;
  tabela?: { titulo: string; cabeca: string[]; linhas: string[][] };
}

export interface Aula extends Item {
  id: string;
  titulo: string;
  resumo: string;
  partes: { titulo: string; texto: string[]; destaque?: string; curva?: Curva; lista?: string[] }[];
  paraLevar: string[];
}

export interface Pergunta extends Item {
  /** Ficha que explica o assunto. */
  ficha: string;
  enunciado: string;
  opcoes: { texto: string; porque: string }[];
  certa: number;
}

export interface Caso extends Item {
  id: string;
  titulo: string;
  resumo: string;
  etapas: {
    texto: string;
    dados?: [string, string][];
    curva?: Curva;
    pergunta: string;
    opcoes: { texto: string; comentario: string }[];
    certa: number;
  }[];
  fecho: string[];
}

export interface Trilha {
  id: string;
  nome: string;
  resumo: string;
  fichas: Ficha[];
  aulas: Aula[];
  perguntas: Pergunta[];
  casos: Caso[];
}
