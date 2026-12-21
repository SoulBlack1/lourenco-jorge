import { describe, expect, it } from 'vitest';
import { apache2 } from './apache2';
import { barthel } from './barthel';
import { berg } from './berg';
import { cornell } from './cornell';
import { dorNumerica } from './dor-numerica';
import { fugulin } from './fugulin';
import { katz } from './katz';
import { meem } from './meem';
import { moca } from './moca';
import { perroca } from './perroca';
import { ramsay } from './ramsay';
import { tinetti } from './tinetti';
import { wifi } from './wifi';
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

describe('intervalos das escalas do lote 2', () => {
  it.each([
    [barthel, 0, 100, 10],
    [katz, 0, 6, 6],
    [berg, 0, 56, 14],
    [fugulin, 12, 48, 12],
    [perroca, 13, 65, 13],
    [meem, 0, 30, 11],
    [cornell, 0, 38, 19],
    [tinetti, 0, 28, 20],
    [dorNumerica, 0, 10, 1],
    [ramsay, 1, 6, 1],
  ].map(([e, ...resto]) => [(e as DefinicaoEscala).id, e, ...resto]) as [string, DefinicaoEscala, number, number, number][])(
    '%s',
    (_, escala, minimo, maximo, itens) => {
    expect(pontuacaoMinima(escala)).toBe(minimo);
    expect(pontuacaoMaxima(escala)).toBe(maximo);
    expect(todosOsItens(escala)).toHaveLength(itens);
    expect(calcularPontuacao(escala, extremo(escala, 'max')).total).toBe(maximo);
    },
  );
});

describe('Tinetti', () => {
  it('soma 16 no equilíbrio e 12 na marcha', () => {
    const max = (dominio: string) =>
      escalaDominio(tinetti, dominio).reduce((s, i) => s + Math.max(...(i as ItemOpcoes).opcoes.map((o) => o.pontos)), 0);
    expect(max('equilibrio')).toBe(16);
    expect(max('marcha')).toBe(12);
  });
});

function escalaDominio(escala: DefinicaoEscala, id: string) {
  return escala.dominios.find((d) => d.id === id)?.itens ?? [];
}

describe('Perroca', () => {
  it('classifica pelas faixas de Perroca e Gaidzinski (1998)', () => {
    const com = (n: number): Respostas => Object.fromEntries(todosOsItens(perroca).map((i) => [i.id, n]));
    expect(calcularPontuacao(perroca, com(2)).total).toBe(26);
    expect(calcularPontuacao(perroca, com(2)).faixa?.texto).toBe('Cuidados mínimos.');
    expect(calcularPontuacao(perroca, { ...com(2), oxigenacao: 3 }).faixa?.texto).toBe('Cuidados intermediários.');
    expect(calcularPontuacao(perroca, com(4)).faixa?.texto).toBe('Cuidados semi-intensivos.');
    expect(calcularPontuacao(perroca, { ...com(4), oxigenacao: 5 }).faixa?.texto).toBe('Cuidados intensivos.');
  });
});

describe('Fugulin', () => {
  it('classifica a versão de 12 áreas', () => {
    const com = (n: number): Respostas => Object.fromEntries(todosOsItens(fugulin).map((i) => [i.id, n]));
    expect(calcularPontuacao(fugulin, com(1)).faixa?.texto).toBe('Cuidados mínimos.');
    expect(calcularPontuacao(fugulin, { ...com(1), oxigenacao: 4, terapeutica: 4, motilidade: 4 }).total).toBe(21);
    expect(calcularPontuacao(fugulin, { ...com(1), oxigenacao: 4, terapeutica: 4, motilidade: 4 }).faixa?.texto).toBe('Cuidados intermediários.');
    expect(calcularPontuacao(fugulin, com(3)).faixa?.texto).toBe('Cuidados intensivos.');
  });
});

describe('Cornell', () => {
  it('não soma itens impossíveis de avaliar', () => {
    const r = calcularPontuacao(cornell, { ansiedade: 2, tristeza: 1 });
    expect(r.completa).toBe(true);
    expect(r.total).toBe(3);
  });
});

describe('MoCA', () => {
  it('soma 1 ponto por escolaridade sem passar de 30', () => {
    const max = extremo(moca, 'max');
    expect(calcularPontuacao(moca, max).total).toBe(30);
    expect(calcularPontuacao(moca, { ...max, evocacao: 3, escolaridade: 1 }).total).toBe(29);
    expect(calcularPontuacao(moca, { ...max, evocacao: 3, escolaridade: 0 }).total).toBe(28);
    expect(calcularPontuacao(moca, { ...max, evocacao: 0, escolaridade: 0 }).total).toBe(25);
    expect(calcularPontuacao(moca, { ...max, evocacao: 0, escolaridade: 0 }).faixa?.texto).toMatch(/^Abaixo/);
  });
});

describe('WIfI', () => {
  it('mostra o código W-I-fI', () => {
    const r = calcularPontuacao(wifi, { w: 2, i: 1, fi: 0 });
    expect(r.total).toBe(210);
    expect(r.faixa?.texto).toBe('W2 · I1 · fI0');
    expect(calcularPontuacao(wifi, { w: 0, i: 0, fi: 0 }).faixa?.texto).toBe('W0 · I0 · fI0');
    expect(calcularPontuacao(wifi, { w: 3, i: 3, fi: 3 }).faixa?.texto).toBe('W3 · I3 · fI3');
  });
});

describe('Ramsay', () => {
  it('separa acordado (1 a 3) de dormindo (4 a 6)', () => {
    expect(calcularPontuacao(ramsay, { nivel: 3 }).faixa?.texto).toBe('Acordado.');
    expect(calcularPontuacao(ramsay, { nivel: 4 }).faixa?.texto).toBe('Dormindo.');
  });
});
