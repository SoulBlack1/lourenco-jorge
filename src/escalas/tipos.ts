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

interface ItemBase {
  /** Identificador estável, usado como chave nas respostas salvas. Nunca renomeie depois de publicado. */
  id: string;
  /** Número do item na ficha original (ex.: "7", "7D"). */
  numero: string;
  /** Pergunta ou tarefa avaliada. */
  enunciado: string;
  /** Instrução curta de aplicação, quando houver. */
  instrucao?: string;
  /**
   * Se o texto foi conferido contra a fonte publicada.
   * `false` faz a tela mostrar um aviso no item.
   */
  textoConferido: boolean;
  /** Item que pode ficar em branco sem deixar a avaliação incompleta. */
  opcional?: boolean;
  /** Número da edição, quando a coordenação trocou o texto (ver `edicao.ts`). */
  edicao?: number;
}

/** Item respondido escolhendo uma opção com pontos. */
export interface ItemOpcoes extends ItemBase {
  tipo?: 'opcoes';
  /** Opções de resposta. A pontuação máxima do item é a maior `pontos` entre elas. */
  opcoes: OpcaoResposta[];
}

/** Item respondido com um valor medido (ex.: força em kg). */
export interface ItemNumerico extends ItemBase {
  tipo: 'numero';
  unidade: string;
  minimo: number;
  maximo: number;
  /** Incremento aceito no campo (ex.: 0.1). */
  passo: number;
}

/** Um item da escala. */
export type ItemEscala = ItemOpcoes | ItemNumerico;

/**
 * Como o escore da escala é obtido.
 * - `soma` (padrão): soma dos itens.
 * - `item`: o escore é o valor de um item (ex.: preensão da mão dominante).
 * - `regra`: o escore sai de uma regra própria da escala (ex.: algoritmo da CAM-ICU).
 *   `calcular` recebe respostas completas e válidas.
 */
export type ModoPontuacao =
  | { modo: 'soma' }
  | { modo: 'item'; itemId: string }
  | { modo: 'regra'; minimo: number; maximo: number; calcular: (respostas: Respostas) => number };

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
  papel: 'original' | 'validacao-brasileira' | 'propriedades' | 'ponto-de-corte' | 'outra';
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
  /** Como calcular o escore. Padrão: soma dos itens. */
  pontuacao?: ModoPontuacao;
  /** Unidade do escore, quando não é "pontos" (ex.: "kg"). */
  unidade?: string;
  /** Avisos gerais exibidos no topo da escala (ex.: pendências de conferência). */
  avisos?: string[];
  /**
   * Como o resultado aparece na lista de escalas, quando a faixa numérica não diz nada
   * (ex.: "código W-I-fI"). Sem este campo, a lista mostra o intervalo do escore.
   */
  descricaoResultado?: string;
  /** Nome do total, quando ele não é um escore (ex.: "Cuidados realizados"). */
  rotuloResultado?: string;
  /** Textos do item opcional sem resposta, quando "não foi possível testar" não serve. */
  /** Aviso no editor de textos, quando a licença não deixa mudar a redação. */
  edicaoRestrita?: string;
  rotuloSemResposta?: { botao: string; pendente: string; um: string; varios: string };
}

/** Respostas de uma avaliação: id do item -> pontos escolhidos ou valor medido. */
export type Respostas = Record<string, number>;
