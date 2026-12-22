import { describe, expect, it } from 'vitest';
import { avaliarValor, FONTES, perfilDe, PERFIL_GERAL, REFERENCIAS, referenciasPara, resumirAlertas, validarFaixa, type FaixaUnidade, type NovaFaixa } from './alertas';
import { comFaixas, dominioDaSerie } from './evolucao-plantao';

const nova = (m: Partial<NovaFaixa>): NovaFaixa => ({ variavel: 'hb', grupo: 'todos', idadeDe: null, criticoAte: null, de: 11, ate: 17, criticoDesde: null, fonte: 'Laboratório do hospital', ...m });
const u = (m: Partial<NovaFaixa>): FaixaUnidade => ({ ...nova(m), definidaPor: 'Eva', definidaEm: '2026-12-22T12:00:00Z' });
const faixa = (sexo: string | undefined, id: string, faixas: FaixaUnidade[] = [], idade = '50') =>
  referenciasPara(perfilDe({ idade, ...(sexo && { sexo }) }), faixas).get(id)!.faixa;

describe('faixa por sexo e gestação', () => {
  it('sem sexo, vale a faixa geral de antes, em todas as variáveis', () => {
    const geral = referenciasPara(PERFIL_GERAL);
    for (const r of REFERENCIAS) expect(geral.get(r.id)).toBe(r);
  });
  it('mulher, homem e gestante têm as faixas das fontes', () => {
    expect([faixa('Feminino', 'hb'), faixa('Masculino', 'hb')]).toEqual([[12, 16], [14, 18]]);
    expect([faixa('Feminino', 'cr'), faixa('Masculino', 'cr')]).toEqual([[null, 1.1], [null, 1.3]]);
    expect([faixa('Gestante', 'pco2'), faixa('Gestante', 'hco3'), faixa('Gestante', 'ph')]).toEqual([[28, 32], [18, 22], [7.4, 7.47]]);
    expect(faixa('Feminino', 'pco2')).toEqual([35, 45]);
  });
  it('em todo perfil, a faixa fica dentro dos limites críticos e tem fonte', () => {
    for (const sexo of ['Feminino', 'Masculino', 'Gestante']) {
      for (const r of referenciasPara(perfilDe({ sexo })).values()) {
        expect(r.fontes.every((f) => f in FONTES) && r.fontes.length > 0, r.id).toBe(true);
        if (r.critico?.ate !== undefined) expect(r.critico.ate, `${sexo} ${r.id}`).toBeLessThan(r.faixa[0]!);
        if (r.critico?.desde !== undefined) expect(r.critico.desde, `${sexo} ${r.id}`).toBeGreaterThan(r.faixa[1]!);
      }
    }
  });
  it('gasometria normal de gestante não vira alcalose nem alerta; a mesma, em não gestante, vira', () => {
    const dados = (sexo: string) => ({ valores: { sexo, idade: '30' }, exames: [{ data: '2026-03-10', valores: { ph: '7,44', pco2: '30', hco3: '20', po2: '98' } }] });
    const g = resumirAlertas(dados('Gestante'), '2026-03-10');
    expect([g.alertas, g.hipoteses, g.gestante]).toEqual([[], [], true]);
    const f = resumirAlertas(dados('Feminino'), '2026-03-10');
    expect(f.alertas.map((a) => a.id)).toEqual(['pco2', 'hco3']);
    expect(f.hipoteses).toHaveLength(1);
  });
  it('a gestante continua com o aviso de oxigenação', () => {
    const r = resumirAlertas({ valores: { sexo: 'Gestante', idade: '30' }, exames: [{ data: '2026-03-10', valores: { po2: '55' } }] }, '2026-03-10');
    expect(r.hipoteses.map((h) => h.titulo)).toEqual(['Critério de insuficiência respiratória hipoxêmica']);
  });
});

describe('faixa da unidade', () => {
  it('vence a do app, e a do sexo vence a de todos', () => {
    const f = [u({}), u({ grupo: 'homem', de: 13, ate: 17.5 })];
    expect([faixa('Masculino', 'hb', f), faixa('Feminino', 'hb', f), faixa(undefined, 'hb', f)]).toEqual([[13, 17.5], [11, 17], [11, 17]]);
  });
  it('a de idade só vale dali para cima, e não vale sem idade', () => {
    const f = [u({}), u({ idadeDe: 65, de: 10 }), u({ idadeDe: 80, de: 9 })];
    expect(['64', '65', '80', ''].map((i) => faixa('Feminino', 'hb', f, i)[0])).toEqual([11, 10, 9, 11]);
  });
  it('"todos os adultos" não apaga a faixa de gestante, mas a de gestante da unidade vale', () => {
    const geral = u({ variavel: 'pco2', de: 34, ate: 46 });
    expect(faixa('Gestante', 'pco2', [geral])).toEqual([28, 32]);
    expect(faixa('Gestante', 'pco2', [geral, u({ variavel: 'pco2', grupo: 'gestante', de: 27, ate: 33 })])).toEqual([27, 33]);
    expect(faixa('Gestante', 'hb', [u({ grupo: 'mulher', de: 11.5, ate: 16 })])).toEqual([11.5, 16]);
  });
  it('muda o alerta e o limite crítico; crítico em branco deixa de existir', () => {
    const ref = referenciasPara(PERFIL_GERAL, [u({ variavel: 'k', de: 3.6, ate: 5.2, criticoAte: null, criticoDesde: 6.5 })]).get('k')!;
    const s = (t: string) => avaliarValor('k', t, false, ref);
    expect(s('5,1')).toEqual({ situacao: 'normal', critico: false });
    expect(s('6,2')).toEqual({ situacao: 'alto', critico: false });
    expect(s('6,5')).toEqual({ situacao: 'alto', critico: true });
    expect(s('2')).toEqual({ situacao: 'baixo', critico: false });
  });
  it('recusa faixa sem limite, fora de ordem, fora do plausível, de menor de idade ou sem fonte', () => {
    expect(validarFaixa(nova({ fonte: '  Lab do hospital  ' })).fonte).toBe('Lab do hospital');
    for (const m of [{ de: null, ate: null }, { de: 17, ate: 11 }, { criticoAte: 11 }, { criticoDesde: 16 }, { ate: 170 }, { de: Number.NaN }, { idadeDe: 12 }, { idadeDe: 65.5 }, { fonte: 'lab' }, { variavel: 'vt' }])
      expect(() => validarFaixa(nova(m)), JSON.stringify(m)).toThrow();
  });
});

describe('faixa no gráfico', () => {
  const serie = (id: string, y: number) => ({ id, nome: id, unidade: '', pontos: [{ dia: '2026-03-10', x: 0.5, y, texto: String(y) }] });
  it('segue o sexo, usa mil leucócitos e entra no eixo', () => {
    const [hb, leuc, po1, peep] = comFaixas([serie('hb', 7), serie('leuc', 25), serie('po1', -2), serie('peep', 8)], { sexo: 'Masculino' }, []);
    expect([hb!.faixa, leuc!.faixa, po1!.faixa, peep!.faixa]).toEqual([[14, 18], [4, 11], undefined, undefined]);
    const [min, max] = dominioDaSerie(hb!);
    expect(min).toBeLessThan(7);
    expect(max).toBeGreaterThanOrEqual(18);
  });
  it('abaixo de 18 anos, sem faixa', () => expect(comFaixas([serie('hb', 7)], { idade: '16' }, [])[0]!.faixa).toBeUndefined());
});
