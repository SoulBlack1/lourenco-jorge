import { afterEach, describe, expect, it, vi } from 'vitest';
import { createClient } from '@supabase/supabase-js';
import { criarBackendSupabase } from './backend-supabase';
import { buscarComPrazo, CONEXAO_PADRAO, escolherConexao } from './conexao';
import { ErroSemConexao } from './erros';
import { criarFila, novaChave, type Cofre } from './fila-fichas';
import type { NovaFicha } from './tipos-dados';

describe('conexão com o banco', () => {
  it('usa as variáveis quando as duas estão preenchidas', () => {
    expect(escolherConexao(' https://x.supabase.co ', 'k', true)).toEqual({ url: 'https://x.supabase.co', chave: 'k' });
  });
  it('em produção, variável vazia ou ausente não ativa a demonstração', () => {
    expect(escolherConexao('', '', true)).toEqual(CONEXAO_PADRAO);
    expect(escolherConexao(undefined, undefined, true)).toEqual(CONEXAO_PADRAO);
    expect(escolherConexao('https://x.supabase.co', ' ', true)).toEqual(CONEXAO_PADRAO);
  });
  it('em desenvolvimento, sem variáveis, fica em demonstração', () => {
    expect(escolherConexao('', undefined, false)).toBeNull();
  });
});

describe('servidor fora do ar não é recusa do banco', () => {
  afterEach(() => vi.unstubAllGlobals());
  const ficha: NovaFicha = { id: 'f1', pacienteId: 'p1', internacaoId: 'i1', anteriorId: null, dia: '2026-12-22', turno: '24h', dados: { valores: {}, exames: [], escalas: {} } };
  /** O cliente de verdade, com o `fetch` do navegador trocado. `token` nulo: a renovação falhou. */
  function montar(status: number, corpo: string, token: string | null = 'token') {
    const fetch = vi.fn(async () => new Response(corpo, { status }));
    vi.stubGlobal('fetch', fetch);
    const cliente = createClient('https://x.test', 'chave', { accessToken: async () => token, global: { fetch: buscarComPrazo } });
    return { fetch, backend: criarBackendSupabase(cliente) };
  }
  const erroDe = (p: Promise<unknown>) => p.then(() => null, (e: unknown) => e as Error);

  it.each([
    [502, '<html><title>502 Bad Gateway</title></html>'],
    [504, 'upstream request timeout'],
    [503, '{"code":"PGRST002","message":"Could not query the database for the schema cache. Retrying."}'],
    [522, ''],
  ])('%i vira aviso em português', async (status, corpo) => {
    const e = await erroDe(montar(status, corpo).backend.salvarFicha(ficha));
    expect(e).toBeInstanceOf(ErroSemConexao);
    expect(e?.message).toMatch(/fora do ar/);
  });

  it('a ficha guardada continua esperando, sem gastar tentativa', async () => {
    const { backend } = montar(502, '<html></html>');
    const m = new Map<string, Parameters<Cofre['por']>[0]>();
    const chave = novaChave();
    const fila = criarFila({ chave: () => chave, todos: async () => [...m.values()], por: async (r) => void m.set(r.id, r), tirar: async (id) => void m.delete(id) });
    await fila.guardar('ana', ficha, 'Leito 1');
    for (let i = 0; i < 5; i++) await fila.enviar(backend, 'ana');
    expect((await fila.listar('ana'))[0]).toMatchObject({ situacao: 'aguardando', tentativas: 0 });
  });

  it('sem sessão, o pedido nem sai, e a pessoa não lê que está sem permissão', async () => {
    const { fetch, backend } = montar(401, '{"code":"42501","message":"permission denied"}', null);
    const e = await erroDe(backend.salvarFicha(ficha));
    expect(e).toBeInstanceOf(ErroSemConexao);
    expect(e?.message).toMatch(/confirmar o seu acesso/);
    expect(fetch).not.toHaveBeenCalled();
  });

  it('token vencido e banco lento também são passageiros', async () => {
    expect(await erroDe(montar(401, '{"code":"PGRST303","message":"JWT expired"}').backend.salvarFicha(ficha))).toBeInstanceOf(ErroSemConexao);
    expect(await erroDe(montar(500, '{"code":"57014","message":"canceling statement due to statement timeout"}').backend.salvarFicha(ficha))).toBeInstanceOf(ErroSemConexao);
  });

  it('falta de permissão de verdade continua aparecendo', async () => {
    const e = await erroDe(montar(403, '{"code":"42501","message":"permission denied"}').backend.salvarFicha(ficha));
    expect(e).not.toBeInstanceOf(ErroSemConexao);
    expect(e?.message).toMatch(/não tem permissão/);
  });
});
