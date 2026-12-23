/*
 * Ficha de passagem de plantão da fisioterapia na UTI, na ordem da ficha em papel da equipe:
 * paciente, suporte ventilatório, proposta, exames e últimas 24 horas.
 *
 * Campos com `renova` valem só para um plantão: na ficha seguinte começam vazios, com o valor anterior
 * mostrado ao lado. Assim, parâmetro do ventilador ou conduta de ontem não passam por atuais.
 * Os outros (diagnóstico, história, datas do tubo) seguem de um plantão para o outro.
 */

import type { SituacaoPav } from './pav';

export type Turno = 'dia' | 'noite' | '24h';
export const TURNOS: Record<Turno, string> = { '24h': '24 horas', dia: 'Diurno', noite: 'Noturno' };

interface CampoBase {
  id: string;
  rotulo: string;
  ajuda?: string;
  renova?: boolean;
  /** Título do grupo que começa neste campo. */
  grupo?: string;
}
export type CampoPlantao =
  | (CampoBase & { tipo: 'texto'; linhas?: number })
  | (CampoBase & { tipo: 'data' })
  | (CampoBase & { tipo: 'numero'; unidade?: string; minimo: number; maximo: number })
  | (CampoBase & { tipo: 'escolha'; opcoes: string[] })
  | (CampoBase & { tipo: 'varias'; opcoes: string[] });

export interface SecaoPlantao {
  id: string;
  titulo: string;
  campos: CampoPlantao[];
}

const num = (id: string, rotulo: string, unidade: string | undefined, minimo: number, maximo: number, extra: Partial<CampoBase> = {}): CampoPlantao => ({
  id,
  rotulo,
  tipo: 'numero',
  unidade,
  minimo,
  maximo,
  renova: true,
  ...extra,
});

