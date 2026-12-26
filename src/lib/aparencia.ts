import { useSyncExternalStore } from 'react';

/*
 * Tema claro, escuro ou automático (o do aparelho). A escolha fica só neste aparelho e vale para quem usar o app nele.
 * `public/tema.js` faz a mesma conta antes da primeira pintura.
 */

export type EscolhaTema = 'automatico' | 'claro' | 'escuro';
export type Tema = 'claro' | 'escuro';

export const CHAVE_TEMA = 'lourenco-jorge:tema';
export const COR_BARRA: Record<Tema, string> = { claro: '#0b5f5a', escuro: '#0a2e2b' };
const ESCURO_NO_APARELHO = '(prefers-color-scheme: dark)';

/** O que estiver guardado e não for reconhecido vale como automático. */
export function lerEscolha(guardado: string | null): EscolhaTema {
  return guardado === 'claro' || guardado === 'escuro' ? guardado : 'automatico';
}

export function temaDe(escolha: EscolhaTema, aparelhoEscuro: boolean): Tema {
  if (escolha === 'automatico') return aparelhoEscuro ? 'escuro' : 'claro';
  return escolha;
}

const noNavegador = typeof window !== 'undefined' && typeof document !== 'undefined';

function guardada(): EscolhaTema {
  try {
    return lerEscolha(window.localStorage.getItem(CHAVE_TEMA));
  } catch {
    return 'automatico';
  }
}

let escolha: EscolhaTema = noNavegador ? guardada() : 'automatico';
const ouvintes = new Set<() => void>();

function temaAtual(): Tema {
  return temaDe(escolha, noNavegador && window.matchMedia(ESCURO_NO_APARELHO).matches);
}

function aplicar() {
  const tema = temaAtual();
  document.documentElement.setAttribute('data-tema', tema);
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', COR_BARRA[tema]);
  for (const avisar of ouvintes) avisar();
}

if (noNavegador) {
  aplicar();
  // O aparelho pode mudar sozinho ao anoitecer; outra aba pode trocar a escolha.
  window.matchMedia(ESCURO_NO_APARELHO).addEventListener?.('change', aplicar);
  window.addEventListener('storage', (e) => {
    if (e.key !== CHAVE_TEMA && e.key !== null) return;
    escolha = guardada();
    aplicar();
  });
}

export function escolherTema(nova: EscolhaTema) {
  escolha = nova;
  try {
    if (nova === 'automatico') window.localStorage.removeItem(CHAVE_TEMA);
    else window.localStorage.setItem(CHAVE_TEMA, nova);
  } catch {
    // Sem armazenamento, vale só nesta visita.
  }
  aplicar();
}

function ouvir(avisar: () => void) {
  ouvintes.add(avisar);
  return () => ouvintes.delete(avisar);
}

export const useEscolhaTema = (): EscolhaTema => useSyncExternalStore(ouvir, () => escolha, () => 'automatico');
export const useTema = (): Tema => useSyncExternalStore(ouvir, temaAtual, () => 'claro');
