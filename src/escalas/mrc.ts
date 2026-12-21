import type { DefinicaoEscala, ItemEscala, OpcaoResposta } from './tipos';

/*
 * Escore de força muscular do Medical Research Council (MRC sum score, MRC-SS).
 *
 * - Seis grupos musculares testados dos dois lados, cada um de 0 a 5; total de 0 a 60
 *   (Kleyweg 1991; grupos listados em Turan 2020 e no apêndice MRC da ESICM).
 * - Graus 0–4: definições do apêndice MRC da ESICM; grau 5 = força normal (Connolly 2013).
 *   Tradução do app, sem versão brasileira validada (o teste é manual, sem questionário).
 * - Fraqueza significativa < 48 e grave < 36 (Hermans 2012); < 48 é o critério de fraqueza
 *   adquirida na UTI (De Jonghe 2002; Connolly 2013).
 * - Licença: © Crown Copyright, Open Government Licence. O crédito "Used with the permission
 *   of the Medical Research Council" é exigido, com aviso de alterações (aqui, a tradução).
 */

const GRAUS: OpcaoResposta[] = [
  { pontos: 0, rotulo: '0', descricao: 'Nenhuma contração visível ou palpável' },
  { pontos: 1, rotulo: '1', descricao: 'Esboço de contração visível ou palpável, sem movimento do membro' },
  { pontos: 2, rotulo: '2', descricao: 'Movimento com a gravidade eliminada em quase toda a amplitude' },
  { pontos: 3, rotulo: '3', descricao: 'Movimento contra a gravidade em quase toda a amplitude' },
  { pontos: 4, rotulo: '4', descricao: 'Movimento contra resistência moderada em toda a amplitude' },
  { pontos: 5, rotulo: '5', descricao: 'Força normal' },
];

const GRUPOS = [
  { id: 'abducao_ombro', nome: 'Abdução do ombro' },
  { id: 'flexao_cotovelo', nome: 'Flexão do cotovelo' },
  { id: 'extensao_punho', nome: 'Extensão do punho' },
  { id: 'flexao_quadril', nome: 'Flexão do quadril' },
  { id: 'extensao_joelho', nome: 'Extensão do joelho' },
  { id: 'dorsiflexao_tornozelo', nome: 'Dorsiflexão do tornozelo' },
] as const;

function itensDoLado(lado: 'direito' | 'esquerdo'): ItemEscala[] {
  const sufixo = lado === 'direito' ? 'D' : 'E';
  return GRUPOS.map((g, i) => ({
    id: `${g.id}_${lado === 'direito' ? 'dir' : 'esq'}`,
    numero: `${i + 1}${sufixo}`,
    enunciado: g.nome,
    opcoes: GRAUS,
    textoConferido: true,
  }));
}

export const mrc: DefinicaoEscala = {
  id: 'mrc-ss',
  versao: '1.0.0',
  nome: 'Escore de força muscular MRC',
  nomeOriginal: 'Medical Research Council sum score',
  sigla: 'MRC-SS',
  descricao:
    'Força muscular global: seis grupos musculares testados dos dois lados, cada um graduado de 0 a 5, total de 0 a 60.',
  direitos:
    'Escala do Medical Research Council, © Crown Copyright, sob a Open Government Licence. Used with the permission of ' +
    'the Medical Research Council. As definições dos graus foram traduzidas para o português pelo app (alteração ' +
    'em relação ao original).',
  avisos: [
    'Aplique só com o paciente acordado e colaborativo: no estudo de Connolly et al. (2013), RASS de −1 a +1 e resposta a ' +
      'comandos simples antes do teste. Se algum grupo não puder ser testado, o escore total não é calculado.',
    'Não há versão brasileira validada: a tradução dos graus é do app.',
  ],
  dominios: [
    { id: 'lado-direito', nome: 'Lado direito', itens: itensDoLado('direito') },
    { id: 'lado-esquerdo', nome: 'Lado esquerdo', itens: itensDoLado('esquerdo') },
  ],
  interpretacao: {
    resumo: 'Escore de 0 (paralisia completa) a 60 (força normal).',
    faixas: [
      { minimo: 0, maximo: 35, texto: 'Fraqueza grave (MRC-SS < 36).' },
      { minimo: 36, maximo: 47, texto: 'Fraqueza significativa (MRC-SS < 48), critério de fraqueza adquirida na UTI.' },
      { minimo: 48, maximo: 60, texto: 'Sem fraqueza significativa pelo critério MRC-SS < 48.' },
    ],
    notas: [
      'Cortes < 48 (fraqueza significativa) e < 36 (fraqueza grave) segundo Hermans et al. (2012); < 48 como critério de fraqueza adquirida na UTI segundo De Jonghe et al. (2002).',
    ],
  },
  referencias: [
    {
      papel: 'original',
      autores: 'Kleyweg RP, van der Meché FG, Schmitz PI',
      ano: 1991,
      titulo:
        'Interobserver agreement in the assessment of muscle strength and functional abilities in Guillain-Barré syndrome',
      periodico: 'Muscle & Nerve',
      volume: '14(11)',
      paginas: '1103-1109',
      pmid: '1745285',
      doi: '10.1002/mus.880141111',
    },
    {
      papel: 'ponto-de-corte',
      autores: 'De Jonghe B, Sharshar T, Lefaucheur JP, et al.',
      ano: 2002,
      titulo: 'Paresis acquired in the intensive care unit: a prospective multicenter study',
      periodico: 'JAMA',
      volume: '288(22)',
      paginas: '2859-2867',
      pmid: '12472328',
      doi: '10.1001/jama.288.22.2859',
    },
    {
      papel: 'propriedades',
      autores: 'Hermans G, Clerckx B, Vanhullebusch T, et al.',
      ano: 2012,
      titulo: 'Interobserver agreement of Medical Research Council sum-score and handgrip strength in the intensive care unit',
      periodico: 'Muscle & Nerve',
      volume: '45(1)',
      paginas: '18-25',
      pmid: '22190301',
      doi: '10.1002/mus.22219',
    },
    {
      papel: 'propriedades',
      autores: 'Connolly BA, Jones GD, Curtis AA, et al.',
      ano: 2013,
      titulo:
        'Clinical predictive value of manual muscle strength testing during critical illness: an observational cohort study',
      periodico: 'Critical Care',
      volume: '17(5)',
      paginas: 'R229',
      pmid: '24112540',
      doi: '10.1186/cc13052',
    },
  ],
};
