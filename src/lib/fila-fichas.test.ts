import { describe, expect, it } from 'vitest';
import { ErroFichaMudou, ErroSemConexao } from './erros';
import { criarFila, novaChave, VALIDADE_MS, type Cofre, type RegistroCifrado } from './fila-fichas';
import type { NovaFicha } from './tipos-dados';

const ficha = (id: string, internacaoId = 'i1', evolucao = 'texto livre do plantão'): NovaFicha => ({
  id, pacienteId: 'p1', internacaoId, anteriorId: null, dia: '2026-12-22', turno: '24h', dados: { valores: { evolucao }, exames: [], escalas: {} },
});
function montar() {
  const m = new Map<string, RegistroCifrado>();
  const chave = novaChave();
  let t = Date.parse('2026-12-22T12:00:00Z');
  const cofre: Cofre = { chave: () => chave, todos: async () => [...m.values()], por: async (r) => void m.set(r.id, r), tirar: async (id) => void m.delete(id) };
  return { m, fila: criarFila(cofre, () => ++t), passar: (ms: number) => (t += ms) };
}
/** Banco de mentira: grava ou lança o erro da vez. */
function banco(...erros: (Error | null)[]) {
  const gravadas: string[] = [];
  return { gravadas, salvarFicha: async (f: NovaFicha) => { const e = erros.shift(); if (e) throw e; if (!gravadas.includes(f.id)) gravadas.push(f.id); } };
}

describe('fila de fichas sem internet', () => {
  it('o conteúdo fica cifrado, e só quem guardou lê', async () => {
    const { m, fila } = montar();
    await fila.guardar('ana', ficha('f1'), 'Leito 3');
    const r = [...m.values()][0]!;
    expect(new TextDecoder().decode(r.cifra)).not.toContain('texto livre');
    expect(JSON.stringify(r)).not.toMatch(/texto livre|Leito 3/);
    expect((await (await novaChave()).extractable)).toBe(false);
    expect((await fila.listar('ana'))[0]).toMatchObject({ rotulo: 'Leito 3', situacao: 'aguardando', ficha: { dados: { valores: { evolucao: 'texto livre do plantão' } } } });
    expect(await fila.listar('bia')).toEqual([]);
  });
  it('envia em ordem e apaga do aparelho', async () => {
    const { m, fila } = montar();
    await fila.guardar('ana', ficha('f1'), 'a');
    await fila.guardar('ana', ficha('f2', 'i2'), 'b');
    await fila.guardar('bia', ficha('f3', 'i3'), 'c');
    const b = banco();
    expect(await fila.enviar(b, 'ana')).toEqual(['f1', 'f2']);
    expect(b.gravadas).toEqual(['f1', 'f2']);
    expect([...m.keys()]).toEqual(['f3']);
  });
  it('sem rede, para e mantém tudo; a resposta perdida não duplica, porque o id é o mesmo', async () => {
    const { fila } = montar();
    await fila.guardar('ana', ficha('f1'), 'a');
    await fila.guardar('ana', ficha('f2', 'i2'), 'b');
    const b = banco(new ErroSemConexao());
    b.gravadas.push('f1');
    expect(await fila.enviar(b, 'ana')).toEqual([]);
    expect(await fila.listar('ana')).toHaveLength(2);
    expect(await fila.enviar(b, 'ana')).toEqual(['f1', 'f2']);
    expect(b.gravadas).toEqual(['f1', 'f2']);
  });
  it('conflito espera a pessoa e nunca é enviado de novo sozinho, nem insistindo', async () => {
    const { fila } = montar();
    await fila.guardar('ana', ficha('f1'), 'a');
    await fila.guardar('ana', ficha('f2', 'i2'), 'b');
    const b = banco(new ErroFichaMudou());
    expect(await fila.enviar(b, 'ana')).toEqual(['f2']);
    expect((await fila.listar('ana')).map((x) => x.situacao)).toEqual(['conflito']);
    expect(await fila.enviar(b, 'ana', true)).toEqual([]);
    expect(b.gravadas).toEqual(['f2']);
  });
  it('recusa passageira tenta de novo; na terceira, para e mostra o motivo', async () => {
    const { fila } = montar();
    await fila.guardar('ana', ficha('f1'), 'a');
    const erro = () => new Error('fora da internação');
    const b = banco(erro(), erro(), erro());
    for (let i = 0; i < 5; i++) await fila.enviar(b, 'ana');
    expect((await fila.listar('ana'))[0]).toMatchObject({ situacao: 'recusada', motivo: 'fora da internação', tentativas: 3 });
    expect(b.gravadas).toEqual([]);
    expect(await fila.enviar(b, 'ana', true)).toEqual(['f1']);
  });
  it('guardar de novo a mesma internação troca a anterior; chamadas juntas viram uma', async () => {
    const { fila } = montar();
    await fila.guardar('ana', ficha('f1'), 'a');
    await fila.guardar('ana', ficha('f2', 'i1', 'versão nova'), 'a');
    expect((await fila.listar('ana')).map((x) => x.id)).toEqual(['f2']);
    const b = banco();
    await Promise.all([fila.enviar(b, 'ana'), fila.enviar(b, 'ana')]);
    expect(b.gravadas).toEqual(['f2']);
  });
  it('vence em 48 horas, de qualquer pessoa, e sai ao apagar', async () => {
    const { m, fila, passar } = montar();
    await fila.guardar('ana', ficha('f1'), 'a');
    passar(VALIDADE_MS);
    await fila.guardar('bia', ficha('f2', 'i2'), 'b');
    await fila.listar('bia');
    expect([...m.keys()]).toEqual(['f2']);
    await fila.apagarDe('bia');
    expect(m.size).toBe(0);
  });
});
