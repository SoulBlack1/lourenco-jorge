/*
 * Séries dos gráficos da passagem de plantão, montadas a partir das fichas salvas e das avaliações.
 * Só organiza o que foi digitado: não interpreta, não preenche dia sem registro e não inventa valor.
 */
import { menorDeIdade, perfilDe, referenciasPara, type FaixaUnidade } from './alertas';
import { diaLocal } from '../lib/validacao';
import { calcularPF, diasDesde, EXAMES, GASOMETRIA, lerNumero, mecanica, type ColunaExames, type Turno } from './plantao';

export interface FichaNoTempo {
  dia: string;
  turno: Turno;
  valores: Record<string, string>;
  exames: ColunaExames[];
}

export interface PontoNoTempo {
  dia: string;
  /** Posição em dias desde o primeiro dia do gráfico (0,5 = meio do primeiro dia). */
  x: number;
  /** Nulo quando o texto digitado não é um número: aparece só na tabela. */
  y: number | null;
  texto: string;
  /** Entre este ponto e o anterior houve ficha sem o valor: a linha não os liga. */
  quebra?: boolean;
}

export interface SerieNoTempo {
  id: string;
  nome: string;
  unidade: string;
  pontos: PontoNoTempo[];
  /** Eixo fixo, para escalas com limites conhecidos. */
  dominio?: [number, number];
  /** Faixa de referência do paciente, na unidade do gráfico. */
  faixa?: [number | null, number | null];
}

export interface EvolucaoPlantao {
  dias: string[];
  suportes: { de: number; ate: number; nome: string }[];
  eventos: { dia: string; nome: string }[];
  ventilacao: SerieNoTempo[];
  exames: SerieNoTempo[];
}

/** 24 horas e diurno ficam no meio do dia; noturno, no fim. */
const POSICAO: Record<Turno, number> = { dia: 0.5, '24h': 0.5, noite: 0.9 };
const VENTILACAO: [string, string, string][] = [
  ['peep', 'PEEP', 'cmH₂O'],
  ['fio2', 'FiO₂', '%'],
  ['ps', 'PS / PC', 'cmH₂O'],
  ['fr', 'FR', 'irpm'],
  ['vt', 'VT', 'mL'],
  ['vm', 'VM', 'L/min'],
  ['fluxo', 'Fluxo O₂', 'L/min'],
  ['pplato', 'P platô', 'cmH₂O'],
  ['po1', 'P0.1', 'cmH₂O'],
  ['pcuff', 'P cuff', 'cmH₂O'],
];
const DISPOSITIVOS: [string, string][] = [
  ['dataTot', 'TOT'],
  ['dataReiot', 'Re-IOT'],
  ['dataTqt', 'TQT'],
  ['dataEot', 'Extubação'],
];
const UNIDADES: Record<string, string> = {
  htc: '%', hb: 'g/dL', leuc: 'mil/mm³', cr: 'mg/dL', ur: 'mg/dL', na: 'mEq/L', k: 'mEq/L', pco2: 'mmHg', po2: 'mmHg', hco3: 'mEq/L', be: 'mEq/L', sao2: '%',
};

/**
 * Número de um exame. Leucócitos aparecem como "12.300", "12300" ou "12,3" (mil): os três viram 12,3 no gráfico,
 * porque ler "12.300" como 12,3 e "12300" como 12300 na mesma linha criaria uma queda que não existe.
 */
export function numeroDoExame(id: string, texto: string): number | null {
  const t = texto.trim().replace(/\s*%$/, '');
  if (id !== 'leuc') return lerNumero(t);
  const n = /^\d{1,3}(\.\d{3})+$/.test(t) ? Number(t.replaceAll('.', '')) : lerNumero(t);
  return n === null ? null : n >= 200 ? n / 1000 : n;
}

