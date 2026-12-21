import type { DefinicaoEscala, ItemEscala, OpcaoResposta } from './tipos';

/*
 * Functional Status Score for the ICU (FSS-ICU).
 *
 * Cinco tarefas (rolar, supino para sentado, sentado para em pé, sentado à beira do
 * leito, marcha), cada uma de 0 a 7; total de 0 a 35 (Silva et al., 2017).
 * Níveis traduzidos pelo app a partir da Tabela 1 de Silva 2017 (escala de exemplo).
 * Os critérios específicos de cada tarefa e o texto oficial da versão brasileira estão
 * no site do grupo (Improve LTO) e não foram lidos. Implementada por decisão do André em 21/12/2026.
 */

const NIVEIS: OpcaoResposta[] = [
  { pontos: 0, rotulo: 'Incapaz', descricao: 'Não consegue tentar ou completar a tarefa por fraqueza' },
  { pontos: 1, rotulo: 'Dependência completa' },
  { pontos: 2, rotulo: 'Assistência máxima', descricao: 'Paciente realiza 25% ou menos do trabalho' },
  { pontos: 3, rotulo: 'Assistência moderada', descricao: 'Paciente realiza de 26% a 74% do trabalho' },
  { pontos: 4, rotulo: 'Assistência mínima', descricao: 'Paciente realiza 75% ou mais do trabalho' },
  { pontos: 5, rotulo: 'Apenas supervisão' },
  { pontos: 6, rotulo: 'Independência modificada' },
  { pontos: 7, rotulo: 'Independência completa' },
];

function tarefa(id: string, numero: string, enunciado: string): ItemEscala {
  return { id, numero, enunciado, opcoes: NIVEIS, textoConferido: false };
}

export const fssicu: DefinicaoEscala = {
  id: 'fss-icu',
  versao: '1.0.0',
  nome: 'Escala de Estado Funcional em UTI',
  nomeOriginal: 'Functional Status Score for the ICU',
  sigla: 'FSS-ICU',
  descricao: 'Função física em cinco tarefas de mobilidade, cada uma de 0 a 7; total de 0 a 35.',
  direitos:
    'Desenvolvida pelo grupo de Dale M. Needham (Johns Hopkins University). O instrumento e a versão brasileira são ' +
    'distribuídos gratuitamente pelo grupo (Improve LTO); a versão brasileira foi feita com autorização do autor sênior ' +
    '(Silva et al., 2017). Termos para uso em software não foram confirmados.',
  avisos: [
    'Os níveis foram traduzidos pelo app a partir do artigo da versão brasileira. Os critérios específicos de cada ' +
      'tarefa (por exemplo, a distância da marcha) estão na ficha oficial: pontue conforme ela.',
  ],
  dominios: [
    {
      id: 'tarefas',
      nome: 'Tarefas funcionais',
      itens: [
        tarefa('rolar', '1', 'Rolar'),
        tarefa('supino_sentado', '2', 'Transferência de supino para sentado'),
        tarefa('sentado_em_pe', '3', 'Transferência de sentado para em pé'),
        tarefa('sentado_beira_leito', '4', 'Sentado na beira do leito'),
        tarefa('marcha', '5', 'Marcha'),
      ],
    },
  ],
  interpretacao: {
    resumo: 'Escore de 0 a 35. Quanto maior, mais independente a função física.',
    faixas: [],
    notas: [
      'Diferença mínima importante estimada entre 2,0 e 5,0 pontos (Huang et al., 2016).',
      'Efeito teto de 16% na validação brasileira (Alves et al., 2019).',
    ],
  },
  referencias: [
    {
      papel: 'propriedades',
      autores: 'Huang M, Chan KS, Zanni JM, Parry SM, Neto SCGB, Neto JAA, da Silva VZM, Kho ME, Needham DM',
      ano: 2016,
      titulo:
        'Functional Status Score for the ICU: an international clinimetric analysis of validity, responsiveness, and minimal important difference',
      periodico: 'Critical Care Medicine',
      volume: '44(12)',
      paginas: 'e1155-e1164',
      pmid: '27488220',
      doi: '10.1097/CCM.0000000000001949',
    },
    {
      papel: 'validacao-brasileira',
      autores: 'Silva VZM, Araújo JA, Cipriano G, Pinedo M, Needham DM, Zanni JM, Guimarães FS',
      ano: 2017,
      titulo: 'Brazilian version of the Functional Status Score for the ICU: translation and cross-cultural adaptation',
      periodico: 'Revista Brasileira de Terapia Intensiva',
      volume: '29(1)',
      paginas: '34-38',
      pmid: '28444070',
      doi: '10.5935/0103-507X.20170006',
    },
    {
      papel: 'validacao-brasileira',
      autores: 'Alves GAA, Martinez BP, Lunardi AC',
      ano: 2019,
      titulo:
        'Assessment of the measurement properties of the Brazilian versions of the Functional Status Score for the ICU and the Functional Independence Measure in critically ill patients in the intensive care unit',
      periodico: 'Revista Brasileira de Terapia Intensiva',
      volume: '31(4)',
      paginas: '521-528',
      pmid: '31967227',
      doi: '10.5935/0103-507X.20190065',
    },
  ],
};
