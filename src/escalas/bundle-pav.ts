import { item, op } from './ajudantes';
import type { DefinicaoEscala, ItemOpcoes } from './tipos';

/*
 * Cuidados de prevenção da pneumonia associada à ventilação mecânica (PAV).
 *
 * Os 17 cuidados, as 5 categorias e os níveis de evidência são os do Quadro 1 enviado pela equipe
 * (Florianópolis-SC, 2011), do estudo de Silva, Nascimento e Salles (2012). O quadro é uma lista de cuidados,
 * não uma escala: o artigo não traz pontuação. As respostas (realizado, não realizado, não se aplica) e a
 * contagem são do app, para registrar o que foi feito no dia.
 * O texto saiu da imagem; no artigo em HTML o quadro é figura e não pôde ser comparado: fica para conferência.
 */
const RESPOSTAS = [op(1, 'Realizado'), op(0, 'Não realizado')];
const NIVEL = { I: 'Nível de evidência I.', II: 'Nível de evidência II.', PNR: 'PNR (problema não resolvido): prática sem evidência comprovada ou sem consenso sobre a eficácia.' };

function c(id: string, numero: string, enunciado: string, nivel: keyof typeof NIVEL): ItemOpcoes {
  return item(id, numero, enunciado, RESPOSTAS, false, { instrucao: NIVEL[nivel], opcional: true });
}

export const BUNDLE_PAV = 'bundle-pav';

export const bundlePav: DefinicaoEscala = {
  id: BUNDLE_PAV,
  versao: '1.0.0',
  nome: 'Prevenção da pneumonia associada à ventilação mecânica',
  sigla: 'Bundle PAV',
  descricao: 'Checklist diário de 17 cuidados para o paciente em ventilação mecânica. Não é uma escala com escore.',
  direitos:
    'Quadro 1 do estudo de Silva, Nascimento e Salles (Texto & Contexto Enfermagem, 2012), enviado pela equipe. ' +
    'Termos para uso em software não foram confirmados.',
  unidade: 'cuidados',
  rotuloResultado: 'Cuidados realizados',
  rotuloSemResposta: { botao: 'Não se aplica', pendente: 'Escolha uma opção ou marque que não se aplica.', um: '1 item não se aplica', varios: 'itens não se aplicam' },
  descricaoResultado: 'checklist de 17 cuidados',
  avisos: [
    'O quadro é de 2011. Sobre a clorexidina na higiene oral (item 2), a atualização SHEA/IDSA/APIC de 2022 mudou a orientação: ' +
      'recomenda escovação sem clorexidina. Siga o protocolo da CCIH do hospital.',
  ],
  dominios: [
    {
      id: 'higiene',
      nome: 'Higiene oral e das mãos na prevenção da PAV',
      itens: [
        c('higiene_maos', '1', 'Realizar higienização rigorosa das mãos, independente do uso de luvas.', 'I'),
        c('higiene_oral', '2', 'Realizar higiene oral com Gluconato de Clorexidina 0,12%.', 'I'),
      ],
    },
    {
      id: 'broncoaspiracao',
      nome: 'A prevenção da broncoaspiração de secreções',
      itens: [
        c('cabeceira', '3', 'Manter cabeceira elevada (30-45º), se não houver contraindicação, principalmente quando receber nutrição por sonda.', 'I'),
        c('sonda_orogastrica', '4', 'Preferir sondagem orogástrica ao invés de nasogástrica, pelo risco de sinusite.', 'II'),
        c('pausar_dieta', '5', 'Pausar a dieta nos momentos em que baixar a cabeceira da cama.', 'PNR'),
        c('cuff', '6', 'Realizar controle efetivo da pressão do cuff do tubo endotraqueal; manter entre 20 a 30 cm H₂O.', 'II'),
      ],
    },
    {
      id: 'aspiracao',
      nome: 'Cuidados com a aspiração das secreções e circuito ventilatório',
      itens: [
        c('aspirar_quando_necessario', '7', 'Realizar aspiração das vias aéreas somente quando necessário, com ausculta pulmonar prévia e evitar instilar fisiológica 0,9% ou de qualquer outra natureza.', 'II'),
        c('sem_contaminacao', '8', 'Ter todo cuidado pra não fazer nenhuma contaminação nesse momento.', 'I'),
        c('sistema_aspiracao', '9', 'Preferir sistema fechado e/ou aberto de aspiração para prevenção da PAV.', 'PNR'),
        c('avaliar_sistema_fechado', '10', 'Quando usar sistema fechado de aspiração, realizar avaliação diária acerca das condições do cateter e capacidade de aspiração, pois é isso que determinará a periodicidade da troca.', 'PNR'),
        c('aspiracao_subglotica', '11', 'Utilizar tubo de aspiração subglótica para prevenir PAV.', 'I'),
        c('sem_troca_rotineira', '12', 'Não realizar troca rotineira do circuito ventilatório. Trocar apenas em casos de falhas, sujidades ou quando o paciente receber alta.', 'I'),
        c('circuito_sem_agua', '13', 'Manter o circuito do ventilador livre do acúmulo de água ou condensações. Quando essas estiverem presentes, devem ser descartadas.', 'II'),
      ],
    },
    {
      id: 'extubacao',
      nome: 'Avaliação diária da possibilidade de extubação',
      itens: [
        c('evitar_sedacao', '14', 'Evitar sedações desnecessárias.', 'II'),
        c('antecipar_desmame', '15', 'Prever e antecipar o desmame ventilatório e extubação.', 'II'),
        c('traqueostomia_precoce', '16', 'Realizar precocemente a traqueostomia para prevenir a PAV.', 'PNR'),
      ],
    },
    {
      id: 'educacao',
      nome: 'Educação continuada da equipe',
      itens: [c('educacao', '17', 'Realizar educação permanente/continuada da equipe sobre todos os cuidados que envolvem a prevenção da PAV e de outras infecções.', 'I')],
    },
  ],
  interpretacao: {
    resumo: 'Mostra quantos dos 17 cuidados foram realizados no dia. A contagem é do app: o artigo não define escore nem corte.',
    faixas: [],
    notas: [
      'O bundle final construído no estudo tem quatro cuidados: higiene oral com clorexidina 0,12%, cabeceira de 30 a 45°, pressão do cuff de 20 a 30 cmH₂O e cuidados com a aspiração (Silva et al., 2012).',
      'Níveis do quadro, segundo o artigo: I, ensaios clínicos randomizados bem conduzidos; II, estudos controlados não randomizados.',
    ],
  },
  referencias: [
    {
      papel: 'original',
      autores: 'Silva SG, Nascimento ERP, Salles RK',
      ano: 2012,
      titulo: 'Bundle de prevenção da pneumonia associada à ventilação mecânica: uma construção coletiva',
      periodico: 'Texto & Contexto Enfermagem',
      volume: '21(4)',
      paginas: '837-844',
    },
    {
      papel: 'outra',
      autores: 'Klompas M, Branson R, Cawcutt K, et al.',
      ano: 2022,
      titulo: 'Strategies to prevent ventilator-associated pneumonia, ventilator-associated events, and nonventilator hospital-acquired pneumonia in acute-care hospitals: 2022 Update',
      periodico: 'Infection Control & Hospital Epidemiology',
      volume: '43(6)',
      paginas: '687-713',
      pmid: '35589091',
      doi: '10.1017/ice.2022.88',
    },
  ],
};
