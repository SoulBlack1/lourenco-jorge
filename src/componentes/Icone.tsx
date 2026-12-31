import type { ReactNode } from 'react';
import type { IconeMenu } from './menu';

const TRACOS: Record<IconeMenu, ReactNode> = {
  pacientes: <><circle cx="12" cy="8" r="3.5" /><path d="M5 20c.6-4 3.4-6 7-6s6.4 2 7 6" /></>,
  plantao: <><rect x="5" y="4" width="14" height="17" rx="2" /><path d="M9 4V2.500h6V4M8.5 10h7M8.5 14h7M8.5 18h4" /></>,
  unidade: <path d="M4 20V4M4 20h16M8.5 16v-4M13 16V8M17.5 16v-6" />,
  escalas: <path d="M4 7h16M4 12h16M4 17h16M8 5v4M15 10v4M11 15v4" />,
  ensino: <><path d="M12 6.500C10 5 7 4.500 4 5v13.500c3-.5 6 0 8 1.500 2-1.500 5-2 8-1.500V5c-3-.5-6 0-8 1.500z" /><path d="M12 6.500V20" /></>,
  coordenacao: <><circle cx="12" cy="5.5" r="2.5" /><circle cx="6" cy="18" r="2.5" /><circle cx="18" cy="18" r="2.5" /><path d="M12 8v4M6 15.500V12h12v3.5" /></>,
  conta: <><circle cx="12" cy="12" r="9" /><circle cx="12" cy="10" r="2.5" /><path d="M7 18c1-2.5 2.8-3.5 5-3.500s4 1 5 3.5" /></>,
};

/** Desenho de cada área, o mesmo no menu lateral e na barra de baixo do celular. */
export function Icone({ nome }: { nome: IconeMenu }) {
  return (
    <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
      {TRACOS[nome]}
    </svg>
  );
}
