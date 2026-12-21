import type { DefinicaoEscala, ItemEscala, OpcaoResposta } from './tipos';

/*
 * Perme Intensive Care Unit Mobility Score (Perme Escore, versão brasileira).
 *
 * Texto dos itens, opções e instruções conforme o anexo em português de
 * Kawaguchi et al., 2016 (J Bras Pneumol 42(6), Anexo: Quadro 2, instruções;
 * Quadro 3, ficha de pontuação), traduzido com permissão de Perme et al. e do
 * Methodist Hospital. Estrutura e faixas também conferidas em Perme et al., 2014
 * e na Tabela 2 de Kawaguchi et al., 2016. Ver docs/escalas/perme.md.
 */

const SIM_ZERO: OpcaoResposta[] = [
  { pontos: 0, rotulo: 'Sim' },
  { pontos: 1, rotulo: 'Não' },
];

const NAO_ZERO: OpcaoResposta[] = [
  { pontos: 0, rotulo: 'Não' },
  { pontos: 1, rotulo: 'Sim' },
];

const NIVEIS_ASSISTENCIA: OpcaoResposta[] = [
  { pontos: 0, rotulo: 'Não avaliado ou assistência total', descricao: 'Paciente realiza menos de 25% do esforço.' },
  { pontos: 1, rotulo: 'Máxima assistência', descricao: 'Paciente realiza de 25% a 50% do esforço.' },
  { pontos: 2, rotulo: 'Moderada assistência', descricao: 'Paciente realiza de 50% a 75% do esforço.' },
  { pontos: 3, rotulo: 'Mínima assistência ou supervisão', descricao: 'Paciente realiza mais de 75% do esforço.' },
];

const BARREIRA_A_QUALQUER_MOMENTO =
  'Considere a barreira se presente no contato inicial ou a qualquer momento durante as atividades de mobilidade.';

function itemAssistencia(id: string, numero: string, enunciado: string, instrucao: string): ItemEscala {
  return { id, numero, enunciado, instrucao, opcoes: NIVEIS_ASSISTENCIA, textoConferido: true };
}

const INSTRUCAO_PERNA =
  'Pedir que levante cada perna separadamente, com o joelho estendido, contra a gravidade, até cerca de 20° de flexão ' +
  'de quadril. O paciente deve estar em supino ou semirreclinado; caso contrário, a pontuação é zero.';

