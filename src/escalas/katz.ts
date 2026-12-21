import { item, op } from './ajudantes';
import type { DefinicaoEscala } from './tipos';

/*
 * Índice de Katz de independência nas atividades básicas da vida diária.
 *
 * Seis atividades (Katz et al., 1963). O app conta as atividades feitas com
 * independência (0 a 6). A classificação original em letras (A a G) está nas notas.
 * Adaptação transcultural brasileira de Lino et al. (2008): a versão final está em
 * tabelas que não foram lidas; o artigo define independência como fazer a função sem
 * supervisão. Rótulos do app.
 */
const IND = [op(1, 'Independente'), op(0, 'Dependente')];

export const katz: DefinicaoEscala = {
  id: 'katz',
  versao: '1.0.0',
  nome: 'Índice de Katz',
  nomeOriginal: 'Index of Independence in Activities of Daily Living',
  descricao: 'Independência em seis atividades básicas da vida diária. O app conta as atividades independentes (0 a 6).',
  direitos: 'Índice de Katz et al. (1963), de uso livre. Adaptação brasileira de Lino et al. (2008).',
  avisos: [
    'Independente é fazer a atividade sem supervisão, direção ou ajuda de outra pessoa (Lino et al., 2008). ' +
      'Conferir os critérios de cada atividade na versão brasileira.',
  ],
  dominios: [
    {
      id: 'abvd',
      nome: 'Atividades básicas da vida diária',
      itens: [
        item('banho', '1', 'Banho', IND, false),
        item('vestir', '2', 'Vestir-se', IND, false),
        item('sanitario', '3', 'Uso do vaso sanitário', IND, false),
        item('transferencia', '4', 'Transferência', IND, false),
        item('continencia', '5', 'Continência', IND, false),
        item('alimentacao', '6', 'Alimentação', IND, false),
      ],
    },
  ],
  interpretacao: {
    resumo: 'Número de atividades feitas com independência, de 0 a 6.',
    faixas: [],
    notas: [
      'Classificação original em letras: A, independente nas seis atividades; G, dependente nas seis; de B a F, ' +
        'combinações intermediárias na ordem banho, vestir, sanitário, transferência, continência e alimentação (Katz et al., 1963).',
      'Faixas como 6, 5, 3–4 e 0–2 pontos não vêm do artigo original.',
    ],
  },
  referencias: [
    {
      papel: 'original',
      autores: 'Katz S, Ford AB, Moskowitz RW, Jackson BA, Jaffe MW',
      ano: 1963,
      titulo: 'Studies of illness in the aged. The index of ADL: a standardized measure of biological and psychosocial function',
      periodico: 'JAMA',
      volume: '185',
      paginas: '914-919',
      pmid: '14044222',
      doi: '10.1001/jama.1963.03060120024016',
    },
    {
      papel: 'validacao-brasileira',
      autores: 'Lino VTS, Pereira SRM, Camacho LAB, Ribeiro Filho ST, Buksman S',
      ano: 2008,
      titulo: 'Adaptação transcultural da Escala de Independência em Atividades da Vida Diária (Escala de Katz)',
      periodico: 'Cadernos de Saúde Pública',
      volume: '24(1)',
      paginas: '103-112',
      pmid: '18209838',
      doi: '10.1590/s0102-311x2008000100010',
    },
  ],
};
