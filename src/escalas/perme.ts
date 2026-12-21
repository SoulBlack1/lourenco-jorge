import type { DefinicaoEscala, ItemEscala, OpcaoResposta } from './tipos';

/*
 * Perme Intensive Care Unit Mobility Score (Perme Escore, versão brasileira).
 *
 * Fontes conferidas (ver docs/escalas/perme.md para o detalhe):
 * - Perme et al., 2014 (escala original): 15 itens em 7 categorias, escore 0–32;
 *   itens 1–8 de sim/não; itens 9–14: 0 = assistência total (<25% do esforço do
 *   paciente) e 3 = assistência mínima (>75% do esforço); item 15 de 0 a 3 pela
 *   distância percorrida em 2 minutos; força funcional com ~20° de flexão de quadril
 *   e ~45° de flexão de ombro.
 * - Kawaguchi et al., 2016 (versão brasileira): faixas por item da Tabela 2
 *   (item 1: 0–2; itens 2–6: 0–1; itens 7 e 8 pontuados por lado, 0–1 cada;
 *   itens 9–15: 0–3); item 6 = infusão intravenosa contínua.
 *
 * O texto dos níveis 1 e 2 dos itens 9–14, as faixas de distância do item 15 e a
 * redação exata do item 5 estão só nas figuras/anexo das publicações, que não
 * puderam ser lidos. Esses itens ficam marcados com `textoConferido: false` e a
 * tela avisa o avaliador para seguir a ficha oficial.
 */

const BARREIRA: OpcaoResposta[] = [
  { pontos: 0, rotulo: 'Sim' },
  { pontos: 1, rotulo: 'Não' },
];

const SIM_NAO: OpcaoResposta[] = [
  { pontos: 0, rotulo: 'Não' },
  { pontos: 1, rotulo: 'Sim' },
];

const NIVEIS_ASSISTENCIA: OpcaoResposta[] = [
  {
    pontos: 0,
    rotulo: 'Assistência total',
    descricao: 'O paciente realiza menos de 25% do esforço.',
  },
  {
    pontos: 1,
    rotulo: '1 ponto',
    descricao: 'Nível intermediário de assistência. Use o critério da ficha oficial.',
  },
  {
    pontos: 2,
    rotulo: '2 pontos',
    descricao: 'Nível intermediário de assistência. Use o critério da ficha oficial.',
  },
  {
    pontos: 3,
    rotulo: 'Assistência mínima',
    descricao: 'O paciente realiza mais de 75% do esforço.',
  },
];

function itemAssistencia(id: string, numero: string, enunciado: string): ItemEscala {
  return { id, numero, enunciado, opcoes: NIVEIS_ASSISTENCIA, textoConferido: false };
}

