/*
 * Modelo de um compartimento com esforço do paciente: Paw + Pmus = PEEP + V ÷ C + R × fluxo.
 * Desenha os modos e as assincronias para estudo. Não reproduz vazamento, limitação de fluxo expiratório
 * nem pulmão heterogêneo.
 */
export type Modo = 'VCV' | 'PCV' | 'PSV' | 'SIMV' | 'CPAP';

export interface Esforco {
  /** Instante em que o paciente começa a puxar, em segundos. */
  t: number;
  /** cmH₂O no ponto mais forte. */
  forca: number;
  /** Tempo que o paciente passa puxando, em segundos (tempo neural). */
  dura: number;
}

export interface Cena {
  modo: Modo;
  /** Ajustada: 0 no PSV e no CPAP. */
  fr: number;
  vc: number;
  /** L/min. */
  fluxo: number;
  pausa: number;
  /** Pressão acima da PEEP: PC no PCV, PS no PSV e na parte espontânea da SIMV. */
  pressao: number;
  tins: number;
  /** Fração do pico de fluxo em que o PSV termina a inspiração. */
  ciclagem: number;
  /** Segundos até chegar à pressão ajustada. */
  subida: number;
  /** L/min que o paciente precisa puxar para disparar. */
  sensibilidade: number;
  peep: number;
  c: number;
  r: number;
  esforcos: Esforco[];
  /** Disparo reverso: esforço que nasce tantos segundos depois de cada ciclo da máquina. */
  reverso?: { atraso: number; forca: number; dura: number };
}

export interface PontoCena {
  t: number;
  pressao: number;
  fluxo: number;
  volume: number;
  esforco: number;
}
export interface Ciclo {
  inicio: number;
  tins: number;
  vc: number;
  por: 'tempo' | 'paciente';
  /** Na SIMV: ciclo da máquina ou respiração do paciente com PS. */
  tipo: 'mandatorio' | 'espontaneo';
}
export interface Tracado {
  pontos: PontoCena[];
  ciclos: Ciclo[];
  esforcos: Esforco[];
}

const BASE: Cena = { modo: 'VCV', fr: 14, vc: 420, fluxo: 50, pausa: 0, pressao: 12, tins: 1, ciclagem: 0.25, subida: 0.1, sensibilidade: 2, peep: 5, c: 50, r: 10, esforcos: [] };
export const cena = (muda: Partial<Cena> = {}): Cena => ({ ...BASE, ...muda });

/** Esforços repetidos, um a cada `60 ÷ fr` segundos. `varia` muda força e duração de um para o outro. */
export function ritmo(fr: number, forca: number, dura: number, { inicio = 0.6, varia = [1], segundos = 16 } = {}): Esforco[] {
  const lista: Esforco[] = [];
  for (let i = 0, t = inicio; t < segundos; i++, t += 60 / fr) lista.push({ t, forca: forca * varia[i % varia.length]!, dura: dura * varia[i % varia.length]! });
  return lista;
}

/** Sobe até 60% do tempo e solta em seguida. */
export function pmus(e: Esforco, t: number) {
  const x = (t - e.t) / e.dura;
  if (x <= 0 || x >= 1.25) return 0;
  return e.forca * (x < 0.6 ? Math.sin((x / 0.6) * (Math.PI / 2)) : x < 1 ? Math.cos(((x - 0.6) / 0.4) * (Math.PI / 2)) * 0.9 + 0.1 : 0.1 * (1 - (x - 1) / 0.25));
}

