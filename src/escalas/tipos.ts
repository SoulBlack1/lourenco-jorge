/**
 * Formato único de definição de escala.
 *
 * Toda escala do app (Perme, IMS, FSS-ICU, MRC...) é descrita por um objeto
 * `DefinicaoEscala`. O formulário, a pontuação, a tela de citação e o registro
 * no banco leem só esse objeto, então uma escala nova entra no app criando um
 * arquivo de definição e registrando-o em `registro.ts`.
 */

/** Uma opção de resposta de um item, com os pontos que ela vale. */
export interface OpcaoResposta {
  /** Pontos atribuídos quando esta opção é escolhida. */
  pontos: number;
  /** Texto exibido para o avaliador. */
  rotulo: string;
  /** Detalhe opcional (critério, faixa, exemplo). */
  descricao?: string;
}

/** Um item pontuável da escala. */
export interface ItemEscala {
  /** Identificador estável, usado como chave nas respostas salvas. Nunca renomeie depois de publicado. */
  id: string;
  /** Número do item na ficha original (ex.: "7", "7D"). */
  numero: string;
  /** Pergunta ou tarefa avaliada. */
  enunciado: string;
  /** Instrução curta de aplicação, quando houver. */
  instrucao?: string;
  /** Opções de resposta. A pontuação máxima do item é a maior `pontos` entre elas. */
  opcoes: OpcaoResposta[];
  /**
   * Se o texto das opções foi conferido contra a fonte publicada.
   * `false` faz a tela mostrar um aviso no item.
   */
  textoConferido: boolean;
}

/** Agrupamento de itens (domínio/categoria da escala). */
export interface DominioEscala {
  id: string;
  nome: string;
  itens: ItemEscala[];
}

/** Faixa de interpretação do escore total. */
export interface FaixaInterpretacao {
  minimo: number;
  maximo: number;
  texto: string;
}

export interface Interpretacao {
  /** Explicação geral do que o escore significa. */
  resumo: string;
  /** Faixas com corte publicado. Deixe vazio se a escala não tem corte validado. */
  faixas: FaixaInterpretacao[];
  /** Observações adicionais com fonte (ex.: diferença mínima importante). */
  notas: string[];
}

export interface Referencia {
  /** Para que serve a referência: escala original, validação brasileira, propriedade clínica... */
  papel: 'original' | 'validacao-brasileira' | 'propriedades' | 'outra';
  autores: string;
  ano: number;
  titulo: string;
  periodico: string;
  volume?: string;
  paginas?: string;
  pmid?: string;
  doi?: string;
}

export interface DefinicaoEscala {
  /** Identificador estável (ex.: "perme"). Usado nas URLs e no banco. */
  id: string;
  /** Versão desta definição no app. Mude quando itens/opções mudarem. */
  versao: string;
  nome: string;
  nomeOriginal?: string;
  sigla?: string;
  descricao: string;
  /** Quem detém os direitos e o que se sabe da licença. Exibido na tela. */
  direitos: string;
  dominios: DominioEscala[];
  interpretacao: Interpretacao;
  referencias: Referencia[];
  /** Avisos gerais exibidos no topo da escala (ex.: pendências de conferência). */
  avisos?: string[];
}

/** Respostas de uma avaliação: id do item -> pontos escolhidos. */
export type Respostas = Record<string, number>;
