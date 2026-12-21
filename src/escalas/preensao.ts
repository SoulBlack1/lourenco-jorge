import type { DefinicaoEscala } from './tipos';

/*
 * Dinamometria de preensão palmar.
 *
 * Medida com aparelho, sem escala com direitos autorais. O resultado é a força da mão
 * dominante em kg (Ali 2008 usou a mão dominante). Os cortes < 11 kg (homens) e
 * < 7 kg (mulheres) para fraqueza vêm de Ali 2008, conforme citados por Turan 2020;
 * o texto completo de Ali 2008 não foi lido. Como o corte depende do sexo, o app
 * mostra os cortes como nota e não classifica automaticamente.
 */
export const preensao: DefinicaoEscala = {
  id: 'preensao-palmar',
  versao: '1.0.0',
  nome: 'Dinamometria de preensão palmar',
  nomeOriginal: 'Handgrip dynamometry',
  descricao: 'Força de preensão medida com dinamômetro manual, em kg.',
  direitos: 'Teste com aparelho; não há escala com direitos autorais.',
  unidade: 'kg',
  pontuacao: { modo: 'item', itemId: 'mao_dominante_kg' },
  avisos: [
    'O protocolo de medida (posição, número de tentativas e qual valor registrar) ainda não foi definido no app. ' +
      'Registre conforme o protocolo da unidade.',
  ],
  dominios: [
    {
      id: 'forca',
      nome: 'Força de preensão',
      itens: [
        {
          id: 'mao_dominante_kg',
          numero: '1',
          tipo: 'numero',
          enunciado: 'Mão dominante',
          unidade: 'kg',
          minimo: 0,
          maximo: 100,
          passo: 0.1,
          textoConferido: true,
        },
        {
          id: 'mao_nao_dominante_kg',
          numero: '2',
          tipo: 'numero',
          enunciado: 'Mão não dominante',
          unidade: 'kg',
          minimo: 0,
          maximo: 100,
          passo: 0.1,
          opcional: true,
          textoConferido: true,
        },
      ],
    },
  ],
  interpretacao: {
    resumo: 'O resultado é a força da mão dominante, em kg. Quanto maior, maior a força.',
    faixas: [],
    notas: [
      'Corte para fraqueza adquirida na UTI: < 11 kg em homens e < 7 kg em mulheres (Ali et al., 2008, conforme citado por Turan et al., 2020).',
      'Força de preensão baixa associou-se a óbito hospitalar, OR 4,5 (IC95% 1,5–13,6), ajustado pela gravidade (Ali et al., 2008).',
    ],
  },
  referencias: [
    {
      papel: 'original',
      autores: "Ali NA, O'Brien JM, Hoffmann SP, et al.",
      ano: 2008,
      titulo: 'Acquired weakness, handgrip strength, and mortality in critically ill patients',
      periodico: 'American Journal of Respiratory and Critical Care Medicine',
      volume: '178(3)',
      paginas: '261-268',
      pmid: '18511703',
      doi: '10.1164/rccm.200712-1829OC',
    },
    {
      papel: 'propriedades',
      autores: 'Hermans G, Clerckx B, Vanhullebusch T, et al.',
      ano: 2012,
      titulo: 'Interobserver agreement of Medical Research Council sum-score and handgrip strength in the intensive care unit',
      periodico: 'Muscle & Nerve',
      volume: '45(1)',
      paginas: '18-25',
      pmid: '22190301',
      doi: '10.1002/mus.22219',
    },
    {
      papel: 'ponto-de-corte',
      autores: 'Turan Z, Topaloglu M, Ozyemisci Taskiran O',
      ano: 2020,
      titulo:
        'Medical Research Council-sumscore: a tool for evaluating muscle weakness in patients with post-intensive care syndrome',
      periodico: 'Critical Care',
      volume: '24(1)',
      paginas: '562',
      pmid: '32948221',
      doi: '10.1186/s13054-020-03282-x',
    },
  ],
};
