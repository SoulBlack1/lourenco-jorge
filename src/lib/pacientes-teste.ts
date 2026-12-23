import { bundlePav } from '../escalas/bundle-pav';
import { calcularPontuacao, todosOsItens } from '../escalas/pontuacao';
import { buscarEscala } from '../escalas/registro';
import type { Respostas } from '../escalas/tipos';
import { tresDias, type ColunaExames, type EscalaNoPlantao, type FichaPlantao, type Turno } from '../formularios/plantao';
import { PROFISSIONAL_DEMO } from './backend-demo';
import { respostasDeNivel } from './dados-exemplo';
import type { AvaliacaoSalva, Internacao, Paciente } from './tipos-dados';

/*
 * 15 pacientes INVENTADOS para testar a plataforma no modo de demonstração. Nenhum vem de caso real.
 * Cada um exercita uma parte do app, e `esperado` diz o que a ficha deve mostrar: o teste
 * `pacientes-teste.test.ts` confere isso, então o roteiro nunca promete o que o app não faz.
 */

type Numeros = Record<string, number>;
interface Momento {
  vent?: Numeros;
  /** ph e pco2 definem o HCO₃ (Henderson-Hasselbalch), para a gasometria fechar em todos os dias. */
  lab?: Numeros;
}
interface EscalasDoDia {
  rass?: number;
  ims?: number;
  dor?: number;
  bps?: [number, number, number];
  /** ocular, verbal, motora, pupilas sem reação */
  gcs?: [number, number, number, number];
  /** 0 a 1 */
  mrc?: number;
  perme?: number;
  camicu?: Respostas;
}

export interface CasoTeste {
  id: string;
  leito: string;
  iniciais: string;
  titulo: string;
  /** Dias desde a internação. */
  internadoHa: number;
  /** Fichas diárias, contando a última. 0 = sem ficha. */
  fichas: number;
  /** Dias atrás da última ficha: 0 = já tem a de hoje. */
  ultimaHa: 0 | 1;
  turno?: Turno;
  fixos: Record<string, string>;
  /** Campos de texto só da última ficha. */
  textos: Record<string, string>;
  inicio: Momento;
  fim: Momento;
  /** Troca de valores digitados na última ficha, como texto. */
  digitado?: Record<string, string>;
  escalas: [EscalasDoDia, EscalasDoDia] | null;
  anterior?: { entradaHa: number; altaHa: number; valores: Record<string, string> };
  testar: string;
  /** Títulos exatos das sugestões e ids com valor crítico ou a conferir na última ficha. */
  esperado: { hipoteses: string[]; criticos: string[]; conferir?: string[]; desligado?: boolean };
}

const HIPERCAPNICA = 'Critério de insuficiência respiratória hipercápnica aguda';

