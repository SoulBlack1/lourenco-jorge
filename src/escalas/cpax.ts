import type { DefinicaoEscala, ItemEscala, OpcaoResposta } from './tipos';

/*
 * Chelsea Critical Care Physical Assessment tool (CPAx).
 *
 * Dez componentes, cada um numa escala de Guttman de 6 pontos, de 0 (dependência
 * completa) a 5 (independência); total de 0 a 50 (Corner 2014). Nomes dos componentes
 * conforme a Tabela 3 de Corner 2016. Os descritores de cada nível são do Chelsea and
 * Westminster NHS Foundation Trust e não foram lidos; a versão brasileira é a
 * "Avaliação Física em Cuidados Intensivos Chelsea" (Martins Faria 2025), também não lida.
 * Implementada por decisão do André em 21/12/2026.
 */

const NIVEIS: OpcaoResposta[] = [
  { pontos: 0, rotulo: '0', descricao: 'Dependência completa' },
  { pontos: 1, rotulo: '1' },
  { pontos: 2, rotulo: '2' },
  { pontos: 3, rotulo: '3' },
  { pontos: 4, rotulo: '4' },
  { pontos: 5, rotulo: '5', descricao: 'Independência' },
];

function componente(id: string, numero: string, enunciado: string): ItemEscala {
  return { id, numero, enunciado, opcoes: NIVEIS, textoConferido: false };
}

export const cpax: DefinicaoEscala = {
  id: 'cpax',
  versao: '1.0.0',
  nome: 'Avaliação Física em Cuidados Intensivos Chelsea',
  nomeOriginal: 'Chelsea Critical Care Physical Assessment tool',
  sigla: 'CPAx',
  descricao: 'Função física em dez componentes, cada um de 0 (dependência completa) a 5 (independência); total de 0 a 50.',
  direitos:
    '© Chelsea and Westminster NHS Foundation Trust, desenvolvida por Corner e colaboradores. Não há termos de uso ' +
    'publicados. Versão brasileira: Martins Faria et al. (2025), com a autora original entre os coautores.',
  avisos: [
    'Os descritores de cada nível (1 a 4) não estão no app. Pontue conforme a ficha oficial da CPAx ou da versão ' +
      'brasileira (Martins Faria et al., 2025).',
  ],
  dominios: [
    {
      id: 'componentes',
      nome: 'Componentes',
      itens: [
        componente('funcao_respiratoria', '1', 'Função respiratória'),
        componente('tosse', '2', 'Tosse'),
        componente('mobilidade_leito', '3', 'Movimentação no leito'),
        componente('supino_sentado', '4', 'Supino para sentado na beira do leito'),
        componente('sentado_dinamico', '5', 'Equilíbrio sentado dinâmico'),
        componente('equilibrio_em_pe', '6', 'Equilíbrio em pé'),
        componente('sentado_em_pe', '7', 'Sentado para em pé'),
        componente('leito_cadeira', '8', 'Transferência do leito para a cadeira'),
        componente('passos', '9', 'Dar passos'),
        componente('preensao', '10', 'Força de preensão'),
      ],
    },
  ],
  interpretacao: {
    resumo: 'Escore de 0 a 50. Quanto maior, mais independente a função física.',
    faixas: [],
    notas: [
      'Em 499 pacientes, o escore na alta da UTI diferiu entre os destinos de alta hospitalar; efeito teto de 0,8% e chão de 3,2% (Corner et al., 2014).',
    ],
  },
  referencias: [
    {
      papel: 'original',
      autores: 'Corner EJ, Wood H, Englebretsen C, Thomas A, Grant RL, Nikoletou D, Soni N',
      ano: 2013,
      titulo:
        'The Chelsea critical care physical assessment tool (CPAx): validation of an innovative new tool to measure physical morbidity in the general adult critical care population; an observational proof-of-concept pilot study',
      periodico: 'Physiotherapy',
      volume: '99(1)',
      paginas: '33-41',
      pmid: '23219649',
      doi: '10.1016/j.physio.2012.01.003',
    },
    {
      papel: 'propriedades',
      autores: 'Corner EJ, Soni N, Handy JM, Brett SJ',
      ano: 2014,
      titulo:
        'Construct validity of the Chelsea critical care physical assessment tool: an observational study of recovery from critical illness',
      periodico: 'Critical Care',
      volume: '18(2)',
      paginas: 'R55',
      pmid: '24669784',
      doi: '10.1186/cc13801',
    },
    {
      papel: 'validacao-brasileira',
      autores: 'Martins Faria L, de Fátima Faria Barbosa S, Corner EJ, Forgiarini Junior LA',
      ano: 2025,
      titulo:
        'Brazilian version of the Chelsea Critical Care Physical Assessment: translation, cross-cultural adaptation and evaluation of its clinimetric properties',
      periodico: 'Critical Care Science',
      volume: '37',
      paginas: 'e20250033',
      pmid: '40298737',
      doi: '10.62675/2965-2774.20250033',
    },
  ],
};
