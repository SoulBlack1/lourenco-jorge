import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { Curvas, ReguaReferencia } from '../paginas/ensino/Curvas';
import { MapaAcidoBase } from '../paginas/ensino/Mapas';
import { describe, expect, it } from 'vitest';
import { conferirMetas, DESAFIOS } from './desafios';
import { gradienteAa, phDe, saturacao, sortear, TIPOS } from './gasometria';
import { FONTES_ENSINO } from './fontes';
import { LEITURAS, monitor, sortearLeitura } from './leitor';
import { cena, ciclosPorEsforco, simular } from './modos';
import { CENAS } from './modos-cenas';
import { CurvasCena } from '../paginas/ensino/CurvasCena';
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

describe('gasometria', () => {
  const gaso = TRILHAS.find((t) => t.id === 'gasometria')!;
  const num = (x: string) => Number(x.replace(',', '.'));
  it('toda gasometria escrita fecha pela equação de Henderson-Hasselbalch', () => {
    const texto = JSON.stringify(gaso);
    const achadas = [...texto.matchAll(/pH (\d,\d\d), PCO₂ (\d+), HCO₃ (\d+)/g)].map((m) => [m[0], num(m[1]!), num(m[2]!), num(m[3]!)] as const);
    expect(achadas.length).toBeGreaterThan(25);
    for (const c of gaso.casos) for (const e of c.etapas) {
      const d = Object.fromEntries(e.dados ?? []);
      if (d['pH'] && d['HCO₃']) achadas.push([c.codigo, num(d['pH']), num(d['PCO₂']!), num(d['HCO₃'])]);
    }
    for (const [onde, ph, pco2, hco3] of achadas) expect(Math.abs(phDe(pco2, hco3) - ph), onde).toBeLessThanOrEqual(0.021);
  });
  it('curva da hemoglobina e gradiente citados no texto', () => {
    for (const [p, s] of [[100, 98], [80, 96], [60, 90], [40, 75]] as const) perto(saturacao(p), s, 0.8);
    perto(gradienteAa(0.21, 68, 58), 7, 0.6);
    perto(gradienteAa(0.21, 30, 62), 50, 0.6);
  });
  for (const t of TIPOS) {
    it(`treinador: ${t.nome} sempre combina com o alerta da ficha`, () => {
      for (let i = 0; i < 60; i++) {
        const x = sortear(t);
        expect(x).not.toBeNull();
        expect(Math.abs(phDe(x!.pco2, x!.hco3) - x!.ph)).toBeLessThan(0.006);
      }
    });
  }
});

