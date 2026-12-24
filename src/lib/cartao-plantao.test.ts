import { describe, expect, it } from 'vitest';
import { passaNaBusca, resumoDoCartao } from './cartao-plantao';
import type { PacienteNoPlantao } from './tipos-dados';

const HOJE = '2026-12-24';
const paciente = (valores: Record<string, string>, exames: [string, Record<string, string>][] = [], m: Partial<PacienteNoPlantao> = {}): PacienteNoPlantao => ({
  pacienteId: 'p', internacaoId: 'i', prontuario: '00123', iniciais: 'JP', leito: 'UTI 03', entrada: null, escalas: {},
  ficha: { id: 'f', dia: HOJE, turno: '24h', autor: null, criadoEm: '2026-12-24T12:00:00Z', dados: { valores: { idade: '60', ...valores }, exames: exames.map(([data, v]) => ({ data, valores: v })), escalas: {} } },
  ...m,
});
const n = (p: PacienteNoPlantao, id: string) => resumoDoCartao(p, [], HOJE).numeros.find((x) => x.id === id)!;

describe('cartão do plantão', () => {
  it('a grade tem sempre os mesmos números, na mesma ordem, com ou sem ficha', () => {
    const ordem = ['fr', 'fio2', 'peep', 'pf', 'ph', 'lac', 'rass', 'ims'];
    for (const p of [paciente({}), paciente({}, [], { ficha: null })]) {
      const r = resumoDoCartao(p, [], HOJE);
      expect(r.numeros.map((x) => x.id)).toEqual(ordem);
      expect(r.numeros.every((x) => x.texto === null)).toBe(true);
    }
  });
  it('normal não ganha marca; fora da faixa e crítico, sim', () => {
    const p = paciente({}, [[HOJE, { ph: '7,40', lac: '8,4' }]]);
    expect(n(p, 'ph')).toMatchObject({ texto: '7,40', situacao: null, critico: false });
    expect(n(p, 'lac')).toMatchObject({ texto: '8,4', situacao: 'alto', critico: true });
  });
  it('usa a coleta mais nova que tem o valor, com a data quando não é a da ficha', () => {
    const p = paciente({}, [['2026-12-22', { ph: '7,20', lac: '5' }], [HOJE, { ph: '7,38' }]]);
    expect(n(p, 'ph')).toMatchObject({ texto: '7,38', dia: null });
    expect(n(p, 'lac')).toMatchObject({ texto: '5', dia: '2026-12-22' });
  });
  it('crítico fora da grade aparece à parte e conta no total', () => {
    const r = resumoDoCartao(paciente({}, [[HOJE, { k: '6,8', lac: '8,4' }]]), [], HOJE);
    expect(r.outrosCriticos).toEqual(['K\u00a06,8\u00a0↑']);
    expect(r.criticos).toBe(2);
  });
  it('escala de outro dia leva a data', () => {
    const p = paciente({}, [], { escalas: { ims: { valor: 3, em: '2026-12-20T12:00:00Z', faixa: null, maximo: 3 } } as unknown as PacienteNoPlantao['escalas'] });
    expect(n(p, 'ims').dia).toBe('2026-12-20');
  });
  it('busca por leito com ou sem zero, prontuário e iniciais', () => {
    const p = paciente({});
    for (const b of ['', 'uti 3', 'UTI 03', '03', '00123', '123', 'jp']) expect(passaNaBusca(p, b), b).toBe(true);
    for (const b of ['uti 4', 'zz']) expect(passaNaBusca(p, b), b).toBe(false);
  });
});