export const CASOS_TESTE: CasoTeste[] = [
  {
    id: 't01', leito: 'UTI 01', iniciais: 'JP', titulo: 'Pneumonia grave com hipoxemia, em ventilação invasiva', internadoHa: 4, fichas: 4, ultimaHa: 0,
    fixos: { sexo: 'Masculino', idade: '58', imsPrevio: '10', origem: 'Emergência', diagnostico: 'Pneumonia comunitária grave', hda: 'Tosse e febre há 5 dias, com piora da falta de ar.', hpp: 'HAS', tubo: '8', rxPosIot: 'Feito', motivoIot: 'Hipoxemia refratária à VNI.' },
    textos: { suporte: 'VM + TOT', modo: 'VCV', dripping: 'Midazolam, fentanil, noradrenalina 0,1 mcg/kg/min', secrecao: 'Sim', secrecaoAspecto: 'Amarelada, moderada', despertar: 'Não', hd: 'Não', mobilidade: 'No leito', evolucao: 'Posição prona discutida com a equipe.\nAspiração a cada 4 h.', pendencias: 'Repetir gasometria após ajuste.' },
    inicio: { vent: { peep: 8, fr: 20, fio2: 80, vt: 420, pplato: 26, pcuff: 26 }, lab: { ph: 7.36, pco2: 46, po2: 96, fio2Gaso: 80, sao2: 95, lac: 2.4, na: 139, k: 4.2, cl: 104, hb: 11.8, htc: 35, leuc: 21000, bastoes: 14, cr: 1.1, ur: 44 } },
    fim: { vent: { peep: 12, fr: 30, fio2: 70, vt: 400, pplato: 34, pcuff: 28 }, lab: { ph: 7.24, pco2: 62, po2: 74, fio2Gaso: 70, sao2: 92, lac: 1.9, na: 141, k: 4.8, cl: 104, hb: 10.2, htc: 31, leuc: 17500, bastoes: 9, cr: 1.2, ur: 52 } },
    escalas: [{ rass: -4, bps: [2, 1, 2], ims: 0 }, { rass: -4, bps: [1, 1, 1], ims: 0, perme: 0.05 }],
    testar: 'DP e P platô altos, P/F, e FR 30 que avisa sem virar crítica por estar em ventilação invasiva.',
    esperado: { hipoteses: ['Acidose respiratória, perfil agudo', HIPERCAPNICA, 'Troca gasosa reduzida: P/F 106'], criticos: [] },
  },
  {
    id: 't02', leito: 'UTI 02', iniciais: 'MC', titulo: 'DPOC exacerbada em VNI', internadoHa: 3, fichas: 2, ultimaHa: 1,
    fixos: { sexo: 'Masculino', idade: '71', imsPrevio: '9', origem: 'Enfermaria', diagnostico: 'Exacerbação de DPOC', hpp: 'DPOC, ex-tabagista' },
    textos: { suporte: 'VNI', modo: 'BiPAP', dripping: 'Sem drogas em infusão', secrecao: 'Sim', secrecaoAspecto: 'Esbranquiçada, espessa', hd: 'Não', mobilidade: 'Sedestação à beira do leito', evolucao: 'VNI 2 h com 1 h de pausa.', pendencias: 'Reavaliar necessidade de IOT.' },
    inicio: { vent: { ps: 12, peep: 6, fr: 32, fio2: 35, vt: 380 }, lab: { ph: 7.25, pco2: 84, po2: 62, fio2Gaso: 35, sao2: 89, lac: 1.4, na: 140, k: 4.4, cl: 94, hb: 15.8, htc: 49, leuc: 12500, cr: 0.9, ur: 38 } },
    fim: { vent: { ps: 14, peep: 6, fr: 26, fio2: 30, vt: 450 }, lab: { ph: 7.28, pco2: 78, po2: 64, fio2Gaso: 30, sao2: 90, lac: 1.2, na: 141, k: 4.1, cl: 95, hb: 15.2, htc: 47, leuc: 10800, cr: 0.9, ur: 36 } },
    escalas: [{ rass: -1, gcs: [3, 4, 6, 0], dor: 2, ims: 1 }, { rass: 0, gcs: [4, 5, 6, 0], dor: 1, ims: 3, mrc: 0.8, perme: 0.5 }],
    testar: 'A última ficha é de ontem: abra, toque em “Repetir tudo” e veja a FR virar crítica, porque VNI não é ventilação invasiva.',
    esperado: { hipoteses: ['Acidose respiratória, perfil crônico ou crônico agudizado', HIPERCAPNICA, 'Troca gasosa reduzida: P/F 213'], criticos: ['fr', 'pco2'] },
  },
  {
    id: 't03', leito: 'UTI 03', iniciais: 'LF', titulo: 'Cetoacidose diabética', internadoHa: 0, fichas: 1, ultimaHa: 0,
    fixos: { sexo: 'Feminino', idade: '24', imsPrevio: '10', origem: 'Emergência', diagnostico: 'Cetoacidose diabética', hda: 'Vômitos e sonolência há 1 dia. Parou a insulina.', hpp: 'DM1' },
    textos: { suporte: 'Ar ambiente', dripping: 'Insulina regular em bomba', secrecao: 'Não', hd: 'Não', mobilidade: 'No leito', evolucao: 'Respiração profunda e rápida, sem esforço muscular.', pendencias: 'Nova gasometria em 2 h.' },
    inicio: {},
    fim: { vent: { fr: 34 }, lab: { ph: 7.12, pco2: 18, po2: 104, fio2Gaso: 21, sao2: 98, lac: 1.8, na: 134, k: 5.6, cl: 96, hb: 15, htc: 46, leuc: 16800, cr: 1.5, ur: 58 } },
    escalas: [{ rass: -1, gcs: [3, 4, 6, 0], dor: 4, ims: 1 }, { rass: -1, gcs: [3, 4, 6, 0], dor: 4, ims: 1 }],
    testar: 'Ânion gap alto com compensação respiratória adequada e vários críticos juntos. Troque o sexo para Gestante: as faixas da gasometria mudam, e o app para de sugerir distúrbio ácido-base.',
    esperado: { hipoteses: ['Acidose metabólica com compensação respiratória esperada', 'Tipo: ânion gap alto'], criticos: ['fr', 'ph', 'pco2', 'hco3'] },
  },
  {
    id: 't04', leito: 'UTI 04', iniciais: 'RS', titulo: 'Choque séptico com acidose mista', internadoHa: 2, fichas: 3, ultimaHa: 0,
    fixos: { sexo: 'Masculino', idade: '66', imsPrevio: '8', origem: 'Centro cirúrgico', diagnostico: 'Choque séptico de foco abdominal, pós-laparotomia', hpp: 'HAS, DM2', tubo: '7,5', rxPosIot: 'Feito', motivoIot: 'Cirurgia de urgência.' },
    textos: { suporte: 'VM + TOT', modo: 'PCV', dripping: 'Noradrenalina 0,8 mcg/kg/min, vasopressina, fentanil', secrecao: 'Não', despertar: 'Não', hd: 'Não', mobilidade: 'No leito', evolucao: 'Mobilização suspensa por instabilidade.', pendencias: 'Discutir hemodiálise com a nefrologia.' },
    inicio: { vent: { ps: 14, peep: 8, fr: 18, fio2: 50, vt: 430, pplato: 23, pcuff: 25 }, lab: { ph: 7.31, pco2: 38, po2: 98, fio2Gaso: 50, sao2: 97, lac: 4.2, na: 137, k: 4.6, cl: 103, hb: 9.6, htc: 29, leuc: 24000, bastoes: 18, cr: 1.9, ur: 66 } },
    fim: { vent: { ps: 18, peep: 10, fr: 24, fio2: 60, vt: 380, pplato: 29, pcuff: 22 }, lab: { ph: 7.09, pco2: 52, po2: 82, fio2Gaso: 60, sao2: 93, lac: 8.4, na: 138, k: 5.8, cl: 102, hb: 7.9, htc: 24, leuc: 31000, bastoes: 26, cr: 3.4, ur: 112 } },
    escalas: [{ rass: -4, bps: [2, 2, 1], ims: 0 }, { rass: -5, bps: [1, 1, 1], gcs: [1, 1, 1, 0], ims: 0 }],
    testar: 'Acidose mista e piora em 3 dias: abra os gráficos de evolução para ver o lactato sair da faixa verde. Em Escalas, abra o APACHE II: os exames do primeiro dia já estão lá.',
    esperado: { hipoteses: ['Acidose mista: respiratória e metabólica', 'Tipo: ânion gap alto', HIPERCAPNICA, 'Troca gasosa reduzida: P/F 137'], criticos: ['ph', 'lac'] },
  },
  {
    id: 't05', leito: 'UTI 05', iniciais: 'AN', titulo: 'Diarreia volumosa com acidose hiperclorêmica', internadoHa: 6, fichas: 3, ultimaHa: 0,
    fixos: { sexo: 'Masculino', idade: '49', imsPrevio: '10', origem: 'Enfermaria', diagnostico: 'Colite com desidratação grave' },
    textos: { suporte: 'Ar ambiente', dripping: 'Sem drogas em infusão', secrecao: 'Não', hd: 'Não', mobilidade: 'Poltrona · Ortostatismo', evolucao: 'Ortostatismo com apoio, sem tontura.', pendencias: 'Progredir marcha.' },
    inicio: { vent: { fr: 22 }, lab: { ph: 7.21, pco2: 25, po2: 98, fio2Gaso: 21, sao2: 97, lac: 1.6, na: 136, k: 3.1, cl: 115, hb: 13.5, htc: 41, leuc: 13200, cr: 1.8, ur: 88 } },
    fim: { vent: { fr: 20 }, lab: { ph: 7.27, pco2: 30, po2: 96, fio2Gaso: 21, sao2: 97, lac: 1.3, na: 138, k: 3.4, cl: 114, hb: 12.6, htc: 38, leuc: 9800, cr: 1.2, ur: 48 } },
    escalas: [{ rass: 0, gcs: [4, 5, 6, 0], dor: 3, ims: 3 }, { rass: 0, gcs: [4, 5, 6, 0], dor: 1, ims: 5, mrc: 0.85, perme: 0.75 }],
    testar: 'Mesmo tipo de acidose do UTI 03, mas com ânion gap normal: compare as duas.',
    esperado: { hipoteses: ['Acidose metabólica com compensação respiratória esperada', 'Tipo: ânion gap normal (hiperclorêmica)'], criticos: [] },
  },
  {
    id: 't06', leito: 'UTI 06', iniciais: 'TB', titulo: 'Alcalose metabólica com potássio muito baixo', internadoHa: 5, fichas: 3, ultimaHa: 0,
    fixos: { sexo: 'Masculino', idade: '62', imsPrevio: '9', origem: 'Enfermaria', diagnostico: 'Obstrução intestinal, com sonda aberta', hpp: 'ICC em uso de furosemida' },
    textos: { suporte: 'Cateter nasal', dripping: 'Reposição de potássio', secrecao: 'Não', hd: 'Não', mobilidade: 'Sedestação à beira do leito', evolucao: 'Exercício resistido suspenso até corrigir o potássio.', pendencias: 'Conferir potássio às 22 h.' },
    inicio: { vent: { fluxo: 1, fr: 16 }, lab: { ph: 7.46, pco2: 43, po2: 84, fio2Gaso: 24, sao2: 95, lac: 1.1, na: 139, k: 3.3, cl: 97, hb: 12.9, htc: 39, leuc: 9200, cr: 1.1, ur: 46 } },
    fim: { vent: { fluxo: 2, fr: 13 }, lab: { ph: 7.53, pco2: 47, po2: 82, fio2Gaso: 26, sao2: 95, lac: 1.4, na: 137, k: 2.5, cl: 88, hb: 12.4, htc: 38, leuc: 8700, cr: 1.3, ur: 60 } },
    escalas: [{ rass: 0, gcs: [4, 5, 6, 0], dor: 3, ims: 4 }, { rass: 0, gcs: [4, 5, 6, 0], dor: 2, ims: 3, mrc: 0.7 }],
    testar: 'Potássio crítico e alcalose metabólica.',
    esperado: { hipoteses: ['Alcalose metabólica com compensação respiratória esperada'], criticos: ['k'] },
  },
  {
    id: 't07', leito: 'UTI 07', iniciais: 'CG', titulo: 'AVC isquêmico, extubada, com hemiparesia direita', internadoHa: 7, fichas: 4, ultimaHa: 1,
    fixos: { sexo: 'Feminino', idade: '69', imsPrevio: '10', origem: 'Emergência', diagnostico: 'AVC isquêmico de artéria cerebral média esquerda', hpp: 'FA, HAS', cuffLeak: 'Positivo', tre: 'TRE em tubo T, 30 min, sucesso' },
    textos: { suporte: 'Cateter nasal', dripping: 'Sem drogas em infusão', secrecao: 'Sim', secrecaoAspecto: 'Clara, pouca', hd: 'Não', mobilidade: 'Sedestação à beira do leito · Poltrona', evolucao: 'Controle de tronco com apoio à direita.', pendencias: 'Avaliação da fonoaudiologia.' },
    inicio: { vent: { fr: 18 }, lab: { ph: 7.44, pco2: 36, po2: 102, fio2Gaso: 30, sao2: 98, lac: 1.2, na: 142, k: 4, cl: 105, hb: 13.1, htc: 40, leuc: 10400, cr: 0.8, ur: 34 } },
    fim: { vent: { fluxo: 2, fr: 24 }, lab: { ph: 7.54, pco2: 26, po2: 96, fio2Gaso: 28, sao2: 98, lac: 1.5, na: 143, k: 3.7, cl: 106, hb: 12.8, htc: 39, leuc: 9900, cr: 0.8, ur: 36 } },
    escalas: [{ rass: -3, gcs: [2, 1, 5, 0], ims: 0 }, { rass: 0, gcs: [4, 3, 6, 0], dor: 2, ims: 3, mrc: 0.5, perme: 0.4 }],
    testar: 'Lance o NIHSS e o MRC com lados diferentes. A data da extubação vem preenchida na via aérea.',
    esperado: { hipoteses: ['Alcalose respiratória, perfil agudo'], criticos: [] },
  },
  {
    id: 't08', leito: 'UTI 08', iniciais: 'OV', titulo: 'Desmame difícil com traqueostomia e fraqueza adquirida', internadoHa: 32, fichas: 5, ultimaHa: 1, turno: 'dia',
    fixos: { sexo: 'Masculino', idade: '74', imsPrevio: '7', origem: 'Outro hospital', diagnostico: 'Desmame prolongado após pneumonia', hpp: 'DPOC, DM2', tubo: '8', tre: 'TRE falhou por fadiga, 2 vezes' },
    textos: { suporte: 'VM + TQT', modo: 'PSV', dripping: 'Sem drogas em infusão', secrecao: 'Sim', secrecaoAspecto: 'Clara, moderada', despertar: 'Não se aplica', hd: 'Não', mobilidade: 'Sedestação à beira do leito · Poltrona', evolucao: 'Treino muscular inspiratório, 2 séries.\nPoltrona por 1 h.', pendencias: 'Reajustar cuff e medir de novo.' },
    inicio: { vent: { ps: 16, peep: 8, fr: 24, fio2: 35, vt: 360, po1: -4.2, pcuff: 26 }, lab: { ph: 7.36, pco2: 61, po2: 74, fio2Gaso: 35, sao2: 93, lac: 1, na: 141, k: 4.1, cl: 98, hb: 9.2, htc: 28, leuc: 8800, cr: 0.6, ur: 40 } },
    fim: { vent: { ps: 12, peep: 6, fr: 19, fio2: 30, vt: 410, po1: -0.8, pcuff: 16 }, lab: { ph: 7.37, pco2: 58, po2: 78, fio2Gaso: 30, sao2: 94, lac: 0.9, na: 140, k: 4.2, cl: 98, hb: 9.4, htc: 29, leuc: 7900, cr: 0.6, ur: 38 } },
    escalas: [{ rass: -1, gcs: [4, 1, 6, 0], ims: 1, mrc: 0.38, perme: 0.2 }, { rass: 0, gcs: [4, 1, 6, 0], dor: 1, ims: 3, mrc: 0.5, perme: 0.4 }],
    testar: 'P cuff e P0.1 baixas, retenção crônica com pH normal e 5 dias de ficha para os gráficos e os períodos de suporte.',
    esperado: { hipoteses: ['Acidose respiratória crônica compensada ou distúrbio misto', 'Troca gasosa reduzida: P/F 260'], criticos: [] },
  },
  {
    id: 't09', leito: 'UTI 09', iniciais: 'EM', titulo: 'Pós-operatório cardíaco sem alterações, perto da alta', internadoHa: 3, fichas: 4, ultimaHa: 0,
    fixos: { sexo: 'Feminino', idade: '55', imsPrevio: '10', origem: 'Centro cirúrgico', diagnostico: 'Pós-operatório de revascularização do miocárdio', hpp: 'HAS' },
    textos: { suporte: 'Ar ambiente', dripping: 'Sem drogas em infusão', secrecao: 'Não', hd: 'Não', mobilidade: 'Poltrona · Marcha com auxílio', evolucao: 'Marcha de 60 m com 1 pessoa.', pendencias: 'Alta da UTI amanhã.' },
    inicio: { vent: { fr: 19 }, lab: { ph: 7.36, pco2: 42, po2: 88, fio2Gaso: 21, sao2: 96, lac: 1.9, na: 139, k: 4.4, cl: 104, hb: 12.1, htc: 37, leuc: 10900, cr: 1, ur: 38 } },
    fim: { vent: { fr: 16 }, lab: { ph: 7.41, pco2: 39, po2: 92, fio2Gaso: 21, sao2: 97, lac: 1, na: 140, k: 4.2, cl: 104, hb: 12.6, htc: 38, leuc: 8200, cr: 0.9, ur: 34 } },
    escalas: [{ rass: -1, gcs: [3, 5, 6, 0], dor: 6, ims: 1, mrc: 0.8 }, { rass: 0, gcs: [4, 5, 6, 0], dor: 2, ims: 8, mrc: 0.95, perme: 0.95 }],
    testar: 'Controle: nenhum alerta deve aparecer. Troque o sexo para Masculino e veja Hb e HTC virarem alerta. Registre o desfecho e veja se ela sai da lista do plantão.',
    esperado: { hipoteses: [], criticos: [] },
  },
  {
    id: 't10', leito: 'UTI 10', iniciais: 'WD', titulo: 'Trauma de tórax com hipoxemia grave em alto fluxo', internadoHa: 1, fichas: 2, ultimaHa: 0, turno: 'noite',
    fixos: { sexo: 'Masculino', idade: '33', imsPrevio: '10', origem: 'Emergência', diagnostico: 'Trauma de tórax fechado, contusão pulmonar bilateral' },
    textos: { suporte: 'Cateter nasal de alto fluxo', dripping: 'Dexmedetomidina', secrecao: 'Sim', secrecaoAspecto: 'Com sangue, pouca', hd: 'Não', dorLocal: 'Hemitórax direito, à tosse', mobilidade: 'Sedestação à beira do leito', evolucao: 'Tosse assistida com apoio no tórax.', pendencias: 'Material de IOT à beira do leito.' },
    inicio: { vent: { fluxo: 45, fr: 26, fio2: 50 }, lab: { ph: 7.44, pco2: 35, po2: 68, fio2Gaso: 50, sao2: 93, lac: 1.9, na: 139, k: 3.9, cl: 104, hb: 12.4, htc: 37, leuc: 13900, cr: 0.9, ur: 30 } },
    fim: { vent: { fluxo: 60, fr: 32, fio2: 60 }, lab: { ph: 7.47, pco2: 32, po2: 54, fio2Gaso: 60, sao2: 87, lac: 2.6, na: 140, k: 3.8, cl: 105, hb: 11.2, htc: 34, leuc: 15200, cr: 0.9, ur: 32 } },
    escalas: [{ rass: 0, gcs: [4, 5, 6, 0], dor: 7, ims: 1 }, { rass: 1, gcs: [4, 5, 6, 0], dor: 8, ims: 3, perme: 0.35 }],
    testar: 'P/F crítico, insuficiência hipoxêmica e turno da noite.',
    esperado: { hipoteses: ['Alcalose respiratória', 'Critério de insuficiência respiratória hipoxêmica', 'Troca gasosa reduzida: P/F 90'], criticos: ['fr', 'po2', 'sao2', 'pf'] },
  },
  {
    id: 't11', leito: 'UTI 11', iniciais: 'NS', titulo: 'Doença renal com potássio crítico, antes da hemodiálise', internadoHa: 1, fichas: 2, ultimaHa: 0,
    fixos: { sexo: 'Masculino', idade: '60', imsPrevio: '8', origem: 'Clínica de hemodiálise', diagnostico: 'Doença renal crônica, faltou a 2 sessões', hpp: 'DRC em hemodiálise, HAS' },
    textos: { suporte: 'Cateter nasal', dripping: 'Sem drogas em infusão', secrecao: 'Não', hd: 'Sim', mobilidade: 'No leito', evolucao: 'Atendimento adiado para depois da hemodiálise.', pendencias: 'Repetir potássio após a sessão.' },
    inicio: { vent: { fluxo: 2, fr: 22 }, lab: { ph: 7.27, pco2: 29, po2: 80, fio2Gaso: 28, sao2: 95, lac: 1.2, na: 136, k: 6.1, cl: 102, hb: 8.8, htc: 27, leuc: 7600, cr: 8.2, ur: 198 } },
    fim: { vent: { fluxo: 3, fr: 24 }, lab: { ph: 7.22, pco2: 25, po2: 97, fio2Gaso: 32, sao2: 96, lac: 1.4, na: 137, k: 6.8, cl: 103, hb: 8.4, htc: 26, leuc: 7900, cr: 9.1, ur: 232 } },
    escalas: [{ rass: 0, gcs: [4, 5, 6, 0], dor: 0, ims: 3 }, { rass: -1, gcs: [3, 5, 6, 0], dor: 1, ims: 1 }],
    testar: 'Potássio, ureia e creatinina críticos, e a sugestão que cita a creatinina.',
    esperado: { hipoteses: ['Acidose metabólica com compensação respiratória esperada', 'Tipo: ânion gap alto'], criticos: ['k', 'ur', 'cr'] },
  },
  {
    id: 't12', leito: 'UTI 12', iniciais: 'FA', titulo: 'Erros de digitação de propósito', internadoHa: 2, fichas: 2, ultimaHa: 0,
    fixos: { sexo: 'Feminino', idade: '45', imsPrevio: '10', origem: 'Enfermaria', diagnostico: 'Pancreatite aguda' },
    textos: { suporte: 'Cateter nasal', dripping: 'Sem drogas em infusão', secrecao: 'Não', hd: 'Não', mobilidade: 'Poltrona', evolucao: 'Exercícios respiratórios, 3 séries.', pendencias: 'Conferir os exames digitados.' },
    inicio: { vent: { fluxo: 2, fr: 18 }, lab: { ph: 7.4, pco2: 40, po2: 90, fio2Gaso: 28, sao2: 96, lac: 1.6, na: 138, k: 4.1, cl: 103, hb: 13.4, htc: 40, leuc: 10800, cr: 0.9, ur: 32 } },
    fim: { vent: { fluxo: 2, fr: 18 }, lab: { ph: 7.2, pco2: 40, po2: 92, fio2Gaso: 28, sao2: 96, lac: 1.4, na: 139, k: 4.5, cl: 103, hb: 13.2, htc: 40, leuc: 10200, cr: 0.9, ur: 30 } },
    digitado: { hco3: '24', be: '0', k: '45' },
    escalas: [{ rass: 0, gcs: [4, 5, 6, 0], dor: 6, ims: 3 }, { rass: 0, gcs: [4, 5, 6, 0], dor: 4, ims: 5, mrc: 0.95 }],
    testar: 'K 45 (seria 4,5) e gasometria que não fecha: o app pede conferência e não sugere distúrbio. Corrija para K 4,5 e pH 7,40 e veja os avisos sumirem.',
    esperado: { hipoteses: ['pH, PCO₂ e HCO₃ não combinam entre si'], criticos: [], conferir: ['k'] },
  },
  {
    id: 't13', leito: 'UTI 13', iniciais: 'GL', titulo: 'Adolescente de 16 anos: alertas desligados', internadoHa: 2, fichas: 2, ultimaHa: 0,
    fixos: { sexo: 'Feminino', idade: '16', imsPrevio: '10', origem: 'Emergência', diagnostico: 'Crise de asma grave', hpp: 'Asma' },
    textos: { suporte: 'Máscara', dripping: 'Sem drogas em infusão', secrecao: 'Não', hd: 'Não', mobilidade: 'Sedestação à beira do leito', evolucao: 'Melhora do padrão respiratório após broncodilatador.', pendencias: 'Reavaliar em 6 h.' },
    inicio: { vent: { fluxo: 10, fr: 34 }, lab: { ph: 7.28, pco2: 55, po2: 66, fio2Gaso: 50, sao2: 91, lac: 3.2, na: 139, k: 3.4, cl: 103, hb: 13.6, htc: 41, leuc: 12100, cr: 0.6, ur: 24 } },
    fim: { vent: { fluxo: 6, fr: 26 }, lab: { ph: 7.33, pco2: 48, po2: 78, fio2Gaso: 40, sao2: 94, lac: 2.4, na: 140, k: 3.3, cl: 104, hb: 13.4, htc: 40, leuc: 11600, cr: 0.6, ur: 22 } },
    escalas: [{ rass: 1, gcs: [4, 5, 6, 0], dor: 2, ims: 1 }, { rass: 0, gcs: [4, 5, 6, 0], dor: 0, ims: 3 }],
    testar: 'Há valores alterados, mas as faixas são de adulto. Mude a idade para 18 e veja os alertas aparecerem.',
    esperado: { hipoteses: [], criticos: [], desligado: true },
  },
  {
    id: 't14', leito: 'UTI 14', iniciais: 'HR', titulo: 'Reinternação sem ficha', internadoHa: 0, fichas: 0, ultimaHa: 0,
    fixos: {}, textos: {}, inicio: {}, fim: {}, escalas: null,
    anterior: { entradaHa: 40, altaHa: 28, valores: { idade: '77', diagnostico: 'Insuficiência cardíaca descompensada', hpp: 'ICC, marca-passo, alergia a látex', suporte: 'Cateter nasal' } },
    testar: 'Abra a ficha: data da IH vem do cadastro, e a HPP, da internação anterior. Preencha do zero.',
    esperado: { hipoteses: [], criticos: [] },
  },
  {
    id: 't15', leito: 'UTI 15', iniciais: 'IV', titulo: 'Delirium hiperativo', internadoHa: 8, fichas: 3, ultimaHa: 1,
    fixos: { sexo: 'Feminino', idade: '81', imsPrevio: '6', origem: 'Enfermaria', diagnostico: 'Infecção urinária com delirium', hpp: 'Demência leve, HAS' },
    textos: { suporte: 'Ar ambiente', dripping: 'Sem drogas em infusão', secrecao: 'Não', hd: 'Não', escalasNa: 'MRC, não colabora', mobilidade: 'Sedestação à beira do leito', evolucao: 'Agitado à noite, risco de queda.', pendencias: 'Reaplicar CAM-ICU.' },
    inicio: { vent: { fr: 18 }, lab: { ph: 7.42, pco2: 38, po2: 82, fio2Gaso: 21, sao2: 95, lac: 1.3, na: 146, k: 4, cl: 108, hb: 12.2, htc: 37, leuc: 14100, cr: 1.4, ur: 62 } },
    fim: { vent: { fr: 22 }, lab: { ph: 7.46, pco2: 34, po2: 80, fio2Gaso: 21, sao2: 95, lac: 1.2, na: 149, k: 3.9, cl: 110, hb: 12, htc: 37, leuc: 11800, cr: 1.2, ur: 54 } },
    escalas: [{ rass: -1, gcs: [3, 4, 6, 0], ims: 1 }, { rass: 2, gcs: [4, 4, 6, 0], ims: 3, camicu: { c1_inicio_agudo: 1, c2_desatencao: 1, c3_consciencia: 1, c4_pensamento: 1 } }],
    testar: 'Lance uma RASS nova e, em seguida, a CAM-ICU: a característica 3 já vem preenchida.',
    esperado: { hipoteses: ['Alcalose respiratória'], criticos: [] },
  },
];

