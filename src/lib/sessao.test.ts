import type { SupabaseClient } from '@supabase/supabase-js';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { buscarEscala } from '../escalas/registro';
import { criarBackendSupabase, traduzirErro } from './backend-supabase';
import { buscarComPrazo, PRAZO_REDE_MS } from './conexao';
import { ehFalhaDeRede, ErroSemConexao } from './erros';
import { apagarRascunhosDeOutros, apagarTodosRascunhos, chaveRascunho, gravarRascunho, lerRascunho, type Rascunho } from './rascunho';
import { estadoAposFalha, proximoAcesso } from './sessao';

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe('sem conexão não é sem sessão', () => {
  const comSessao = (resposta: unknown) => criarBackendSupabase({ auth: { getSession: async () => resposta } } as unknown as SupabaseClient);

  it('token vencido e rede fora: o supabase-js devolve sessão nula com erro, e o app não trata como saída', async () => {
    const erro = Object.assign(new Error('Failed to fetch'), { name: 'AuthRetryableFetchError', status: 0 });
    await expect(comSessao({ data: { session: null }, error: erro }).estadoAtual()).rejects.toBeInstanceOf(ErroSemConexao);
  });

  it('sem sessão de verdade continua anônimo', async () => {
    await expect(comSessao({ data: { session: null }, error: null }).estadoAtual()).resolves.toEqual({ tipo: 'anonimo' });
  });

  it('uma falha mantém quem estava dentro; só a primeira leitura vira indisponível', () => {
    const ativo = { tipo: 'ativo', profissional: { id: 'u', nome: 'A', email: 'a', papel: 'fisioterapeuta' } } as const;
    expect(estadoAposFalha(ativo)).toBe(ativo);
    expect(estadoAposFalha({ tipo: 'carregando' })).toEqual({ tipo: 'indisponivel' });
    expect(estadoAposFalha({ tipo: 'anonimo' })).toEqual({ tipo: 'anonimo' });
  });

  it('sessão perdida cobre a tela sem fechar; sair, acesso desligado ou outra pessoa fecham', () => {
    const ativo = { tipo: 'ativo', profissional: { id: 'u', nome: 'A', email: 'a@h.test', papel: 'fisioterapeuta' } } as const;
    const dentro = { estado: ativo, tranca: null };
    const anonimo = { tipo: 'anonimo' } as const;
    const coberta = proximoAcesso(dentro, anonimo, false);
    expect(coberta).toEqual({ estado: ativo, tranca: 'senha' });
    expect(proximoAcesso(coberta, { tipo: 'segundo-fator', email: 'A@h.test' }, false)).toEqual({ estado: ativo, tranca: 'codigo' });
    expect(proximoAcesso(coberta, ativo, false)).toEqual(dentro);
    expect(proximoAcesso(dentro, anonimo, true)).toEqual({ estado: anonimo, tranca: null });
    expect(proximoAcesso({ estado: { tipo: 'carregando' }, tranca: null }, anonimo, false)).toEqual({ estado: anonimo, tranca: null });
    for (const fecha of [{ tipo: 'pendente', email: 'a@h.test' }, { tipo: 'segundo-fator', email: 'b@h.test' }] as const)
      expect(proximoAcesso(coberta, fecha, false)).toEqual({ estado: fecha, tranca: null });
  });

  it('distingue falha de rede de erro do banco', () => {
    expect(traduzirErro({ message: 'TypeError: Failed to fetch', code: '' })).toBeInstanceOf(ErroSemConexao);
    expect(traduzirErro({ message: 'TypeError: Load failed', code: '' })).toBeInstanceOf(ErroSemConexao);
    expect(ehFalhaDeRede({ message: 'canceling statement due to statement timeout', code: '57014' })).toBe(false);
    expect(traduzirErro({ code: '23505', message: 'duplicate key value violates unique constraint "pacientes_prontuario_unico"' }).message).toMatch(/prontuário/);
    expect(traduzirErro({ code: '23505', message: 'duplicate key value violates unique constraint "avaliacoes_pkey"' }).message).not.toMatch(/prontuário/);
  });

  it('pedido pendurado vira falha de rede depois do prazo', async () => {
    vi.useFakeTimers();
    vi.stubGlobal('fetch', (_: unknown, o: RequestInit) => new Promise((_ok, falha) => o.signal!.addEventListener('abort', () => falha(o.signal!.reason))));
    const pedido = buscarComPrazo('https://x.test').catch((e: unknown) => e);
    await vi.advanceTimersByTimeAsync(PRAZO_REDE_MS);
    expect(ehFalhaDeRede(await pedido)).toBe(true);
  });
});

describe('rascunho das respostas', () => {
  const rass = buscarEscala('rass')!;
  function guarda() {
    const m = new Map<string, string>();
    return {
      getItem: (k: string) => m.get(k) ?? null,
      setItem: (k: string, v: string) => void m.set(k, v),
      removeItem: (k: string) => void m.delete(k),
      key: (i: number) => [...m.keys()][i] ?? null,
      get length() {
        return m.size;
      },
    };
  }
  const rascunho: Rascunho = { versaoEscala: rass.versao, respostas: { nivel: -2 }, avaliadoEm: '2026-12-21T10:00', idAvaliacao: 'id', pacienteId: null, salvoEm: '2026-12-21T13:00:00Z' };

  it('volta igual para o mesmo profissional, paciente e escala, e só para eles', () => {
    const g = guarda();
    gravarRascunho(chaveRascunho('ana', 'p1', 'rass'), rascunho, g);
    expect(lerRascunho(chaveRascunho('ana', 'p1', 'rass'), rass, g)).toEqual(rascunho);
    expect(lerRascunho(chaveRascunho('ana', 'p2', 'rass'), rass, g)).toBeNull();
    expect(lerRascunho(chaveRascunho('bia', 'p1', 'rass'), rass, g)).toBeNull();
  });

  it('ignora rascunho de outra versão da escala, inválido ou corrompido', () => {
    const g = guarda();
    const k = chaveRascunho('ana', 'p1', 'rass');
    gravarRascunho(k, { ...rascunho, versaoEscala: '0' }, g);
    expect(lerRascunho(k, rass, g)).toBeNull();
    gravarRascunho(k, { ...rascunho, respostas: { nivel: 99 } }, g);
    expect(lerRascunho(k, rass, g)).toBeNull();
    g.setItem(k, '{quebrado');
    expect(lerRascunho(k, rass, g)).toBeNull();
  });

  it('some ao sair e quando outra pessoa entra', () => {
    const g = guarda();
    g.setItem('outra-coisa', '1');
    gravarRascunho(chaveRascunho('ana', 'p1', 'rass'), rascunho, g);
    gravarRascunho(chaveRascunho('bia', 'p1', 'rass'), rascunho, g);
    apagarRascunhosDeOutros('bia', g);
    expect(lerRascunho(chaveRascunho('ana', 'p1', 'rass'), rass, g)).toBeNull();
    expect(lerRascunho(chaveRascunho('bia', 'p1', 'rass'), rass, g)).not.toBeNull();
    apagarTodosRascunhos(g);
    expect(g.length).toBe(1);
  });
});
