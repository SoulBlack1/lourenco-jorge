import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { criarBackendDemo } from './backend-demo';
import { criarBackendSupabase } from './backend-supabase';
import { supabase } from './supabase';
import type { Backend, EstadoAcesso } from './tipos-dados';

/*
 * Sessão do profissional: qual back-end está em uso e quem entrou.
 * Com as variáveis do Supabase, usa o Supabase; sem elas, o modo de demonstração local.
 */

export interface ValorSessao {
  backend: Backend | null;
  /** `carregando` enquanto a sessão salva é lida. */
  estado: EstadoAcesso | { tipo: 'carregando' };
  erro: string | null;
  recarregar(): void;
}

const SESSAO_VAZIA: ValorSessao = {
  backend: null,
  estado: { tipo: 'anonimo' },
  erro: null,
  recarregar: () => {},
};

const ContextoSessao = createContext<ValorSessao>(SESSAO_VAZIA);

/** Back-end padrão do app no navegador. */
export function backendPadrao(): Backend {
  if (supabase) return criarBackendSupabase(supabase);
  return criarBackendDemo({ armazenamento: window.localStorage });
}

export function ProvedorSessao({ backend, estadoInicial, children }: { backend: Backend; estadoInicial?: EstadoAcesso; children: ReactNode }) {
  const [estado, setEstado] = useState<ValorSessao['estado']>(estadoInicial ?? { tipo: 'carregando' });
  const [erro, setErro] = useState<string | null>(null);

  const recarregar = useCallback(() => {
    backend
      .estadoAtual()
      .then((e) => {
        setEstado(e);
        setErro(null);
      })
      .catch((e: unknown) => {
        setEstado({ tipo: 'anonimo' });
        setErro(e instanceof Error ? e.message : 'Não foi possível ler a sessão.');
      });
  }, [backend]);

  useEffect(() => {
    recarregar();
    return backend.observar(recarregar);
  }, [backend, recarregar]);

  const valor = useMemo(() => ({ backend, estado, erro, recarregar }), [backend, estado, erro, recarregar]);
  return <ContextoSessao.Provider value={valor}>{children}</ContextoSessao.Provider>;
}

export function useSessao(): ValorSessao {
  return useContext(ContextoSessao);
}

/** Back-end, só quando o profissional está liberado para ler e gravar. */
export function useBackendAtivo(): Backend | null {
  const { backend, estado } = useSessao();
  return estado.tipo === 'ativo' ? backend : null;
}

/** Carrega dados assíncronos do back-end, com estado de carregamento e erro. */
export function useCarregar<T>(carregar: ((b: Backend) => Promise<T>) | null, dependencias: unknown[]) {
  const backend = useBackendAtivo();
  const [dados, setDados] = useState<T | null>(null);
  const [erro, setErro] = useState<string | null>(null);
  const [versao, setVersao] = useState(0);

  useEffect(() => {
    if (!backend || !carregar) return;
    let vivo = true;
    setErro(null);
    carregar(backend)
      .then((d) => vivo && setDados(d))
      .catch((e: unknown) => vivo && setErro(e instanceof Error ? e.message : 'Não foi possível carregar.'));
    return () => {
      vivo = false;
    };
  }, [backend, versao, ...dependencias]);

  return { dados, erro, carregando: dados === null && erro === null, atualizar: () => setVersao((v) => v + 1) };
}
