import { item, op } from './ajudantes';
import type { DefinicaoEscala } from './tipos';

/*
 * Behavioral Pain Scale (BPS), escala comportamental de dor para pacientes em
 * ventilação mecânica.
 *
 * Três itens de 1 a 4 (expressão facial, membros superiores, adaptação à ventilação
 * mecânica), total de 3 (sem dor) a 12 (Payen et al., 2001, resumo conferido).
 * Descritores conferidos pela Tabela 1 de Morete et al. (2014), versão brasileira,
 * lida no texto em inglês (PMC4304465). O texto em português da Tabela 1 não foi lido,
 * então os rótulos ficam marcados para conferência.
 */
export const bps: DefinicaoEscala = {
  id: 'bps',
  versao: '1.0.0',
  nome: 'Escala Comportamental de Dor',
  nomeOriginal: 'Behavioral Pain Scale',
  sigla: 'BPS',
  descricao: 'Dor em pacientes sedados e em ventilação mecânica, por três comportamentos. Vai de 3 (sem dor) a 12.',
  direitos:
    'Escala de Payen et al. (2001). A versão brasileira foi traduzida com autorização do autor (Morete et al., 2014). ' +
    'Termos para uso em software não foram publicados.',
  avisos: [
    'Os rótulos em português seguem o conteúdo da Tabela 1 de Morete et al. (2014), conferida na versão em inglês do ' +
      'artigo. Conferir a redação na versão em português.',
  ],
  dominios: [
    {
      id: 'comportamentos',
      nome: 'Comportamentos',
      itens: [
        item('facial', '1', 'Expressão facial', [
          op(1, 'Relaxada'),
          op(2, 'Parcialmente tensa', 'Por exemplo, abaixa a sobrancelha'),
          op(3, 'Totalmente tensa', 'Por exemplo, fecha os olhos'),
          op(4, 'Faz careta', 'Presença de sulco perilabial, testa franzida e pálpebras ocluídas'),
        ], false),
        item('membros_superiores', '2', 'Membros superiores', [
          op(1, 'Sem movimento'),
          op(2, 'Com flexão parcial'),
          op(3, 'Com flexão total e flexão dos dedos'),
          op(4, 'Com retração permanente', 'Totalmente contraídos'),
        ], false),
        item('ventilacao', '3', 'Adaptação à ventilação mecânica', [
          op(1, 'Tolera movimentos'),
          op(2, 'Tosse com movimentos'),
          op(3, 'Briga com o ventilador'),
          op(4, 'Incapaz de controlar a ventilação mecânica'),
        ], false),
      ],
    },
  ],
  interpretacao: {
    resumo: 'Vai de 3 (sem dor) a 12 (dor máxima).',
    faixas: [],
    notas: [
      'O estudo original não definiu ponto de corte. Em procedimentos dolorosos, a média foi 4,9 contra 3,5 em ' +
        'procedimentos não dolorosos (Payen et al., 2001).',
      'Na versão brasileira, o coeficiente de correlação intraclasse entre avaliadores foi 0,807 (Morete et al., 2014).',
    ],
  },
  referencias: [
    {
      papel: 'original',
      autores: 'Payen JF, Bru O, Bosson JL, Lagrasta A, Novel E, Deschaux I, Lavagne P, Jacquot C',
      ano: 2001,
      titulo: 'Assessing pain in critically ill sedated patients by using a behavioral pain scale',
      periodico: 'Critical Care Medicine',
      volume: '29(12)',
      paginas: '2258-2263',
      pmid: '11801819',
      doi: '10.1097/00003246-200112000-00004',
    },
    {
      papel: 'validacao-brasileira',
      autores: 'Morete MC, Mofatto SC, Pereira CA, Silva AP, Odierna MT',
      ano: 2014,
      titulo: 'Translation and cultural adaptation of the Brazilian Portuguese version of the Behavioral Pain Scale',
      periodico: 'Revista Brasileira de Terapia Intensiva',
      volume: '26(4)',
      paginas: '373-378',
      pmid: '25607266',
      doi: '10.5935/0103-507X.20140057',
    },
  ],
};
