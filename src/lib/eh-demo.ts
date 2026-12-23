import type { BackendDemo } from './backend-demo';
import type { Backend } from './tipos-dados';

/** Fica fora de `backend-demo` para o site real não baixar a demonstração. */
export function ehBackendDemo(b: Backend | null): b is BackendDemo {
  return b?.modo === 'demonstracao' && 'importarExemplo' in b;
}