function diaSeguinte(dia: string, n: number): string {
  const d = new Date(`${dia}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

const formatoHora = new Intl.DateTimeFormat('en-GB', { timeZone: 'America/Sao_Paulo', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' });

/**
 * `fichas` da mais nova para a mais antiga (ordem em que foram salvas): para o mesmo plantão ou a mesma data
 * de exame, vale a versão salva por último.
 */
export function montarEvolucao(fichas: FichaNoTempo[], ims: { em: string; valor: number }[]): EvolucaoPlantao {
  const porPlantao = new Map<string, FichaNoTempo>();
  const porColeta = new Map<string, Record<string, string>>();
  for (const f of fichas) {
    const chave = `${f.dia} ${POSICAO[f.turno]}`;
    if (!porPlantao.has(chave)) porPlantao.set(chave, f);
    for (const c of f.exames) if (!porColeta.has(c.data) && Object.values(c.valores).some((v) => v.trim())) porColeta.set(c.data, c.valores);
  }
  const plantoes = [...porPlantao].sort(([a], [b]) => a.localeCompare(b)).map(([, f]) => f);
  const coletas = [...porColeta].sort(([a], [b]) => a.localeCompare(b)).map(([data, valores]) => ({ data, valores }));
  const todos = [...plantoes.map((f) => f.dia), ...coletas.map((c) => c.data), ...ims.map((i) => diaLocal(i.em))].sort();
  const primeiro = todos[0];
  if (!primeiro) return { dias: [], suportes: [], eventos: [], ventilacao: [], exames: [] };
  const total = diasDesde(primeiro, todos.at(-1)!)! + 1;
  const dias = Array.from({ length: total }, (_, i) => diaSeguinte(primeiro, i));
  const indice = (dia: string) => diasDesde(primeiro, dia)!;

  const serieDasFichas = (id: string, nome: string, unidade: string, ler: (f: FichaNoTempo) => { y: number | null; texto: string } | null): SerieNoTempo => {
    const pontos: PontoNoTempo[] = [];
    let quebra = false;
    for (const f of plantoes) {
      const lido = ler(f);
      if (!lido) {
        quebra = pontos.length > 0;
        continue;
      }
      pontos.push({ dia: f.dia, x: indice(f.dia) + POSICAO[f.turno], ...lido, ...(quebra && { quebra }) });
      quebra = false;
    }
    return { id, nome, unidade, pontos };
  };
  const digitado = (id: string) => (f: FichaNoTempo) => {
    const texto = f.valores[id]?.trim();
    return texto ? { y: lerNumero(texto), texto } : null;
  };
  const calculado = (qual: 'dp' | 'cest') => (f: FichaNoTempo) => {
    const y = mecanica(f.valores)[qual];
    return y === null ? null : { y, texto: y.toLocaleString('pt-BR', { maximumFractionDigits: 1 }) };
  };
  const serieDasColetas = (id: string, nome: string, ler: (c: ColunaExames) => string | null | undefined): SerieNoTempo => ({
    id,
    nome,
    unidade: UNIDADES[id] ?? '',
    pontos: coletas.flatMap((c) => {
      const texto = ler(c)?.trim();
      return texto ? [{ dia: c.data, x: indice(c.data) + 0.5, y: numeroDoExame(id, texto), texto }] : [];
    }),
  });

  const [peep, fio2, ...demais] = VENTILACAO.map(([id, nome, unidade]) => serieDasFichas(id, nome, unidade, digitado(id)));
  const serieIms: SerieNoTempo = {
    id: 'ims',
    nome: 'IMS',
    unidade: '0 a 10',
    dominio: [0, 10],
    pontos: [...ims]
      .sort((a, b) => a.em.localeCompare(b.em))
      .map(({ em, valor }) => {
        const [h = 0, m = 0] = formatoHora.format(new Date(em)).split(':').map(Number);
        const dia = diaLocal(em);
        return { dia, x: indice(dia) + (h + m / 60) / 24, y: valor, texto: String(valor) };
      }),
  };
  const comDados = (s: SerieNoTempo) => s.pontos.length > 0;

  const suportes: EvolucaoPlantao['suportes'] = [];
  for (const f of plantoes) {
    const nome = f.valores.suporte;
    if (!nome) continue;
    const i = indice(f.dia);
    const [de, ate] = f.turno === 'noite' ? [i + 0.5, i + 1] : f.turno === 'dia' ? [i, i + 0.5] : [i, i + 1];
    const ultimo = suportes.at(-1);
    if (ultimo?.nome === nome && ultimo.ate >= de) ultimo.ate = Math.max(ultimo.ate, ate);
    else suportes.push({ de: Math.max(de, ultimo?.ate ?? 0), ate, nome });
  }

  return {
    dias,
    suportes,
    eventos: DISPOSITIVOS.flatMap(([id, nome]) => (fichas[0]?.valores[id] ? [{ dia: fichas[0].valores[id], nome }] : [])).sort((a, b) => a.dia.localeCompare(b.dia)),
    ventilacao: [
      peep!,
      fio2!,
      { ...serieDasColetas('pf', 'P/F', calcularPF), unidade: 'mmHg' },
      serieIms,
      ...demais,
      serieDasFichas('dp', 'DP', 'cmH₂O', calculado('dp')),
      serieDasFichas('cest', 'Cest', 'mL/cmH₂O', calculado('cest')),
    ].filter(comDados),
    exames: [...EXAMES, ...GASOMETRIA.filter((g) => g.id !== 'fio2Gaso')].map((e) => serieDasColetas(e.id, e.rotulo, (c) => c.valores[e.id])).filter(comDados),
  };
}

/**
 * Põe a faixa de referência em cada série. A P0.1 fica de fora: o gráfico mostra o sinal digitado, e a faixa é sem sinal.
 * Abaixo de 18 anos nenhuma faixa vale.
 */
export function comFaixas(series: SerieNoTempo[], valores: Record<string, string>, faixas: FaixaUnidade[]): SerieNoTempo[] {
  if (menorDeIdade(valores)) return series;
  const referencias = referenciasPara(perfilDe(valores), faixas);
  return series.map((s) => {
    const ref = s.id === 'po1' ? undefined : referencias.get(s.id);
    if (!ref) return s;
    const escala = s.id === 'leuc' ? 1000 : 1;
    const [min, max] = ref.faixa;
    return { ...s, faixa: [min === null ? null : min / escala, max === null ? null : max / escala] };
  });
}

/**
 * Medidas que podem dividir o mesmo quadro: mesma unidade e mesma ordem de grandeza, num eixo só.
 * Unidades diferentes ficam em quadros separados: com dois eixos, as linhas se cruzariam sem querer dizer nada.
 */
const NO_MESMO_QUADRO: { nome: string; ids: string[] }[] = [
  { nome: 'Pressões', ids: ['peep', 'pplato', 'dp'] },
  { nome: 'Gases', ids: ['pco2', 'po2'] },
];

export interface Quadro {
  nome: string;
  unidade: string;
  series: SerieNoTempo[];
}

/** Junta as séries que cabem no mesmo quadro, na posição da primeira delas. */
export function montarQuadros(series: SerieNoTempo[], juntar: boolean): Quadro[] {
  const quadros = new Map<string, Quadro>();
  for (const s of series) {
    const grupo = juntar ? NO_MESMO_QUADRO.find((g) => g.ids.includes(s.id) && series.filter((x) => g.ids.includes(x.id)).length > 1) : undefined;
    const chave = grupo?.nome ?? s.id;
    const q = quadros.get(chave) ?? { nome: grupo?.nome ?? s.nome, unidade: s.unidade, series: [] };
    q.series.push(s);
    quadros.set(chave, q);
  }
  return [...quadros.values()];
}

/** Um eixo que serve a todas as séries do quadro. */
export function dominioDoQuadro(q: Quadro): [number, number] {
  const limites = q.series.map(dominioDaSerie);
  return [Math.min(...limites.map((l) => l[0])), Math.max(...limites.map((l) => l[1]))];
}

/** Perguntas comuns à beira do leito, cada uma com as medidas que a respondem. */
export const COMBINACOES: { id: string; nome: string; medidas: string[] }[] = [
  { id: 'oxigenacao', nome: 'Oxigenação', medidas: ['fio2', 'peep', 'pf', 'po2', 'sao2'] },
  { id: 'acido-base', nome: 'Ventilação e ácido-base', medidas: ['fr', 'pco2', 'ph', 'hco3'] },
  { id: 'mecanica', nome: 'Mecânica', medidas: ['pplato', 'dp', 'peep', 'vt', 'cest'] },
  { id: 'perfusao', nome: 'Perfusão e rim', medidas: ['lac', 'cr', 'ur', 'k'] },
];

/** Limites do eixo com folga; com um valor só, ele fica no meio. */
export function dominioDaSerie(s: SerieNoTempo): [number, number] {
  if (s.dominio) return s.dominio;
  // A faixa entra na conta do eixo: sem ela, um valor muito fora apareceria sem o que comparar.
  const ys = [...s.pontos.flatMap((p) => (p.y === null ? [] : [p.y])), ...(s.faixa ?? []).flatMap((x) => (x === null ? [] : [x]))];
  const min = Math.min(...ys);
  const max = Math.max(...ys);
  const folga = (max - min) * 0.15 || Math.abs(max) * 0.1 || 1;
  // Limites em números redondos (5 e 13, e não 5,1 e 12,9).
  const passo = 10 ** Math.floor(Math.log10(max - min + 2 * folga)) / 2;
  const redondo = (n: number) => Number((n * passo).toPrecision(12));
  const base = redondo(Math.floor((min - folga) / passo));
  return [min >= 0 ? Math.max(0, base) : base, redondo(Math.ceil((max + folga) / passo))];
}
