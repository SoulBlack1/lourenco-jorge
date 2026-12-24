import { describe, expect, it } from 'vitest';
import { COMBINACOES, dominioDoQuadro, montarEvolucao, montarQuadros, type SerieNoTempo } from './evolucao-plantao';

const s = (id: string, y: number, unidade = 'cmH₂O'): SerieNoTempo => ({ id, nome: id, unidade, pontos: [{ dia: '2026-12-24', x: 0.5, y, texto: String(y) }] });

describe('quadros do gráfico', () => {
  it('junta só mesma unidade, na posição da primeira', () => {
    const q = montarQuadros([s('peep', 10), s('fio2', 60, '%'), s('dp', 14), s('pplato', 24)], true);
    expect(q.map((x) => [x.nome, x.series.map((y) => y.id)])).toEqual([['Pressões', ['peep', 'dp', 'pplato']], ['fio2', ['fio2']]]);
    for (const x of q) expect(new Set(x.series.map((y) => y.unidade)).size).toBe(1);
  });
  it('sozinha, a medida mantém o próprio nome; sem juntar, um quadro para cada', () => {
    expect(montarQuadros([s('peep', 10)], true)[0]!.nome).toBe('peep');
    expect(montarQuadros([s('peep', 10), s('dp', 14)], false)).toHaveLength(2);
  });
  it('o eixo do quadro cobre todas as séries', () => {
    const [min, max] = dominioDoQuadro(montarQuadros([s('peep', 5), s('pplato', 30)], true)[0]!);
    expect(min).toBeLessThanOrEqual(5);
    expect(max).toBeGreaterThanOrEqual(30);
  });
  it('as combinações usam medidas que existem, e as que dividem quadro têm a mesma unidade de verdade', () => {
    const valores = { peep: '10', fio2: '60', fr: '20', vt: '400', pplato: '24' };
    const exames = [{ data: '2026-12-24', valores: { ph: '7,3', pco2: '40', po2: '80', hco3: '20', sao2: '95', lac: '2', cr: '1', ur: '40', k: '4', fio2Gaso: '60' } }];
    const e = montarEvolucao([{ dia: '2026-12-24', turno: '24h', valores, exames }], []);
    const todas = [...e.ventilacao, ...e.exames];
    for (const c of COMBINACOES) for (const m of c.medidas) expect(todas.map((x) => x.id), `${c.id} ${m}`).toContain(m);
    for (const q of montarQuadros(todas, true)) expect(new Set(q.series.map((x) => x.unidade)).size, q.nome).toBe(1);
  });
});
