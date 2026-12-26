import { animate } from 'motion/mini';
import { useEffect, useLayoutEffect, useRef, type RefObject } from 'react';
import { useLocation } from 'react-router-dom';

/*
 * Movimento da interface, com a versão mini do Motion (motion.dev, MIT), que usa as animações do próprio navegador.
 *
 * Regras:
 * - O valor na tela é sempre o verdadeiro. Escore e exame não "contam" de 0 até o número: no meio do caminho seriam falsos.
 * - Nada espera a animação: toque, teclado e leitor de tela funcionam desde o primeiro quadro.
 * - Só anima o que é novo. Atualização automática dos dados não faz a tela piscar.
 * - Com "menos movimento" ligado no aparelho, nada disto roda.
 */

const RAPIDO = 0.2;
const SAIDA = [0.2, 0.7, 0.3, 1] as const;

export function podeMover(): boolean {
  if (typeof window === 'undefined' || typeof Element === 'undefined' || typeof Element.prototype.animate !== 'function') return false;
  return !document.hidden && !window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
}

type Quadros = { opacity?: number[]; transform?: string[]; strokeDasharray?: string[] };

/** Anima e devolve o elemento ao estilo da folha, sem deixar nada preso nele. */
function mover(el: Element, quadros: Quadros, duracao = RAPIDO, atraso = 0, aoFim?: () => void): void {
  if (!podeMover()) return;
  const limpar = () => {
    for (const p of Object.keys(quadros)) (el as HTMLElement).style[p as 'opacity'] = '';
    aoFim?.();
  };
  // Animação é enfeite: se o navegador recusar (elemento que saiu da tela no meio de outra), a tela segue sem ela.
  try {
    animate(el, quadros, { duration: duracao, delay: atraso, ease: [...SAIDA] }).finished.then(limpar, limpar);
  } catch {
    limpar();
  }
}

/** Tela nova aparece com um esmaecer curto. Só opacidade: `transform` no conteúdo quebraria as barras fixas dentro dele. */
export function useMovimentoNaRota(): void {
  const { pathname } = useLocation();
  const anterior = useRef(pathname);
  useLayoutEffect(() => {
    if (anterior.current === pathname) return;
    anterior.current = pathname;
    const conteudo = document.getElementById('conteudo');
    if (conteudo) mover(conteudo, { opacity: [0.3, 1] }, 0.18);
  }, [pathname]);
}

const MAXIMO_EM_FILA = 8;

/** Itens que acabaram de entrar na lista surgem em sequência; os que já estavam não se mexem. */
export function useItensNovos<T extends HTMLElement>(): RefObject<T | null> {
  const ref = useRef<T>(null);
  const vistos = useRef(new WeakSet<Element>());
  // Sem dependências de propósito: compara os itens a cada desenho da lista.
  useLayoutEffect(() => {
    let n = 0;
    for (const item of ref.current?.children ?? []) {
      if (vistos.current.has(item)) continue;
      vistos.current.add(item);
      mover(item, { opacity: [0, 1], transform: ['translateY(8px)', 'translateY(0px)'] }, RAPIDO, Math.min(n++, MAXIMO_EM_FILA) * 0.025);
    }
  });
  return ref;
}

/** As linhas do gráfico se desenham da esquerda para a direita na primeira vez que ele aparece na tela. */
export function useDesenharLinhas(ref: RefObject<HTMLElement | null>): void {
  useEffect(() => {
    const el = ref.current;
    if (!el || typeof IntersectionObserver === 'undefined' || !podeMover()) return;
    const obs = new IntersectionObserver((entradas) => {
      if (!entradas.some((e) => e.isIntersecting)) return;
      obs.disconnect();
      for (const linha of el.querySelectorAll('.serie-linha')) {
        // Comprimento 1: continua certo se a largura do gráfico mudar no meio.
        linha.setAttribute('pathLength', '1');
        mover(linha, { strokeDasharray: ['0 1', '1 0'] }, 0.6, 0, () => linha.removeAttribute('pathLength'));
      }
    });
    obs.observe(el);
    return () => obs.disconnect();
  }, [ref]);
}

/** Realce curto quando `valor` muda. O número novo já está na tela; só o tamanho oscila. */
export function useRealce<T extends HTMLElement>(valor: string): RefObject<T | null> {
  const ref = useRef<T>(null);
  const anterior = useRef(valor);
  useLayoutEffect(() => {
    if (anterior.current === valor) return;
    anterior.current = valor;
    if (ref.current) mover(ref.current, { transform: ['scale(1.12)', 'scale(1)'] }, 0.25);
  }, [valor]);
  return ref;
}

export const abrirGaveta = (janela: Element) => mover(janela, { transform: ['translateX(-100%)', 'translateX(0%)'] }, 0.22);
export const abrirJanela = (janela: Element) => mover(janela, { opacity: [0, 1], transform: ['translateY(16px)', 'translateY(0px)'] });
