import { createClient } from '@supabase/supabase-js';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { PaginaRedefinirSenha } from '../paginas/PaginaEntrar';
import { criarBackendSupabase } from './backend-supabase';
import { ErroSemConexao } from './erros';
import { erroDeSenha, problemaDaSenha, type ConferirSenha } from './senha';
import { ProvedorSessao } from './sessao';
import type { Backend, EstadoAcesso } from './tipos-dados';

const b64 = (o: unknown) => btoa(JSON.stringify(o)).replaceAll('=', '');

/** supabase-js de verdade, com sessão guardada e rede de mentira. */
function montar(responder: (metodo: string, url: string) => Response, { vencido = false, conferir }: { vencido?: boolean; conferir?: ConferirSenha } = {}) {
  const exp = Math.floor(Date.now() / 1000) + (vencido ? -60 : 3600);
  const sessao = {
    access_token: `${b64({ alg: 'HS256', typ: 'JWT' })}.${b64({ sub: 'u', exp, aal: 'aal1' })}.x`,
    refresh_token: 'r', expires_in: 3600, expires_at: exp, token_type: 'bearer', user: { id: 'u', email: 'ana@x.test', aud: 'authenticated' },
  };
  const guarda = new Map([['s', JSON.stringify(sessao)]]);
  const pedidos: string[] = [];
  const cliente = createClient('http://banco.test', 'chave', {
    auth: { storageKey: 's', autoRefreshToken: false, storage: { getItem: (k) => guarda.get(k) ?? null, setItem: (k, v) => void guarda.set(k, v), removeItem: (k) => void guarda.delete(k) } },
    global: {
      fetch: async (url, o) => {
        pedidos.push(`${o?.method} ${String(url).replace('http://banco.test', '')}`);
        return responder(o?.method ?? '', String(url));
      },
    },
  });
  return { backend: criarBackendSupabase(cliente, conferir), dentro: () => guarda.has('s'), pedidos };
}
const semRede = () => {
  throw new TypeError('Failed to fetch');
};
const ok = () => new Response(null, { status: 204 });
const recusa = (status: number, code: string) => () => new Response(JSON.stringify({ error_code: code, msg: code }), { status, headers: { 'Content-Type': 'application/json' } });

afterEach(() => void vi.useRealTimers());

describe('sair', () => {
  it('sem rede, a sessão sai do aparelho', async () => {
    const a = montar(semRede);
    await a.backend.sair();
    expect(a.dentro()).toBe(false);
  });
  it('sem rede e com o token vencido, também', async () => {
    // A biblioteca insiste em renovar o token antes de desistir.
    vi.useFakeTimers();
    const a = montar(semRede, { vencido: true });
    const saida = a.backend.sair();
    await vi.advanceTimersByTimeAsync(60_000);
    await saida;
    expect(a.dentro()).toBe(false);
  });
  it('erro do servidor ao avisar não segura a pessoa dentro', async () => {
    const a = montar(recusa(500, 'unexpected_failure'));
    await a.backend.sair();
    expect(a.dentro()).toBe(false);
  });
  it('não derruba os outros aparelhos', async () => {
    const a = montar(ok);
    await a.backend.sair();
    expect(a.pedidos).toEqual(['POST /auth/v1/logout?scope=local']);
  });
  it('sair dos outros mantém este, e a falha aparece', async () => {
    const a = montar(ok);
    await a.backend.sairDosOutros!();
    expect(a.pedidos).toEqual(['POST /auth/v1/logout?scope=others']);
    expect(a.dentro()).toBe(true);
    await expect(montar(semRede).backend.sairDosOutros!()).rejects.toBeInstanceOf(ErroSemConexao);
  });
});

describe('trocar senha', () => {
  it('confere a atual, com o e-mail de quem está dentro, antes de gravar a nova', async () => {
    const conferidas: string[][] = [];
    const usuario = () => new Response(JSON.stringify({ id: 'u', email: 'ana@x.test' }), { headers: { 'Content-Type': 'application/json' } });
    const a = montar(usuario, { conferir: async (...c) => void conferidas.push(c) });
    await a.backend.trocarSenha!('antiga-1', 'nova-senha-1');
    expect(conferidas).toEqual([['ana@x.test', 'antiga-1']]);
    expect(a.pedidos).toEqual(['PUT /auth/v1/user']);
  });
  it('com a atual errada, nada é gravado', async () => {
    const a = montar(ok, { conferir: async () => Promise.reject(new Error('A senha atual não confere.')) });
    await expect(a.backend.trocarSenha!('x', 'nova-senha-1')).rejects.toThrow('não confere');
    expect(a.pedidos).toEqual([]);
  });
  it('motivos do servidor em português', async () => {
    await expect(montar(recusa(401, 'insufficient_aal')).backend.definirNovaSenha!('nova-senha-1')).rejects.toThrow('autenticador');
    expect(erroDeSenha({ code: 'same_password', message: '' })!.message).toMatch(/igual/);
    expect(erroDeSenha({ code: 'outro', message: 'x' })).toBeNull();
    expect(problemaDaSenha('curta', 'curta')).toMatch(/8/);
    expect(problemaDaSenha('12345678', '12345679')).toMatch(/iguais/);
    expect(problemaDaSenha('12345678', '12345678')).toBeNull();
  });
});

describe('nova senha pelo link do e-mail', () => {
  const tela = (estadoInicial: EstadoAcesso) =>
    renderToStaticMarkup(createElement(MemoryRouter, null, createElement(ProvedorSessao, { backend: {} as Backend, estadoInicial, children: createElement(PaginaRedefinirSenha) })));
  it('quem tem autenticador digita o código antes', () => {
    const html = tela({ tipo: 'segundo-fator', email: 'ana@x.test' });
    expect(html).toContain('one-time-code');
    expect(html).not.toContain('new-password');
  });
  it('sem autenticador, ou já confirmado, vai direto à senha', () => {
    expect(tela({ tipo: 'ativo', duasEtapas: true, profissional: { id: 'u', nome: 'Ana', email: 'ana@x.test', papel: 'coordenador' } })).toContain('new-password');
  });
});
