import { item, op } from './ajudantes';
import type { DefinicaoEscala } from './tipos';

/*
 * Instrumento de classificação de pacientes de Perroca (versão de 13 indicadores).
 *
 * Texto copiado da proposta final do instrumento (seção 4.3) de Perroca e Gaidzinski
 * (1998), Rev Esc Enferm USP, texto integral. Cada indicador vai de 1 a 5; total 13 a 65.
 * Faixas de cuidado do mesmo artigo. Correções de digitação: "80s do corpo" → "áreas do
 * corpo", "estorna" → "estoma", "à estímulos" → "a estímulos", "Áreas" → "áreas".
 * Existe uma versão de 2011 com 9 áreas (Perroca, 2011), mas o instrumento não foi
 * publicado no artigo; o app usa a versão de 1998, a mesma da ficha do site.
 */
export const perroca: DefinicaoEscala = {
  id: 'perroca',
  versao: '1.0.0',
  nome: 'Instrumento de classificação de pacientes de Perroca',
  descricao: 'Complexidade do cuidado de enfermagem em 13 indicadores, de 13 a 65, com quatro categorias de cuidado.',
  direitos:
    'Instrumento de Perroca e Gaidzinski (1998), publicado em revista de acesso aberto. Termos para uso em software ' +
    'não foram publicados.',
  dominios: [
    {
      id: 'indicadores',
      nome: 'Indicadores críticos',
      itens: [
        item('estado_mental', '1', "Estado mental e nível de consciência", [
          op(1, "Acordado; interpretação precisa de ambiente e tempo; executa, sempre, corretamente, ordens verbalizadas; preservação da memória."),
          op(2, "Acordado; interpretação precisa de ambiente e tempo; segue instruções corretamente apenas algumas vezes; dificuldade de memória."),
          op(3, "Acordado; interpretação imprecisa de ambiente e tempo em alguns momentos; dificilmente segue instruções corretamente; dificuldade aumentada de memória."),
          op(4, "Acordado; interpretação imprecisa de ambiente e tempo em todos os momentos; não segue instruções corretamente; perda de memória."),
          op(5, "Desacordado; ausência de resposta verbal e manutenção de respostas a estímulos dolorosos ou ausência de respostas verbais e motoras."),
        ], true),
        item('oxigenacao', '2', "Oxigenação", [
          op(1, "Não requer oxigenoterapia."),
          op(2, "Requer uso intermitente ou contínuo de oxigênio sem necessidade de desobstrução de vias aéreas."),
          op(3, "Requer uso intermitente ou contínuo de oxigênio com necessidade de desobstrução de vias aéreas."),
          op(4, "Requer uso de oxigênio por traqueostomia ou tubo orotraqueal."),
          op(5, "Requer ventilação mecânica."),
        ], true),
        item('sinais_vitais', '3', "Sinais vitais", [
          op(1, "Requer controle de sinais vitais em intervalos de 6 horas."),
          op(2, "Requer controle de sinais vitais em intervalos de 4 horas."),
          op(3, "Requer controle de sinais vitais em intervalos de 2 horas."),
          op(4, "Requer controle de sinais vitais em intervalos menores do que 2 horas."),
          op(5, "Requer controle de sinais vitais em intervalos menores do que 2 horas e controle de pressão arterial média e/ou pressão venosa central e/ou saturação de oxigênio."),
        ], true),
        item('nutricao', '4', "Nutrição e hidratação", [
          op(1, "Auto-suficiente."),
          op(2, "Requer encorajamento e supervisão da enfermagem na nutrição e hidratação oral."),
          op(3, "Requer orientação e supervisão de enfermagem ao acompanhante para auxílio na nutrição e hidratação oral."),
          op(4, "Requer auxílio da enfermagem na nutrição e hidratação oral e/ou assistência de enfermagem na alimentação por sonda nasogástrica ou nasoenteral ou estoma."),
          op(5, "Requer assistência efetiva da enfermagem para manipulação de catéteres periféricos ou centrais para nutrição e hidratação."),
        ], true),
        item('motilidade', '5', "Motilidade", [
          op(1, "Auto-suficiente."),
          op(2, "Requer estímulo e supervisão da enfermagem para a movimentação de um ou mais segmentos corporais."),
          op(3, "Requer orientação e supervisão de enfermagem ao acompanhante para auxílio na movimentação de um ou mais segmentos corporais."),
          op(4, "Requer auxílio da enfermagem para a movimentação de um ou mais segmentos corporais."),
          op(5, "Requer assistência efetiva da enfermagem para movimentação de qualquer segmento corporal devido a presença de aparelhos gessados, tração, fixador externo e outros, ou por déficit motor."),
        ], true),
        item('locomocao', '6', "Locomoção", [
          op(1, "Auto-suficiente."),
          op(2, "Requer encorajamento e supervisão da enfermagem para a deambulação."),
          op(3, "Requer orientação e supervisão de enfermagem ao acompanhante para auxílio no uso de artefatos (órteses, próteses, muletas, bengalas, cadeiras de rodas, andadores)."),
          op(4, "Requer o auxílio da enfermagem no uso de artefatos para a deambulação."),
          op(5, "Requer assistência efetiva de enfermagem para locomoção devido à restrição no leito."),
        ], true),
        item('cuidado_corporal', '7', "Cuidado corporal", [
          op(1, "Auto-suficiente."),
          op(2, "Requer supervisão de enfermagem na realização do cuidado corporal e conforto."),
          op(3, "Requer orientação e supervisão de enfermagem ao acompanhante para auxílio na higiene oral, higiene íntima, banho de chuveiro e medidas de conforto."),
          op(4, "Requer auxílio da enfermagem na higiene oral, higiene íntima, banho de chuveiro e medidas de conforto."),
          op(5, "Requer assistência efetiva da enfermagem para o cuidado corporal e medidas de conforto devido à restrição no leito."),
        ], true),
        item('eliminacoes', '8', "Eliminações", [
          op(1, "Auto-suficiente."),
          op(2, "Requer supervisão e controle pela enfermagem das eliminações."),
          op(3, "Requer orientação e supervisão de enfermagem ao acompanhante para auxílio no uso de comadre, papagaio, troca de fraldas, absorventes e outros, e controle, pela enfermagem, das eliminações."),
          op(4, "Requer auxílio e controle pela enfermagem no uso de comadre, papagaio, troca de fraldas, absorventes e outros."),
          op(5, "Requer assistência efetiva de enfermagem para manipulação e controle de catéteres, drenos, dispositivo para incontinência urinária ou estomas."),
        ], true),
        item('terapeutica', '9', "Terapêutica", [
          op(1, "Requer medicação VO de rotina ou ID, SC ou IM."),
          op(2, "Requer medicação EV contínua e/ou através de sonda nasogástrica, nasoenteral ou estoma."),
          op(3, "Requer medicação EV intermitente com manutenção de catéter."),
          op(4, "Requer uso de sangue e derivados ou expansores plasmáticos ou agentes citostáticos."),
          op(5, "Requer uso de drogas vasoativas ou outras que exigem maiores cuidados na administração."),
        ], true),
        item('educacao', '10', "Educação à saúde", [
          op(1, "Orientações de enfermagem ao paciente/família sobre auto-cuidado com pronta compreensão e aceitação das informações recebidas."),
          op(2, "Orientações de enfermagem ao paciente/família sobre auto-cuidado com dificuldades de compreensão mas com pronta aceitação das informações recebidas."),
          op(3, "Orientações de enfermagem ao paciente/família sobre auto-cuidado com pronta compreensão mas certa resistência às informações recebidas."),
          op(4, "Orientações de enfermagem ao paciente/família sobre auto-cuidado com pronta compreensão mas elevada resistência às informações recebidas."),
          op(5, "Orientações de enfermagem ao paciente/família sobre auto-cuidado com pronta compreensão mas sem aceitação das informações recebidas."),
        ], true),
        item('comportamento', '11', "Comportamento", [
          op(1, "Calmo, tranqüilo; preocupações cotidianas."),
          op(2, "Alguns sintomas de ansiedade (até 3) ou queixas e solicitações contínuas ou retraimento social."),
          op(3, "Irritabilidade excessiva ou retraimento social aumentado ou apatia ou passividade ou queixas excessivas."),
          op(4, "Sentimento de desesperança ou impotência psíquica ou ambivalência de sentimentos ou acentuada diminuição do interesse por atividades ou aumento da freqüência de sintomas de ansiedade (mais de 3 sintomas)."),
          op(5, "Comportamento destrutivo dirigido a si mesmo e aos outros ou recusa de cuidados de atenção à saúde ou verbalizações hostis e ameaçadoras ou completo isolamento social."),
        ], true),
        item('comunicacao', '12', "Comunicação", [
          op(1, "Comunicativo, expressa idéias com clareza e lógica."),
          op(2, "Dificuldade em se expressar por diferenças sócio-culturais; verbalização inapropriada."),
          op(3, "Recusa-se a falar; choroso; comunicação não verbal."),
          op(4, "Dificuldade em se comunicar por distúrbios de linguagem (afasia, disfasia, disartria) ou sensibilidade dolorosa ao falar ou por barreira física (traqueostomia, entubação) ou deficiência física ou mental."),
          op(5, "Inapto para comunicar necessidades."),
        ], true),
        item('integridade', '13', "Integridade cutâneo-mucosa", [
          op(1, "Pele íntegra e sem alteração de cor em todas as áreas do corpo."),
          op(2, "Presença de alteração da cor da pele (equimose, hiperemia ou outras) em uma ou mais áreas do corpo sem solução de continuidade."),
          op(3, "Presença de solução de continuidade em uma ou mais áreas do corpo sem presença de exsudato purulento."),
          op(4, "Presença de solução de continuidade em uma ou mais áreas do corpo com presença de exsudato purulento, sem exposição de tecido muscular e/ou ósseo; ausência de áreas de necrose."),
          op(5, "Presença de solução de continuidade em uma ou mais áreas do corpo com presença de exsudato purulento, exposição de tecido muscular e/ou ósseo; presença de áreas de necrose."),
        ], true),
      ],
    },
  ],
  interpretacao: {
    resumo: 'Soma dos 13 indicadores, de 13 a 65. Quanto maior, maior a complexidade do cuidado.',
    faixas: [
      { minimo: 13, maximo: 26, texto: 'Cuidados mínimos.' },
      { minimo: 27, maximo: 39, texto: 'Cuidados intermediários.' },
      { minimo: 40, maximo: 52, texto: 'Cuidados semi-intensivos.' },
      { minimo: 53, maximo: 65, texto: 'Cuidados intensivos.' },
    ],
    notas: [
      'Faixas de Perroca e Gaidzinski (1998).',
      'A ficha do site traz horas de assistência por categoria (4, 6, 10 e 18 h), que não estão neste artigo.',
    ],
  },
  referencias: [
    {
      papel: 'original',
      autores: 'Perroca MG, Gaidzinski RR',
      ano: 1998,
      titulo: 'Sistema de classificação de pacientes: construção e validação de um instrumento',
      periodico: 'Revista da Escola de Enfermagem da USP',
      volume: '32(2)',
      paginas: '153-168',
      pmid: '9823228',
      doi: '10.1590/s0080-62341998000200009',
    },
    {
      papel: 'propriedades',
      autores: 'Perroca MG, Gaidzinski RR',
      ano: 2004,
      titulo: "Perroca's patient classification instrument: construct validity analysis",
      periodico: 'Revista Latino-Americana de Enfermagem',
      volume: '12(1)',
      paginas: '83-91',
      pmid: '15122409',
      doi: '10.1590/s0104-11692004000100012',
    },
  ],
};
