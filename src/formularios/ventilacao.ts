/*
 * Episódios de ventilação e valores do primeiro dia de CTI, a partir das fichas salvas.
 *
 * Adaptado de MIT-LCP/mimic-code (licença MIT, © 2019 MIT Laboratory for Computational Physiology):
 *   - treatment/ventilation.sql: um episódio novo começa quando o suporte muda ou quando faltam 14 horas de registro;
 *   - firstday/*.sql: pior valor do primeiro dia;
 *   - measurement/bg.sql: gradiente A-a = FiO₂ × (760 − 47) − PaCO₂ ÷ 0,8 − PaO₂.
 * Diferença: lá cada valor tem hora; aqui, a ficha tem dia e turno. Por isso o "primeiro dia" é o dia da entrada e o seguinte.
 */
import { avaliarValor, lerValor } from './alertas';
import type { FichaNoTempo } from './evolucao-plantao';
import { diasDesde, type ColunaExames } from './plantao';
import type { Sugestao } from './reaproveitar';

export type TipoSuporte = 'invasiva' | 'traqueostomia' | 'vni' | 'alto-fluxo' | 'oxigenio' | 'nenhum';
export const TIPOS_SUPORTE: Record<TipoSuporte, string> = {
  invasiva: 'Ventilação invasiva',
  traqueostomia: 'Traqueostomia sem ventilador',
  vni: 'VNI',
  'alto-fluxo': 'Cateter nasal de alto fluxo',
  oxigenio: 'Oxigênio suplementar',
  nenhum: 'Ar ambiente',
};
/** TOT e TQT com ventilador são o mesmo episódio: trocar a via aérea não tira o paciente do ventilador. */
const TIPO: Record<string, TipoSuporte> = {
  'VM + TOT': 'invasiva',
  'VM + TQT': 'invasiva',
  'TQT em macronebulização': 'traqueostomia',
  VNI: 'vni',
  'Cateter nasal de alto fluxo': 'alto-fluxo',
  'Cateter nasal': 'oxigenio',
  Máscara: 'oxigenio',
  'Ar ambiente': 'nenhum',
};

export interface Episodio {
  tipo: TipoSuporte;
  de: string;
  ate: string;
  /** Dias do calendário com pelo menos uma ficha neste suporte. */
  dias: number;
  /** Faltou ficha antes deste episódio: não dá para saber o que houve no intervalo. */
  semRegistroAntes: boolean;
}

const FALHA_HORAS = 14;

/** `fichas` da mais nova para a mais antiga, como o banco devolve: vale a versão salva por último de cada plantão. */
export function episodiosDeSuporte(fichas: FichaNoTempo[]): Episodio[] {
  const porPlantao = new Map<string, { dia: string; de: number; ate: number; tipo: TipoSuporte }>();
  const vistos = new Set<string>();
  const base = [...fichas].sort((a, b) => a.dia.localeCompare(b.dia))[0]?.dia;
  if (!base) return [];
  for (const f of fichas) {
    const chave = `${f.dia} ${f.turno}`;
    if (vistos.has(chave)) continue;
    vistos.add(chave);
    const tipo = TIPO[f.valores.suporte ?? ''];
    if (!tipo) continue;
    // Horas desde a meia-noite do primeiro dia. Só o que importa é a ordem e o tamanho das falhas.
    const h = diasDesde(base, f.dia)! * 24;
    const [de, ate] = f.turno === '24h' ? [h, h + 24] : f.turno === 'dia' ? [h, h + 12] : [h + 12, h + 24];
    porPlantao.set(chave, { dia: f.dia, de, ate, tipo });
  }
  const plantoes = [...porPlantao.values()].sort((a, b) => a.de - b.de || a.ate - b.ate);
  const episodios: (Episodio & { fim: number; datas: Set<string> })[] = [];
  for (const p of plantoes) {
    const atual = episodios.at(-1);
    const falha = atual !== undefined && p.de - atual.fim >= FALHA_HORAS;
    if (atual && atual.tipo === p.tipo && !falha) {
      atual.fim = Math.max(atual.fim, p.ate);
      atual.ate = p.dia > atual.ate ? p.dia : atual.ate;
      atual.datas.add(p.dia);
    } else episodios.push({ tipo: p.tipo, de: p.dia, ate: p.dia, dias: 1, semRegistroAntes: falha, fim: p.ate, datas: new Set([p.dia]) });
  }
  return episodios.map(({ fim: _fim, datas, ...e }) => ({ ...e, dias: datas.size }));
}

/** Dias do calendário com ventilação invasiva registrada, sem contar duas vezes o dia com dois episódios. */
export function diasInvasiva(fichas: FichaNoTempo[]): number {
  const porPlantao = new Map<string, FichaNoTempo>();
  for (const f of fichas) if (!porPlantao.has(`${f.dia} ${f.turno}`)) porPlantao.set(`${f.dia} ${f.turno}`, f);
  return new Set([...porPlantao.values()].filter((f) => TIPO[f.valores.suporte ?? ''] === 'invasiva').map((f) => f.dia)).size;
}

// Primeiro dia de CTI, para o APACHE II ---------------------------------------------------------------------