export const secoesPlantao: SecaoPlantao[] = [
  {
    id: 'paciente',
    titulo: 'Paciente',
    campos: [
      { ...num('idade', 'Idade', 'anos', 0, 120), renova: false },
      { ...num('imsPrevio', 'IMS prévio', undefined, 0, 10, { ajuda: 'Antes da internação, 0 a 10.' }), renova: false },
      { id: 'dataHospital', rotulo: 'Data da IH', ajuda: 'Internação hospitalar.', tipo: 'data' },
      { id: 'dataCti', rotulo: 'Entrada no CTI', tipo: 'data' },
      { id: 'sexo', rotulo: 'Sexo', ajuda: 'Ajusta as faixas de Hb, HTC, creatinina e, na gestação, gasometria.', tipo: 'escolha', opcoes: ['Feminino', 'Gestante', 'Masculino'] },
      { id: 'origem', rotulo: 'Origem', tipo: 'texto' },
      { id: 'diagnostico', rotulo: 'Diagnóstico', tipo: 'texto', linhas: 2 },
      { id: 'hda', rotulo: 'HDA', ajuda: 'História da doença atual.', tipo: 'texto', linhas: 5 },
      { id: 'hpp', rotulo: 'HPP', ajuda: 'História patológica pregressa.', tipo: 'texto', linhas: 5 },
    ],
  },
  {
    id: 'suporte',
    titulo: 'Suporte ventilatório e via aérea',
    campos: [
      {
        id: 'suporte',
        rotulo: 'Ventilação',
        tipo: 'escolha',
        renova: true,
        grupo: 'Ventilação',
        opcoes: ['Ar ambiente', 'Cateter nasal', 'Máscara', 'Cateter nasal de alto fluxo', 'VNI', 'VM + TOT', 'VM + TQT', 'TQT em macronebulização'],
      },
      { id: 'modo', rotulo: 'Modo', tipo: 'texto', renova: true },
      num('fluxo', 'Fluxo O₂', 'L/min', 0, 80),
      num('ps', 'PS / PC', 'cmH₂O', 0, 60),
      num('peep', 'PEEP', 'cmH₂O', 0, 40),
      num('fr', 'FR', 'irpm', 0, 80),
      num('fio2', 'FiO₂', '%', 21, 100),
      num('tins', 'T ins', 's', 0, 10),
      num('vt', 'VT', 'mL', 0, 2000),
      num('vm', 'VM', 'L/min', 0, 60),
      num('pplato', 'P platô', 'cmH₂O', 0, 80, { grupo: 'Mecânica' }),
      num('po1', 'P0.1', 'cmH₂O', -30, 30),
      num('pcuff', 'P cuff', 'cmH₂O', 0, 120),
      { id: 'dataTot', rotulo: 'Data do TOT', tipo: 'data', grupo: 'Via aérea' },
      { id: 'dataReiot', rotulo: 'Data da re-IOT', tipo: 'data' },
      { id: 'dataTqt', rotulo: 'Data da TQT', tipo: 'data' },
      { id: 'dataEot', rotulo: 'Data da EOT', ajuda: 'Extubação.', tipo: 'data' },
      { ...num('tubo', 'Nº do tubo', undefined, 2, 12), renova: false },
      { id: 'rxPosIot', rotulo: 'RX pós-IOT', tipo: 'escolha', opcoes: ['Feito', 'Pendente'] },
      { id: 'cuffLeak', rotulo: 'Cuff leak', tipo: 'escolha', opcoes: ['Positivo', 'Negativo', 'Não testado'] },
      { id: 'motivoIot', rotulo: 'Motivo da IOT e da re-IOT', tipo: 'texto', linhas: 3 },
      { id: 'tre', rotulo: 'TRE', ajuda: 'Data, resultado e motivo da falha, um por linha.', tipo: 'texto', linhas: 3 },
    ],
  },
  {
    id: 'proposta',
    titulo: 'Proposta pela rotina',
    campos: [
      { id: 'dripping', rotulo: 'Drogas em infusão (dripping)', tipo: 'texto', linhas: 3, renova: true },
      { id: 'rotina', rotulo: 'Rotina', tipo: 'texto', linhas: 3, renova: true },
      { id: 'imagens', rotulo: 'Imagens', tipo: 'texto', linhas: 3 },
      { id: 'obs', rotulo: 'Observações', tipo: 'texto', linhas: 3 },
    ],
  },
  {
    id: 'ultimas24h',
    titulo: 'Últimas 24 horas',
    campos: [
      { id: 'dorLocal', rotulo: 'Local da dor e quando', tipo: 'texto', renova: true },
      { id: 'escalasNa', rotulo: 'Escalas não aplicadas e motivo', ajuda: 'Ex.: MRC, não colabora.', tipo: 'texto', renova: true },
      {
        id: 'mobilidade',
        rotulo: 'Mobilidade no plantão',
        tipo: 'varias',
        renova: true,
        opcoes: ['No leito', 'Sedestação à beira do leito', 'Poltrona', 'Ortostatismo', 'Marcha estacionária', 'Marcha com auxílio'],
      },
      { id: 'despertar', rotulo: 'Despertar diário', tipo: 'escolha', renova: true, opcoes: ['Sim', 'Não', 'Não se aplica'] },
      { id: 'secrecao', rotulo: 'Secreção traqueal', tipo: 'escolha', renova: true, opcoes: ['Sim', 'Não'] },
      { id: 'hd', rotulo: 'Hemodiálise', tipo: 'escolha', renova: true, opcoes: ['Sim', 'Não'] },
      { id: 'secrecaoAspecto', rotulo: 'Aspecto e quantidade da secreção', tipo: 'texto', renova: true },
      { id: 'evolucao', rotulo: 'Evolução e condutas', ajuda: 'Um tópico por linha.', tipo: 'texto', linhas: 8, renova: true },
      { id: 'pendencias', rotulo: 'Pendências para o próximo plantão', ajuda: 'Seguem na próxima ficha até alguém tirar.', tipo: 'texto', linhas: 8 },
    ],
  },
];

