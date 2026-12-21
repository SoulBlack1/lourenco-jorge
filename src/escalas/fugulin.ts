import { item, op } from './ajudantes';
import type { DefinicaoEscala } from './tipos';

/*
 * Sistema de classificação de pacientes de Fugulin, com o complemento de Santos et al.
 *
 * Nove áreas de cuidado (Fugulin et al., 1994) mais três áreas para feridas (integridade
 * cutâneo-mucosa, curativo e tempo do curativo; Santos et al., 2007), de 1 a 4 cada,
 * total 12 a 48. É a versão da ficha do site.
 * O instrumento de 1994 não está online, e as tabelas de Fugulin 2005 e de Santos 2007
 * são imagens que não puderam ser lidas. O texto das 3 áreas novas segue a descrição do
 * texto de Santos et al. (2007); o das 9 áreas originais e as faixas de 12 a 48 não
 * foram conferidos. Fugulin et al. (2005) trazem as faixas da versão de 9 áreas.
 */
export const fugulin: DefinicaoEscala = {
  id: 'fugulin',
  versao: '1.0.0',
  nome: 'Sistema de classificação de pacientes de Fugulin',
  descricao: 'Grau de dependência do cuidado de enfermagem em 12 áreas, de 12 a 48.',
  direitos:
    'Instrumento de Fugulin et al. (1994), complementado por Santos et al. (2007); citado pelo COFEN para ' +
    'dimensionamento de pessoal. Termos para uso em software não foram publicados.',
  avisos: [
    'Os textos das 9 áreas originais e as faixas de 12 a 48 não foram conferidos na fonte. Conferir na ficha oficial ' +
      '(Fugulin et al., 1994; Santos et al., 2007).',
  ],
  dominios: [
    {
      id: 'areas',
      nome: 'Áreas de cuidado',
      itens: [
        item('estado_mental', '1', 'Estado mental', [
          op(1, 'Orientação no tempo e no espaço'),
          op(2, 'Períodos de desorientação no tempo e no espaço'),
          op(3, 'Períodos de inconsciência'),
          op(4, 'Inconsciente'),
        ], false),
        item('oxigenacao', '2', 'Oxigenação', [
          op(1, 'Não depende de oxigênio'),
          op(2, 'Uso intermitente de máscara ou cateter de oxigênio'),
          op(3, 'Uso contínuo de máscara ou cateter de oxigênio'),
          op(4, 'Ventilação mecânica'),
        ], false),
        item('sinais_vitais', '3', 'Sinais vitais', [
          op(1, 'Controle de rotina (8 horas)'),
          op(2, 'Controle em intervalos de 6 horas'),
          op(3, 'Controle em intervalos de 4 horas'),
          op(4, 'Controle em intervalos de 2 horas ou menos'),
        ], false),
        item('motilidade', '4', 'Motilidade', [
          op(1, 'Movimenta todos os segmentos corporais'),
          op(2, 'Limitação de movimentos'),
          op(3, 'Dificuldade para movimentar segmentos corporais', 'Mudança de decúbito e movimentação passiva auxiliadas pela enfermagem'),
          op(4, 'Incapaz de movimentar qualquer segmento corporal', 'Mudança de decúbito e movimentação passiva feitas pela enfermagem'),
        ], false),
        item('deambulacao', '5', 'Deambulação', [
          op(1, 'Ambulante'),
          op(2, 'Necessita de auxílio para deambular'),
          op(3, 'Locomoção em cadeira de rodas'),
          op(4, 'Restrito ao leito'),
        ], false),
        item('alimentacao', '6', 'Alimentação', [
          op(1, 'Auto-suficiente'),
          op(2, 'Por boca, com auxílio'),
          op(3, 'Por sonda nasogástrica'),
          op(4, 'Por cateter central'),
        ], false),
        item('cuidado_corporal', '7', 'Cuidado corporal', [
          op(1, 'Auto-suficiente'),
          op(2, 'Auxílio no banho de chuveiro e/ou na higiene oral'),
          op(3, 'Banho de chuveiro e higiene oral feitos pela enfermagem'),
          op(4, 'Banho no leito e higiene oral feitos pela enfermagem'),
        ], false),
        item('eliminacao', '8', 'Eliminação', [
          op(1, 'Auto-suficiente'),
          op(2, 'Uso de vaso sanitário com auxílio'),
          op(3, 'Uso de comadre ou eliminações no leito'),
          op(4, 'Evacuação no leito e uso de sonda vesical para controle da diurese'),
        ], false),
        item('terapeutica', '9', 'Terapêutica', [
          op(1, 'Intramuscular ou oral'),
          op(2, 'Endovenosa intermitente'),
          op(3, 'Endovenosa contínua ou por sonda nasogástrica'),
          op(4, 'Drogas vasoativas para manutenção da pressão arterial'),
        ], false),
        item('integridade', '10', 'Integridade cutâneo-mucosa / comprometimento tecidual', [
          op(1, 'Pele íntegra'),
          op(2, 'Alteração da cor da pele ou solução de continuidade da epiderme ou derme'),
          op(3, 'Solução de continuidade até o subcutâneo e músculo', 'Inclui incisão cirúrgica, estomas e drenos'),
          op(4, 'Solução de continuidade com destruição de estruturas profundas', 'Como tendões e cápsulas; inclui evisceração'),
        ], false),
        item('curativo', '11', 'Curativo', [
          op(1, 'Sem curativo ou limpeza feita pelo paciente no banho'),
          op(2, 'Curativo feito pela enfermagem 1 vez ao dia'),
          op(3, 'Curativo feito pela enfermagem 2 vezes ao dia'),
          op(4, 'Curativo feito pela enfermagem 3 ou mais vezes ao dia'),
        ], false),
        item('tempo_curativo', '12', 'Tempo utilizado na realização dos curativos', [
          op(1, 'Sem curativo'),
          op(2, 'De 5 a 15 minutos'),
          op(3, 'De 15 a 30 minutos'),
          op(4, 'Mais de 30 minutos'),
        ], false),
      ],
    },
  ],
  interpretacao: {
    resumo: 'Soma das 12 áreas, de 12 a 48. Quanto maior, maior a dependência do cuidado de enfermagem.',
    faixas: [
      { minimo: 12, maximo: 17, texto: 'Cuidados mínimos.' },
      { minimo: 18, maximo: 22, texto: 'Cuidados intermediários.' },
      { minimo: 23, maximo: 28, texto: 'Cuidados de alta dependência.' },
      { minimo: 29, maximo: 34, texto: 'Cuidados semi-intensivos.' },
      { minimo: 35, maximo: 48, texto: 'Cuidados intensivos.' },
    ],
    notas: [
      'Faixas da versão de 12 áreas conforme a ficha do site, atribuídas a Santos et al. (2007); não conferidas na fonte.',
      'Na versão de 9 áreas, as faixas são 9–14 (mínimos), 15–20 (intermediários), 21–26 (alta dependência), 27–31 ' +
        '(semi-intensivos) e acima de 31 (intensivos) (Fugulin et al., 2005).',
      'Os intervalos de tempo do curativo foram definidos de forma empírica pelos autores (Santos et al., 2007).',
    ],
  },
  referencias: [
    {
      papel: 'original',
      autores: 'Fugulin FMT, Silva SH, Shimizu HE, Campos FPF',
      ano: 1994,
      titulo: 'Implantação do sistema de classificação de pacientes na unidade de clínica médica do Hospital Universitário da USP',
      periodico: 'Revista de Medicina do Hospital Universitário da USP',
      volume: '4(1/2)',
      paginas: '63-68',
    },
    {
      papel: 'propriedades',
      autores: 'Fugulin FMT, Gaidzinski RR, Kurcgant P',
      ano: 2005,
      titulo: 'Sistema de classificação de pacientes: identificação do perfil assistencial dos pacientes das unidades de internação do HU-USP',
      periodico: 'Revista Latino-Americana de Enfermagem',
      volume: '13(1)',
      paginas: '72-78',
      pmid: '15761583',
      doi: '10.1590/s0104-11692005000100012',
    },
    {
      papel: 'outra',
      autores: 'Santos F, Rogenski NMB, Baptista CMC, Fugulin FMT',
      ano: 2007,
      titulo: 'Patient classification system: a proposal to complement the instrument by Fugulin et al.',
      periodico: 'Revista Latino-Americana de Enfermagem',
      volume: '15(5)',
      paginas: '980-985',
      pmid: '18157451',
      doi: '10.1590/s0104-11692007000500015',
    },
  ],
};
