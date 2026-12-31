/*
 * Modelo de um compartimento, com paciente passivo: P = PEEP + V ÷ C + R × fluxo (equação do movimento sem esforço).
 * Serve para aprender. Não reproduz pulmão heterogêneo, esforço do paciente, vazamento nem limitação de fluxo expiratório.
 */
export interface Ajuste {
  modo: 'VCV' | 'PCV';
  /** mL (só no VCV; no PCV é resultado). */
  vc: number;
  /** cmH₂O acima da PEEP (só no PCV). */
  pc: number;
  fr: number;
  peep: number;
  /** L/min, constante (só no VCV). */
  fluxo: number;
  /** Pausa inspiratória em segundos (só no VCV). */
  pausa: number;
  /** Tempo inspiratório em segundos (só no PCV). */
  tins: number;
  /** mL/cmH₂O. */
  c: number;
  /** cmH₂O/L/s. */
  r: number;
}

export interface Resultado {
  vc: number;
  vm: number;
  tins: number;
  texp: number;
  /** Quantas partes de expiração para 1 de inspiração. */
  ie: number;
  ppico: number;
  pplato: number;
  autoPeep: number;
  /** P platô − PEEP total. */
  dp: number;
  /** Volume preso no fim da expiração, em mL. */
  preso: number;
  /** Constante de tempo, em segundos. */
  tau: number;
}

export const BASE: Ajuste = { modo: 'VCV', vc: 420, pc: 15, fr: 16, peep: 5, fluxo: 50, pausa: 0.3, tins: 1, c: 50, r: 10 };
export const ajuste = (muda: Partial<Ajuste> = {}): Ajuste => ({ ...BASE, ...muda });

const tempos = (a: Ajuste) => {
  const total = 60 / a.fr;
  const enche = a.modo === 'VCV' ? a.vc / 1000 / (a.fluxo / 60) : a.tins;
  const tins = a.modo === 'VCV' ? enche + a.pausa : a.tins;
  return { total, enche, tins, texp: total - tins };
};

/** `null` quando a inspiração ocupa o ciclo inteiro e não sobra tempo para expirar. */
export function calcular(a: Ajuste): Resultado | null {
  const { tins, texp } = tempos(a);
  if (texp <= 0.1) return null;
  const tau = (a.r * a.c) / 1000;
  const sobra = Math.exp(-texp / tau);
  let vc: number;
  let preso: number;
  if (a.modo === 'VCV') {
    vc = a.vc;
    preso = (vc * sobra) / (1 - sobra);
  } else {
    const falta = Math.exp(-tins / tau);
    const cheio = (a.pc * a.c * (1 - falta)) / (1 - falta * sobra);
    preso = cheio * sobra;
    vc = cheio - preso;
  }
  const pplato = a.peep + (vc + preso) / a.c;
  const ppico = a.modo === 'VCV' ? pplato + a.r * (a.fluxo / 60) : a.peep + a.pc;
  return { vc, vm: (vc * a.fr) / 1000, tins, texp, ie: texp / tins, ppico, pplato, autoPeep: preso / a.c, dp: vc / a.c, preso, tau };
}

export interface Ponto {
  t: number;
  pressao: number;
  /** L/min; negativo na expiração. */
  fluxo: number;
  /** mL acima do repouso com esta PEEP: não volta a zero quando sobra ar preso. */
  volume: number;
}

/** Curvas ao longo de `segundos`, já em regime. */
export function curvas(a: Ajuste, segundos = 8, passo = 0.02): Ponto[] {
  const r = calcular(a);
  if (!r) return [];
  const { total, enche, tins } = tempos(a);
  const fluxo = a.fluxo / 60;
  const pontos: Ponto[] = [];
  for (let i = 0; i * passo <= segundos + 1e-9; i++) {
    const t = i * passo;
    const x = t % total;
    let v: number;
    let q: number;
    let p: number;
    if (x < tins) {
      if (a.modo === 'VCV') {
        const enchendo = x < enche;
        v = r.preso + (enchendo ? fluxo * x * 1000 : r.vc);
        q = enchendo ? fluxo : 0;
        p = a.peep + v / a.c + a.r * q;
      } else {
        const alvo = a.pc * a.c;
        v = alvo - (alvo - r.preso) * Math.exp(-x / r.tau);
        p = a.peep + a.pc;
        q = (p - a.peep - v / a.c) / a.r;
      }
    } else {
      v = (r.preso + r.vc) * Math.exp(-(x - tins) / r.tau);
      p = a.peep;
      q = -v / a.c / a.r;
    }
    pontos.push({ t, pressao: p, fluxo: q * 60, volume: v });
  }
  return pontos;
}

/** Peso predito em kg (ARDSNet): depende só do sexo e da altura. */
export const pesoPredito = (sexo: 'homem' | 'mulher', alturaCm: number) => (sexo === 'homem' ? 50 : 45.5) + 0.91 * (alturaCm - 152.4);
