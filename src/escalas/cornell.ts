import { item, op } from './ajudantes';
import type { DefinicaoEscala, ItemOpcoes } from './tipos';

/*
 * Escala Cornell de Depressão em Demência.
 *
 * 19 itens pontuados 0 (ausente), 1 (leve ou intermitente) e 2 (grave), com
 * informações do paciente e de um cuidador; total 0 a 38 (Alexopoulos et al., 1988,
 * resumo conferido). Itens "impossível avaliar" ficam em branco e não somam.
 * Versão brasileira de Carthery-Goulart et al. (2007), não lida no texto integral:
 * nomes dos itens do app, marcados para conferência.
 */
const GRAU = [op(0, 'Ausente'), op(1, 'Leve ou intermitente'), op(2, 'Grave')];
const BRANCO = 'Deixe em branco se for impossível avaliar.';

function c(id: string, numero: string, enunciado: string): ItemOpcoes {
  return item(id, numero, enunciado, GRAU, false, { instrucao: BRANCO, opcional: true });
}

export const cornell: DefinicaoEscala = {
  id: 'cornell',
  versao: '1.0.0',
  nome: 'Escala Cornell de Depressão em Demência',
  nomeOriginal: 'Cornell Scale for Depression in Dementia',
  sigla: 'CSDD',
  descricao: 'Sintomas depressivos em pessoas com demência, em 19 itens, de 0 a 38.',
  direitos:
    'Escala de Alexopoulos et al. (1988). Versão brasileira de Carthery-Goulart et al. (2007). Termos para uso em ' +
    'software não foram confirmados.',
  avisos: [
    'Avalie os sinais e sintomas da semana anterior, com o paciente e um cuidador. Conferir a redação dos itens na ' +
      'versão brasileira (Carthery-Goulart et al., 2007).',
  ],
  dominios: [
    {
      id: 'humor',
      nome: 'A. Sinais relacionados ao humor',
      itens: [c('ansiedade', '1', 'Ansiedade'), c('tristeza', '2', 'Tristeza'), c('sem_reacao', '3', 'Falta de reação a eventos agradáveis'), c('irritabilidade', '4', 'Irritabilidade')],
    },
    {
      id: 'comportamento',
      nome: 'B. Distúrbios de comportamento',
      itens: [c('agitacao', '5', 'Agitação'), c('retardo', '6', 'Retardo psicomotor'), c('queixas_fisicas', '7', 'Múltiplas queixas físicas'), c('perda_interesse', '8', 'Perda de interesse')],
    },
    {
      id: 'fisicos',
      nome: 'C. Sinais físicos',
      itens: [c('apetite', '9', 'Perda de apetite'), c('peso', '10', 'Perda de peso'), c('energia', '11', 'Falta de energia')],
    },
    {
      id: 'ciclicas',
      nome: 'D. Funções cíclicas',
      itens: [
        c('variacao_diurna', '12', 'Variação diurna do humor'),
        c('adormecer', '13', 'Dificuldade para adormecer'),
        c('despertares', '14', 'Múltiplos despertares durante o sono'),
        c('despertar_precoce', '15', 'Despertar precoce'),
      ],
    },
    {
      id: 'ideacao',
      nome: 'E. Distúrbios ideacionais',
      itens: [c('suicidio', '16', 'Suicídio'), c('autodepreciacao', '17', 'Autodepreciação'), c('pessimismo', '18', 'Pessimismo'), c('delirios', '19', 'Delírios congruentes com o humor')],
    },
  ],
  interpretacao: {
    resumo: 'Vai de 0 a 38. Quanto maior, mais sintomas depressivos.',
    faixas: [],
    notas: [
      'O escore total correlacionou-se (0,83) com a gravidade da depressão pelos Research Diagnostic Criteria (Alexopoulos et al., 1988).',
      'Na versão brasileira, kappa interavaliadores de 0,77 e teste-reteste de 0,76 (Carthery-Goulart et al., 2007).',
      'Cortes como > 8 e > 12 aparecem em protocolos, mas não estão no resumo original e não foram conferidos.',
    ],
  },
  referencias: [
    {
      papel: 'original',
      autores: 'Alexopoulos GS, Abrams RC, Young RC, Shamoian CA',
      ano: 1988,
      titulo: 'Cornell Scale for Depression in Dementia',
      periodico: 'Biological Psychiatry',
      volume: '23(3)',
      paginas: '271-284',
      pmid: '3337862',
      doi: '10.1016/0006-3223(88)90038-8',
    },
    {
      papel: 'validacao-brasileira',
      autores: 'Carthery-Goulart MT, Areza-Fegyveres R, Schultz RR, Okamoto I, Caramelli P, Bertolucci PHF, Nitrini R',
      ano: 2007,
      titulo: 'Versão brasileira da Escala Cornell de depressão em demência',
      periodico: 'Arquivos de Neuro-Psiquiatria',
      volume: '65(3B)',
      paginas: '912-915',
      pmid: '17952308',
      doi: '10.1590/s0004-282x2007000500037',
    },
  ],
};
