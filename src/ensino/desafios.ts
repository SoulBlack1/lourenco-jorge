import { ajuste, calcular, pesoPredito, type Ajuste, type Resultado } from './pulmao';

export interface Desafio {
  codigo: string;
  titulo: string;
  situacao: string;
  altura: number;
  sexo: 'homem' | 'mulher';
  comeco: Ajuste;
  metas: { texto: string; ok: (r: Resultado, porKg: number) => boolean }[];
  licao: string;
}

export const DESAFIOS: Desafio[] = [
  {
    codigo: 'S1', titulo: 'Proteja o pulmão rígido', situacao: 'SDRA, homem de 1,70 m, complacência 25. O VC está grande demais. Atinja as metas sem deixar o volume minuto cair muito.',
    altura: 170, sexo: 'homem', comeco: ajuste({ vc: 560, fr: 16, peep: 8, c: 25, r: 10 }),
    metas: [
      { texto: 'DP até 15 cmH₂O', ok: (r) => r.dp <= 15 },
      { texto: 'VC de 4 a 8 mL/kg', ok: (_, k) => k >= 4 && k <= 8 },
      { texto: 'Volume minuto de pelo menos 7 L/min', ok: (r) => r.vm >= 7 },
      { texto: 'Auto-PEEP abaixo de 1 cmH₂O', ok: (r) => r.autoPeep < 1 },
    ],
    licao: 'Reduzir o VC protege; a FR repõe o volume minuto. O pulmão rígido esvazia rápido e aceita a FR maior.',
  },
  {
    codigo: 'S2', titulo: 'Esvazie o pulmão obstruído', situacao: 'Crise de asma, mulher de 1,65 m, resistência 30. Há ar preso.',
    altura: 165, sexo: 'mulher', comeco: ajuste({ vc: 500, fr: 26, fluxo: 40, pausa: 0.2, c: 60, r: 30 }),
    metas: [
      { texto: 'Auto-PEEP até 1 cmH₂O', ok: (r) => r.autoPeep <= 1 },
      { texto: 'VC de 6 a 8 mL/kg', ok: (_, k) => k >= 6 && k <= 8 },
      { texto: 'Volume minuto de pelo menos 4,5 L/min', ok: (r) => r.vm >= 4.5 },
    ],
    licao: 'A FR foi o que mais ajudou. Aumentar o fluxo e tirar a pausa dão um ganho menor.',
  },
  {
    codigo: 'S3', titulo: 'Pico alto não é pulmão ruim', situacao: 'Resistência 30, complacência normal, mulher de 1,65 m. Mexa só no fluxo e veja o que muda.',
    altura: 165, sexo: 'mulher', comeco: ajuste({ vc: 400, fr: 14, fluxo: 70, c: 50, r: 30 }),
    metas: [
      { texto: 'Pico menor que 35 cmH₂O', ok: (r) => r.ppico < 35 },
      { texto: 'P platô até 15 cmH₂O', ok: (r) => r.pplato <= 15 },
      { texto: 'Auto-PEEP até 2 cmH₂O', ok: (r) => r.autoPeep <= 2 },
      { texto: 'VC de 6 a 8 mL/kg', ok: (_, k) => k >= 6 && k <= 8 },
    ],
    licao: 'O pico caiu, mas a P platô quase não se mexeu: o pulmão nunca esteve em risco. O fluxo menor só encurtou a expiração. O tratamento de verdade é da resistência.',
  },
  {
    codigo: 'S4', titulo: 'O VC que sumiu', situacao: 'PCV, homem de 1,70 m. A complacência caiu de 50 para 25 e o VC despencou. Recupere o VC sem passar dos limites.',
    altura: 170, sexo: 'homem', comeco: ajuste({ modo: 'PCV', pc: 11, tins: 0.8, fr: 18, peep: 8, c: 25, r: 10 }),
    metas: [
      { texto: 'VC de 5 a 6 mL/kg', ok: (_, k) => k >= 5 && k <= 6 },
      { texto: 'DP até 15 cmH₂O', ok: (r) => r.dp <= 15 },
      { texto: 'P platô até 30 cmH₂O', ok: (r) => r.pplato <= 30 },
      { texto: 'Volume minuto de pelo menos 8 L/min', ok: (r) => r.vm >= 8 },
    ],
    licao: 'No PCV, o VC é resultado: quando o pulmão piora, a pressão continua igual e o volume cai. Quem vigia só a pressão não percebe.',
  },
];

export const porKg = (d: Pick<Desafio, 'sexo' | 'altura'>, vc: number) => vc / pesoPredito(d.sexo, d.altura);

export function conferirMetas(d: Desafio, a: Ajuste): boolean[] {
  const r = calcular(a);
  return d.metas.map((m) => r !== null && m.ok(r, porKg(d, r.vc)));
}