describe('modos', () => {
  const t = (c: keyof typeof CENAS, s = 12) => simular(CENAS[c], s);
  const media = (x: number[]) => x.reduce((a, b) => a + b, 0) / x.length;
  const pico = (c: keyof typeof CENAS) => Math.max(...t(c).pontos.map((p) => p.pressao));
  it('sem esforço, dá o mesmo que o modelo do simulador', () => {
    const r = calcular(ajuste({ fr: 14 }))!;
    perto(Math.max(...simular(cena({ pausa: 0.3 }), 10).pontos.map((p) => p.pressao)), r.ppico, 0.3);
    const p = calcular(ajuste({ modo: 'PCV', pc: 10, fr: 14 }))!;
    perto(simular(cena({ modo: 'PCV', pressao: 10, subida: 0 }), 10).ciclos.at(-1)!.vc, p.vc, 5);
  });
  it('números citados nas fichas', () => {
    perto(pico('vcv'), 22);
    perto(t('pcv').ciclos.at(-1)!.vc, 430, 8);
    perto(t('pcvRigido').ciclos.at(-1)!.vc, 245, 8);
    perto(t('precoce').ciclos.at(-1)!.tins, 0.2, 0.05);
    perto(t('precoceCorrigida').ciclos.at(-1)!.tins, 0.7, 0.05);
    const fim = t('duplo').pontos.reduce((m, p) => Math.max(m, p.volume), 0);
    expect(fim).toBeGreaterThan(640);
    expect(fim).toBeLessThan(780);
  });
  it('assincronias e correções fazem o que o texto diz', () => {
    expect(media(ciclosPorEsforco(simular(CENAS.ineficaz, 35)).slice(0, 14))).toBe(0.5);
    for (const c of ['ineficazCorrigido', 'duploCorrigido', 'fomeCorrigida', 'tardia', 'tardiaCorrigida', 'precoceCorrigida', 'psv', 'vcvAssistido'] as const) expect(ciclosPorEsforco(t(c)).every((n) => n === 1), c).toBe(true);
    expect(ciclosPorEsforco(t('duplo')).every((n) => n === 2)).toBe(true);
    expect(t('reverso').ciclos.map((c) => c.por).slice(0, 4)).toEqual(['tempo', 'paciente', 'tempo', 'paciente']);
    // Fome: a pressão cai no meio da inspiração. Corrigida, ela só sobe.
    const meio = (c: 'fome' | 'fomeCorrigida') => { const x = t(c); const k = x.ciclos[1]!; const p = x.pontos.filter((q) => q.t > k.inicio + 0.02 && q.t < k.inicio + k.tins); return p[0]!.pressao - Math.min(...p.map((q) => q.pressao)); };
    expect(meio('fome')).toBeGreaterThan(2);
    expect(meio('fomeCorrigida')).toBeLessThan(1.5);
  });
  for (const l of LEITURAS) {
    it(`curvas ${l.codigo}: ${l.nome} sempre mostra o que a pergunta pede`, () => {
      for (const p of l.passos) expect(p.opcoes[p.certa]!.porque.length).toBeGreaterThan(10);
      for (let i = 0; i < 40; i++) {
        const x = sortearLeitura(l);
        expect(x).not.toBeNull();
        expect(monitor(l, x!.tracado).length).toBeGreaterThan(0);
        expect(x!.tracado.pontos.every((p) => Number.isFinite(p.pressao + p.fluxo + p.volume))).toBe(true);
      }
    });
  }
  it('gasometrias dos casos fecham', () => {
    for (const [ph, a, b] of [[7.28, 70, 32], [7.22, 82, 33]] as const) expect(Math.abs(phDe(a, b) - ph)).toBeLessThanOrEqual(0.021);
  });
});

it('toda régua, curva e mapa das trilhas desenha sem erro', () => {
  for (const t of TRILHAS) {
    for (const f of t.fichas) {
      if (!f.regua) continue;
      const html = renderToStaticMarkup(createElement(ReguaReferencia, { regua: f.regua }));
      // O limite aparece como foi escrito: 7,35 não pode virar 7,4.
      for (const v of f.regua.faixa) if (v !== null) expect(html, f.codigo).toContain(`>${String(v).replace('.', ',').replace('-', '−')}<`);
    }
    const partes = [...t.fichas, ...t.aulas.flatMap((a) => a.partes), ...t.casos.flatMap((c) => c.etapas)];
    for (const p of partes) {
      if (p.curva) renderToStaticMarkup(createElement(Curvas, { curva: p.curva }));
      if (p.cena) expect(renderToStaticMarkup(createElement(CurvasCena, { cena: p.cena }))).not.toContain('NaN');
      if (p.mapa) expect(renderToStaticMarkup(createElement(MapaAcidoBase, { mapa: p.mapa }))).not.toContain('NaN');
    }
  }
});

it('códigos não se repetem entre as trilhas: o progresso usa o código', () => {
  const todos = TRILHAS.flatMap((t) => [...t.fichas, ...t.aulas, ...t.perguntas, ...t.casos].map((x) => x.codigo).concat(t.pratica.itens));
  expect(new Set(todos).size).toBe(todos.length);
});

describe('progresso no aparelho', () => {
  it('dado estragado não derruba a tela', () => {
    for (const x of ['{', 'null', '[]', '{"feitos":3,"respostas":{"P01":"x","P02":true}}']) {
      expect(() => lerProgresso('eu', { getItem: () => x })).not.toThrow();
    }
    expect(lerProgresso('eu', { getItem: () => '{"feitos":["F01",2],"respostas":{"P01":"x","P02":true}}' })).toEqual({ feitos: ['F01'], respostas: { P02: true }, desafios: [] });
  });
});
