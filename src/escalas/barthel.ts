import { item, op } from './ajudantes';
import type { DefinicaoEscala } from './tipos';

/*
 * Índice de Barthel.
 *
 * Dez atividades da vida diária com pesos de 0 a 15, total de 0 a 100 (Mahoney e
 * Barthel, 1965). O artigo original não foi lido; os pesos seguem a forma de 10 itens
 * de uso corrente. Validado no Brasil por Cincura et al. (2009). Rótulos do app.
 */
export const barthel: DefinicaoEscala = {
  id: 'barthel',
  versao: '1.0.0',
  nome: 'Índice de Barthel',
  nomeOriginal: 'Barthel Index',
  descricao: 'Independência em 10 atividades da vida diária, de 0 a 100.',
  direitos:
    'Índice de Mahoney e Barthel (1965), publicado no Maryland State Medical Journal. O uso não comercial costuma ' +
    'ser liberado; termos para software não foram confirmados.',
  avisos: ['Pesos e rótulos não conferidos no artigo original (Mahoney e Barthel, 1965). Conferir na ficha oficial.'],
  dominios: [
    {
      id: 'avd',
      nome: 'Atividades da vida diária',
      itens: [
        item('alimentacao', '1', 'Alimentação', [op(10, 'Independente'), op(5, 'Precisa de ajuda', 'Por exemplo, para cortar'), op(0, 'Incapaz')], false),
        item('banho', '2', 'Banho', [op(5, 'Independente'), op(0, 'Dependente')], false),
        item('higiene', '3', 'Higiene pessoal', [op(5, 'Independente', 'Rosto, cabelo, dentes, barbear'), op(0, 'Dependente')], false),
        item('vestir', '4', 'Vestir-se', [op(10, 'Independente', 'Inclui botões, zíper e cadarços'), op(5, 'Precisa de ajuda'), op(0, 'Dependente')], false),
        item('intestino', '5', 'Controle intestinal', [op(10, 'Continente'), op(5, 'Acidente ocasional'), op(0, 'Incontinente')], false),
        item('bexiga', '6', 'Controle vesical', [op(10, 'Continente'), op(5, 'Acidente ocasional'), op(0, 'Incontinente ou cateterizado sem autonomia')], false),
        item('vaso', '7', 'Uso do vaso sanitário', [op(10, 'Independente'), op(5, 'Precisa de alguma ajuda'), op(0, 'Dependente')], false),
        item('transferencia', '8', 'Transferência cama–cadeira', [
          op(15, 'Independente'),
          op(10, 'Pequena ajuda ou supervisão'),
          op(5, 'Grande ajuda, mas senta sozinho'),
          op(0, 'Incapaz'),
        ], false),
        item('deambulacao', '9', 'Deambulação', [
          op(15, 'Independente por 50 metros', 'Pode usar dispositivo, exceto andador com rodas'),
          op(10, 'Anda com ajuda de uma pessoa por 50 metros'),
          op(5, 'Independente em cadeira de rodas por 50 metros'),
          op(0, 'Imóvel'),
        ], false),
        item('escadas', '10', 'Escadas', [op(10, 'Independente'), op(5, 'Precisa de ajuda ou supervisão'), op(0, 'Incapaz')], false),
      ],
    },
  ],
  interpretacao: {
    resumo: 'Vai de 0 (dependência total) a 100 (independência nas 10 atividades).',
    faixas: [],
    notas: [
      'O artigo original não traz faixas de dependência. As faixas de protocolos (ex.: 0–20, 21–60, 61–90, 91–100) não ' +
        'foram conferidas na fonte.',
      'Na validação brasileira, a concordância entre avaliadores teve kappa de 0,70 e coeficiente intraclasse de 0,967 (Cincura et al., 2009).',
    ],
  },
  referencias: [
    {
      papel: 'original',
      autores: 'Mahoney FI, Barthel DW',
      ano: 1965,
      titulo: 'Functional evaluation: the Barthel Index',
      periodico: 'Maryland State Medical Journal',
      volume: '14',
      paginas: '61-65',
      pmid: '14258950',
    },
    {
      papel: 'validacao-brasileira',
      autores: 'Cincura C, Pontes-Neto OM, Neville IS, et al.',
      ano: 2009,
      titulo:
        'Validation of the National Institutes of Health Stroke Scale, modified Rankin Scale and Barthel Index in Brazil: the role of cultural adaptation and structured interviewing',
      periodico: 'Cerebrovascular Diseases',
      volume: '27(2)',
      paginas: '119-122',
      pmid: '19039215',
      doi: '10.1159/000177918',
    },
  ],
};
