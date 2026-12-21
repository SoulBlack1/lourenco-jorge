import { item, op } from './ajudantes';
import type { DefinicaoEscala } from './tipos';

/*
 * Escala de Coma de Glasgow com reatividade pupilar (GCS-P).
 *
 * Abertura ocular (1–4), resposta verbal (1–5) e resposta motora (1–6), Teasdale e
 * Jennett (1974): soma de 3 a 15. Escore de reatividade pupilar (PRS): número de
 * pupilas que não reagem à luz (0, 1 ou 2). GCS-P = GCS − PRS, de 1 a 15 (Brennan,
 * Murray e Teasdale, 2018, resumo conferido no PubMed). O resultado do app é o GCS-P;
 * o GCS sem pupilas aparece nas notas como GCS-P + PRS.
 * Os rótulos em português são do app, com a terminologia da revisão de 2014 (ao som,
 * à pressão); a versão brasileira oficial (glasgowcomascale.org) não foi lida.
 */
export const glasgow: DefinicaoEscala = {
  id: 'glasgow',
  versao: '1.0.0',
  nome: 'Escala de Coma de Glasgow com reatividade pupilar',
  nomeOriginal: 'Glasgow Coma Scale – Pupils score (GCS-P)',
  sigla: 'GCS-P',
  descricao: 'Nível de consciência (abertura ocular, resposta verbal e motora) menos a pontuação de pupilas que não reagem.',
  direitos:
    'Escala de Teasdale e Jennett (1974); a Universidade de Glasgow mantém o material oficial e as traduções em ' +
    'glasgowcomascale.org. Termos para uso em software não foram confirmados.',
  descricaoResultado: 'GCS-P de 1 a 15',
  avisos: [
    'Os rótulos em português são do app. Conferir com a versão brasileira oficial da Escala de Coma de Glasgow.',
    'Não há opção "não testável" (ex.: paciente intubado na resposta verbal); registre a limitação nas observações.',
  ],
  pontuacao: {
    modo: 'regra',
    minimo: 1,
    maximo: 15,
    calcular: (r) => (r.ocular ?? 0) + (r.verbal ?? 0) + (r.motora ?? 0) - (r.pupilas ?? 0),
  },
  dominios: [
    {
      id: 'ecg',
      nome: 'Escala de Coma de Glasgow',
      itens: [
        item('ocular', '1', 'Abertura ocular', [
          op(4, 'Espontânea'),
          op(3, 'Ao som'),
          op(2, 'À pressão'),
          op(1, 'Nenhuma'),
        ], false),
        item('verbal', '2', 'Resposta verbal', [
          op(5, 'Orientada'),
          op(4, 'Confusa'),
          op(3, 'Palavras'),
          op(2, 'Sons'),
          op(1, 'Nenhuma'),
        ], false),
        item('motora', '3', 'Melhor resposta motora', [
          op(6, 'Obedece a comandos'),
          op(5, 'Localiza'),
          op(4, 'Flexão normal'),
          op(3, 'Flexão anormal'),
          op(2, 'Extensão'),
          op(1, 'Nenhuma'),
        ], false),
      ],
    },
    {
      id: 'pupilas',
      nome: 'Reatividade pupilar',
      itens: [
        item('pupilas', '4', 'Pupilas que não reagem à luz', [
          op(0, 'Nenhuma', 'As duas pupilas reagem à luz'),
          op(1, 'Uma pupila', 'Uma pupila não reage à luz'),
          op(2, 'Duas pupilas', 'Nenhuma pupila reage à luz'),
        ], true, { instrucao: 'Pontos subtraídos do escore de Glasgow (Brennan et al., 2018).' }),
      ],
    },
  ],
  interpretacao: {
    resumo: 'O resultado é o GCS-P: soma de abertura ocular, verbal e motora (3 a 15) menos as pupilas que não reagem (0 a 2).',
    faixas: [],
    notas: [
      'GCS sem pupilas = GCS-P + número de pupilas que não reagem.',
      'No estudo de Brennan et al. (2018), a mortalidade foi de 51% com GCS 3 e de 74% com GCS-P 1.',
      'As faixas leve (13–15), moderado (9–12) e grave (≤ 8) se referem ao GCS, não ao GCS-P, e não vêm do artigo ' +
        'original de 1974.',
    ],
  },
  referencias: [
    {
      papel: 'original',
      autores: 'Teasdale G, Jennett B',
      ano: 1974,
      titulo: 'Assessment of coma and impaired consciousness. A practical scale',
      periodico: 'The Lancet',
      volume: '2(7872)',
      paginas: '81-84',
      pmid: '4136544',
      doi: '10.1016/s0140-6736(74)91639-0',
    },
    {
      papel: 'original',
      autores: 'Brennan PM, Murray GD, Teasdale GM',
      ano: 2018,
      titulo:
        'Simplifying the use of prognostic information in traumatic brain injury. Part 1: The GCS-Pupils score: an extended index of clinical severity',
      periodico: 'Journal of Neurosurgery',
      volume: '128(6)',
      paginas: '1612-1620',
      pmid: '29631516',
      doi: '10.3171/2017.12.JNS172780',
    },
  ],
};
