import { item, op } from './ajudantes';
import type { DefinicaoEscala, OpcaoResposta } from './tipos';

/*
 * Escala de Equilíbrio de Berg.
 *
 * 14 tarefas pontuadas de 0 a 4, total 0 a 56 (Berg et al., 1989; 1992). Versão
 * brasileira de Miyamoto et al. (2004). Os descritores foram escritos pelo app a partir
 * da estrutura da escala; o texto da versão brasileira não foi lido. Todos ficam
 * marcados para conferência.
 */
function niveis(d4: string, d3: string, d2: string, d1: string, d0: string): OpcaoResposta[] {
  return [op(4, d4), op(3, d3), op(2, d2), op(1, d1), op(0, d0)];
}

export const berg: DefinicaoEscala = {
  id: 'berg',
  versao: '1.0.0',
  nome: 'Escala de Equilíbrio de Berg',
  nomeOriginal: 'Berg Balance Scale',
  descricao: 'Equilíbrio funcional em 14 tarefas, de 0 a 56.',
  direitos: 'Escala de Katherine Berg et al. (1989). Termos para uso em software não foram confirmados.',
  avisos: ['Descritores do app. Conferir na versão brasileira (Miyamoto et al., 2004) antes do uso clínico.'],
  dominios: [
    {
      id: 'tarefas',
      nome: 'Tarefas',
      itens: [
        item('sentado_para_pe', '1', 'Sentado para em pé', niveis(
          'Levanta sem usar as mãos e se estabiliza sozinho',
          'Levanta sozinho usando as mãos',
          'Levanta usando as mãos, após várias tentativas',
          'Precisa de ajuda mínima para levantar ou se estabilizar',
          'Precisa de ajuda moderada ou máxima',
        ), false),
        item('em_pe_sem_apoio', '2', 'Em pé sem apoio por 2 minutos', niveis(
          'Fica 2 minutos com segurança',
          'Fica 2 minutos com supervisão',
          'Fica 30 segundos sem apoio',
          'Precisa de várias tentativas para ficar 30 segundos',
          'Não fica 30 segundos sem apoio',
        ), false, { instrucao: 'Com 4 pontos aqui, dê 4 pontos também na tarefa 3.' }),
        item('sentado_sem_apoio', '3', 'Sentado sem apoio nas costas, pés no chão, por 2 minutos', niveis(
          'Fica 2 minutos com segurança',
          'Fica 2 minutos com supervisão',
          'Fica 30 segundos',
          'Fica 10 segundos',
          'Não fica 10 segundos sem apoio',
        ), false),
        item('em_pe_para_sentado', '4', 'Em pé para sentado', niveis(
          'Senta com segurança, com uso mínimo das mãos',
          'Controla a descida com as mãos',
          'Usa a parte de trás das pernas contra a cadeira para controlar a descida',
          'Senta sozinho, mas a descida não é controlada',
          'Precisa de ajuda para sentar',
        ), false),
        item('transferencias', '5', 'Transferências', niveis(
          'Transfere-se com segurança, com uso mínimo das mãos',
          'Transfere-se com segurança, precisando das mãos',
          'Transfere-se com orientação verbal ou supervisão',
          'Precisa de uma pessoa para ajudar',
          'Precisa de duas pessoas para ajudar ou supervisionar',
        ), false),
        item('olhos_fechados', '6', 'Em pé sem apoio, de olhos fechados, por 10 segundos', niveis(
          'Fica 10 segundos com segurança',
          'Fica 10 segundos com supervisão',
          'Fica 3 segundos',
          'Não mantém os olhos fechados por 3 segundos, mas fica em pé',
          'Precisa de ajuda para não cair',
        ), false),
        item('pes_juntos', '7', 'Em pé com os pés juntos por 1 minuto', niveis(
          'Junta os pés sozinho e fica 1 minuto com segurança',
          'Junta os pés sozinho e fica 1 minuto com supervisão',
          'Junta os pés sozinho, mas não fica 30 segundos',
          'Precisa de ajuda para se posicionar, mas fica 15 segundos',
          'Precisa de ajuda para se posicionar e não fica 15 segundos',
        ), false),
        item('alcance', '8', 'Alcançar à frente com o braço estendido', niveis(
          'Alcança mais de 25 cm com segurança',
          'Alcança mais de 12,5 cm com segurança',
          'Alcança mais de 5 cm com segurança',
          'Alcança à frente, mas precisa de supervisão',
          'Perde o equilíbrio ou precisa de apoio externo',
        ), false),
        item('pegar_objeto', '9', 'Pegar um objeto do chão a partir da posição em pé', niveis(
          'Pega o objeto com facilidade e segurança',
          'Pega o objeto, mas precisa de supervisão',
          'Não pega, chega a 2–5 cm do objeto e mantém o equilíbrio sozinho',
          'Não pega e precisa de supervisão enquanto tenta',
          'Não consegue tentar ou precisa de ajuda para não cair',
        ), false),
        item('olhar_para_tras', '10', 'Virar-se para olhar para trás, por sobre os ombros esquerdo e direito', niveis(
          'Olha para trás dos dois lados, com boa transferência de peso',
          'Olha para trás de um lado só; do outro, transfere menos o peso',
          'Vira só para o lado, mas mantém o equilíbrio',
          'Precisa de supervisão para virar',
          'Precisa de ajuda para não cair',
        ), false),
        item('girar_360', '11', 'Girar 360 graus', niveis(
          'Gira com segurança em 4 segundos ou menos para cada lado',
          'Gira com segurança em 4 segundos ou menos só para um lado',
          'Gira com segurança, mas devagar',
          'Precisa de supervisão próxima ou orientação verbal',
          'Precisa de ajuda ao girar',
        ), false),
        item('degrau', '12', 'Colocar os pés alternadamente no degrau ou banquinho (8 toques)', niveis(
          'Faz os 8 toques sozinho, com segurança, em até 20 segundos',
          'Faz os 8 toques sozinho em mais de 20 segundos',
          'Faz 4 toques sem ajuda, com supervisão',
          'Faz mais de 2 toques com ajuda mínima',
          'Precisa de ajuda para não cair ou não consegue tentar',
        ), false),
        item('tandem', '13', 'Em pé sem apoio com um pé à frente do outro por 30 segundos', niveis(
          'Coloca um pé imediatamente à frente do outro e fica 30 segundos',
          'Coloca um pé à frente do outro, sem encostar, e fica 30 segundos',
          'Dá um pequeno passo sozinho e fica 30 segundos',
          'Precisa de ajuda para dar o passo, mas fica 15 segundos',
          'Perde o equilíbrio ao dar o passo ou ficar em pé',
        ), false),
        item('unipodal', '14', 'Em pé sobre uma perna só', niveis(
          'Levanta a perna sozinho e fica mais de 10 segundos',
          'Levanta a perna sozinho e fica de 5 a 10 segundos',
          'Levanta a perna sozinho e fica 3 segundos ou mais',
          'Tenta levantar a perna, não fica 3 segundos, mas continua em pé sozinho',
          'Não consegue tentar ou precisa de ajuda para não cair',
        ), false),
      ],
    },
  ],
  interpretacao: {
    resumo: 'Vai de 0 a 56. Quanto maior, melhor o equilíbrio.',
    faixas: [],
    notas: [
      'O escore previu quedas múltiplas em idosos institucionalizados (Berg et al., 1992).',
      'Na versão brasileira, o coeficiente intraclasse foi 0,99 intraobservador e 0,98 interobservador (Miyamoto et al., 2004).',
      'Cortes de risco de queda (ex.: menor que 45, ou faixas 0–20, 21–40, 41–56) não vêm dos resumos lidos e não foram conferidos.',
    ],
  },
  referencias: [
    {
      papel: 'original',
      autores: 'Berg K, Wood-Dauphinée S, Williams JI, Gayton D',
      ano: 1989,
      titulo: 'Measuring balance in the elderly: preliminary development of an instrument',
      periodico: 'Physiotherapy Canada',
      volume: '41(6)',
      paginas: '304-311',
      doi: '10.3138/ptc.41.6.304',
    },
    {
      papel: 'propriedades',
      autores: 'Berg KO, Wood-Dauphinee SL, Williams JI, Maki B',
      ano: 1992,
      titulo: 'Measuring balance in the elderly: validation of an instrument',
      periodico: 'Canadian Journal of Public Health',
      volume: '83 Suppl 2',
      paginas: 'S7-S11',
      pmid: '1468055',
    },
    {
      papel: 'validacao-brasileira',
      autores: 'Miyamoto ST, Lombardi Junior I, Berg KO, Ramos LR, Natour J',
      ano: 2004,
      titulo: 'Brazilian version of the Berg balance scale',
      periodico: 'Brazilian Journal of Medical and Biological Research',
      volume: '37(9)',
      paginas: '1411-1421',
      pmid: '15334208',
      doi: '10.1590/s0100-879x2004000900017',
    },
  ],
};
