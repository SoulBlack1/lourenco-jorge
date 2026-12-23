import { afterEach, describe, expect, it } from 'vitest';
import { criarSimulacao } from '../lib/carregar-backend';
import { montarConferencias } from '../lib/conferencias';
import { lerRascunho } from '../lib/rascunho';
import { escalaEditada, escalaNaVersao, mudancasDoItem, textosTrocados, validarEdicao, versaoDoItem, type Edicao } from './edicao';
import { calcularPontuacao, ehOpcoes, pontuacaoMaxima, todosOsItens } from './pontuacao';
import { buscarEscala, buscarEscalaNaVersao, escalaOriginal, escalas, usarEdicoes } from './registro';

const bps = escalaOriginal('bps')!;
const [a, b] = todosOsItens(bps);
const ed = (ordem: number, itemId: string, textos: Edicao['textos']): Edicao => ({ ordem, escalaId: 'bps', itemId, textos, motivo: 'teste', editadoPor: 'Ana', editadoEm: '2026-12-23T12:00:00Z' });
const p1 = ehOpcoes(a!) ? String(a!.opcoes[0]!.pontos) : '';
afterEach(() => usarEdicoes([]));

describe('edição dos textos das escalas', () => {
  it('muda só a redação: pontos, itens, faixas e escore ficam iguais em todas as escalas', () => {
    for (const e of escalas) {
      const edicoes = todosOsItens(e).map((i, n): Edicao => ({
        ordem: n + 1, escalaId: e.id, itemId: i.id, motivo: 'teste', editadoPor: 'Ana', editadoEm: '',
        textos: { enunciado: `Novo ${n}`, opcoes: ehOpcoes(i) ? Object.fromEntries(i.opcoes.map((o) => [String(o.pontos), { rotulo: `R${o.pontos}` }])) : undefined },
      }));
      const nova = escalaEditada(e, edicoes);
      const estrutura = (x: typeof e) => todosOsItens(x).map((i) => [i.id, i.opcional, ehOpcoes(i) ? i.opcoes.map((o) => o.pontos) : [i.minimo, i.maximo]]);
      expect(estrutura(nova), e.id).toEqual(estrutura(e));
      expect(nova.interpretacao).toEqual(e.interpretacao);
      expect(pontuacaoMaxima(nova)).toBe(pontuacaoMaxima(e));
      const respostas = Object.fromEntries(todosOsItens(e).map((i) => [i.id, ehOpcoes(i) ? i.opcoes[0]!.pontos : i.minimo]));
      expect(calcularPontuacao(nova, respostas), e.id).toEqual(calcularPontuacao(e, respostas));
    }
  });
  it('cada avaliação mostra o texto da época', () => {
    const edicoes = [ed(3, a!.id, { enunciado: 'Primeira' }), ed(7, a!.id, { enunciado: 'Segunda' })];
    usarEdicoes(edicoes);
    expect(buscarEscala('bps')!.versao).toBe(`${bps.versao}+t7`);
    const texto = (v: string) => todosOsItens(buscarEscalaNaVersao('bps', v)!)[0]!.enunciado;
    expect(texto(bps.versao)).toBe(a!.enunciado);
    expect(texto(`${bps.versao}+t3`)).toBe('Primeira');
    expect(texto(`${bps.versao}+t7`)).toBe('Segunda');
    expect(escalaNaVersao(bps, edicoes, '0.9.0+t3')).toBeUndefined();
  });
  it('voltar ao original limpa a marca, e a versão segue adiante', () => {
    const nova = escalaEditada(bps, [ed(1, a!.id, { enunciado: 'X' }), ed(2, a!.id, {})]);
    expect(todosOsItens(nova)[0]).toBe(a);
    expect(nova.versao).toBe(`${bps.versao}+t2`);
  });
  it('a conferência vale para a redação conferida, e editar um item não desfaz a dos outros', () => {
    const c = (itemId: string, escalaVersao: string) => ({ escalaId: 'bps', escalaVersao, itemId, situacao: 'confere' as const, fonte: 'ficha', observacao: null, conferidoPor: 'Ana', conferidoEm: '' });
    const nova = escalaEditada(bps, [ed(5, a!.id, { enunciado: 'X' })]);
    const m = montarConferencias([c(a!.id, bps.versao), c(b!.id, bps.versao)]);
    expect(m.conferenciaDe(nova, a!.id)).toBeUndefined();
    expect(m.conferenciaDe(nova, b!.id)).toBeDefined();
    expect(montarConferencias([c(a!.id, versaoDoItem(nova, a!.id))]).conferenciaDe(nova, a!.id)).toBeDefined();
  });
  it('guarda só o que difere do original', () => {
    const o = ehOpcoes(a!) ? Object.fromEntries(a!.opcoes.map((x) => [String(x.pontos), { rotulo: x.rotulo, descricao: x.descricao ?? '' }])) : {};
    const igual = { enunciado: a!.enunciado, instrucao: a!.instrucao ?? '', opcoes: o };
    expect(textosTrocados(a!, igual)).toEqual({});
    const t = textosTrocados(a!, { ...igual, opcoes: { ...o, [p1]: { ...o[p1]!, rotulo: ' Novo ' } } });
    expect(t).toEqual({ opcoes: { [p1]: { rotulo: 'Novo' } } });
    expect(mudancasDoItem(a!, todosOsItens(escalaEditada(bps, [ed(1, a!.id, t)]))[0]!)).toEqual([{ campo: `Opção ${p1}`, antes: o[p1]!.rotulo, depois: 'Novo' }]);
  });
  it('recusa edição que quebra a escala', () => {
    const v = (textos: Edicao['textos'], motivo = 'motivo bom', itemId = a!.id) => () => validarEdicao(bps, { escalaId: 'bps', itemId, textos, motivo });
    expect(v({ enunciado: ' ' })).toThrow('vazio');
    expect(v({ opcoes: { '99': { rotulo: 'x' } } })).toThrow('criar opção');
    expect(v({ enunciado: 'x' }, 'oi')).toThrow('motivo');
    expect(v({ enunciado: 'x' }, 'motivo bom', 'inexistente')).toThrow('não existe');
    const outra = ehOpcoes(a!) ? a!.opcoes[1]!.rotulo : '';
    expect(v({ opcoes: { [p1]: { rotulo: outra.toUpperCase() } } })).toThrow('mesmo texto');
    expect(v({ enunciado: 'ok' })).not.toThrow();
  });
  it('rascunho sobrevive a uma edição de texto', () => {
    const r = { versaoEscala: bps.versao, respostas: { [a!.id]: Number(p1) }, avaliadoEm: null, idAvaliacao: 'x', pacienteId: null, salvoEm: '' };
    const onde = { getItem: () => JSON.stringify(r), setItem: () => {}, removeItem: () => {} };
    expect(lerRascunho('c', escalaEditada(bps, [ed(1, a!.id, { enunciado: 'X' })]), onde)).not.toBeNull();
  });
  it('na demonstração, a edição fica no histórico com autor', async () => {
    const m = new Map<string, string>();
    const back = await criarSimulacao({ getItem: (c) => m.get(c) ?? null, setItem: (c, x) => void m.set(c, x), removeItem: (c) => void m.delete(c) });
    await back.editarItem({ escalaId: 'bps', itemId: a!.id, textos: { enunciado: 'X' }, motivo: 'correção' });
    await back.editarItem({ escalaId: 'bps', itemId: a!.id, textos: {}, motivo: 'volta ao original' });
    expect((await back.listarEdicoes()).map((e) => [e.ordem, e.motivo])).toEqual([[1, 'correção'], [2, 'volta ao original']]);
  });
});
