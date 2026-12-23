import { createClient } from '@supabase/supabase-js';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { criarBackendSupabase } from './backend-supabase';
import { ErroSemConexao } from './erros';

/* Quem pode entrar, com o cliente de verdade do Supabase e só a rede de mentira. */

const ID = '00000000-0000-4000-8000-000000000001';
const b64 = (o: unknown) => btoa(JSON.stringify(o)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const vence = Math.floor(Date.now() / 1000) + 3600;
const token = (aal = 'aal1') => `${b64({ alg: 'HS256', typ: 'JWT' })}.${b64({ sub: ID, exp: vence, aal, amr: [], session_id: ID })}.${b64('x')}`;
const FATOR = { id: 'f1', factor_type: 'totp', status: 'verified', created_at: '2026-01-01T00:00:00Z', updated_at: '2026-01-01T00:00:00Z' };
const usuario = (factors: unknown[] = []) => ({ id: ID, email: 'ana@exemplo.br', aud: 'authenticated', factors, app_metadata: {}, user_metadata: {}, created_at: '2026-01-01T00:00:00Z' });
const PERFIL = { id: ID, nome: 'Ana', email: 'ana@exemplo.br', papel: 'fisioterapeuta', ativo: true };
const json = (corpo: unknown, status = 200) => () => new Response(JSON.stringify(corpo), { status, headers: { 'content-type': 'application/json' } });
const semRede = () => {
  throw new TypeError('Failed to fetch');
};
const encerrada = json({ code: 'session_not_found', error_code: 'session_not_found', msg: 'Session from session_id claim in JWT does not exist' }, 403);

type Resposta = () => Response;

function montar({ perfil = json([PERFIL]), servidor = json(usuario()), aal = 'aal1', comSessao = true, pelaUrl = false }: { perfil?: Resposta; servidor?: Resposta; aal?: string; comSessao?: boolean; pelaUrl?: boolean } = {}) {
  const pedidos: { caminho: string; autorizacao: string | null }[] = [];
  const guardado = new Map<string, string>();
  if (comSessao) {
    guardado.set('teste', JSON.stringify({ access_token: token(aal), refresh_token: 'r', token_type: 'bearer', expires_in: 3600, expires_at: vence, user: usuario() }));
  }
  const cliente = createClient('http://banco.test', 'chave', {
    auth: {
      storageKey: 'teste',
      autoRefreshToken: false,
      detectSessionInUrl: pelaUrl,
      storage: { getItem: (k) => guardado.get(k) ?? null, setItem: (k, v) => void guardado.set(k, v), removeItem: (k) => void guardado.delete(k) },
    },
    global: {
      fetch: async (entrada, opcoes) => {
        const caminho = new URL(String(entrada)).pathname;
        pedidos.push({ caminho, autorizacao: new Headers(opcoes?.headers).get('authorization') });
        return caminho.startsWith('/auth/') ? servidor() : perfil();
      },
    },
  });
  return { backend: criarBackendSupabase(cliente), cliente, pedidos };
}

const PERFIL_URL = '/rest/v1/profissionais';
const SERVIDOR_URL = '/auth/v1/user';

afterEach(() => vi.unstubAllGlobals());

describe('acesso ao abrir o app', () => {
  it('liberado: pergunta o perfil e o nível de acesso uma vez cada, o nível com o token', async () => {
    const { backend, pedidos } = montar();
    expect(await backend.estadoAtual()).toMatchObject({ tipo: 'ativo', duasEtapas: false, profissional: { id: ID, papel: 'fisioterapeuta' } });
    expect(pedidos.map((p) => p.caminho).sort()).toEqual([SERVIDOR_URL, PERFIL_URL]);
    expect(pedidos.find((p) => p.caminho === SERVIDOR_URL)!.autorizacao).toBe(`Bearer ${token()}`);
  });

  it('as duas perguntas saem juntas', async () => {
    let soltar = () => {};
    const espera = new Promise<void>((ok) => (soltar = ok));
    const { backend, pedidos, cliente } = montar();
    const nivel = cliente.auth.mfa.getAuthenticatorAssuranceLevel.bind(cliente.auth.mfa);
    vi.spyOn(cliente.auth.mfa, 'getAuthenticatorAssuranceLevel').mockImplementation(async (t) => (await espera, nivel(t)));
    const estado = backend.estadoAtual();
    await vi.waitFor(() => expect(pedidos.map((p) => p.caminho)).toEqual([PERFIL_URL]));
    expect(cliente.auth.mfa.getAuthenticatorAssuranceLevel).toHaveBeenCalledTimes(1);
    soltar();
    expect((await estado).tipo).toBe('ativo');
  });

  it('sem sessão guardada: tela de entrada, sem perguntar nada', async () => {
    const { backend, pedidos } = montar({ comSessao: false });
    expect(await backend.estadoAtual()).toEqual({ tipo: 'anonimo' });
    expect(pedidos).toEqual([]);
  });

  it('cadastro não liberado ou desligado: pendente', async () => {
    expect((await montar({ perfil: json([]) }).backend.estadoAtual()).tipo).toBe('pendente');
    expect((await montar({ perfil: json([{ ...PERFIL, ativo: false }]) }).backend.estadoAtual()).tipo).toBe('pendente');
  });

  it('autenticador ativado em outro aparelho: pede o código, embora a sessão guardada não saiba', async () => {
    expect((await montar({ servidor: json(usuario([FATOR])) }).backend.estadoAtual()).tipo).toBe('segundo-fator');
    expect(await montar({ servidor: json(usuario([FATOR])), aal: 'aal2' }).backend.estadoAtual()).toMatchObject({ tipo: 'ativo', duasEtapas: true });
  });

  it.each([
    ['perfil vazio', json([])],
    ['perfil sem permissão', json({ code: '42501', message: 'permission denied' }, 403)],
    ['perfil liberado', json([PERFIL])],
    ['perfil sem rede', semRede],
  ])('sessão encerrada no servidor manda para a entrada: %s', async (_nome, perfil) => {
    expect(await montar({ servidor: encerrada, perfil }).backend.estadoAtual()).toEqual({ tipo: 'anonimo' });
    // A biblioteca tenta de novo a leitura que falhou, por alguns segundos.
  }, 20_000);

  it('sem rede em qualquer uma das perguntas é falta de conexão, e não saída', async () => {
    await expect(montar({ perfil: semRede }).backend.estadoAtual()).rejects.toBeInstanceOf(ErroSemConexao);
    await expect(montar({ servidor: semRede }).backend.estadoAtual()).rejects.toBeInstanceOf(ErroSemConexao);
  }, 20_000);
});

describe('avisos de mudança na sessão', () => {
  it('a leitura da sessão guardada não repete a conferência; os outros avisos, sim', async () => {
    const { backend, cliente } = montar();
    // Como no app: o cliente é criado antes, e já leu a sessão quando a tela começa a observar.
    await cliente.auth.getSession();
    const aoMudar = vi.fn();
    const avisos: string[] = [];
    cliente.auth.onAuthStateChange((e) => void avisos.push(e));
    const parar = backend.observar(aoMudar);
    await vi.waitFor(() => expect(avisos).toContain('INITIAL_SESSION'));
    await new Promise((ok) => setTimeout(ok, 20));
    expect(aoMudar).not.toHaveBeenCalled();
    await cliente.auth.signOut({ scope: 'local' });
    await vi.waitFor(() => expect(aoMudar).toHaveBeenCalled());
    parar();
  });

  it('link de redefinir senha: a primeira conferência já encontra a sessão do link', async () => {
    const endereco = new URL(`http://app.test/redefinir-senha#access_token=${token()}&refresh_token=r&expires_in=3600&expires_at=${vence}&token_type=bearer&type=recovery`);
    vi.stubGlobal('window', { location: endereco, history: { state: null, replaceState: () => {} }, addEventListener: () => {}, removeEventListener: () => {} });
    vi.stubGlobal('document', { visibilityState: 'visible', addEventListener: () => {} });
    const { backend } = montar({ comSessao: false, pelaUrl: true });
    const aoMudar = vi.fn();
    const parar = backend.observar(aoMudar);
    expect(await backend.estadoAtual()).toMatchObject({ tipo: 'ativo', profissional: { id: ID } });
    await vi.waitFor(() => expect(aoMudar).toHaveBeenCalled());
    parar();
  });
});
