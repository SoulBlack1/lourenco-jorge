import { acertos, item, op } from './ajudantes';
import type { DefinicaoEscala, Respostas } from './tipos';

/*
 * Montreal Cognitive Assessment (MoCA).
 *
 * Domínios e pontos do MoCA (Nasreddine et al., 2005): visuoespacial/executivo 5,
 * nomeação 3, atenção 6, linguagem 3, abstração 2, evocação tardia 5, orientação 6;
 * total 30, com 1 ponto a mais para 12 anos ou menos de escolaridade, sem passar de 30.
 * Corte original: 26 (resumo conferido). Versão brasileira (MoCA-BR) de Memória et al.
 * (2013), corte de 25 para comprometimento cognitivo leve (resumo conferido).
 * O app registra os pontos por tarefa e não reproduz o material do teste.
 */
function calcular(r: Respostas): number {
  let total = 0;
  for (const [id, pontos] of Object.entries(r)) total += id === 'escolaridade' ? 0 : pontos;
  return Math.min(30, total + (r.escolaridade ?? 0));
}

export const moca: DefinicaoEscala = {
  id: 'moca',
  versao: '1.0.0',
  nome: 'Avaliação Cognitiva Montreal',
  nomeOriginal: 'Montreal Cognitive Assessment',
  sigla: 'MoCA',
  descricao: 'Rastreio de comprometimento cognitivo leve, de 0 a 30.',
  direitos:
    'Copyright de Ziad Nasreddine (MoCA Test Inc.). O uso exige licença e o aplicador precisa de treinamento e ' +
    'certificação do detentor. Implementado por pedido do André em 21/12/2026, sem licença; ver licencas.md.',
  descricaoResultado: '0 a 30 pontos',
  avisos: [
    'O MoCA exige licença e certificação do aplicador (MoCA Test Inc.). Aplique com o formulário oficial da versão brasileira.',
  ],
  pontuacao: { modo: 'regra', minimo: 0, maximo: 30, calcular },
  dominios: [
    {
      id: 'dominios',
      nome: 'Domínios',
      itens: [
        item('trilha', '1', 'Visuoespacial/executivo: trilha alternada', acertos(1), false),
        item('cubo', '2', 'Visuoespacial/executivo: cópia do cubo', acertos(1), false),
        item('relogio', '3', 'Visuoespacial/executivo: desenho do relógio (contorno, números, ponteiros)', acertos(3), false),
        item('nomeacao', '4', 'Nomeação de 3 animais', acertos(3), false),
        item('digitos', '5', 'Atenção: dígitos em ordem direta e inversa', acertos(2), false),
        item('letras', '6', 'Atenção: bater na mesa a cada letra A', acertos(1), false, { instrucao: '1 ponto com até 1 erro.' }),
        item('subtracao', '7', 'Atenção: subtração seriada de 7', [
          op(0, 'Nenhuma correta'),
          op(1, '1 correta'),
          op(2, '2 ou 3 corretas'),
          op(3, '4 ou 5 corretas'),
        ], false),
        item('repeticao', '8', 'Linguagem: repetição de 2 frases', acertos(2), false),
        item('fluencia', '9', 'Linguagem: fluência verbal', acertos(1), false, { instrucao: '1 ponto com 11 palavras ou mais em 1 minuto.' }),
        item('abstracao', '10', 'Abstração (2 pares)', acertos(2), false),
        item('evocacao', '11', 'Evocação tardia das 5 palavras, sem pista', acertos(5), false),
        item('orientacao', '12', 'Orientação (data, mês, ano, dia, lugar, cidade)', acertos(6), false),
        item('escolaridade', '13', 'Escolaridade de 12 anos ou menos', [op(0, 'Não'), op(1, 'Sim', 'Soma 1 ponto, sem passar de 30')], false),
      ],
    },
  ],
  interpretacao: {
    resumo: 'Vai de 0 a 30. Quanto menor, maior a suspeita de comprometimento cognitivo.',
    faixas: [
      { minimo: 0, maximo: 25, texto: 'Abaixo do corte original de 26 (Nasreddine et al., 2005).' },
      { minimo: 26, maximo: 30, texto: 'No corte original de 26 ou acima (Nasreddine et al., 2005).' },
    ],
    notas: [
      'Com corte de 26, o MoCA detectou 90% dos casos de comprometimento cognitivo leve e 100% dos de Alzheimer leve, com especificidade de 87% (Nasreddine et al., 2005).',
      'No MoCA-BR, o corte de 25 teve sensibilidade de 81% e especificidade de 77% para comprometimento cognitivo leve, em idosos com 4 anos ou mais de escolaridade (Memória et al., 2013).',
      'A faixa abaixo de 18 como "síndrome demencial", da ficha do site, não vem dos dois estudos.',
    ],
  },
  referencias: [
    {
      papel: 'original',
      autores: 'Nasreddine ZS, Phillips NA, Bédirian V, Charbonneau S, Whitehead V, Collin I, Cummings JL, Chertkow H',
      ano: 2005,
      titulo: 'The Montreal Cognitive Assessment, MoCA: a brief screening tool for mild cognitive impairment',
      periodico: 'Journal of the American Geriatrics Society',
      volume: '53(4)',
      paginas: '695-699',
      pmid: '15817019',
      doi: '10.1111/j.1532-5415.2005.53221.x',
    },
    {
      papel: 'validacao-brasileira',
      autores: 'Memória CM, Yassuda MS, Nakano EY, Forlenza OV',
      ano: 2013,
      titulo: 'Brief screening for mild cognitive impairment: validation of the Brazilian version of the Montreal cognitive assessment',
      periodico: 'International Journal of Geriatric Psychiatry',
      volume: '28(1)',
      paginas: '34-40',
      pmid: '22368034',
      doi: '10.1002/gps.3787',
    },
  ],
};
