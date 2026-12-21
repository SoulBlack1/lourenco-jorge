import { describe, expect, it } from 'vitest';
import type { AvaliacaoSalva } from '../lib/tipos-dados';
import {
  amplitudeDaEscala,
  bandasDaEscala,
  coresDasEscalas,
  diaDeInternacao,
  dominioDatas,
  formatarVariacao,
  normalizar,
  resumoPorEscala,
  rotuloDoValor,
  serieDaEscala,
  ticksDatas,
  ticksNumericos,
} from './evolucao';
import { buscarEscala, escalas } from './registro';

const perme = buscarEscala('perme')!;
const rass = buscarEscala('rass')!;
const camicu = buscarEscala('cam-icu')!;
const preensao = buscarEscala('preensao-palmar')!;

function avaliacao(escalaId: string, total: number, quando: string, extra: Partial<AvaliacaoSalva> = {}): AvaliacaoSalva {
  return {
    id: `${escalaId}-${quando}`,
    escalaId,
    escalaVersao: '1',
    pacienteId: 'p1',
    internacaoId: 'i1',
    respostas: {},
    pontuacaoTotal: total,
    pontuacaoMaxima: null,
    faixaTexto: null,
    observacoes: null,
    avaliadoEm: quando,
    avaliadorId: 'ana',
    avaliadorNome: 'Ana',
    anulacao: null,
    ...extra,
  };
}

describe('amplitude do eixo', () => {
  it('usa mínimo e máximo do escore', () => {
    expect(amplitudeDaEscala(perme)).toEqual({ minimo: 0, maximo: 32, tetoDoCampo: false });
    expect(amplitudeDaEscala(rass)).toEqual({ minimo: -5, maximo: 4, tetoDoCampo: false });
  });

  it('para medida sem teto (kg), usa o limite do campo que dá o resultado', () => {
    expect(amplitudeDaEscala(preensao)).toEqual({ minimo: 0, maximo: 100, tetoDoCampo: true });
  });

  it('toda escala do app tem amplitude válida', () => {
    for (const e of escalas) {
      const a = amplitudeDaEscala(e);
      expect(a.maximo, e.id).toBeGreaterThan(a.minimo);
    }
  });
});

describe('bandas das faixas de interpretação', () => {
  it('ficam encostadas e presas à amplitude', () => {
    const bandas = bandasDaEscala(rass);
    expect(bandas.length).toBe(rass.interpretacao.faixas.length);
    for (let i = 1; i < bandas.length; i++) expect(bandas[i]!.de).toBeCloseTo(bandas[i - 1]!.ate);
    expect(bandas[0]!.de).toBe(-5);
    expect(bandas[bandas.length - 1]!.ate).toBe(4);
  });

  it('escala sem faixas não tem bandas', () => {
    expect(bandasDaEscala(preensao)).toEqual([]);
  });

  it('todas as bandas de todas as escalas caem dentro da amplitude', () => {
    for (const e of escalas) {
      const a = amplitudeDaEscala(e);
      for (const b of bandasDaEscala(e)) {
        expect(b.de, e.id).toBeGreaterThanOrEqual(a.minimo);
        expect(b.ate, e.id).toBeLessThanOrEqual(a.maximo);
      }
    }
  });
});

describe('série e resumo', () => {
  const lista = [
    avaliacao('perme', 20, '2026-12-12T09:00:00.000Z'),
    avaliacao('rass', -3, '2026-12-10T09:00:00.000Z'),
    avaliacao('perme', 10, '2026-12-10T09:05:00.000Z'),
    avaliacao('perme', 25.5, '2026-12-14T09:00:00.000Z'),
    avaliacao('escala-que-saiu-do-app', 3, '2026-12-11T09:00:00.000Z'),
  ];

  it('ordena por data e calcula variações', () => {
    expect(serieDaEscala(perme, lista).map((p) => p.y)).toEqual([10, 20, 25.5]);
    const [primeira, segunda] = resumoPorEscala(lista, buscarEscala);
    expect(primeira!.escala.id).toBe('rass');
    expect(primeira!.variacaoUltima).toBeNull();
    expect(segunda).toMatchObject({ variacaoUltima: 5.5, variacaoTotal: 15.5 });
  });

  it('ignora escala que não existe mais no app', () => {
    expect(resumoPorEscala(lista, buscarEscala).map((r) => r.escala.id)).toEqual(['rass', 'perme']);
  });

  it('cor segue a ordem da primeira aplicação, no máximo 8', () => {
    const muitas = escalas.slice(0, 10).map((e, i) => avaliacao(e.id, e.pontuacao?.modo === 'regra' ? 0 : 0, `2026-12-${String(i + 10).padStart(2, '0')}T09:00:00.000Z`));
    const cores = coresDasEscalas(resumoPorEscala(muitas, buscarEscala));
    expect(cores.size).toBe(8);
    expect(cores.get(escalas[0]!.id)).toBe(1);
    expect(cores.has(escalas[9]!.id)).toBe(false);
  });
});

describe('rótulos e números', () => {
  it('mostra o resultado por regra como texto e medida com unidade', () => {
    expect(rotuloDoValor(camicu, 1)).toMatch(/positiv/i);
    expect(rotuloDoValor(preensao, 12.4)).toBe('12,4 kg');
    expect(rotuloDoValor(rass, -3)).toBe('−3');
  });

  it('normaliza em % da amplitude', () => {
    expect(normalizar(16, amplitudeDaEscala(perme))).toBe(50);
    expect(normalizar(-5, amplitudeDaEscala(rass))).toBe(0);
    expect(normalizar(200, amplitudeDaEscala(preensao))).toBe(100);
  });

  it('variação com sinal, sem dizer se é melhora', () => {
    expect(formatarVariacao(5)).toBe('+5');
    expect(formatarVariacao(-2.5)).toBe('−2,5');
    expect(formatarVariacao(0)).toBe('0');
  });

  it('marcas redondas no eixo numérico', () => {
    expect(ticksNumericos(0, 32)).toEqual([0, 10, 20, 30]);
    expect(ticksNumericos(-5, 4)).toEqual([-4, -2, 0, 2, 4]);
    expect(ticksNumericos(0, 100)).toEqual([0, 20, 40, 60, 80, 100]);
    expect(ticksNumericos(0, 1)).toEqual([0, 1]);
  });

  it('eixo de datas com folga e marcas em dias inteiros', () => {
    const dia = 24 * 60 * 60 * 1000;
    const x = new Date(2026, 11, 10, 9).getTime();
    const [a, b] = dominioDatas([x]);
    expect(b - a).toBe(dia);
    const marcas = ticksDatas(new Date(2026, 11, 1).getTime(), new Date(2026, 11, 21).getTime(), 5);
    expect(marcas.length).toBeGreaterThanOrEqual(3);
    expect(marcas.length).toBeLessThanOrEqual(6);
    for (const m of marcas) expect(new Date(m).getHours()).toBe(0);
  });

  it('dia de internação conta o dia da entrada como D1 e para na alta', () => {
    const hoje = new Date(2026, 11, 21);
    expect(diaDeInternacao('2026-12-21', hoje)).toBe(1);
    expect(diaDeInternacao('2026-12-10', hoje)).toBe(12);
    expect(diaDeInternacao('2026-12-10', hoje, '2026-12-15')).toBe(6);
    expect(diaDeInternacao(null, hoje)).toBeNull();
  });
});
