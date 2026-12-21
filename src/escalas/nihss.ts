import { item, op } from './ajudantes';
import type { DefinicaoEscala, ItemOpcoes } from './tipos';

/*
 * National Institutes of Health Stroke Scale (NIHSS).
 *
 * Escala de 15 itens de Brott et al. (1989, resumo conferido no PubMed), na forma
 * usada hoje (itens 1a a 11, total 0 a 42). Validada no Brasil por Cincura et al.
 * (2009). Os enunciados em português são do app e não foram conferidos com a versão
 * brasileira: todos ficam marcados para conferência.
 * Itens de força, ataxia e disartria aceitam "não testável" (amputação, fusão articular,
 * intubação): no app, deixe o item em branco nesses casos; ele não soma.
 */
const NT = 'Deixe em branco só se não testável (amputação, fusão articular ou, na disartria, intubação).';

function forca(id: string, numero: string, enunciado: string, segundos: number): ItemOpcoes {
  return item(id, numero, enunciado, [
    op(0, 'Sem queda', `Mantém a posição por ${segundos} segundos`),
    op(1, 'Queda', `Cai antes de ${segundos} segundos, sem tocar o leito`),
    op(2, 'Algum esforço contra a gravidade', 'Cai até o leito, mas com algum esforço contra a gravidade'),
    op(3, 'Nenhum esforço contra a gravidade', 'O membro cai'),
    op(4, 'Nenhum movimento'),
  ], false, { instrucao: NT, opcional: true });
}

export const nihss: DefinicaoEscala = {
  id: 'nihss',
  versao: '1.0.0',
  nome: 'Escala de AVC do NIH',
  nomeOriginal: 'National Institutes of Health Stroke Scale',
  sigla: 'NIHSS',
  descricao: 'Gravidade do déficit neurológico no AVC, de 0 a 42.',
  direitos: 'Escala do National Institute of Neurological Disorders and Stroke (NINDS), de domínio público.',
  avisos: [
    'Os enunciados em português são do app. Aplique conforme a versão brasileira e o treinamento oficial da NIHSS.',
  ],
  dominios: [
    {
      id: 'consciencia',
      nome: 'Nível de consciência',
      itens: [
        item('1a', '1a', 'Nível de consciência', [
          op(0, 'Alerta'),
          op(1, 'Não alerta, desperta com estímulo mínimo'),
          op(2, 'Não alerta, precisa de estímulo repetido ou doloroso'),
          op(3, 'Só reflexos ou sem resposta'),
        ], false),
        item('1b', '1b', 'Perguntas de nível de consciência (mês e idade)', [
          op(0, 'Responde as duas corretamente'),
          op(1, 'Responde uma corretamente'),
          op(2, 'Não responde nenhuma corretamente'),
        ], false),
        item('1c', '1c', 'Comandos de nível de consciência (abrir e fechar os olhos, apertar e soltar a mão)', [
          op(0, 'Realiza as duas tarefas'),
          op(1, 'Realiza uma tarefa'),
          op(2, 'Não realiza nenhuma'),
        ], false),
      ],
    },
    {
      id: 'exame',
      nome: 'Exame neurológico',
      itens: [
        item('2', '2', 'Melhor olhar conjugado', [
          op(0, 'Normal'),
          op(1, 'Paralisia parcial do olhar'),
          op(2, 'Desvio forçado ou paralisia total'),
        ], false),
        item('3', '3', 'Campos visuais', [
          op(0, 'Sem perda visual'),
          op(1, 'Hemianopsia parcial'),
          op(2, 'Hemianopsia completa'),
          op(3, 'Hemianopsia bilateral (cegueira, inclusive cortical)'),
        ], false),
        item('4', '4', 'Paralisia facial', [
          op(0, 'Movimentos normais e simétricos'),
          op(1, 'Paralisia leve'),
          op(2, 'Paralisia parcial (inferior total ou quase total)'),
          op(3, 'Paralisia completa (superior e inferior) de um ou dos dois lados'),
        ], false),
        forca('5a', '5a', 'Motor do membro superior esquerdo', 10),
        forca('5b', '5b', 'Motor do membro superior direito', 10),
        forca('6a', '6a', 'Motor do membro inferior esquerdo', 5),
        forca('6b', '6b', 'Motor do membro inferior direito', 5),
        item('7', '7', 'Ataxia de membros', [
          op(0, 'Ausente'),
          op(1, 'Presente em um membro'),
          op(2, 'Presente em dois membros'),
        ], false, { instrucao: `Pontue 0 se o paciente não entende ou está plégico. ${NT}`, opcional: true }),
        item('8', '8', 'Sensibilidade', [
          op(0, 'Normal'),
          op(1, 'Perda leve a moderada'),
          op(2, 'Perda grave ou total'),
        ], false),
        item('9', '9', 'Melhor linguagem', [
          op(0, 'Sem afasia'),
          op(1, 'Afasia leve a moderada'),
          op(2, 'Afasia grave'),
          op(3, 'Mudo, afasia global'),
        ], false),
        item('10', '10', 'Disartria', [
          op(0, 'Normal'),
          op(1, 'Leve a moderada'),
          op(2, 'Grave'),
        ], false, { instrucao: NT, opcional: true }),
        item('11', '11', 'Extinção e desatenção (negligência)', [
          op(0, 'Sem anormalidade'),
          op(1, 'Desatenção ou extinção em uma modalidade'),
          op(2, 'Hemidesatenção grave ou em mais de uma modalidade'),
        ], false),
      ],
    },
  ],
  interpretacao: {
    resumo: 'Vai de 0 (sem déficit) a 42. Quanto maior, mais grave o déficit.',
    faixas: [],
    notas: [
      'O estudo original não definiu faixas de gravidade. No estudo de Brott et al. (1989), o escore se correlacionou ' +
        'com o tamanho do infarto na tomografia (r = 0,68) e com o desfecho em 3 meses (r = 0,79).',
      'Na validação brasileira, o coeficiente de correlação intraclasse foi 0,902 (Cincura et al., 2009).',
    ],
  },
  referencias: [
    {
      papel: 'original',
      autores: 'Brott T, Adams HP, Olinger CP, Marler JR, Barsan WG, Biller J, Spilker J, Holleran R, Eberle R, Hertzberg V',
      ano: 1989,
      titulo: 'Measurements of acute cerebral infarction: a clinical examination scale',
      periodico: 'Stroke',
      volume: '20(7)',
      paginas: '864-870',
      pmid: '2749846',
      doi: '10.1161/01.str.20.7.864',
    },
    {
      papel: 'validacao-brasileira',
      autores: 'Cincura C, Pontes-Neto OM, Neville IS, et al.',
      ano: 2009,
      titulo:
        'Validation of the National Institutes of Health Stroke Scale, modified Rankin Scale and Barthel Index in Brazil: the role of cultural adaptation and structured interviewing',
      periodico: 'Cerebrovascular Diseases',
      volume: '27(2)',
      paginas: '119-122',
      pmid: '19039215',
      doi: '10.1159/000177918',
    },
  ],
};
