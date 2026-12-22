import { describe, expect, it } from 'vitest';
import { dominioDaSerie, montarEvolucao, numeroDoExame, type FichaNoTempo } from './evolucao-plantao';

const f = (dia: string, valores: Record<string, string>, exames: [string, Record<string, string>][] = [], turno: FichaNoTempo['turno'] = '24h'): FichaNoTempo => ({
  dia, turno, valores, exames: exames.map(([data, v]) => ({ data, valores: v })),
});
const serie = (e: ReturnType<typeof montarEvolucao>, id: string) => [...e.ventilacao, ...e.exames].find((s) => s.id === id);

describe('evolução das fichas', () => {
  it('no mesmo plantão, vale a última versão salva', () => {
    const e = montarEvolucao([f('2026-03-02', { peep: '8' }), f('2026-03-02', { peep: '80' }), f('2026-03-01', { peep: '10' })], []);
    expect(serie(e, 'peep')!.pontos.map((p) => [p.dia, p.y, p.x])).toEqual([['2026-03-01', 10, 0.5], ['2026-03-02', 8, 1.5]]);
  });

  it('correção de exame feita em outro plantão vale; coluna vazia não apaga o que já havia', () => {
    const e = montarEvolucao(
      [f('2026-03-03', {}, [['2026-03-01', {}], ['2026-03-02', { hb: '9,0' }]]), f('2026-03-02', {}, [['2026-03-01', { hb: '8,1' }], ['2026-03-02', { hb: '90' }]])],
      [],
    );
    expect(serie(e, 'hb')!.pontos.map((p) => p.y)).toEqual([8.1, 9]);
  });

  it('não liga a linha por cima de ficha sem o valor, e dia sem ficha fica sem suporte', () => {
    const e = montarEvolucao(
      [f('2026-03-05', { peep: '6', suporte: 'VM + TOT' }), f('2026-03-03', { suporte: 'VNI' }), f('2026-03-02', { peep: '8', suporte: 'VM + TOT' }), f('2026-03-01', { peep: '10', suporte: 'VM + TOT' })],
      [],
    );
    expect(serie(e, 'peep')!.pontos.map((p) => !!p.quebra)).toEqual([false, false, true]);
    expect(e.suportes).toEqual([{ de: 0, ate: 2, nome: 'VM + TOT' }, { de: 2, ate: 3, nome: 'VNI' }, { de: 4, ate: 5, nome: 'VM + TOT' }]);
    expect(e.dias).toHaveLength(5);
  });

  it('dia e noite do mesmo dia são dois pontos; IMS usa a hora do hospital', () => {
    const e = montarEvolucao([f('2026-03-01', { fr: '20' }, [], 'noite'), f('2026-03-01', { fr: '16' }, [], 'dia')], [{ em: '2026-03-02T02:00:00Z', valor: 3 }]);
    expect(serie(e, 'fr')!.pontos.map((p) => p.y)).toEqual([16, 20]);
    expect(serie(e, 'ims')!.pontos[0]).toMatchObject({ dia: '2026-03-01', y: 3, x: 23 / 24 });
  });

  it('calcula DP, Cest e P/F, e usa as datas do tubo da última ficha', () => {
    const e = montarEvolucao([f('2026-03-02', { pplato: '22', peep: '10', vt: '420', dataEot: '2026-03-02', dataTot: '2026-02-20' }, [['2026-03-02', { po2: '90', fio2Gaso: '30' }]])], []);
    expect([serie(e, 'dp')!.pontos[0]!.y, serie(e, 'cest')!.pontos[0]!.y, serie(e, 'pf')!.pontos[0]!.y]).toEqual([12, 35, 300]);
    expect(e.eventos.map((x) => x.nome)).toEqual(['TOT', 'Extubação']);
  });

  it('leucócitos em qualquer jeito de escrever ficam na mesma unidade; texto não vira número', () => {
    expect(['12.300', '12300', '12,3', '0,8'].map((t) => numeroDoExame('leuc', t))).toEqual([12.3, 12.3, 12.3, 0.8]);
    expect(numeroDoExame('ph', '7.35')).toBe(7.35);
    expect(numeroDoExame('sao2', '96%')).toBe(96);
    expect(numeroDoExame('hb', 'coagulou')).toBeNull();
  });

  it('sem dados não quebra, e o eixo tem folga mesmo com um valor só', () => {
    expect(montarEvolucao([], []).dias).toEqual([]);
    const [a, b] = dominioDaSerie({ id: 'x', nome: '', unidade: '', pontos: [{ dia: '', x: 0, y: 8, texto: '8' }] });
    expect(a < 8 && b > 8).toBe(true);
    const s = (ys: number[]) => dominioDaSerie({ id: 'x', nome: '', unidade: '', pontos: ys.map((y, x) => ({ dia: '', x, y, texto: '' })) });
    expect(s([6, 12])).toEqual([5, 13]);
    expect(s([-4, 2])[0]).toBeLessThan(-4);
    expect(s([0, 0])).toEqual([0, 1]);
  });
});