/** Largura de cada célula, montada para as linhas fecharem sem buraco nos dois tamanhos de tela. */
export const LARGURAS: Record<string, [number, number]> = {
  idade: [3, 3],
  imsPrevio: [3, 3],
  dataHospital: [3, 3],
  dataCti: [3, 3],
  sexo: [6, 7],
  origem: [6, 5],
  diagnostico: [6, 12],
  hda: [6, 7],
  hpp: [6, 5],
  suporte: [6, 6],
  modo: [2, 2],
  fluxo: [2, 2],
  ps: [2, 2],
  peep: [2, 2],
  fr: [2, 2],
  fio2: [2, 2],
  tins: [2, 2],
  vt: [2, 2],
  vm: [2, 2],
  pplato: [2, 2],
  po1: [2, 2],
  pcuff: [2, 2],
  dataTot: [3, 3],
  dataReiot: [3, 3],
  dataTqt: [3, 3],
  dataEot: [3, 3],
  tubo: [2, 2],
  rxPosIot: [4, 4],
  cuffLeak: [6, 6],
  motivoIot: [6, 6],
  tre: [6, 6],
  dripping: [6, 6],
  rotina: [6, 6],
  imagens: [6, 6],
  obs: [6, 6],
  dorLocal: [6, 6],
  escalasNa: [6, 6],
  mobilidade: [6, 12],
  despertar: [6, 6],
  secrecao: [3, 3],
  hd: [3, 3],
  secrecaoAspecto: [6, 12],
  evolucao: [6, 8],
  pendencias: [6, 4],
};

export const camposPlantao = secoesPlantao.flatMap((s) => s.campos);

export interface LinhaExame {
  id: string;
  rotulo: string;
}
export const EXAMES: LinhaExame[] = [
  { id: 'htc', rotulo: 'HTC' },
  { id: 'hb', rotulo: 'Hb' },
  { id: 'leuc', rotulo: 'Leuc' },
  { id: 'bastoes', rotulo: 'B' },
  { id: 'cr', rotulo: 'Cr' },
  { id: 'ur', rotulo: 'Ur' },
  { id: 'na', rotulo: 'Na' },
  { id: 'k', rotulo: 'K' },
  { id: 'cl', rotulo: 'Cl' },
];
export const GASOMETRIA: LinhaExame[] = [
  { id: 'ph', rotulo: 'pH' },
  { id: 'pco2', rotulo: 'PCO₂' },
  { id: 'po2', rotulo: 'PO₂' },
  { id: 'hco3', rotulo: 'HCO₃' },
  { id: 'be', rotulo: 'BE' },
  { id: 'sao2', rotulo: 'SaO₂' },
  { id: 'lac', rotulo: 'LAC' },
  { id: 'fio2Gaso', rotulo: 'FiO₂ da coleta (%)' },
];

export interface ColunaExames {
  data: string;
  valores: Record<string, string>;
}

export interface EscalaNoPlantao {
  valor: number;
  faixa: string | null;
  em: string;
  /** Maior resultado na internação (para o IMS máximo). */
  maximo: number;
}

/** Conteúdo gravado da ficha. Tudo em texto, como foi digitado. */
export interface DadosPlantao {
  valores: Record<string, string>;
  exames: ColunaExames[];
  /** Escalas como estavam ao salvar, para a ficha antiga continuar fiel. */
  escalas: Record<string, EscalaNoPlantao>;
  /** Checklist de PAV fixado, calculado ao salvar com o histórico. `null`: não fixado. Ausente em ficha de versão anterior do app. */
  pav?: SituacaoPav | null;
}

export interface FichaPlantao {
  id: string;
  dia: string;
  turno: Turno;
  dados: DadosPlantao;
  autor: string | null;
  criadoEm: string;
}

const SEPARADOR = ' · ';
export const lerVarias = (v: string | undefined): string[] => (v ? v.split(SEPARADOR) : []);
export const juntarVarias = (v: string[]): string => v.join(SEPARADOR);

