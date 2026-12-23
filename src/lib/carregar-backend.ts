import type { ArmazenamentoSimples } from './backend-demo';
import { criarBackendSupabase } from './backend-supabase';
import { simulacao } from './simulacao';
import { supabase } from './supabase';
import type { Backend } from './tipos-dados';

/** Guarda na aba (some ao fechar). Sem permissão do navegador, guarda na memória da página. */
function armazenamentoDaAba(): ArmazenamentoSimples {
  try {
    window.sessionStorage.setItem('lourenco-jorge:teste', '1');
    window.sessionStorage.removeItem('lourenco-jorge:teste');
    return window.sessionStorage;
  } catch {
    const memoria = new Map<string, string>();
    return { getItem: (c) => memoria.get(c) ?? null, setItem: (c, v) => void memoria.set(c, v), removeItem: (c) => void memoria.delete(c) };
  }
}

/** Pacientes inventados, já com a pessoa de demonstração dentro. */
export async function criarSimulacao(armazenamento: ArmazenamentoSimples): Promise<Backend> {
  const [{ criarBackendDemo }, { gerarPacientesTeste }, { gerarDadosExemplo, gerarSaidasExemplo }] = await Promise.all([import('./backend-demo'), import('./pacientes-teste'), import('./dados-exemplo')]);
  const backend = criarBackendDemo({ armazenamento });
  if ((await backend.estadoAtual()).tipo !== 'ativo') {
    await backend.entrar('', '');
    backend.importarExemplo(gerarPacientesTeste());
    // Os dois conjuntos usam os mesmos leitos: estes vão para depois dos 15 primeiros.
    const exemplo = gerarDadosExemplo();
    exemplo.internacoes.forEach((i, n) => (i.leito = `UTI ${16 + n}`));
    backend.importarExemplo(exemplo);
    backend.importarExemplo(gerarSaidasExemplo());
  }
  return backend;
}

/** Banco real no site; pacientes inventados em `/demonstracao`; demonstração local quando não há Supabase configurado. */
export async function carregarBackend(): Promise<Backend> {
  if (simulacao) return criarSimulacao(armazenamentoDaAba());
  if (supabase) return criarBackendSupabase(supabase);
  const { criarBackendDemo } = await import('./backend-demo');
  return criarBackendDemo({ armazenamento: window.localStorage });
}