const DT = 0.005;
/** Do sinal do paciente até o ar começar a entrar, em segundos. */
const RESPOSTA = 0.08;
export function simular(a: Cena, segundos = 10): Tracado {
  const pontos: PontoCena[] = [];
  const ciclos: Ciclo[] = [];
  const esforcos = [...a.esforcos];
  const total = a.fr > 0 ? 60 / a.fr : Infinity;
  let v = 0;
  let fase = 'exp' as 'ins' | 'exp';
  let desde = -9;
  let fimIns = -9;
  let entrou = 0;
  let pedido: number | null = null;
  let pico = 0;
  // Sem esforço, o primeiro ciclo da máquina sai em 0,3 s; com esforço, ela espera o paciente.
  let mandatorio = a.fr === 0 || a.esforcos.length > 0 ? 0 : 0.3 - total;
  let atual: Ciclo | null = null;

  const comecar = (t: number, por: Ciclo['por'], tipo: Ciclo['tipo']) => {
    fase = 'ins';
    pedido = null;
    desde = t;
    entrou = 0;
    pico = 0;
    if (tipo === 'mandatorio') mandatorio = t;
    atual = { inicio: t, tins: 0, vc: 0, por, tipo };
    ciclos.push(atual);
    if (a.reverso && por === 'tempo') esforcos.push({ t: t + a.reverso.atraso, forca: a.reverso.forca, dura: a.reverso.dura });
  };

  for (let i = 0; i * DT <= segundos + 1e-9; i++) {
    const t = i * DT;
    const m = esforcos.reduce((s, e) => Math.max(s, pmus(e, t)), 0);
    const elastica = v / a.c;
    // Válvula na PEEP: a via aérea cede um pouco quando o paciente puxa. É a pequena queda que se vê antes do disparo.
    let p = a.peep - (a.modo === 'CPAP' ? Math.min(1.5, 0.2 * m) : Math.min(2.5, 0.6 * m));
    let q = ((p - a.peep + m - elastica) / a.r) * 1000;

    if (fase === 'exp' && a.modo !== 'CPAP') {
      const puxou = m > 0.3 && (q / 1000) * 60 >= a.sensibilidade && t - fimIns > 0.15;
      const venceu = a.fr > 0 && t - mandatorio >= total - 1e-9;
      if (puxou) pedido ??= t;
      if (pedido !== null && t - pedido >= RESPOSTA) comecar(t, 'paciente', a.modo === 'PSV' || (a.modo === 'SIMV' && t - mandatorio < total * 0.7) ? 'espontaneo' : 'mandatorio');
      else if (venceu) comecar(t, 'tempo', 'mandatorio');
    }
    if (fase === 'ins' && atual) {
      const c: Ciclo = atual;
      const x = t - desde;
      const volume = a.modo === 'VCV' || (a.modo === 'SIMV' && c.tipo === 'mandatorio');
      let acabou: boolean;
      if (volume) {
        const enche = a.vc / 1000 / (a.fluxo / 60);
        q = x < enche ? (a.fluxo / 60) * 1000 : 0;
        p = a.peep + elastica + (a.r * q) / 1000 - m;
        acabou = x >= enche + a.pausa;
      } else {
        p = a.peep + a.pressao * Math.min(1, a.subida > 0 ? x / a.subida : 1);
        q = ((p - a.peep + m - elastica) / a.r) * 1000;
        pico = Math.max(pico, q);
        acabou = a.modo === 'PCV' ? x >= a.tins : x > Math.max(0.15, a.subida) && (q <= a.ciclagem * pico || x >= 3);
      }
      if (acabou) {
        c.tins = x;
        c.vc = entrou;
        fase = 'exp';
        fimIns = t;
        p = a.peep;
        q = ((m - v / a.c) / a.r) * 1000;
      } else entrou += q * DT;
    }
    pontos.push({ t, pressao: p, fluxo: (q / 1000) * 60, volume: v, esforco: m });
    v += q * DT;
  }
  return { pontos, ciclos: ciclos.filter((c) => c.tins > 0), esforcos: esforcos.filter((e) => e.t < segundos) };
}

/** Quantos ciclos nasceram durante cada esforço que coube inteiro no traçado. */
export function ciclosPorEsforco({ pontos, ciclos, esforcos }: Tracado) {
  const fim = pontos.at(-1)!.t;
  return esforcos.filter((e) => e.t + e.dura * 1.25 + 0.6 < fim).map((e) => ciclos.filter((c) => c.por === 'paciente' && c.inicio >= e.t && c.inicio <= e.t + e.dura * 1.25).length);
}
