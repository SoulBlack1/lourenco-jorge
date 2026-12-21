import { describe, expect, it } from 'vitest';
import { apache2 } from './apache2';
import { bps } from './bps';
import { braden } from './braden';
import { curb65 } from './curb65';
import { glasgow } from './glasgow';
import { nihss } from './nihss';
import { calcularPontuacao, pontuacaoMaxima, pontuacaoMinima, todosOsItens } from './pontuacao';
import type { DefinicaoEscala, ItemOpcoes, Respostas } from './tipos';

/** Respostas com a menor ou a maior opção de cada item. */
function extremo(escala: DefinicaoEscala, lado: 'min' | 'max'): Respostas {
  return Object.fromEntries(
    todosOsItens(escala).map((i) => {
      const pontos = (i as ItemOpcoes).opcoes.map((o) => o.pontos);
      return [i.id, lado === 'min' ? Math.min(...pontos) : Math.max(...pontos)];
    }),
  );
}

describe('Braden', () => {
  it('vai de 6 a 23, com fricção de 1 a 3', () => {
    expect(pontuacaoMinima(braden)).toBe(6);
    expect(pontuacaoMaxima(braden)).toBe(23);
    expect(calcularPontuacao(braden, extremo(braden, 'max')).total).toBe(23);
  });

  it('usa o corte original de 16', () => {
    const r16 = calcularPontuacao(braden, { percepcao: 3, umidade: 3, atividade: 3, mobilidade: 3, nutricao: 2, friccao: 2 });
    expect(r16.total).toBe(16);
    expect(r16.faixa?.texto).toMatch(/^Em risco/);
    const r17 = calcularPontuacao(braden, { percepcao: 3, umidade: 3, atividade: 3, mobilidade: 3, nutricao: 3, friccao: 2 });
    expect(r17.faixa?.texto).toMatch(/^Abaixo/);
  });
});

describe('Glasgow com pupilas (GCS-P)', () => {
  it('subtrai as pupilas que não reagem do Glasgow', () => {
    expect(calcularPontuacao(glasgow, { ocular: 4, verbal: 5, motora: 6, pupilas: 0 }).total).toBe(15);
    expect(calcularPontuacao(glasgow, { ocular: 2, verbal: 2, motora: 4, pupilas: 1 }).total).toBe(7);
  });

  it('vai de 1 (Glasgow 3 sem reação pupilar) a 15', () => {
    expect(calcularPontuacao(glasgow, { ocular: 1, verbal: 1, motora: 1, pupilas: 2 }).total).toBe(1);
    expect(pontuacaoMinima(glasgow)).toBe(1);
    expect(pontuacaoMaxima(glasgow)).toBe(15);
  });

  it('não calcula sem a reatividade pupilar', () => {
    const r = calcularPontuacao(glasgow, { ocular: 4, verbal: 5, motora: 6 });
    expect(r.completa).toBe(false);
    expect(r.itensPendentes).toEqual(['pupilas']);
  });
});

describe('BPS', () => {
  it('vai de 3 a 12', () => {
    expect(pontuacaoMinima(bps)).toBe(3);
    expect(pontuacaoMaxima(bps)).toBe(12);
    expect(calcularPontuacao(bps, { facial: 2, membros_superiores: 1, ventilacao: 3 }).total).toBe(6);
  });
});

describe('CURB-65', () => {
  it('soma um ponto por critério e classifica em três grupos', () => {
    const zero = extremo(curb65, 'min');
    expect(calcularPontuacao(curb65, zero).faixa?.texto).toMatch(/^Baixo risco/);
    expect(calcularPontuacao(curb65, { ...zero, idade: 1, ureia: 1 }).faixa?.texto).toMatch(/^Risco intermediário/);
    const tres = { ...zero, idade: 1, ureia: 1, fr: 1 };
    expect(calcularPontuacao(curb65, tres).total).toBe(3);
    expect(calcularPontuacao(curb65, tres).faixa?.texto).toMatch(/^Pneumonia grave/);
    expect(calcularPontuacao(curb65, extremo(curb65, 'max')).total).toBe(5);
  });

  it('usa o corte de ureia do original (7 mmol/L)', () => {
    const ureia = todosOsItens(curb65).find((i) => i.id === 'ureia') as ItemOpcoes;
    expect(ureia.opcoes[1]?.rotulo).toBe('> 7 mmol/L');
  });
});

describe('NIHSS', () => {
  it('tem os 15 itens e vai de 0 a 42', () => {
    expect(todosOsItens(nihss)).toHaveLength(15);
    expect(pontuacaoMinima(nihss)).toBe(0);
    expect(pontuacaoMaxima(nihss)).toBe(42);
    expect(calcularPontuacao(nihss, extremo(nihss, 'max')).total).toBe(42);
  });

  it('aceita item não testável em branco sem deixar a avaliação incompleta', () => {
    const { '5a': _, ...semBraco } = extremo(nihss, 'min');
    const r = calcularPontuacao(nihss, semBraco);
    expect(r.completa).toBe(true);
    expect(r.total).toBe(0);
  });
});

describe('APACHE II', () => {
  it('vai de 0 a 71', () => {
    expect(calcularPontuacao(apache2, extremo(apache2, 'min')).total).toBe(0);
    // Máximo: 10 variáveis com 4, creatinina 4 em dobro, Glasgow 3 (12), idade 6, doença crônica 5.
    expect(calcularPontuacao(apache2, extremo(apache2, 'max')).total).toBe(71);
  });

  it('dobra a creatinina só com insuficiência renal aguda', () => {
    const base = { ...extremo(apache2, 'min'), creatinina: 3 };
    expect(calcularPontuacao(apache2, base).total).toBe(3);
    expect(calcularPontuacao(apache2, { ...base, ira: 1 }).total).toBe(6);
  });

  it('pontua Glasgow como 15 menos o escore', () => {
    const glasgowItem = todosOsItens(apache2).find((i) => i.id === 'glasgow') as ItemOpcoes;
    expect(glasgowItem.opcoes.find((o) => o.rotulo === 'Glasgow 8')?.pontos).toBe(7);
  });
});
