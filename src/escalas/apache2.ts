import { item, op } from './ajudantes';
import type { DefinicaoEscala, Respostas } from './tipos';

/*
 * APACHE II (Acute Physiology and Chronic Health Evaluation II).
 *
 * Soma de 12 variáveis fisiológicas (pior valor nas primeiras 24 h de UTI, 0 a 4 pontos
 * cada; Glasgow pontua 15 menos o escore), pontos por idade e pontos por doença crônica
 * grave; total de 0 a 71 (Knaus et al., 1985, resumo conferido no PubMed).
 * Em cada variável, as faixas altas e baixas que valem os mesmos pontos estão na mesma
 * opção. A creatinina vale o dobro com insuficiência renal aguda.
 * As faixas de cada variável foram escritas a partir da tabela de Knaus et al. (1985),
 * que não foi lida no texto integral nesta conferência: todos os itens ficam marcados.
 */

function calcular(r: Respostas): number {
  let total = 0;
  for (const [id, pontos] of Object.entries(r)) {
    if (id === 'ira') continue;
    total += pontos;
  }
  // Com insuficiência renal aguda, a creatinina conta em dobro.
  if (r.ira === 1) total += r.creatinina ?? 0;
  return total;
}

const glasgowOpcoes = Array.from({ length: 13 }, (_, i) => op(i, `Glasgow ${15 - i}`));