export function lerNumero(texto: string | undefined): number | null {
  const t = texto?.trim().replace(',', '.') ?? '';
  if (t === '') return null;
  const n = Number(t);
  return Number.isFinite(n) ? n : null;
}

/** Datas (AAAA-MM-DD) até `hoje`, da mais antiga para a mais nova; começa com 3 dias, como na ficha em papel. */
export function tresDias(dia: string): string[] {
  return [2, 1, 0].map((n) => {
    const d = new Date(`${dia}T12:00:00Z`);
    d.setUTCDate(d.getUTCDate() - n);
    return d.toISOString().slice(0, 10);
  });
}

/**
 * Ficha nova a partir da anterior. No mesmo dia e turno, continua a mesma (nada renova);
 * em outro plantão, os campos que valem só para um plantão começam vazios.
 */
export function iniciarFicha(anterior: FichaPlantao | null, dia: string, turno: Turno): Pick<DadosPlantao, 'valores' | 'exames'> {
  const continua = anterior?.dia === dia && anterior.turno === turno;
  const valores: Record<string, string> = {};
  for (const c of camposPlantao) {
    const v = anterior?.dados.valores[c.id];
    if (v && (continua || !c.renova)) valores[c.id] = v;
  }
  const porData = new Map((anterior?.dados.exames ?? []).map((e) => [e.data, e.valores]));
  return { valores, exames: tresDias(dia).map((data) => ({ data, valores: porData.get(data) ?? {} })) };
}

/*
 * As funções abaixo recebem as versões como `listarFichas` devolve: da última salva para a primeira.
 * A última salva não é, por força, a do dia mais recente: alguém pode completar ontem depois de abrir hoje.
 */

/** A ficha que vale agora: a do dia mais recente; no mesmo dia, a última salva. A view `plantao_atual` usa a mesma regra. */
export function fichaAtual<F extends { dia: string }>(fichas: F[]): F | null {
  return fichas.reduce<F | null>((m, f) => (!m || f.dia > m.dia ? f : m), null);
}

/** Última versão salva deste dia e turno. */
export function versaoDoPlantao(fichas: FichaPlantao[], dia: string, turno: Turno): FichaPlantao | null {
  return fichas.find((f) => f.dia === dia && f.turno === turno) ?? null;
}

/** De onde parte a ficha de um plantão: a versão dele, se houver; senão, a do plantão anterior. Nunca a de um plantão posterior. */
export function fichaDePartida(fichas: FichaPlantao[], dia: string, turno: Turno): FichaPlantao | null {
  const antes = fichas.filter((f) => f.dia < dia || (f.dia === dia && !(turno === 'dia' && f.turno === 'noite')));
  return versaoDoPlantao(fichas, dia, turno) ?? fichaAtual(antes);
}

/** Exames digitados e ainda não salvos: data, exame e valor. */
export type ExamesDigitados = Record<string, Record<string, string>>;

/** Colunas dos 3 dias do plantão: o que a última versão com aquela data traz e, por cima, o que foi digitado agora. */
export function colunasDeExames(fichas: FichaPlantao[], digitados: ExamesDigitados, dia: string): ColunaExames[] {
  return tresDias(dia).map((data) => {
    const salva = fichas.flatMap((f) => f.dados.exames).find((e) => e.data === data);
    return { data, valores: { ...salva?.valores, ...digitados[data] } };
  });
}

/** Datas com exame digitado que não cabem nas colunas deste plantão: salvar agora não as leva. */
export function examesForaDoPlantao(digitados: ExamesDigitados, dia: string): string[] {
  const visiveis = tresDias(dia);
  return Object.keys(digitados)
    .filter((data) => !visiveis.includes(data) && Object.values(digitados[data]!).some((v) => v.trim()))
    .sort();
}