const iso = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const CASAS: Record<string, number> = { ph: 2, lac: 1, k: 1, hb: 1, cr: 1, hco3: 1, be: 0, po1: 1 };
const texto = (id: string, n: number) => (id === 'leuc' ? String(Math.round(n / 100) * 100) : n.toFixed(CASAS[id] ?? 0)).replace('.', ',');

function entre(de: Numeros = {}, ate: Numeros = {}, t: number): Numeros {
  return Object.fromEntries(Object.entries(ate).map(([k, v]) => [k, (de[k] ?? v) + (v - (de[k] ?? v)) * t]));
}
const comoTexto = (n: Numeros) => Object.fromEntries(Object.entries(n).map(([k, v]) => [k, texto(k, v)]));

/** HCO₃ e BE calculados do pH e da PCO₂ já arredondados, para a gasometria sempre fechar. */
function exames(lab: Numeros): Record<string, string> {
  if (lab.ph === undefined || lab.pco2 === undefined) return comoTexto(lab);
  const ph = Number(lab.ph.toFixed(2));
  const hco3 = 0.0307 * Math.round(lab.pco2) * 10 ** (ph - 6.1);
  return comoTexto({ ...lab, hco3, be: 0.93 * (hco3 - 24.4 + 14.8 * (ph - 7.4)) });
}

