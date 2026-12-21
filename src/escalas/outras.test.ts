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
import type { ItemOpcoes, Respostas } from './tipos';

describe('todas as escalas registradas', () => {
  it.each(escalas.map((e) => [e.id, e] as const))('%s tem definição coerente e citação com PMID e DOI', (_, escala) => {
    expect(verificarDefinicao(escala)).toEqual([]);
    expect(escala.referencias.length).toBeGreaterThan(0);
    for (const r of escala.referencias) {
      expect(r.pmid).toMatch(/^\d+$/);
      expect(r.doi).toMatch(/^10\./);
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
