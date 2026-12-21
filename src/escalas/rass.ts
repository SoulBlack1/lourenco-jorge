import type { DefinicaoEscala } from './tipos';

/*
 * Richmond Agitation-Sedation Scale (RASS).
 *
 * Termos e descrições do Painel 3 do apêndice de Nassar Junior et al., 2008
 * (São Paulo Med J), tradução para o português usada no Brasil, sem adaptação
 * transcultural formal. Única correção: "Movimentes" -> "Movimentos" (erro de digitação).
 * Escala de 10 níveis, de +4 (combativo) a -5 (não despertável) (Sessler 2002).
 * Licença: Virginia Commonwealth University, "Registered Copyright 2012";
 * implementada por decisão do André em 21/12/2026, com a citação dos autores na tela.
 */
export const rass: DefinicaoEscala = {
  id: 'rass',
  versao: '1.0.0',
  nome: 'Escala de Agitação e Sedação de Richmond',
  nomeOriginal: 'Richmond Agitation-Sedation Scale',
  sigla: 'RASS',
  descricao: 'Nível de agitação ou sedação do paciente, de +4 (combativo) a −5 (não desperta).',
  direitos:
    'Criada por Sessler e colaboradores (Virginia Commonwealth University), que detém os direitos ("Registered ' +
    'Copyright 2012") e oferece licenciamento. A tradução usada é a publicada por Nassar Junior et al. (2008), sem ' +
    'adaptação transcultural formal.',
  avisos: ['A versão em português não passou por adaptação transcultural formal (Nassar Junior et al., 2008).'],
  dominios: [
    {
      id: 'nivel',
      nome: 'Nível de agitação e sedação',
      itens: [
        {
          id: 'nivel',
          numero: '1',
          enunciado: 'Pontuação RASS',
          textoConferido: true,
          opcoes: [
            { pontos: 4, rotulo: 'Combativo', descricao: 'Claramente combativo, violento, representando risco para a equipe' },
            { pontos: 3, rotulo: 'Muito agitado', descricao: 'Puxa ou remove tubos ou cateteres, agressivo verbalmente' },
            { pontos: 2, rotulo: 'Agitado', descricao: 'Movimentos despropositados freqüentes, briga com o ventilador' },
            { pontos: 1, rotulo: 'Inquieto', descricao: 'Apresenta movimentos, mas que não são agressivos ou vigorosos' },
            { pontos: 0, rotulo: 'Alerta e calmo' },
            {
              pontos: -1,
              rotulo: 'Sonolento',
              descricao:
                'Adormecido, mas acorda ao ser chamado (estímulo verbal) e mantém os olhos abertos por mais de 10 segundos',
            },
            {
              pontos: -2,
              rotulo: 'Sedação leve',
              descricao: 'Despertar precoce ao estímulo verbal, mantém contato visual por menos de 10 segundos',
            },
            {
              pontos: -3,
              rotulo: 'Sedação moderada',
              descricao: 'Movimentação ou abertura ocular ao estímulo verbal (mas sem contato visual)',
            },
            {
              pontos: -4,
              rotulo: 'Sedação intensa',
              descricao:
                'Sem resposta ao ser chamado pelo nome, mas apresenta movimentação ou abertura ocular ao toque (estímulo físico)',
            },
            { pontos: -5, rotulo: 'Não desperta', descricao: 'Sem resposta ao estímulo verbal ou físico' },
          ],
        },
      ],
    },
  ],
  interpretacao: {
    resumo: 'Zero é alerta e calmo. Valores positivos indicam agitação; negativos, sedação.',
    faixas: [
      { minimo: 1, maximo: 4, texto: 'Agitação.' },
      { minimo: 0, maximo: 0, texto: 'Alerta e calmo.' },
      { minimo: -5, maximo: -1, texto: 'Sedação.' },
    ],
    notas: [],
  },
  referencias: [
    {
      papel: 'original',
      autores: 'Sessler CN, Gosnell MS, Grap MJ, Brophy GM, O’Neal PV, Keane KA, Tesoro EP, Elswick RK',
      ano: 2002,
      titulo: 'The Richmond Agitation-Sedation Scale: validity and reliability in adult intensive care unit patients',
      periodico: 'American Journal of Respiratory and Critical Care Medicine',
      volume: '166(10)',
      paginas: '1338-1344',
      pmid: '12421743',
      doi: '10.1164/rccm.2107138',
    },
    {
      papel: 'validacao-brasileira',
      autores: 'Nassar Junior AP, Pires Neto RC, de Figueiredo WB, Park M',
      ano: 2008,
      titulo:
        'Validity, reliability and applicability of Portuguese versions of sedation-agitation scales among critically ill patients',
      periodico: 'São Paulo Medical Journal',
      volume: '126(4)',
      paginas: '215-219',
      pmid: '18853029',
      doi: '10.1590/S1516-31802008000400003',
    },
  ],
};
