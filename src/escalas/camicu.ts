import type { DefinicaoEscala, OpcaoResposta } from './tipos';

/*
 * Confusion Assessment Method for the ICU (CAM-ICU).
 *
 * Estrutura conferida na ficha da CAM-ICU (cópia da UCSF, © 2002 E. Wesley Ely e
 * Vanderbilt University): característica 1 (início agudo ou curso flutuante),
 * 2 (desatenção: mais de 2 erros no teste das letras), 3 (nível de consciência
 * alterado: RASS diferente de zero) e 4 (pensamento desorganizado: mais de 1 erro
 * somando perguntas e comando). Positiva quando 1 e 2 estão presentes e mais 3 ou 4.
 * Os enunciados em português são do app; a versão brasileira oficial (Salluh e
 * Dal-Pizzol, icudelirium.org) não foi lida. Implementada por decisão do André em 21/12/2026.
 */

const PRESENTE: OpcaoResposta[] = [
  { pontos: 0, rotulo: 'Ausente' },
  { pontos: 1, rotulo: 'Presente' },
];

export const camicu: DefinicaoEscala = {
  id: 'cam-icu',
  versao: '1.0.0',
  nome: 'Método de Avaliação da Confusão na UTI',
  nomeOriginal: 'Confusion Assessment Method for the ICU',
  sigla: 'CAM-ICU',
  descricao: 'Rastreio de delirium em quatro características. O resultado é positivo ou negativo.',
  direitos:
    'Copyright © 2002, E. Wesley Ely, MD, MPH e Vanderbilt University, todos os direitos reservados. A tradução para ' +
    'o português foi feita por Salluh e Dal-Pizzol e validada no Brasil por Gusmão-Flores et al. (2011).',
  avisos: [
    'Os enunciados em português são do app. Aplique os testes (sequência de letras, perguntas e comando) conforme a ' +
      'ficha brasileira oficial da CAM-ICU.',
    'No estudo brasileiro, só pacientes com RASS de −3 ou mais foram avaliados (Gusmão-Flores et al., 2011).',
  ],
  pontuacao: {
    modo: 'regra',
    minimo: 0,
    maximo: 1,
    calcular: (r) => (r.c1_inicio_agudo === 1 && r.c2_desatencao === 1 && (r.c3_consciencia === 1 || r.c4_pensamento === 1) ? 1 : 0),
  },
  dominios: [
    {
      id: 'caracteristicas',
      nome: 'Características',
      itens: [
        {
          id: 'c1_inicio_agudo',
          numero: '1',
          enunciado: 'Início agudo ou curso flutuante',
          instrucao:
            'Presente se o estado mental está diferente do basal, ou se houve flutuação nas últimas 24 horas (RASS, Glasgow ou avaliação de delirium anterior).',
          opcoes: PRESENTE,
          textoConferido: false,
        },
        {
          id: 'c2_desatencao',
          numero: '2',
          enunciado: 'Desatenção',
          instrucao: 'Presente com mais de 2 erros no teste de atenção com letras.',
          opcoes: PRESENTE,
          textoConferido: false,
        },
        {
          id: 'c3_consciencia',
          numero: '3',
          enunciado: 'Nível de consciência alterado',
          instrucao: 'Presente se o RASS atual for diferente de zero.',
          opcoes: PRESENTE,
          textoConferido: false,
        },
        {
          id: 'c4_pensamento',
          numero: '4',
          enunciado: 'Pensamento desorganizado',
          instrucao: 'Presente com mais de 1 erro somando as perguntas de sim ou não e o comando.',
          opcoes: PRESENTE,
          textoConferido: false,
        },
      ],
    },
  ],
  interpretacao: {
    resumo: 'Positiva (delirium presente) quando as características 1 e 2 estão presentes e mais a 3 ou a 4.',
    faixas: [
      { minimo: 0, maximo: 0, texto: 'CAM-ICU negativa: sem delirium.' },
      { minimo: 1, maximo: 1, texto: 'CAM-ICU positiva: delirium presente.' },
    ],
    notas: [
      'Na validação brasileira, sensibilidade 72,5% e especificidade 96,2% contra o DSM-IV, em 119 pacientes (Gusmão-Flores et al., 2011).',
    ],
  },
  referencias: [
    {
      papel: 'original',
      autores: 'Ely EW, Inouye SK, Bernard GR, et al.',
      ano: 2001,
      titulo:
        'Delirium in mechanically ventilated patients: validity and reliability of the confusion assessment method for the intensive care unit (CAM-ICU)',
      periodico: 'JAMA',
      volume: '286(21)',
      paginas: '2703-2710',
      pmid: '11730446',
      doi: '10.1001/jama.286.21.2703',
    },
    {
      papel: 'validacao-brasileira',
      autores: 'Gusmão-Flores D, Salluh JIF, Dal-Pizzol F, et al.',
      ano: 2011,
      titulo:
        'The validity and reliability of the Portuguese versions of three tools used to diagnose delirium in critically ill patients',
      periodico: 'Clinics (São Paulo)',
      volume: '66(11)',
      paginas: '1917-1922',
      pmid: '22086522',
      doi: '10.1590/S1807-59322011001100011',
    },
  ],
};
