import { acertos, item } from './ajudantes';
import type { DefinicaoEscala } from './tipos';

/*
 * Mini-Exame do Estado Mental (MEEM).
 *
 * 11 tarefas, total 0 a 30 (Folstein et al., 1975). Adaptação brasileira de Bertolucci
 * et al. (1994) e sugestões de padronização de Brucki et al. (2003). O app registra os
 * pontos de cada tarefa, sem reproduzir o material do teste. Os resumos dos estudos
 * brasileiros foram lidos (cortes e medianas por escolaridade); o texto das instruções,
 * não. Itens marcados para conferência.
 */
export const meem: DefinicaoEscala = {
  id: 'meem',
  versao: '1.0.0',
  nome: 'Mini-Exame do Estado Mental',
  nomeOriginal: 'Mini-Mental State Examination',
  sigla: 'MEEM',
  descricao: 'Rastreio cognitivo em 11 tarefas, de 0 a 30. A interpretação depende da escolaridade.',
  direitos:
    'Copyright de Folstein e colaboradores, licenciado pela PAR (Psychological Assessment Resources), que exige ' +
    'licença para uso e reprodução. Implementado por pedido do André em 21/12/2026, sem licença; ver licencas.md.',
  avisos: [
    'O MEEM tem direitos da PAR. Aplique com o material oficial e as instruções da versão brasileira (Brucki et al., 2003).',
  ],
  dominios: [
    {
      id: 'orientacao',
      nome: 'Orientação',
      itens: [
        item('orientacao_temporal', '1', 'Orientação temporal', acertos(5), false, { instrucao: '1 ponto por resposta certa (5 perguntas).' }),
        item('orientacao_espacial', '2', 'Orientação espacial', acertos(5), false, { instrucao: '1 ponto por resposta certa (5 perguntas).' }),
      ],
    },
    {
      id: 'memoria_atencao',
      nome: 'Memória e atenção',
      itens: [
        item('registro', '3', 'Registro de 3 palavras', acertos(3), false, { instrucao: 'Pontue a primeira tentativa.' }),
        item('atencao_calculo', '4', 'Atenção e cálculo', acertos(5), false, { instrucao: 'Subtrações seriadas de 7 a partir de 100.' }),
        item('evocacao', '5', 'Evocação das 3 palavras', acertos(3), false),
      ],
    },
    {
      id: 'linguagem',
      nome: 'Linguagem e praxia',
      itens: [
        item('nomeacao', '6', 'Nomeação de 2 objetos', acertos(2), false),
        item('repeticao', '7', 'Repetição de frase', acertos(1), false),
        item('comando', '8', 'Comando de 3 etapas', acertos(3), false),
        item('leitura', '9', 'Ler e executar', acertos(1), false),
        item('escrita', '10', 'Escrever uma frase', acertos(1), false),
        item('copia', '11', 'Copiar o desenho', acertos(1), false),
      ],
    },
  ],
  interpretacao: {
    resumo: 'Vai de 0 a 30. A escolaridade muda muito o resultado esperado; o app não classifica automaticamente.',
    faixas: [],
    notas: [
      'Cortes de Bertolucci et al. (1994), a partir do 5º percentil: analfabetos 13; 1 a 8 anos de escolaridade 18; mais de 8 anos 26.',
      'Medianas de Brucki et al. (2003): analfabetos 20; 1 a 4 anos 25; 5 a 8 anos 26,5; 9 a 11 anos 28; mais de 11 anos 29.',
      'Os cortes da ficha do site (≤ 20, ≤ 24, ≤ 28) não coincidem com nenhum dos dois estudos.',
    ],
  },
  referencias: [
    {
      papel: 'original',
      autores: 'Folstein MF, Folstein SE, McHugh PR',
      ano: 1975,
      titulo: '"Mini-mental state". A practical method for grading the cognitive state of patients for the clinician',
      periodico: 'Journal of Psychiatric Research',
      volume: '12(3)',
      paginas: '189-198',
      pmid: '1202204',
      doi: '10.1016/0022-3956(75)90026-6',
    },
    {
      papel: 'ponto-de-corte',
      autores: 'Bertolucci PH, Brucki SM, Campacci SR, Juliano Y',
      ano: 1994,
      titulo: 'O Mini-Exame do Estado Mental em uma população geral: impacto da escolaridade',
      periodico: 'Arquivos de Neuro-Psiquiatria',
      volume: '52(1)',
      paginas: '1-7',
      pmid: '8002795',
    },
    {
      papel: 'validacao-brasileira',
      autores: 'Brucki SMD, Nitrini R, Caramelli P, Bertolucci PHF, Okamoto IH',
      ano: 2003,
      titulo: 'Sugestões para o uso do mini-exame do estado mental no Brasil',
      periodico: 'Arquivos de Neuro-Psiquiatria',
      volume: '61(3B)',
      paginas: '777-781',
      pmid: '14595482',
      doi: '10.1590/s0004-282x2003000500014',
    },
  ],
};