export const apache2: DefinicaoEscala = {
  id: 'apache-ii',
  versao: '1.0.0',
  nome: 'APACHE II',
  nomeOriginal: 'Acute Physiology and Chronic Health Evaluation II',
  sigla: 'APACHE II',
  descricao: 'Gravidade da doença na admissão à UTI, de 0 a 71, com os piores valores das primeiras 24 horas.',
  direitos: 'Sistema publicado por Knaus et al. (1985). Termos para uso em software não foram confirmados.',
  descricaoResultado: '0 a 71 pontos',
  avisos: [
    'As faixas de cada variável não foram conferidas no texto integral de Knaus et al. (1985). Conferir na tabela original.',
    'A creatinina vale o dobro quando há insuficiência renal aguda (item 13).',
  ],
  pontuacao: { modo: 'regra', minimo: 0, maximo: 71, calcular },
  dominios: [
    {
      id: 'fisiologia',
      nome: 'Variáveis fisiológicas agudas (pior valor nas primeiras 24 h)',
      itens: [
        item('temperatura', '1', 'Temperatura retal (°C)', [
          op(0, '36,0–38,4'),
          op(1, '38,5–38,9 ou 34,0–35,9'),
          op(2, '32,0–33,9'),
          op(3, '39,0–40,9 ou 30,0–31,9'),
          op(4, '≥ 41 ou ≤ 29,9'),
        ], false),
        item('pam', '2', 'Pressão arterial média (mmHg)', [
          op(0, '70–109'),
          op(2, '110–129 ou 50–69'),
          op(3, '130–159'),
          op(4, '≥ 160 ou ≤ 49'),
        ], false),
        item('fc', '3', 'Frequência cardíaca (bpm)', [
          op(0, '70–109'),
          op(2, '110–139 ou 55–69'),
          op(3, '140–179 ou 40–54'),
          op(4, '≥ 180 ou ≤ 39'),
        ], false),
        item('fr', '4', 'Frequência respiratória (ipm, ventilado ou não)', [
          op(0, '12–24'),
          op(1, '25–34 ou 10–11'),
          op(2, '6–9'),
          op(3, '35–49'),
          op(4, '≥ 50 ou ≤ 5'),
        ], false),
        item('oxigenacao', '5', 'Oxigenação', [
          op(0, 'A-aDO₂ < 200 ou PaO₂ > 70'),
          op(1, 'PaO₂ 61–70'),
          op(2, 'A-aDO₂ 200–349'),
          op(3, 'A-aDO₂ 350–499 ou PaO₂ 55–60'),
          op(4, 'A-aDO₂ ≥ 500 ou PaO₂ < 55'),
        ], false, { instrucao: 'Com FiO₂ ≥ 0,5, use o gradiente A-aDO₂; com FiO₂ < 0,5, use a PaO₂ (mmHg).' }),
        item('ph', '6', 'pH arterial (ou HCO₃ sérico sem gasometria)', [
          op(0, 'pH 7,33–7,49 (HCO₃ 22–31,9)'),
          op(1, 'pH 7,50–7,59 (HCO₃ 32–40,9)'),
          op(2, 'pH 7,25–7,32 (HCO₃ 18–21,9)'),
          op(3, 'pH 7,60–7,69 ou 7,15–7,24 (HCO₃ 41–51,9 ou 15–17,9)'),
          op(4, 'pH ≥ 7,70 ou < 7,15 (HCO₃ ≥ 52 ou < 15)'),
        ], false),
        item('sodio', '7', 'Sódio sérico (mEq/L)', [
          op(0, '130–149'),
          op(1, '150–154'),
          op(2, '155–159 ou 120–129'),
          op(3, '160–179 ou 111–119'),
          op(4, '≥ 180 ou ≤ 110'),
        ], false),
        item('potassio', '8', 'Potássio sérico (mEq/L)', [
          op(0, '3,5–5,4'),
          op(1, '5,5–5,9 ou 3,0–3,4'),
          op(2, '2,5–2,9'),
          op(3, '6,0–6,9'),
          op(4, '≥ 7,0 ou < 2,5'),
        ], false),
        item('creatinina', '9', 'Creatinina sérica (mg/dL)', [
          op(0, '0,6–1,4'),
          op(2, '1,5–1,9 ou < 0,6'),
          op(3, '2,0–3,4'),
          op(4, '≥ 3,5'),
        ], false),
        item('hematocrito', '10', 'Hematócrito (%)', [
          op(0, '30–45,9'),
          op(1, '46–49,9'),
          op(2, '50–59,9 ou 20–29,9'),
          op(4, '≥ 60 ou < 20'),
        ], false),
        item('leucocitos', '11', 'Leucócitos (× 1.000/mm³)', [
          op(0, '3–14,9'),
          op(1, '15–19,9'),
          op(2, '20–39,9 ou 1–2,9'),
          op(4, '≥ 40 ou < 1'),
        ], false),
        item('glasgow', '12', 'Escala de Coma de Glasgow', glasgowOpcoes, false, {
          instrucao: 'Pontua 15 menos o escore de Glasgow.',
        }),
        item('ira', '13', 'Insuficiência renal aguda', [op(0, 'Não'), op(1, 'Sim', 'Creatinina conta em dobro')], false),
      ],
    },
    {
      id: 'idade_cronica',
      nome: 'Idade e doença crônica',
      itens: [
        item('idade', '14', 'Idade (anos)', [op(0, '≤ 44'), op(2, '45–54'), op(3, '55–64'), op(5, '65–74'), op(6, '≥ 75')], false),
        item('doenca_cronica', '15', 'Doença crônica grave ou imunossupressão', [
          op(0, 'Não'),
          op(2, 'Sim, em pós-operatório de cirurgia eletiva'),
          op(5, 'Sim, sem cirurgia ou em pós-operatório de urgência'),
        ], false, {
          instrucao: 'Insuficiência hepática, cardiovascular, respiratória ou renal grave, ou imunossupressão, antes da internação.',
        }),
      ],
    },
  ],
  interpretacao: {
    resumo: 'Vai de 0 a 71. Quanto maior, maior o risco de morte hospitalar.',
    faixas: [],
    notas: [
      'O escore se correlacionou com o risco de morte hospitalar em 5.815 internações de UTI de 13 hospitais (Knaus et al., 1985).',
      'A mortalidade prevista depende também da categoria diagnóstica e do tipo de admissão (Knaus et al., 1985); o app ' +
        'não calcula a mortalidade.',
    ],
  },
  referencias: [
    {
      papel: 'original',
      autores: 'Knaus WA, Draper EA, Wagner DP, Zimmerman JE',
      ano: 1985,
      titulo: 'APACHE II: a severity of disease classification system',
      periodico: 'Critical Care Medicine',
      volume: '13(10)',
      paginas: '818-829',
      pmid: '3928249',
    },
  ],
};
