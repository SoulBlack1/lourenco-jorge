import { describe, expect, it } from 'vitest';
import { resultadoEmTexto } from '../componentes/PainelResultado';
import { montarRegistro } from '../lib/avaliacoes';
import type { AvaliacaoSalva } from '../lib/tipos-dados';
import { resumoPorEscala } from './evolucao';
import { calcularPontuacao, todosOsItens } from './pontuacao';
import { comparaveis, itensSemResposta, respostasPorItem, resultadoNaTela, textoDoCampoNumerico } from './preenchimento';
import { buscarEscala, escalas } from './registro';
import type { Respostas } from './tipos';

const nihss = buscarEscala('nihss')!;
const cornell = buscarEscala('cornell')!;
const preensao = buscarEscala('preensao-palmar')!;
const mrc = buscarEscala('mrc-ss')!;
const obrigatorios: Respostas = Object.fromEntries(todosOsItens(nihss).filter((i) => !i.opcional).map((i) => [i.id, 0]));
const testaveis = ['5a', '5b', '6a', '6b', '7', '10'];

describe('item em branco', () => {
  it('NIHSS: em branco sem marca é pendente; marcado como não testado, completa', () => {
    expect(resultadoNaTela(nihss, obrigatorios, [])).toMatchObject({ completa: false, itensPendentes: testaveis });
    expect(resultadoNaTela(nihss, obrigatorios, testaveis)).toMatchObject({ completa: true, total: 0 });
    expect(resultadoNaTela(nihss, obrigatorios, testaveis.slice(1)).itensPendentes).toEqual(['5a']);
  });

  it('Cornell sem nenhuma resposta não vira escore 0', () => {
    expect(calcularPontuacao(cornell, {}).completa).toBe(false);
    expect(resultadoNaTela(cornell, {}, todosOsItens(cornell).map((i) => i.id))).toMatchObject({ completa: false, itensPendentes: [] });
    expect(() => montarRegistro({ escala: cornell, respostas: {}, pacienteId: 'P1' })).toThrow('pelo menos um item');
  });

  it('a mão não dominante continua opcional, sem marca', () => {
    expect(resultadoNaTela(preensao, { mao_dominante_kg: 12.5 }, []).completa).toBe(true);
    expect(itensSemResposta(preensao, { mao_dominante_kg: 12.5 })).toEqual([]);
  });

  it('com tudo respondido, o escore da tela é o mesmo da escala, em todas elas', () => {
    for (const e of escalas) {
      const r = Object.fromEntries(todosOsItens(e).map((i) => [i.id, i.tipo === 'numero' ? i.maximo : i.opcoes[0]!.pontos]));
      expect(resultadoNaTela(e, r, []), e.id).toEqual(calcularPontuacao(e, r));
    }
  });

  it('o resultado em texto diz a faixa e quantos itens não foram testados', () => {
    expect(resultadoEmTexto(nihss, resultadoNaTela(nihss, obrigatorios, testaveis), 6)).toBe('0 de 42. 6 itens não testados.');
    const r = Object.fromEntries(todosOsItens(mrc).map((i) => [i.id, 3]));
    expect(resultadoEmTexto(mrc, resultadoNaTela(mrc, r, []), 0)).toMatch(/^36 de 60\. Fraqueza significativa.*UTI\.$/);
  });
});

describe('comparação entre avaliações', () => {
  const completa = { ...obrigatorios, ...Object.fromEntries(testaveis.map((id) => [id, 0])), '5a': 4 };
  const { '5a': _fora, ...semBraco } = completa;

  it('item que deixou de ser testado não vale como melhora', () => {
    expect(comparaveis(nihss, completa, semBraco)).toBe(false);
    expect(comparaveis(nihss, completa, { ...completa, '5a': 1 })).toBe(true);
    const a = (id: string, dia: string, respostas: Respostas, pontuacaoTotal: number) =>
      ({ id, escalaId: 'nihss', escalaVersao: nihss.versao, avaliadoEm: `2026-12-${dia}T12:00:00Z`, respostas, pontuacaoTotal, faixaTexto: null, anulacao: null }) as AvaliacaoSalva;
    const [r] = resumoPorEscala([a('1', '20', completa, 4), a('2', '21', semBraco, 0)], buscarEscala);
    expect(r).toMatchObject({ variacaoUltima: -4, ultimaComparavel: false, totalComparavel: false });
  });
});

describe('respostas de uma avaliação gravada', () => {
  it('mostra o texto da opção e os itens sem resposta', () => {
    const { linhas } = respostasPorItem(nihss, nihss.versao, { ...obrigatorios, '5a': 4 });
    expect(linhas.find((l) => l.id === '5a')).toMatchObject({ resposta: 'Nenhum movimento', pontos: 4 });
    expect(linhas.find((l) => l.id === '5b')).toMatchObject({ resposta: null, pontos: null });
    expect(respostasPorItem(mrc, mrc.versao, { abducao_ombro_dir: 5 }).linhas[0]!.resposta).toBe('Força normal');
  });

  it('com a escala em outra versão, mostra só código e pontos', () => {
    expect(respostasPorItem(nihss, '0.9.0', { '5a': 4 })).toEqual({ mesmaVersao: false, linhas: [{ id: '5a', numero: null, enunciado: '5a', resposta: null, pontos: 4 }] });
  });
});

it('valor recuperado volta ao campo com ponto', () => {
  expect(textoDoCampoNumerico(12.5)).toBe('12.5');
});
