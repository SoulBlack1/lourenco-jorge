import { describe, expect, it } from 'vitest';
import { montarRegistro } from '../lib/avaliacoes';
import { ims } from './ims';
import { mrc } from './mrc';
import {
  calcularPontuacao,
  pontuacaoMaxima,
  pontuacaoMaximaItem,
  pontuacaoMinima,
  RespostaInvalidaError,
  todosOsItens,
  verificarDefinicao,
} from './pontuacao';
import { preensao } from './preensao';
import { escalas } from './registro';
import { camicu } from './camicu';
import { cpax } from './cpax';
import { fssicu } from './fssicu';
import { rass } from './rass';
import type { ItemOpcoes, Respostas } from './tipos';

describe('todas as escalas registradas', () => {
  it.each(escalas.map((e) => [e.id, e] as const))('%s tem definição coerente e citação com PMID ou DOI', (_, escala) => {
    expect(verificarDefinicao(escala)).toEqual([]);
    expect(escala.referencias.length).toBeGreaterThan(0);
    // Ao menos uma referência com PMID ou DOI; fontes antigas ou brasileiras podem não ter nenhum dos dois.
    expect(escala.referencias.some((r) => r.pmid || r.doi)).toBe(true);
    for (const r of escala.referencias) {
      if (r.pmid) expect(r.pmid).toMatch(/^\d+$/);
      if (r.doi) expect(r.doi).toMatch(/^10\./);
    }
    expect(escala.direitos.length).toBeGreaterThan(0);
  });

  it('não repete ids de escala', () => {
    expect(new Set(escalas.map((e) => e.id)).size).toBe(escalas.length);
  });
});

