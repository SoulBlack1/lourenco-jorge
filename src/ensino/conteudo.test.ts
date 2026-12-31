import { describe, expect, it } from 'vitest';
import { conferirMetas, DESAFIOS } from './desafios';
import { FONTES_ENSINO } from './fontes';
import { ajuste, calcular, curvas, pesoPredito } from './pulmao';
import { lerProgresso } from './progresso';
import { TRILHAS } from './trilhas';

const perto = (a: number, b: number, folga = 0.6) => expect(Math.abs(a - b)).toBeLessThanOrEqual(folga);

describe('modelo do pulmão', () => {
  it('separa resistência e distensão', () => {
    const r = calcular(ajuste())!;
    perto(r.dp, 8.4, 0.01);
    perto(r.ppico - r.pplato, 10 * (50 / 60), 0.01);
    expect(calcular(ajuste({ fluxo: 70 }))!.pplato).toBeCloseTo(r.pplato, 1);
  });
  it('a auto-PEEP aparece quando falta tempo para expirar', () => {
    const asma = { vc: 500, fluxo: 40, pausa: 0, c: 60, r: 40 };
    perto(calcular(ajuste({ ...asma, fr: 14 }))!.autoPeep, 2.5, 0.1);
    perto(calcular(ajuste({ ...asma, fr: 26 }))!.autoPeep, 9.1, 0.1);
    expect(calcular(ajuste({ fr: 40, fluxo: 20, pausa: 0.5 }))).toBeNull();
  });
  it('as curvas combinam com os números, nos dois modos', () => {
    for (const a of [ajuste(), ajuste({ fr: 28, c: 60, r: 22 }), ajuste({ modo: 'PCV' }), ajuste({ modo: 'PCV', c: 25, r: 25, fr: 24 })]) {
      const r = calcular(a)!;
      const p = curvas(a, 12, 0.002);
      perto(Math.max(...p.map((x) => x.pressao)), r.ppico, 0.2);
      perto(Math.max(...p.map((x) => x.volume)), r.preso + r.vc, 4);
      perto(Math.min(...p.map((x) => x.volume)), r.preso, 4);
    }
  });
  it('peso predito da ARDSNet', () => {
    perto(pesoPredito('homem', 170), 66, 0.05);
    perto(pesoPredito('mulher', 160), 52.4, 0.05);
    perto(pesoPredito('homem', 175), 70.6, 0.05);
    perto(pesoPredito('mulher', 165), 57, 0.05);
  });
});

describe('contas escritas no conteúdo', () => {
  const r = (m: Parameters<typeof ajuste>[0]) => calcular(ajuste(m))!;
  it('números citados nas legendas e nos casos', () => {
    perto(r({ vc: 600 }).pplato, 17);
    perto(r({ c: 25 }).pplato, 22);
    perto(r({ fluxo: 30 }).ppico, 18);
    perto(r({ fluxo: 70 }).ppico, 25);
    const sdra = { peep: 8, c: 21.5 };
    perto(r({ ...sdra, vc: 560, fr: 16 }).pplato, 34);
    perto(r({ ...sdra, vc: 400, fr: 22 }).pplato, 27);
    perto(r({ ...sdra, vc: 400, fr: 22 }).dp, 19);
    const rolha = { vc: 420, peep: 8, fluxo: 45, c: 35 };
    perto(r({ ...rolha, r: 11 }).ppico, 28);
    perto(r({ ...rolha, r: 33 }).ppico, 46);
    perto(r({ ...rolha, r: 33 }).pplato, 21);
    perto(r({ ...rolha, c: 13.5, r: 11 }).pplato, 39);
    perto(r({ ...rolha, c: 13.5, r: 11 }).ppico, 47);
    perto(r({ modo: 'PCV' }).vc, 650, 10);
    perto(r({ modo: 'PCV', c: 25 }).vc, 370, 10);
  });
});

describe('trilhas', () => {
  for (const t of TRILHAS) {
    const itens = [...t.fichas, ...t.aulas, ...t.perguntas, ...t.casos];
    it(`${t.nome}: códigos únicos e fontes que existem`, () => {
      expect(new Set(itens.map((i) => i.codigo)).size).toBe(itens.length);
      for (const i of itens) {
        expect(i.fontes.length, i.codigo).toBeGreaterThan(0);
        for (const f of i.fontes) expect(FONTES_ENSINO, i.codigo).toHaveProperty(f);
      }
    });
    it(`${t.nome}: uma alternativa certa, todas comentadas, sem gabarito viciado`, () => {
      const certas = t.perguntas.map((p) => p.certa);
      for (const p of t.perguntas) {
        expect(p.opcoes[p.certa], p.codigo).toBeDefined();
        expect(p.opcoes.every((o) => o.texto && o.porque), p.codigo).toBe(true);
        expect(t.fichas.some((f) => f.id === p.ficha), p.codigo).toBe(true);
      }
      for (const n of [0, 1, 2, 3]) expect(certas.filter((c) => c === n).length).toBeGreaterThanOrEqual(5);
      for (const c of t.casos) for (const e of c.etapas) expect(e.opcoes[e.certa], c.codigo).toBeDefined();
    });
    it(`${t.nome}: usa VC, e não VT`, () => expect(JSON.stringify(t)).not.toMatch(/\bVT\b/));
  }
});

describe('desafios do simulador', () => {
  const solucoes = { S1: { vc: 370, fr: 20 }, S2: { vc: 400, fr: 12, fluxo: 60, pausa: 0 }, S3: { fluxo: 35 }, S4: { pc: 15, fr: 23 } };
  for (const d of DESAFIOS) {
    it(`${d.codigo} começa fora da meta e tem solução`, () => {
      expect(conferirMetas(d, d.comeco).every(Boolean)).toBe(false);
      expect(conferirMetas(d, { ...d.comeco, ...solucoes[d.codigo as keyof typeof solucoes] })).toEqual(d.metas.map(() => true));
    });
  }
});

describe('progresso no aparelho', () => {
  it('dado estragado não derruba a tela', () => {
    for (const x of ['{', 'null', '[]', '{"feitos":3,"respostas":{"P01":"x","P02":true}}']) {
      expect(() => lerProgresso('eu', { getItem: () => x })).not.toThrow();
    }
    expect(lerProgresso('eu', { getItem: () => '{"feitos":["F01",2],"respostas":{"P01":"x","P02":true}}' })).toEqual({ feitos: ['F01'], respostas: { P02: true }, desafios: [] });
  });
});
