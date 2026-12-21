import { describe, expect, it } from 'vitest';
import {
  calcularPontuacao,
  pontuacaoMaxima,
  pontuacaoMinima,
  RespostaInvalidaError,
  verificarDefinicao,
} from './pontuacao';
import type { DefinicaoEscala } from './tipos';

const escalaTeste: DefinicaoEscala = {
  id: 'teste',
  versao: '0',
  nome: 'Teste',
  descricao: '',
  direitos: '',
  dominios: [
    {
      id: 'd1',
      nome: 'D1',
      itens: [
        { id: 'a', numero: '1', enunciado: 'A', textoConferido: true, opcoes: [{ pontos: 0, rotulo: 'x' }, { pontos: 2, rotulo: 'y' }] },
        { id: 'b', numero: '2', enunciado: 'B', textoConferido: true, opcoes: [{ pontos: 0, rotulo: 'x' }, { pontos: 1, rotulo: 'y' }, { pontos: 3, rotulo: 'z' }] },
      ],
    },
  ],
  interpretacao: {
    resumo: '',
    faixas: [
      { minimo: 0, maximo: 2, texto: 'baixo' },
      { minimo: 3, maximo: 5, texto: 'alto' },
    ],
    notas: [],
  },
  referencias: [],
};

describe('pontuação genérica', () => {
  it('soma máximos e mínimos dos itens', () => {
    expect(pontuacaoMaxima(escalaTeste)).toBe(5);
    expect(pontuacaoMinima(escalaTeste)).toBe(0);
  });

  it('marca itens pendentes e não aplica faixa em avaliação incompleta', () => {
    const r = calcularPontuacao(escalaTeste, { a: 2 });
    expect(r.total).toBe(2);
    expect(r.completa).toBe(false);
    expect(r.itensPendentes).toEqual(['b']);
    expect(r.faixa).toBeUndefined();
  });

  it('aplica a faixa quando completa', () => {
    expect(calcularPontuacao(escalaTeste, { a: 2, b: 1 }).faixa?.texto).toBe('alto');
    expect(calcularPontuacao(escalaTeste, { a: 0, b: 1 }).faixa?.texto).toBe('baixo');
  });

  it('rejeita item inexistente', () => {
    expect(() => calcularPontuacao(escalaTeste, { c: 1 })).toThrow(RespostaInvalidaError);
  });

  it('rejeita valor que não é opção do item', () => {
    expect(() => calcularPontuacao(escalaTeste, { a: 1 })).toThrow(RespostaInvalidaError);
    expect(() => calcularPontuacao(escalaTeste, { b: 2 })).toThrow(RespostaInvalidaError);
  });

  it('acusa definição com ids repetidos', () => {
    const repetida: DefinicaoEscala = {
      ...escalaTeste,
      dominios: [{ ...escalaTeste.dominios[0]!, itens: [escalaTeste.dominios[0]!.itens[0]!, escalaTeste.dominios[0]!.itens[0]!] }],
    };
    expect(verificarDefinicao(repetida)).toContain('id de item repetido: a');
  });
});