describe('IMS', () => {
  it('vai de 0 a 10 com uma classificação por nível (Quadro 1 de Kawaguchi 2016)', () => {
    expect(pontuacaoMinima(ims)).toBe(0);
    expect(pontuacaoMaxima(ims)).toBe(10);
    const item = todosOsItens(ims)[0] as ItemOpcoes;
    expect(item.opcoes.map((o) => o.pontos)).toEqual([0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
    expect(item.opcoes[4]?.rotulo).toBe('Ortostatismo');
    expect(item.opcoes[10]?.rotulo).toBe('Deambulação independente sem auxílio de um dispositivo de marcha');
  });

  it('pontua o nível marcado', () => {
    expect(calcularPontuacao(ims, { nivel: 6 })).toMatchObject({ total: 6, completa: true, maximo: 10 });
  });
});

describe('MRC-SS', () => {
  const todos = (grau: number): Respostas => Object.fromEntries(todosOsItens(mrc).map((i) => [i.id, grau]));

  it('tem 6 grupos musculares de cada lado, 0 a 5 cada, total 0 a 60', () => {
    expect(todosOsItens(mrc)).toHaveLength(12);
    expect(todosOsItens(mrc).every((i) => pontuacaoMaximaItem(i) === 5)).toBe(true);
    expect(pontuacaoMinima(mrc)).toBe(0);
    expect(pontuacaoMaxima(mrc)).toBe(60);
  });

  it('classifica pelos cortes < 36 e < 48', () => {
    expect(calcularPontuacao(mrc, todos(5)).faixa?.texto).toMatch(/^Sem fraqueza/);
    expect(calcularPontuacao(mrc, todos(4)).total).toBe(48);
    expect(calcularPontuacao(mrc, todos(4)).faixa?.texto).toMatch(/^Sem fraqueza/);

    const r47 = calcularPontuacao(mrc, { ...todos(4), abducao_ombro_dir: 3 });
    expect(r47.total).toBe(47);
    expect(r47.faixa?.texto).toMatch(/^Fraqueza significativa/);

    expect(calcularPontuacao(mrc, todos(3)).total).toBe(36);
    expect(calcularPontuacao(mrc, todos(3)).faixa?.texto).toMatch(/^Fraqueza significativa/);
    const r35 = calcularPontuacao(mrc, { ...todos(3), extensao_joelho_esq: 2 });
    expect(r35.faixa?.texto).toMatch(/^Fraqueza grave/);
  });

  it('não dá classificação com grupo não testado', () => {
    const { abducao_ombro_dir: _, ...semUm } = todos(5);
    const r = calcularPontuacao(mrc, semUm);
    expect(r.completa).toBe(false);
    expect(r.faixa).toBeUndefined();
  });
});

describe('Preensão palmar', () => {
  it('usa a mão dominante como resultado, em kg, sem teto', () => {
    expect(pontuacaoMaxima(preensao)).toBeNull();
    const r = calcularPontuacao(preensao, { mao_dominante_kg: 12.5, mao_nao_dominante_kg: 30 });
    expect(r).toMatchObject({ total: 12.5, completa: true, maximo: null });
  });

  it('aceita a mão não dominante em branco, mas exige a dominante', () => {
    expect(calcularPontuacao(preensao, { mao_dominante_kg: 8 }).completa).toBe(true);
    expect(calcularPontuacao(preensao, { mao_nao_dominante_kg: 8 }).completa).toBe(false);
  });

  it('rejeita valores fora do intervalo', () => {
    expect(() => calcularPontuacao(preensao, { mao_dominante_kg: -1 })).toThrow(RespostaInvalidaError);
    expect(() => calcularPontuacao(preensao, { mao_dominante_kg: 101 })).toThrow(RespostaInvalidaError);
    expect(() => calcularPontuacao(preensao, { mao_dominante_kg: Number.NaN })).toThrow(RespostaInvalidaError);
  });

  it('monta o registro com máximo nulo', () => {
    expect(
      montarRegistro({ escala: preensao, respostas: { mao_dominante_kg: 9.4 }, pacienteRef: 'P1' }),
    ).toMatchObject({ escala_id: 'preensao-palmar', pontuacao_total: 9.4, pontuacao_maxima: null });
  });
});

describe('FSS-ICU', () => {
  it('tem 5 tarefas de 0 a 7, total 0 a 35 (Silva 2017)', () => {
    expect(todosOsItens(fssicu)).toHaveLength(5);
    expect(todosOsItens(fssicu).every((i) => pontuacaoMaximaItem(i) === 7)).toBe(true);
    expect(pontuacaoMaxima(fssicu)).toBe(35);
    const r = calcularPontuacao(fssicu, { rolar: 7, supino_sentado: 5, sentado_em_pe: 4, sentado_beira_leito: 6, marcha: 0 });
    expect(r).toMatchObject({ total: 22, completa: true });
  });
});

describe('CPAx', () => {
  it('tem 10 componentes de 0 a 5, total 0 a 50 (Corner 2014 e 2016)', () => {
    expect(todosOsItens(cpax)).toHaveLength(10);
    expect(todosOsItens(cpax).every((i) => pontuacaoMaximaItem(i) === 5)).toBe(true);
    expect(pontuacaoMaxima(cpax)).toBe(50);
  });
});

describe('RASS', () => {
  it('vai de −5 a +4 e classifica agitação, alerta e sedação', () => {
    expect(pontuacaoMinima(rass)).toBe(-5);
    expect(pontuacaoMaxima(rass)).toBe(4);
    expect(calcularPontuacao(rass, { nivel: -3 })).toMatchObject({ total: -3, faixa: { texto: 'Sedação.' } });
    expect(calcularPontuacao(rass, { nivel: 0 }).faixa?.texto).toBe('Alerta e calmo.');
    expect(calcularPontuacao(rass, { nivel: 2 }).faixa?.texto).toBe('Agitação.');
  });

  it('monta registro com escore negativo', () => {
    expect(montarRegistro({ escala: rass, respostas: { nivel: -4 }, pacienteRef: 'P2' })).toMatchObject({
      pontuacao_total: -4,
      pontuacao_maxima: 4,
    });
  });
});

describe('CAM-ICU', () => {
  const caso = (c1: number, c2: number, c3: number, c4: number) =>
    calcularPontuacao(camicu, { c1_inicio_agudo: c1, c2_desatencao: c2, c3_consciencia: c3, c4_pensamento: c4 });

  it('é positiva com 1 e 2 mais 3 ou 4', () => {
    expect(caso(1, 1, 1, 0).total).toBe(1);
    expect(caso(1, 1, 0, 1).total).toBe(1);
    expect(caso(1, 1, 1, 1).faixa?.texto).toMatch(/positiva/);
  });

  it('é negativa sem 1, sem 2 ou sem 3 e 4', () => {
    expect(caso(0, 1, 1, 1).total).toBe(0);
    expect(caso(1, 0, 1, 1).total).toBe(0);
    expect(caso(1, 1, 0, 0).faixa?.texto).toMatch(/negativa/);
  });

  it('não dá resultado com característica em branco', () => {
    const r = calcularPontuacao(camicu, { c1_inicio_agudo: 1, c2_desatencao: 1 });
    expect(r.completa).toBe(false);
    expect(r.faixa).toBeUndefined();
  });
});