/** Checklist de PAV inventado: 13 cuidados realizados; o tubo não tem aspiração subglótica, e o sistema de aspiração é aberto. */
const CHECKLIST_PAV: Respostas = Object.fromEntries(todosOsItens(bundlePav).filter((i) => !['aspiracao_subglotica', 'avaliar_sistema_fechado', 'traqueostomia_precoce'].includes(i.id)).map((i) => [i.id, i.id === 'evitar_sedacao' ? 0 : 1]));

/** Um dia de exames é coletado de manhã, então o último dia sempre tem gasometria. */
export function gerarPacientesTeste(agora = new Date()): { pacientes: Paciente[]; internacoes: Internacao[]; avaliacoes: AvaliacaoSalva[]; fichas: (FichaPlantao & { internacaoId: string; anteriorId: string | null })[] } {
  const inicioDeHoje = new Date(agora.getFullYear(), agora.getMonth(), agora.getDate());
  const diaHa = (n: number, h = 0, min = 0) => new Date(agora.getFullYear(), agora.getMonth(), agora.getDate() - n, h, min);
  /** Nunca no futuro nem no dia anterior: hoje, no máximo há meia hora. */
  const quando = (haDias: number, h: number, min: number) =>
    haDias > 0 ? diaHa(haDias, h, min) : new Date(Math.max(inicioDeHoje.getTime(), Math.min(diaHa(0, h, min).getTime(), agora.getTime() - 30 * 60_000)));

  const saida: ReturnType<typeof gerarPacientesTeste> = { pacientes: [], internacoes: [], avaliacoes: [], fichas: [] };
  for (const [n, c] of CASOS_TESTE.entries()) {
    const id = `teste-${c.id}`;
    const internacaoId = `${id}-i2`;
    const entrada = iso(diaHa(c.internadoHa));
    const criadoEm = quando(c.internadoHa, 7, 0).toISOString();
    saida.pacientes.push({ id, prontuario: `TESTE-${String(n + 1).padStart(2, '0')}`, iniciais: c.iniciais, internacaoId, leito: c.leito, dataInternacao: entrada, dataAlta: null, criadoEm });
    if (c.anterior) {
      const { entradaHa, altaHa, valores } = c.anterior;
      saida.internacoes.push({ id: `${id}-i1`, pacienteId: id, leito: 'UTI 02', entrada: iso(diaHa(entradaHa)), alta: iso(diaHa(altaHa)), desfecho: 'alta_hospitalar', criadoEm: diaHa(entradaHa, 7).toISOString(), altasDesfeitas: [] });
      const dia = iso(diaHa(altaHa));
      saida.fichas.push({
        id: `${id}-f0`, internacaoId: `${id}-i1`, anteriorId: null, dia, turno: '24h', autor: PROFISSIONAL_DEMO.nome, criadoEm: diaHa(altaHa, 11).toISOString(),
        dados: { valores: { ...valores, dataHospital: iso(diaHa(entradaHa)) }, exames: tresDias(dia).map((data) => ({ data, valores: {} })), escalas: {} },
      });
    }
    saida.internacoes.push({ id: internacaoId, pacienteId: id, leito: c.leito, entrada, alta: null, criadoEm, altasDesfeitas: [] });

    const invasiva = c.textos.suporte?.startsWith('VM +');
    const escalasAteAgora: Record<string, EscalaNoPlantao> = {};
    const colunas = new Map<string, Record<string, string>>();
    let anteriorId: string | null = null;
    for (let i = 0; i < c.fichas; i++) {
      const haDias = c.ultimaHa + c.fichas - 1 - i;
      const ultima = i === c.fichas - 1;
      const t = c.fichas === 1 ? 1 : i / (c.fichas - 1);
      const dia = iso(diaHa(haDias));

      const e = c.escalas?.[t < 0.5 ? 0 : 1] ?? {};
      const doDia: [string, Respostas | undefined][] = [
        // O leito 04 fica sem o checklist de hoje, para ver o aviso.
        ['bundle-pav', invasiva && !(c.id === 't04' && haDias === 0) ? CHECKLIST_PAV : undefined],
        ['rass', e.rass === undefined ? undefined : { nivel: e.rass }],
        ['glasgow', e.gcs && { ocular: e.gcs[0], verbal: e.gcs[1], motora: e.gcs[2], pupilas: e.gcs[3] }],
        ['bps', e.bps && { facial: e.bps[0], membros_superiores: e.bps[1], ventilacao: e.bps[2] }],
        ['dor-numerica', e.dor === undefined ? undefined : { intensidade: e.dor }],
        ['cam-icu', e.camicu],
        ['mrc-ss', e.mrc === undefined ? undefined : respostasDeNivel(buscarEscala('mrc-ss')!, e.mrc)],
        ['ims', e.ims === undefined ? undefined : { nivel: e.ims }],
        ['perme', e.perme === undefined ? undefined : respostasDeNivel(buscarEscala('perme')!, e.perme)],
      ];
      doDia.forEach(([escalaId, respostas], k) => {
        if (!respostas) return;
        const escala = buscarEscala(escalaId)!;
        // Hemiparesia direita do AVC: o lado direito fica mais fraco.
        if (c.id === 't07' && escalaId === 'mrc-ss') for (const item of Object.keys(respostas)) respostas[item] = item.endsWith('_dir') ? 1 : 5;
        const r = calcularPontuacao(escala, respostas);
        const em = quando(haDias, 9, k * 6).toISOString();
        saida.avaliacoes.push({
          id: `${id}-a${i}-${escalaId}`, escalaId, escalaVersao: escala.versao, pacienteId: id, internacaoId, respostas,
          pontuacaoTotal: r.total, pontuacaoMaxima: r.maximo, faixaTexto: r.faixa?.texto ?? null, observacoes: null,
          avaliadoEm: em, avaliadorId: PROFISSIONAL_DEMO.id, avaliadorNome: PROFISSIONAL_DEMO.nome, anulacao: null,
        });
        escalasAteAgora[escalaId] = { valor: r.total, faixa: r.faixa?.texto ?? null, em, maximo: Math.max(r.total, escalasAteAgora[escalaId]?.maximo ?? r.total) };
      });

      const doLab = exames(entre(c.inicio.lab, c.fim.lab, t));
      const digitado = ultima ? (c.digitado ?? {}) : {};
      colunas.set(dia, { ...doLab, ...digitado });
      const valores: Record<string, string> = { ...c.fixos, dataHospital: entrada, dataCti: entrada, ...comoTexto(entre(c.inicio.vent, c.fim.vent, t)), suporte: c.textos.suporte ?? '', ...(c.textos.modo && { modo: c.textos.modo }), ...(ultima ? c.textos : {}) };
      if (invasiva) valores.dataTot = entrada;
      if (c.id === 't08') Object.assign(valores, { dataTqt: iso(diaHa(14)) });
      if (c.id === 't07') {
        valores.dataTot = entrada;
        valores.dataEot = iso(diaHa(4));
      }
      const fichaId = `${id}-f${i + 1}`;
      saida.fichas.unshift({
        id: fichaId, internacaoId, anteriorId, dia, turno: c.turno ?? '24h', autor: PROFISSIONAL_DEMO.nome, criadoEm: quando(haDias, 11, 0).toISOString(),
        dados: { valores, exames: tresDias(dia).map((data): ColunaExames => ({ data, valores: colunas.get(data) ?? {} })), escalas: { ...escalasAteAgora } },
      });
      anteriorId = fichaId;
    }
  }
  return saida;
}

