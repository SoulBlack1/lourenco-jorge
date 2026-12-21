import { item, op } from './ajudantes';
import type { DefinicaoEscala } from './tipos';

/*
 * Escala de sedação de Ramsay.
 *
 * Seis níveis (Ramsay et al., 1974): 1 a 3 com o paciente acordado, 4 a 6 dormindo,
 * conforme a resposta a uma batida leve na glabela ou a um estímulo sonoro alto.
 * Texto em português do app, a partir das definições do artigo original (não relido
 * nesta conferência): marcado para conferência.
 */
export const ramsay: DefinicaoEscala = {
  id: 'ramsay',
  versao: '1.0.0',
  nome: 'Escala de Sedação de Ramsay',
  nomeOriginal: 'Ramsay Sedation Scale',
  descricao: 'Nível de sedação em seis níveis, de 1 (ansioso ou agitado) a 6 (sem resposta).',
  direitos: 'Escala publicada por Ramsay et al. (1974) no British Medical Journal, de uso livre.',
  avisos: ['Texto em português do app. Conferir com a definição original de Ramsay et al. (1974).'],
  dominios: [
    {
      id: 'nivel',
      nome: 'Nível de sedação',
      itens: [
        item('nivel', '1', 'Nível de Ramsay', [
          op(1, 'Ansioso, agitado ou inquieto', 'Acordado'),
          op(2, 'Cooperativo, orientado e tranquilo', 'Acordado'),
          op(3, 'Responde só a comandos', 'Acordado'),
          op(4, 'Resposta rápida', 'Dormindo; responde rápido a batida leve na glabela ou a estímulo sonoro alto'),
          op(5, 'Resposta lenta', 'Dormindo; responde lentamente a batida leve na glabela ou a estímulo sonoro alto'),
          op(6, 'Sem resposta', 'Dormindo; não responde aos mesmos estímulos'),
        ], false),
      ],
    },
  ],
  interpretacao: {
    resumo: 'Níveis 1 a 3: acordado. Níveis 4 a 6: dormindo, pela resposta ao estímulo.',
    faixas: [
      { minimo: 1, maximo: 3, texto: 'Acordado.' },
      { minimo: 4, maximo: 6, texto: 'Dormindo.' },
    ],
    notas: [
      'O artigo original não define um nível-alvo. A meta de sedação segue a prescrição e o protocolo da unidade.',
      'A ficha do site usa "estímulo tátil ou doloroso" nos níveis 4 e 5; o original usa batida leve na glabela ou estímulo sonoro alto.',
    ],
  },
  referencias: [
    {
      papel: 'original',
      autores: 'Ramsay MA, Savege TM, Simpson BR, Goodwin R',
      ano: 1974,
      titulo: 'Controlled sedation with alphaxalone-alphadolone',
      periodico: 'British Medical Journal',
      volume: '2(5920)',
      paginas: '656-659',
      pmid: '4835444',
      doi: '10.1136/bmj.2.5920.656',
    },
  ],
};
