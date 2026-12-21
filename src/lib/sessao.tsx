import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { criarBackendDemo } from './backend-demo';
import { criarBackendSupabase } from './backend-supabase';
import { mensagemDe } from './erros';
import { apagarRascunhosDeOutros, apagarTodosRascunhos } from './rascunho';
import { supabase } from './supabase';
import type { Backend, EstadoAcesso } from './tipos-dados';

/*
 * Sessão do profissional: qual back-end está em uso e quem entrou.
 * Com as variáveis do Supabase, usa o Supabase; sem elas, o modo de demonstração local.
 */

export interface ValorSessao {
  backend: Backend | null;
  /**
   * `carregando` enquanto a sessão salva é lida; `indisponivel` quando a primeira leitura falhou
   * (ex.: sem rede) e ainda não se sabe se há sessão.
   */
  estado: EstadoAcesso | { tipo: 'carregando' } | { tipo: 'indisponivel' };
  /** Última verificação que falhou. Com `ativo`, a tela continua aberta e o app avisa. */
  erro: string | null;
  recarregar(): void;
  /** Sair por vontade própria. Falha (ex.: sem rede) é lançada, e a pessoa continua dentro. */
  sair(): Promise<void>;
  /** Verdadeiro depois de `sair()`: quem entrar em seguida não volta para a página da pessoa anterior. */
  saiu(): boolean;
}

const SESSAO_VAZIA: ValorSessao = {
  backend: null,
  estado: { tipo: 'anonimo' },
  erro: null,
  recarregar: () => {},
  sair: async () => {},
  saiu: () => false,
};

const ContextoSessao = createContext<ValorSessao>(SESSAO_VAZIA);

/** Back-end padrão do app no navegador. */
export function backendPadrao(): Backend {
  if (supabase) return criarBackendSupabase(supabase);
  return criarBackendDemo({ armazenamento: window.localStorage });
}

/**
 * Estado depois de uma verificação que falhou. Falha não é saída: quem estava dentro continua dentro,
 * com a tela e o formulário como estavam.
 */
export function estadoAposFalha(atual: ValorSessao['estado']): ValorSessao['estado'] {
  return atual.tipo === 'carregando' ? { tipo: 'indisponivel' } : atual;
}

export function ProvedorSessao({ backend, estadoInicial, children }: { backend: Backend; estadoInicial?: EstadoAcesso; children: ReactNode }) {
  const [estado, setEstado] = useState<ValorSessao['estado']>(estadoInicial ?? { tipo: 'carregando' });
  const [erro, setErro] = useState<string | null>(null);
  /** Só vale a resposta da verificação mais recente (elas podem chegar fora de ordem). */
  const pedido = useRef(0);
  const saiuPorVontade = useRef(false);

  const recarregar = useCallback(() => {
    const meu = ++pedido.current;
    backend
      .estadoAtual()
      .then((e) => {
        if (meu !== pedido.current) return;
        if (e.tipo === 'ativo') apagarRascunhosDeOutros(e.profissional.id);
        if (e.tipo !== 'anonimo') saiuPorVontade.current = false;
        setEstado(e);
        setErro(null);
      })
      .catch((e: unknown) => {
        if (meu !== pedido.current) return;
        setEstado(estadoAposFalha);
        setErro(mensagemDe(e, 'Não foi possível verificar a sessão.'));
      });
  }, [backend]);

  useEffect(() => {
    recarregar();
    window.addEventListener('online', recarregar);
    const cancelar = backend.observar(recarregar);
    return () => {
      window.removeEventListener('online', recarregar);
      cancelar();
    };
  }, [backend, recarregar]);

  const sair = useCallback(async () => {
    saiuPorVontade.current = true;
    try {
      await backend.sair();
    } catch (e) {
      saiuPorVontade.current = false;
      throw e;
    }
    pedido.current++; // Uma verificação ainda em curso não pode trazer a sessão de volta.
    apagarTodosRascunhos();
    setErro(null);
    setEstado({ tipo: 'anonimo' });
  }, [backend]);

  const valor = useMemo(
    () => ({ backend, estado, erro, recarregar, sair, saiu: () => saiuPorVontade.current }),
    [backend, estado, erro, recarregar, sair],
  );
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

/**
 * Carrega dados assíncronos do back-end, com estado de carregamento e erro.
 * Os dados valem só para as dependências com que foram pedidos: ao trocar de paciente,
 * os do anterior somem na hora, mesmo que o novo não carregue.
 */
export function useCarregar<T>(carregar: ((b: Backend) => Promise<T>) | null, dependencias: (string | number | undefined)[]) {
  const backend = useBackendAtivo();
  const chave = JSON.stringify(dependencias);
  const [guardado, setGuardado] = useState<{ chave: string; dados: T } | null>(null);
  const [falha, setFalha] = useState<{ chave: string; erro: string } | null>(null);
  const [versao, setVersao] = useState(0);
  const atualizar = useCallback(() => setVersao((v) => v + 1), []);

  useEffect(() => {
    if (!backend || !carregar) return;
    let vivo = true;
    carregar(backend)
      .then((dados) => {
        if (!vivo) return;
        setGuardado({ chave, dados });
        setFalha(null);
      })
      .catch((e: unknown) => vivo && setFalha({ chave, erro: mensagemDe(e, 'Não foi possível carregar.') }));
    return () => {
      vivo = false;
    };
  }, [backend, versao, chave]);

  const erro = falha?.chave === chave ? falha.erro : null;
  const carregou = guardado?.chave === chave;

  // A rede voltou: tenta de novo o que tinha falhado.
  useEffect(() => {
    if (!erro) return;
    window.addEventListener('online', atualizar);
    return () => window.removeEventListener('online', atualizar);
  }, [erro, atualizar]);

  return { dados: carregou ? guardado.dados : null, erro, carregando: !carregou && erro === null, atualizar };
}

/** O valor, depois que ele para de mudar por `ms` (para não consultar o banco a cada tecla). */
export function useEspera<T>(valor: T, ms: number): T {
  const [parado, setParado] = useState(valor);
  useEffect(() => {
    const t = setTimeout(() => setParado(valor), ms);
    return () => clearTimeout(t);
  }, [valor, ms]);
  return parado;
}
