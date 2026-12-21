import { item, op } from './ajudantes';
import type { DefinicaoEscala } from './tipos';

/*
 * Escala de Braden para predição de risco de lesão por pressão.
 *
 * Seis subescalas (Bergstrom et al., 1987): percepção sensorial, umidade, atividade,
 * mobilidade e nutrição pontuam de 1 a 4; fricção e cisalhamento, de 1 a 3. Total 6 a 23;
 * quanto menor, maior o risco. Corte original: 16 (sensibilidade de 100% nos dois
 * estudos de Bergstrom 1987, resumo conferido no PubMed).
 * Os títulos dos níveis seguem a versão brasileira de Paranhos e Santos (1999), que não
 * foi lida no texto integral: todos os itens estão marcados para conferência.
 */
export const braden: DefinicaoEscala = {
  id: 'braden',
  versao: '1.0.0',
  nome: 'Escala de Braden',
  nomeOriginal: 'Braden Scale for Predicting Pressure Sore Risk',
  descricao: 'Risco de lesão por pressão em seis subescalas. Quanto menor o escore, maior o risco.',
  direitos:
    'Copyright de Barbara Braden e Nancy Bergstrom. Os autores liberam o uso clínico; termos para uso em software ' +
    'não foram confirmados. Versão brasileira de Paranhos e Santos (1999).',
  avisos: [
    'Os títulos dos níveis em português não foram conferidos no texto integral da versão brasileira (Paranhos e ' +
      'Santos, 1999). Conferir na ficha oficial.',
  ],
  dominios: [
    {
      id: 'subescalas',
      nome: 'Subescalas',
      itens: [
        item('percepcao', '1', 'Percepção sensorial', [
          op(1, 'Totalmente limitado'),
          op(2, 'Muito limitado'),
          op(3, 'Levemente limitado'),
          op(4, 'Nenhuma limitação'),
        ], false, { instrucao: 'Capacidade de reagir significativamente à pressão relacionada ao desconforto.' }),
        item('umidade', '2', 'Umidade', [
          op(1, 'Completamente molhada'),
          op(2, 'Muito molhada'),
          op(3, 'Ocasionalmente molhada'),
          op(4, 'Raramente molhada'),
        ], false, { instrucao: 'Nível em que a pele fica exposta à umidade.' }),
        item('atividade', '3', 'Atividade', [
          op(1, 'Acamado'),
          op(2, 'Confinado à cadeira'),
          op(3, 'Anda ocasionalmente'),
          op(4, 'Anda frequentemente'),
        ], false, { instrucao: 'Grau de atividade física.' }),
        item('mobilidade', '4', 'Mobilidade', [
          op(1, 'Totalmente imóvel'),
          op(2, 'Bastante limitado'),
          op(3, 'Levemente limitado'),
          op(4, 'Não apresenta limitações'),
        ], false, { instrucao: 'Capacidade de mudar e controlar a posição do corpo.' }),
        item('nutricao', '5', 'Nutrição', [
          op(1, 'Muito pobre'),
          op(2, 'Provavelmente inadequada'),
          op(3, 'Adequada'),
          op(4, 'Excelente'),
        ], false, { instrucao: 'Padrão usual de consumo alimentar.' }),
        item('friccao', '6', 'Fricção e cisalhamento', [
          op(1, 'Problema'),
          op(2, 'Problema em potencial'),
          op(3, 'Nenhum problema'),
        ], false),
      ],
    },
  ],
  interpretacao: {
    resumo: 'Vai de 6 a 23. Quanto menor, maior o risco de lesão por pressão.',
    faixas: [
      { minimo: 6, maximo: 16, texto: 'Em risco pelo corte original (≤ 16, Bergstrom et al., 1987).' },
      { minimo: 17, maximo: 23, texto: 'Abaixo do corte de risco original (Bergstrom et al., 1987).' },
    ],
    notas: [
      'No estudo original, o corte de 16 teve sensibilidade de 100% e especificidade de 64% a 90% (Bergstrom et al., 1987).',
      'Faixas de risco em quatro níveis (≤ 9, 10–12, 13–14, 15–18) são usadas em protocolos, mas não vêm do estudo ' +
        'original e não foram conferidas na fonte.',
    ],
  },
  referencias: [
    {
      papel: 'original',
      autores: 'Bergstrom N, Braden BJ, Laguzza A, Holman V',
      ano: 1987,
      titulo: 'The Braden Scale for Predicting Pressure Sore Risk',
      periodico: 'Nursing Research',
      volume: '36(4)',
      paginas: '205-210',
      pmid: '3299278',
    },
    {
      papel: 'validacao-brasileira',
      autores: 'Paranhos WY, Santos VLCG',
      ano: 1999,
      titulo: 'Avaliação de risco para úlceras de pressão por meio da Escala de Braden, na língua portuguesa',
      periodico: 'Revista da Escola de Enfermagem da USP',
      volume: '33(n. esp.)',
      paginas: '191-206',
    },
  ],
};
