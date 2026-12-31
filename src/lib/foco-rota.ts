import { useEffect, useRef } from 'react';
import { useLocation } from 'react-router-dom';
import { simulacao } from './simulacao';

const APP = 'UTIfast';

const TITULOS: [RegExp, string][] = [
  [/^\/$/, 'Escalas'],
  [/^\/entrar$/, 'Entrar'],
  [/^\/convite$/, 'Seu acesso ao app'],
  [/^\/redefinir-senha$/, 'Nova senha'],
  [/^\/formularios\/sbar$/, 'SBAR'],
  [/^\/plantao$/, 'Passagem de plantão'],
  [/^\/plantao\/imprimir$/, 'Imprimir plantão'],
  [/^\/plantao\/[^/]+$/, 'Ficha de plantão'],
  [/^\/roteiro-teste$/, 'Roteiro de teste'],
  [/^\/unidade$/, 'Unidade'],
  [/^\/coordenacao$/, 'Coordenação'],
  [/^\/ensino(\/.*)?$/, 'Ensino'],
  [/^\/conta$/, 'Minha conta'],
  [/^\/pacientes$/, 'Pacientes'],
  [/^\/pacientes\/novo$/, 'Cadastrar paciente'],
  [/^\/pacientes\/[^/]+$/, 'Paciente'],
  [/^\/pacientes\/[^/]+\/sbar$/, 'SBAR do paciente'],
  [/^\/pacientes\/[^/]+\/nova$/, 'Nova avaliação'],
];
const TELA_DE_ESCALA = /^(\/escalas|\/pacientes\/[^/]+\/avaliar)\/[^/]+$/;

/** Título da aba. Fica no histórico do navegador: nunca leva leito, prontuário nem iniciais. */
export function tituloDaAba(caminho: string, nomeDaEscala?: string | null): string {
  const limpo = caminho.replace(/(.)\/+$/, '$1');
  const tela = TELA_DE_ESCALA.test(limpo) ? nomeDaEscala?.trim() || 'Escala' : TITULOS.find(([rota]) => rota.test(limpo))?.[1];
  const app = simulacao ? `Simulação · ${APP}` : APP;
  return tela ? `${tela} · ${app}` : app;
}

/** Onde está o foco, no que interessa para decidir se ele pode ir para o título da tela nova. */
export interface OndeEstaOFoco {
  campo: boolean;
  janela: boolean;
  conteudo: boolean;
}

/** Só leva o foco quando ele se perdeu ou ficou no topo: não tira de quem digita, de janela aberta nem do que a tela já focou. */
export function podeLevarFoco(foco: OndeEstaOFoco | null): boolean {
  return !foco || !(foco.campo || foco.janela || foco.conteudo);
}

function ondeEstaOFoco(): OndeEstaOFoco | null {
  const e = document.activeElement;
  if (!e || e === document.body) return null;
  return {
    campo: e.matches('input, textarea, select, [contenteditable]'),
    janela: e.closest('dialog') !== null,
    conteudo: e.closest('#conteudo') !== null,
  };
}

/** Os dados podem demorar: depois disto, o título que chegar não puxa mais o foco. */
const ESPERA_MS = 10_000;

/**
 * Ao trocar de tela: escreve o título da aba e leva o foco ao título da página, para o teclado e o leitor de tela
 * começarem dali. O alvo é um título, não um campo: não abre o teclado do celular. Se a pessoa já tocou ou digitou, não mexe.
 */
export function useFocoNaRota(): void {
  const { pathname } = useLocation();
  const anterior = useRef(pathname);
  useEffect(() => {
    let levar = anterior.current !== pathname;
    anterior.current = pathname;
    function atualizar() {
      const titulo = tituloDaAba(pathname, document.querySelector('.pagina-escala h1')?.textContent);
      if (document.title !== titulo) document.title = titulo;
      if (!levar || document.querySelector('dialog[open]')) return;
      const h1 = document.querySelector<HTMLElement>('#conteudo h1');
      if (!h1 || !podeLevarFoco(ondeEstaOFoco())) return;
      h1.tabIndex = -1;
      h1.focus({ preventScroll: true });
    }
    function parar(e: Event) {
      if (!(e instanceof KeyboardEvent && e.repeat)) levar = false;
    }
    atualizar();
    const observador = new MutationObserver(atualizar);
    observador.observe(document.body, { childList: true, subtree: true });
    const fim = setTimeout(() => observador.disconnect(), ESPERA_MS);
    document.addEventListener('keydown', parar, true);
    document.addEventListener('pointerdown', parar, true);
    return () => {
      observador.disconnect();
      clearTimeout(fim);
      document.removeEventListener('keydown', parar, true);
      document.removeEventListener('pointerdown', parar, true);
    };
  }, [pathname]);
}