/** Pontos por limite inferior, do maior para o menor. As faixas são as de `escalas/apache2.ts`; o teste confere. */
const PONTOS: Record<string, [number, number][]> = {
  fr: [[50, 4], [35, 3], [25, 1], [12, 0], [10, 1], [6, 2], [-Infinity, 4]],
  ph: [[7.7, 4], [7.6, 3], [7.5, 1], [7.33, 0], [7.25, 2], [7.15, 3], [-Infinity, 4]],
  na: [[180, 4], [160, 3], [155, 2], [150, 1], [130, 0], [120, 2], [111, 3], [-Infinity, 4]],
  k: [[7, 4], [6, 3], [5.5, 1], [3.5, 0], [3, 1], [2.5, 2], [-Infinity, 4]],
  cr: [[3.5, 4], [2, 3], [1.5, 2], [0.6, 0], [-Infinity, 2]],
  htc: [[60, 4], [50, 2], [46, 1], [30, 0], [20, 2], [-Infinity, 4]],
  leuc: [[40000, 4], [20000, 2], [15000, 1], [3000, 0], [1000, 2], [-Infinity, 4]],
};
const ITENS: Record<string, [string, string, string]> = {
  fr: ['fr', 'FR', 'irpm'],
  ph: ['ph', 'pH', ''],
  na: ['sodio', 'Na', 'mEq/L'],
  k: ['potassio', 'K', 'mEq/L'],
  cr: ['creatinina', 'Cr', 'mg/dL'],
  htc: ['hematocrito', 'HTC', '%'],
  leuc: ['leucocitos', 'Leuc', '/mm³'],
};
export const pontosApache = (id: string, valor: number): number => PONTOS[id]!.find(([de]) => valor >= de)![1];

/** Com FiO₂ de 50% ou mais, o APACHE II usa o gradiente A-a; abaixo disso, a PaO₂. */
export function pontosOxigenacao(po2: number, pco2: number, fio2: number): { pontos: number; texto: string } {
  if (fio2 >= 50) {
    const aa = Math.round((fio2 / 100) * (760 - 47) - pco2 / 0.8 - po2);
    return { pontos: aa >= 500 ? 4 : aa >= 350 ? 3 : aa >= 200 ? 2 : 0, texto: `gradiente A-a ${aa} mmHg, com FiO₂ ${fio2}%` };
  }
  return { pontos: po2 > 70 ? 0 : po2 > 60 ? 1 : po2 >= 55 ? 3 : 4, texto: `PaO₂ ${po2.toLocaleString('pt-BR')} mmHg, com FiO₂ ${fio2}%` };
}

export interface PrimeiroDia {
  /** Dia da entrada no CTI, da ficha mais recente. Nulo: a ficha não diz. */
  entrada: string | null;
  sugestoes: Sugestao[];
}

/** O pior valor de cada item do APACHE II que as fichas têm, no dia da entrada no CTI e no seguinte. */
export function primeiroDiaDeCti(fichas: FichaNoTempo[]): PrimeiroDia {
  const entrada = fichas.find((f) => f.valores.dataCti)?.valores.dataCti ?? null;
  if (!entrada) return { entrada, sugestoes: [] };
  const naJanela = (dia: string) => (diasDesde(entrada, dia) ?? 9) <= 1;
  const curta = (iso: string) => `${iso.slice(8)}/${iso.slice(5, 7)}`;
  const candidatos: Sugestao[] = [];
  const incluir = (id: string, texto: string | undefined, dia: string) => {
    const a = avaliarValor(id, texto);
    if (!a || a.situacao === 'conferir') return;
    const [itemId, rotulo, unidade] = ITENS[id]!;
    candidatos.push({ itemId, pontos: pontosApache(id, lerValor(id, texto)!), origem: `${rotulo} ${texto!.trim()}${unidade && ` ${unidade}`} em ${curta(dia)}` });
  };
  const plantoes = new Set<string>();
  const coletas = new Map<string, ColunaExames>();
  for (const f of fichas) {
    const chave = `${f.dia} ${f.turno}`;
    if (!plantoes.has(chave) && naJanela(f.dia)) incluir('fr', f.valores.fr, f.dia);
    plantoes.add(chave);
    for (const c of f.exames) if (naJanela(c.data) && !coletas.has(c.data) && Object.values(c.valores).some((v) => v.trim())) coletas.set(c.data, c);
  }
  for (const c of coletas.values()) {
    for (const id of ['ph', 'na', 'k', 'cr', 'htc', 'leuc']) incluir(id, c.valores[id], c.data);
    const [po2, pco2] = ['po2', 'pco2'].map((id) => (['conferir', undefined].includes(avaliarValor(id, c.valores[id])?.situacao) ? null : lerValor(id, c.valores[id])));
    const fio2 = lerValor('fio2Gaso', c.valores.fio2Gaso);
    if (po2 != null && pco2 != null && fio2 !== null && fio2 >= 21 && fio2 <= 100) {
      const { pontos, texto } = pontosOxigenacao(po2, pco2, fio2);
      candidatos.push({ itemId: 'oxigenacao', pontos, origem: `${texto}, em ${curta(c.data)}` });
    }
  }
  const pior = new Map<string, Sugestao>();
  for (const s of candidatos) if (!pior.has(s.itemId) || s.pontos > pior.get(s.itemId)!.pontos) pior.set(s.itemId, s);
  return { entrada, sugestoes: [...pior.values()] };
}