export function validarPlantao(dados: Pick<DadosPlantao, 'valores' | 'exames'>, dia: string): Record<string, string> {
  const erros: Record<string, string> = {};
  for (const c of camposPlantao) {
    const v = dados.valores[c.id]?.trim();
    if (!v) continue;
    if (c.tipo === 'numero') {
      const n = lerNumero(v);
      if (n === null) erros[c.id] = 'Use só números.';
      else if (n < c.minimo || n > c.maximo) erros[c.id] = `Confira: o valor vai de ${c.minimo} a ${c.maximo}.`;
    }
    if (c.tipo === 'data' && v > dia) erros[c.id] = 'A data não pode ser depois do plantão.';
  }
  return erros;
}

export interface Calculo {
  rotulo: string;
  valor: string;
  conta: string;
}

const arredondar = (n: number, casas = 0) => n.toLocaleString('pt-BR', { maximumFractionDigits: casas, useGrouping: false });

/** Contas diretas com o que foi digitado. Só aparecem quando há todos os valores. A comparação com referências fica em alertas.ts. */
export function mecanica(valores: Record<string, string>): { dp: number | null; cest: number | null } {
  const [pplato, peep, vt] = ['pplato', 'peep', 'vt'].map((k) => lerNumero(valores[k]));
  if (pplato == null || peep == null || pplato <= peep) return { dp: null, cest: null };
  const dp = pplato - peep;
  return { dp, cest: vt ? vt / dp : null };
}

export function calcularMecanica(valores: Record<string, string>): Calculo[] {
  const { dp, cest } = mecanica(valores);
  if (dp === null) return [];
  const contas: Calculo[] = [{ rotulo: 'DP', valor: `${arredondar(dp, 1)} cmH₂O`, conta: 'P platô − PEEP' }];
  if (cest !== null) contas.push({ rotulo: 'Cest', valor: `${arredondar(cest, 1)} mL/cmH₂O`, conta: 'VT ÷ (P platô − PEEP)' });
  return contas;
}

export function calcularPF(coluna: ColunaExames): string | null {
  const po2 = lerNumero(coluna.valores.po2);
  const fio2 = lerNumero(coluna.valores.fio2Gaso);
  if (!po2 || !fio2 || fio2 < 21 || fio2 > 100) return null;
  return arredondar(po2 / (fio2 / 100));
}

/** Dias corridos entre uma data e o plantão (0 = mesmo dia). */
export function diasDesde(data: string | undefined, dia: string): number | null {
  if (!data) return null;
  const n = Math.round((Date.parse(`${dia}T00:00:00Z`) - Date.parse(`${data}T00:00:00Z`)) / 864e5);
  return Number.isFinite(n) && n >= 0 ? n : null;
}

/** A ficha em texto corrido, uma linha por campo preenchido. */
export function textoDaFicha({ dia, turno, dados }: { dia: string; turno: Turno; dados: Pick<DadosPlantao, 'valores' | 'exames'> }): string {
  const curta = (iso: string) => iso.split('-').reverse().join('/');
  const linhas = camposPlantao
    .filter((c) => dados.valores[c.id]?.trim())
    .map((c) => {
      const v = dados.valores[c.id]!.trim();
      return `${c.rotulo}: ${c.tipo === 'data' ? curta(v) : v}${c.tipo === 'numero' && c.unidade ? ` ${c.unidade}` : ''}`;
    });
  const exames = dados.exames.flatMap((e) => {
    const feitos = [...EXAMES, ...GASOMETRIA].filter((l) => e.valores[l.id]?.trim()).map((l) => `${l.rotulo} ${e.valores[l.id]!.trim()}`);
    return feitos.length > 0 ? [`Exames de ${curta(e.data)}: ${feitos.join(', ')}`] : [];
  });
  const corpo = [...linhas, ...exames];
  return corpo.length > 0 ? [`Plantão de ${curta(dia)}, ${TURNOS[turno].toLowerCase()}`, ...corpo].join('\n') : '';
}
