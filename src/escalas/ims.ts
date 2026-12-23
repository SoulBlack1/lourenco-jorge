import type { DefinicaoEscala } from './tipos';

/*
 * ICU Mobility Scale (IMS), versão brasileira "Escala de Mobilidade em UTI".
 *
 * Classificações e definições copiadas do Quadro 1 do anexo em português de
 * Kawaguchi et al., 2016 (J Bras Pneumol 42(6)), traduzido com permissão de
 * Hodgson et al. e Elsevier. A licença do formulário (CC BY-NC-ND 4.0) não
 * permite alterações: mantenha os textos como estão na fonte.
 */
export const ims: DefinicaoEscala = {
  id: 'ims',
  versao: '1.0.0',
  nome: 'Escala de Mobilidade em UTI',
  nomeOriginal: 'ICU Mobility Scale',
  sigla: 'IMS',
  descricao:
    'Registra o maior nível de mobilidade atingido pelo paciente na UTI, de 0 (nada, deitado no leito) a 10 ' +
    '(deambulação independente sem dispositivo de marcha).',
  edicaoRestrita: 'A licença da IMS (CC BY-NC-ND 4.0) não permite distribuir versão com o texto alterado. Antes de editar, peça autorização aos autores.',
  direitos:
    'Criada por Hodgson e colaboradores. O formulário publicado pela Monash University está sob a licença Creative ' +
    'Commons BY-NC-ND 4.0: uso com citação, sem alterações e sem fins comerciais; uso comercial exige autorização dos ' +
    'autores. A versão brasileira foi traduzida com permissão de Hodgson et al. e Elsevier (Kawaguchi et al., 2016).',
  dominios: [
    {
      id: 'mobilidade',
      nome: 'Maior nível de mobilidade',
      itens: [
        {
          id: 'nivel',
          numero: '1',
          enunciado: 'Classificação',
          instrucao: 'Marque o maior nível de atividade realizado pelo paciente.',
          textoConferido: true,
          opcoes: [
            {
              pontos: 0,
              rotulo: 'Nada (deitado no leito)',
              descricao: 'Rolado passivamente ou exercitado passivamente pela equipe, mas não se movimentando ativamente',
            },
            {
              pontos: 1,
              rotulo: 'Sentado no leito, exercícios no leito',
              descricao:
                'Qualquer atividade no leito, incluindo rolar, ponte, exercícios ativos, cicloergômetro e exercícios ativo ' +
                'assistidos; sem sair do leito ou sentado à beira do leito',
            },
            {
              pontos: 2,
              rotulo: 'Transferido passivamente para a cadeira (sem ortostatismo)',
              descricao:
                'Transferência para cadeira por meio de guincho, elevador ou passante, sem ortostatismo ou sem sentar à beira do leito',
            },
            {
              pontos: 3,
              rotulo: 'Sentado à beira do leito',
              descricao:
                'Pode ser auxiliado pela equipe, mas envolve sentar ativamente à beira do leito e com algum controle de tronco',
            },
            {
              pontos: 4,
              rotulo: 'Ortostatismo',
              descricao:
                'Sustentação do peso sobre os pés na posição ortostática, com ou sem ajuda. Pode ser considerado o uso do ' +
                'guincho ou prancha ortostática.',
            },
            {
              pontos: 5,
              rotulo: 'Transferência do leito para cadeira',
              descricao:
                'Ser capaz de dar passos ou arrastar os pés na posição em pé até a cadeira. Isto envolve transferir ativamente ' +
                'o peso de uma perna para outra para ir até a cadeira. Se o paciente já ficou em pé com auxílio de algum ' +
                'equipamento médico, ele deve andar até a cadeira (não aplicável se o paciente é levado por algum equipamento ' +
                'de elevação)',
            },
            {
              pontos: 6,
              rotulo: 'Marcha estacionária (à beira do leito)',
              descricao:
                'Ser capaz de realizar marcha estacionária erguendo os pés de forma alternada (deve ser capaz de dar no mínimo ' +
                '4 passos, dois em cada pé), com ou sem auxílio',
            },
            {
              pontos: 7,
              rotulo: 'Deambular com auxílio de 2 ou mais pessoas',
              descricao: 'O paciente consegue se distanciar pelo menos 5 metros do leito/ cadeira com auxílio de 2 ou mais pessoas',
            },
            {
              pontos: 8,
              rotulo: 'Deambular com auxílio de 1 pessoa',
              descricao: 'O paciente consegue se distanciar pelo menos 5 metros do leito/ cadeira com o auxílio de 1 pessoa',
            },
            {
              pontos: 9,
              rotulo: 'Deambulação independente com auxílio de um dispositivo de marcha',
              descricao:
                'O paciente consegue se distanciar pelo menos 5 metros do leito/ cadeira com o uso de dispositivos de marcha, ' +
                'mas sem o auxílio de outra pessoa. Em indivíduos cadeirantes, este nível de atividade implica em se locomover ' +
                'com a cadeira de rodas de forma independente por 5 metros para longe do leito/cadeira.',
            },
            {
              pontos: 10,
              rotulo: 'Deambulação independente sem auxílio de um dispositivo de marcha',
              descricao:
                'O paciente consegue se distanciar pelo menos 5 metros do leito/ cadeira sem o uso de dispositivos de marcha ' +
                'ou o auxílio de outra pessoa.',
            },
          ],
        },
      ],
    },
  ],
  interpretacao: {
    resumo: 'Escore de 0 a 10. Quanto maior, maior o nível de mobilidade atingido.',
    faixas: [],
    notas: [
      'Não há pontos de corte de classificação adotados no app.',
      'Na alta da UTI, cada ponto a mais associou-se à sobrevivência em 90 dias (OR 1,38; IC95% 1,14–1,66) em 192 pacientes (Tipping et al., 2016).',
    ],
  },
  referencias: [
    {
      papel: 'original',
      autores:
        'Hodgson C, Needham D, Haines K, Bailey M, Ward A, Harrold M, Young P, Zanni J, Buhr H, Higgins A, Presneill J, Berney S',
      ano: 2014,
      titulo: 'Feasibility and inter-rater reliability of the ICU Mobility Scale',
      periodico: 'Heart & Lung',
      volume: '43(1)',
      paginas: '19-24',
      pmid: '24373338',
      doi: '10.1016/j.hrtlng.2013.11.003',
    },
    {
      papel: 'validacao-brasileira',
      autores: 'Kawaguchi YMF, Nawa RK, Figueiredo TB, Martins L, Pires-Neto RC',
      ano: 2016,
      titulo:
        'Perme Intensive Care Unit Mobility Score and ICU Mobility Scale: translation into Portuguese and cross-cultural adaptation for use in Brazil',
      periodico: 'Jornal Brasileiro de Pneumologia',
      volume: '42(6)',
      paginas: '429-434',
      pmid: '28117473',
      doi: '10.1590/S1806-37562015000000301',
    },
    {
      papel: 'propriedades',
      autores: 'Tipping CJ, Bailey MJ, Bellomo R, et al.',
      ano: 2016,
      titulo:
        'The ICU Mobility Scale has construct and predictive validity and is responsive. A multicenter observational study',
      periodico: 'Annals of the American Thoracic Society',
      volume: '13(6)',
      paginas: '887-893',
      pmid: '27015233',
      doi: '10.1513/AnnalsATS.201510-717OC',
    },
  ],
};
