import { item, op } from './ajudantes';
import type { DefinicaoEscala } from './tipos';

/*
 * Avaliação da mobilidade orientada pelo desempenho (POMA) de Tinetti.
 *
 * Equilíbrio (16 pontos) e marcha (12 pontos), total 0 a 28, na forma de uso corrente
 * atribuída a Tinetti (1986). O artigo original não tem resumo no PubMed e não foi lido;
 * itens e pesos ficam marcados para conferência. A ficha do site tem itens e pesos
 * diferentes desta forma (ver docs/escalas/fichas-calculadoras-enfermagem.md).
 */
export const tinetti: DefinicaoEscala = {
  id: 'tinetti',
  versao: '1.0.0',
  nome: 'Escala de Tinetti (POMA)',
  nomeOriginal: 'Performance-Oriented Mobility Assessment',
  sigla: 'POMA',
  descricao: 'Equilíbrio (0 a 16) e marcha (0 a 12), total de 0 a 28.',
  direitos: 'Instrumento de Mary Tinetti (1986). Termos para uso em software não foram confirmados.',
  avisos: ['Itens e pesos não conferidos no artigo original de Tinetti (1986). Conferir antes do uso clínico.'],
  dominios: [
    {
      id: 'equilibrio',
      nome: 'Equilíbrio (0 a 16)',
      itens: [
        item('eq_sentado', '1', 'Equilíbrio sentado', [op(0, 'Inclina-se ou escorrega na cadeira'), op(1, 'Estável e seguro')], false),
        item('eq_levantar', '2', 'Levantar-se', [op(0, 'Incapaz sem ajuda'), op(1, 'Capaz, usando os braços'), op(2, 'Capaz, sem usar os braços')], false),
        item('eq_tentativas', '3', 'Tentativas de levantar', [op(0, 'Incapaz sem ajuda'), op(1, 'Capaz, com mais de uma tentativa'), op(2, 'Capaz, com uma tentativa')], false),
        item('eq_imediato', '4', 'Equilíbrio em pé imediato (primeiros 5 segundos)', [
          op(0, 'Instável'),
          op(1, 'Estável, mas usa andador ou outro apoio'),
          op(2, 'Estável sem apoio'),
        ], false),
        item('eq_em_pe', '5', 'Equilíbrio em pé', [
          op(0, 'Instável'),
          op(1, 'Estável, mas com base alargada ou usando apoio'),
          op(2, 'Base estreita sem apoio'),
        ], false),
        item('eq_empurrao', '6', 'Empurrão leve no esterno (pés juntos, 3 vezes)', [
          op(0, 'Começa a cair'),
          op(1, 'Cambaleia, segura-se e se equilibra'),
          op(2, 'Estável'),
        ], false),
        item('eq_olhos_fechados', '7', 'Olhos fechados (pés juntos)', [op(0, 'Instável'), op(1, 'Estável')], false),
        item('eq_giro_passos', '8a', 'Girar 360 graus: passos', [op(0, 'Passos descontínuos'), op(1, 'Passos contínuos')], false),
        item('eq_giro_estabilidade', '8b', 'Girar 360 graus: estabilidade', [op(0, 'Instável'), op(1, 'Estável')], false),
        item('eq_sentar', '9', 'Sentar-se', [op(0, 'Inseguro (calcula mal a distância, cai na cadeira)'), op(1, 'Usa os braços ou movimento não suave'), op(2, 'Seguro, movimento suave')], false),
      ],
    },
    {
      id: 'marcha',
      nome: 'Marcha (0 a 12)',
      itens: [
        item('ma_inicio', '10', 'Início da marcha', [op(0, 'Hesitação ou várias tentativas'), op(1, 'Sem hesitação')], false),
        item('ma_dir_ultrapassa', '11a', 'Passo do pé direito: ultrapassa o pé esquerdo', [op(0, 'Não'), op(1, 'Sim')], false),
        item('ma_dir_altura', '11b', 'Passo do pé direito: tira o pé do chão completamente', [op(0, 'Não'), op(1, 'Sim')], false),
        item('ma_esq_ultrapassa', '11c', 'Passo do pé esquerdo: ultrapassa o pé direito', [op(0, 'Não'), op(1, 'Sim')], false),
        item('ma_esq_altura', '11d', 'Passo do pé esquerdo: tira o pé do chão completamente', [op(0, 'Não'), op(1, 'Sim')], false),
        item('ma_simetria', '12', 'Simetria dos passos', [op(0, 'Comprimentos diferentes'), op(1, 'Comprimentos iguais')], false),
        item('ma_continuidade', '13', 'Continuidade dos passos', [op(0, 'Paradas ou descontinuidade'), op(1, 'Passos contínuos')], false),
        item('ma_trajetoria', '14', 'Trajetória', [op(0, 'Desvio acentuado'), op(1, 'Desvio leve a moderado ou usa apoio'), op(2, 'Reta sem apoio')], false),
        item('ma_tronco', '15', 'Tronco', [
          op(0, 'Balanço acentuado ou usa apoio'),
          op(1, 'Sem balanço, mas flete joelhos ou costas ou abre os braços'),
          op(2, 'Sem balanço, sem flexão, sem uso dos braços ou de apoio'),
        ], false),
        item('ma_base', '16', 'Base de apoio na marcha', [op(0, 'Calcanhares afastados'), op(1, 'Calcanhares quase se tocam')], false),
      ],
    },
  ],
  interpretacao: {
    resumo: 'Vai de 0 a 28. Quanto menor, pior o equilíbrio e a marcha.',
    faixas: [],
    notas: [
      'Cortes de risco de queda (ex.: menor que 19 alto risco, 19 a 24 risco moderado) aparecem em protocolos, mas não foram conferidos na fonte.',
    ],
  },
  referencias: [
    {
      papel: 'original',
      autores: 'Tinetti ME',
      ano: 1986,
      titulo: 'Performance-oriented assessment of mobility problems in elderly patients',
      periodico: 'Journal of the American Geriatrics Society',
      volume: '34(2)',
      paginas: '119-126',
      pmid: '3944402',
      doi: '10.1111/j.1532-5415.1986.tb05480.x',
    },
  ],
};