const INSTRUCAO_BRACO =
  'Pedir que levante cada braço separadamente, com o cotovelo estendido, contra a gravidade, até cerca de 45° de ' +
  'flexão de ombro. O paciente deve estar em supino ou sentado.';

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
    'Os direitos da escala são dos autores (Perme e colaboradores) e do Methodist Hospital. A versão brasileira foi ' +
    'traduzida e adaptada com autorização dos autores originais (Kawaguchi et al., 2016). Não foram encontrados termos ' +
    'publicados para uso em software.',
  dominios: [
    {
      id: 'estado-mental',
      nome: 'Estado mental',
      itens: [
        {
          id: 'item01_alerta',
          numero: '1',
          enunciado: 'Estado de alerta no começo da avaliação',
          instrucao: 'Observado na chegada e na intervenção inicial com o avaliador.',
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
          enunciado: 'O paciente consegue seguir 2 entre 3 comandos?',
          instrucao:
            'Pedir 3 comandos consecutivos. Com fraqueza evidente das extremidades, use: pisque os olhos, mostre a língua, ' +
            'mexa a cabeça para cima e para baixo.',
          opcoes: NAO_ZERO,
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
          enunciado: 'O paciente está em ventilação mecânica ou ventilação não invasiva?',
          instrucao: `Inclui suporte por tubo endotraqueal, traqueostomia ou máscara. ${BARREIRA_A_QUALQUER_MOMENTO}`,
          opcoes: SIM_ZERO,
          textoConferido: true,
        },
        {
          id: 'item04_dor',
          numero: '4',
          enunciado: 'Dor',
          instrucao: `Dor sentida em qualquer momento durante as atividades de mobilidade. ${BARREIRA_A_QUALQUER_MOMENTO}`,
          opcoes: [
            { pontos: 0, rotulo: 'Incapaz de determinar dor ou o paciente indica sentir dor' },
            { pontos: 1, rotulo: 'Sem dor' },
          ],
          textoConferido: true,
        },
        {
          id: 'item05_dispositivos',
          numero: '5',
          enunciado: 'O paciente apresenta 2 ou mais dos seguintes dispositivos?',
          instrucao:
            'Dispositivos de oxigenoterapia, cateter de Foley, TOT, traqueostomia, cateter central, cateter periférico, ' +
            'pressão arterial invasiva, cateter de diálise, CCIP, SGP, SJP, sonda nasogástrica, dreno de tórax, marcapasso ' +
            'temporário, cateter de artéria pulmonar, cateter epidural (PCA), BIA, DAVE, TSRC, ventriculostomia, dreno lombar, ' +
            'curativo a vácuo (VAC) ou outros. Conte os conectados ao corpo mesmo sem uso (ex.: cateter central não conectado, ' +
            `cateter de diálise fora da diálise). ${BARREIRA_A_QUALQUER_MOMENTO}`,
          opcoes: SIM_ZERO,
          textoConferido: true,
        },
        {
          id: 'item06_infusao',
          numero: '6',
          enunciado: 'O paciente está em infusão endovenosa contínua?',
          instrucao:
            'Ex.: vasopressores, inotrópicos, insulina, antiarrítmicos, sedação, antibióticos, fluidos, reposição de ' +
            `eletrólitos, transfusão de sangue. ${BARREIRA_A_QUALQUER_MOMENTO}`,
          opcoes: SIM_ZERO,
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
          enunciado: 'Perna direita: ergue contra a gravidade cerca de 20°, com o joelho estendido?',
          instrucao: INSTRUCAO_PERNA,
          opcoes: NAO_ZERO,
          textoConferido: true,
        },
        {
          id: 'item07_perna_esquerda',
          numero: '7E',
          enunciado: 'Perna esquerda: ergue contra a gravidade cerca de 20°, com o joelho estendido?',
          instrucao: INSTRUCAO_PERNA,
          opcoes: NAO_ZERO,
          textoConferido: true,
        },
        {
          id: 'item08_braco_direito',
          numero: '8D',
          enunciado: 'Braço direito: eleva contra a gravidade cerca de 45°, com o cotovelo estendido?',
          instrucao: INSTRUCAO_BRACO,
          opcoes: NAO_ZERO,
          textoConferido: true,
        },
        {
          id: 'item08_braco_esquerdo',
          numero: '8E',
          enunciado: 'Braço esquerdo: eleva contra a gravidade cerca de 45°, com o cotovelo estendido?',
          instrucao: INSTRUCAO_BRACO,
          opcoes: NAO_ZERO,
          textoConferido: true,
        },
      ],
    },
    {
      id: 'mobilidade-leito',
      nome: 'Mobilidade no leito',
      itens: [
        itemAssistencia(
          'item09_supino_sentado',
          '9',
          'Supino para sentado',
          'Pedir que passe de supino para sentado. Se não conseguir iniciar, oferecer assistência física e estímulo verbal e tátil para completar a tarefa.',
        ),
        itemAssistencia(
          'item10_equilibrio_sentado',
          '10',
          'Equilíbrio estático uma vez estabelecida a posição sentado à beira do leito',
          'Determinar o nível de assistência assim que o paciente assumir a posição sentada.',
        ),
      ],
    },
    {
      id: 'transferencias',
      nome: 'Transferências',
      itens: [
        itemAssistencia(
          'item11_sentado_em_pe',
          '11',
          'Sentado para em pé',
          'A partir de sentado na beira do leito, cadeira, cadeira de rodas ou poltrona, pedir que passe para a posição ortostática.',
        ),
        itemAssistencia(
          'item12_equilibrio_em_pe',
          '12',
          'Equilíbrio estático uma vez estabelecida a posição em pé',
          'Determinar o nível de assistência assim que o paciente assumir a posição ortostática.',
        ),
        itemAssistencia(
          'item13_cama_cadeira',
          '13',
          'Transferência do leito para a cadeira ou da cadeira para o leito',
          'Leito para cadeira, cadeira de rodas, maca ou poltrona, ou o caminho de volta. Se o paciente já estiver fora do leito e não retornar a ele, marque "Não avaliado".',
        ),
      ],
    },
    {
      id: 'marcha',
      nome: 'Marcha',
      itens: [
        itemAssistencia(
          'item14_marcha',
          '14',
          'Marcha',
          'Ciclo completo da marcha realizado diversas vezes, com ou sem andador, bengala ou outro dispositivo. Passos à beira do leito ou durante transferências não contam como marcha.',
        ),
      ],
    },
    {
      id: 'resistencia',
      nome: 'Endurance',
      itens: [
        {
          id: 'item15_distancia_2min',
          numero: '15',
          enunciado: 'Distância percorrida em 2 minutos',
          instrucao:
            'Independentemente do nível de assistência, com ou sem dispositivo. Cronometrar 2 minutos contínuos e registrar ' +
            'a distância total; pausas em pé ou sentado são permitidas e contam dentro dos 2 minutos.',
          opcoes: [
            { pontos: 0, rotulo: 'Incapaz de deambular ou não avaliado' },
            { pontos: 1, rotulo: 'Entre 1 e 15 metros' },
            { pontos: 2, rotulo: 'Entre 15 e 30 metros' },
            { pontos: 3, rotulo: '30 metros ou mais' },
          ],
          textoConferido: true,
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