export const perme: DefinicaoEscala = {
  id: 'perme',
  versao: '1.0.0',
  nome: 'Perme Escore',
  nomeOriginal: 'Perme Intensive Care Unit Mobility Score',
  sigla: 'Perme',
  descricao:
    'Mede a mobilidade do paciente na UTI, da capacidade de seguir comandos até a distância percorrida em 2 minutos. ' +
    '15 itens em 7 categorias, escore de 0 a 32: quanto maior, maior a mobilidade e menor a necessidade de assistência.',
  direitos:
    'Os direitos da escala são dos autores (Perme e colaboradores). A versão brasileira foi traduzida e adaptada com ' +
    'autorização dos autores originais (Kawaguchi et al., 2016). Não foram encontrados termos publicados para uso em software.',
  avisos: [
    'O texto dos níveis 1 e 2 dos itens 9 a 14, as faixas de distância do item 15 e a redação do item 5 ainda não foram ' +
      'conferidos com a ficha oficial. Nesses itens, pontue conforme a ficha publicada por Kawaguchi et al. (2016).',
  ],
  dominios: [
    {
      id: 'estado-mental',
      nome: 'Estado mental',
      itens: [
        {
          id: 'item01_alerta',
          numero: '1',
          enunciado: 'Nível de alerta no contato inicial',
          opcoes: [
            { pontos: 0, rotulo: 'Não responsivo' },
            { pontos: 1, rotulo: 'Letárgico' },
            { pontos: 2, rotulo: 'Acordado e alerta' },
          ],
          textoConferido: true,
        },
        {
          id: 'item02_comandos',
          numero: '2',
          enunciado: 'Consegue seguir 2 de 3 comandos',
          instrucao: 'Exemplo de comando: abrir e fechar os olhos.',
          opcoes: SIM_NAO,
          textoConferido: true,
        },
      ],
    },
    {
      id: 'barreiras',
      nome: 'Potenciais barreiras à mobilidade',
      itens: [
        {
          id: 'item03_ventilacao',
          numero: '3',
          enunciado: 'Assistência ventilatória (ventilação mecânica invasiva ou não invasiva)',
          opcoes: BARREIRA,
          textoConferido: true,
        },
        {
          id: 'item04_dor',
          numero: '4',
          enunciado: 'Dor',
          instrucao: 'Marque "Sim" também quando o paciente não consegue relatar a dor.',
          opcoes: BARREIRA,
          textoConferido: true,
        },
        {
          id: 'item05_dispositivos',
          numero: '5',
          enunciado: 'Dispositivos externos que podem limitar a mobilidade (linhas, cateteres, drenos, sondas)',
          opcoes: BARREIRA,
          textoConferido: false,
        },
        {
          id: 'item06_infusao',
          numero: '6',
          enunciado: 'Infusão intravenosa contínua',
          opcoes: BARREIRA,
          textoConferido: true,
        },
      ],
    },
    {
      id: 'forca-funcional',
      nome: 'Força funcional',
      itens: [
        {
          id: 'item07_perna_direita',
          numero: '7D',
          enunciado: 'Perna direita: eleva contra a gravidade (cerca de 20° de flexão de quadril) com o joelho estendido',
          instrucao: 'Paciente em posição semirreclinada.',
          opcoes: SIM_NAO,
          textoConferido: true,
        },
        {
          id: 'item07_perna_esquerda',
          numero: '7E',
          enunciado: 'Perna esquerda: eleva contra a gravidade (cerca de 20° de flexão de quadril) com o joelho estendido',
          instrucao: 'Paciente em posição semirreclinada.',
          opcoes: SIM_NAO,
          textoConferido: true,
        },
        {
          id: 'item08_braco_direito',
          numero: '8D',
          enunciado: 'Braço direito: eleva contra a gravidade (cerca de 45° de flexão de ombro) com o cotovelo estendido',
          opcoes: SIM_NAO,
          textoConferido: true,
        },
        {
          id: 'item08_braco_esquerdo',
          numero: '8E',
          enunciado: 'Braço esquerdo: eleva contra a gravidade (cerca de 45° de flexão de ombro) com o cotovelo estendido',
          opcoes: SIM_NAO,
          textoConferido: true,
        },
      ],
    },
    {
      id: 'mobilidade-leito',
      nome: 'Mobilidade no leito',
      itens: [
        itemAssistencia('item09_supino_sentado', '9', 'Supino para sentado'),
        itemAssistencia('item10_equilibrio_sentado', '10', 'Equilíbrio estático sentado'),
      ],
    },
    {
      id: 'transferencias',
      nome: 'Transferências',
      itens: [
        itemAssistencia('item11_sentado_em_pe', '11', 'Sentado para em pé'),
        itemAssistencia('item12_equilibrio_em_pe', '12', 'Equilíbrio estático em pé'),
        itemAssistencia('item13_cama_cadeira', '13', 'Transferência da cama para a cadeira ou da cadeira para a cama'),
      ],
    },
    {
      id: 'marcha',
      nome: 'Marcha',
      itens: [itemAssistencia('item14_marcha', '14', 'Marcha, com ou sem dispositivo auxiliar')],
    },
    {
      id: 'resistencia',
      nome: 'Resistência',
      itens: [
        {
          id: 'item15_distancia_2min',
          numero: '15',
          enunciado: 'Distância percorrida em 2 minutos',
          instrucao: 'Inclui pausas sentado ou em pé; com ou sem dispositivo auxiliar.',
          opcoes: [0, 1, 2, 3].map((pontos) => ({
            pontos,
            rotulo: `${pontos} ${pontos === 1 ? 'ponto' : 'pontos'}`,
            descricao: 'Use a faixa de distância da ficha oficial.',
          })),
          textoConferido: false,
        },
      ],
    },
  ],
  interpretacao: {
    resumo:
      'Escore de 0 a 32. Pontuação alta indica alta mobilidade e menor necessidade de assistência; pontuação baixa indica ' +
      'baixa mobilidade e maior necessidade de assistência.',
    faixas: [],
    notas: [
      'Não há pontos de corte de classificação adotados no app.',
      'Diferença mínima clinicamente importante: 7 pontos (AUC 0,96), em 1.200 pacientes de quatro UTIs brasileiras (Nawa et al., 2023).',
    ],
  },
  referencias: [
    {
      papel: 'original',
      autores: 'Perme C, Nawa RK, Winkelman C, Masud F',
      ano: 2014,
      titulo:
        'A tool to assess mobility status in critically ill patients: the Perme Intensive Care Unit Mobility Score',
      periodico: 'Methodist DeBakey Cardiovascular Journal',
      volume: '10(1)',
      paginas: '41-49',
      pmid: '24932363',
      doi: '10.14797/mdcj-10-1-41',
    },
    {
      papel: 'validacao-brasileira',
      autores: 'Kawaguchi YMF, Nawa RK, Figueiredo TB, Martins L, Pires-Neto RC',
      ano: 2016,
      titulo:
        'Perme Intensive Care Unit Mobility Score and ICU Mobility Scale: translation into Portuguese and cross-cultural adaptation for use in Brazil',
      periodico: 'Jornal Brasileiro de Pneumologia',
      volume: '42(6)',
      paginas: '429-434',
      pmid: '28117473',
      doi: '10.1590/S1806-37562015000000301',
    },
    {
      papel: 'propriedades',
      autores:
        'Nawa RK, De Camillis MLF, Buttignol M, Kutchak FM, Pacheco EC, Gonçalves LHR, Garcia LMC, Timenetsky KT, Forgiarini LA',
      ano: 2023,
      titulo:
        'Clinimetric properties of the Perme Intensive Care Unit Mobility Score: a multicenter study for minimum important difference and responsiveness analysis',
      periodico: 'Colombia Médica',
      volume: '54(3)',
      paginas: 'e2005580',
      pmid: '38089826',
      doi: '10.25100/cm.v54i3.5580',
    },
  ],
};
