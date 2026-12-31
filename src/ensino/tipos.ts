import type { Cena } from './modos';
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

/** Curvas com esforço do paciente. Com `depois`, os dois traçados aparecem um embaixo do outro. */
export interface CurvaCena {
  antes: Cena;
  depois?: Cena;
  nomes?: [string, string];
  mostra: ('pressao' | 'fluxo' | 'volume' | 'esforco')[];
  segundos?: number;
  legenda: string;
}

/** Pontos no mapa de PCO₂ por HCO₃, com a faixa de pH normal desenhada. */
export interface Mapa {
  pontos: { nome: string; pco2: number; hco3: number }[];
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
  /** Troca os títulos dos blocos quando "referência, alto e baixo" não servem ao assunto. */
  titulos?: { referencia: string; alto: string; baixo: string };
  referencia: string[];
  /** Quando está alto e quando está baixo, ou o que pesa na decisão. */
  alto?: string[];
  baixo?: string[];
  noLeito: string[];
  armadilha: string;
  exemplo?: string;
  saibaMais: string[];
  curva?: Curva;
  cena?: CurvaCena;
  mapa?: Mapa;
  /** Desenha a curva de dissociação da hemoglobina. */
  dissociacao?: boolean;
  regua?: Regua;
  tabela?: { titulo: string; cabeca: string[]; linhas: string[][] };
}

export interface Aula extends Item {
  id: string;
  titulo: string;
  resumo: string;
  partes: { titulo: string; texto: string[]; destaque?: string; curva?: Curva; cena?: CurvaCena; mapa?: Mapa; lista?: string[] }[];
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
    cena?: CurvaCena;
    mapa?: Mapa;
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
  /** Parte interativa da trilha e os códigos que contam no progresso. */
  pratica: { id: 'simulador' | 'treinador' | 'leitor'; nome: string; itens: string[] };
}
