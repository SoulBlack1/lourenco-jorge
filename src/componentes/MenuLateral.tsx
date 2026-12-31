import { useEffect, useRef, type ReactNode } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { abrirGaveta } from '../lib/movimento';
import { filhoAtual, secoesDoMenu, type IconeMenu } from './menu';
import { SeletorTema } from './SeletorTema';

const TRACOS: Record<IconeMenu, ReactNode> = {
  pacientes: <><circle cx="12" cy="8" r="3.5" /><path d="M5 20c.6-4 3.4-6 7-6s6.4 2 7 6" /></>,
  plantao: <><rect x="5" y="4" width="14" height="17" rx="2" /><path d="M9 4V2.500h6V4M8.5 10h7M8.5 14h7M8.5 18h4" /></>,
  unidade: <path d="M4 20V4M4 20h16M8.5 16v-4M13 16V8M17.5 16v-6" />,
  escalas: <path d="M4 7h16M4 12h16M4 17h16M8 5v4M15 10v4M11 15v4" />,
  coordenacao: <><circle cx="12" cy="5.5" r="2.5" /><circle cx="6" cy="18" r="2.5" /><circle cx="18" cy="18" r="2.5" /><path d="M12 8v4M6 15.500V12h12v3.5" /></>,
  conta: <><circle cx="12" cy="12" r="9" /><circle cx="12" cy="10" r="2.5" /><path d="M7 18c1-2.5 2.8-3.5 5-3.500s4 1 5 3.5" /></>,
};

function Icone({ nome }: { nome: IconeMenu }) {
  return (
    <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
      {TRACOS[nome]}
    </svg>
  );
}

/** `tudo`: mostra os subitens de todas as seções; senão, só os da seção aberta. */
function Itens({ coordena, tudo = false }: { coordena: boolean; tudo?: boolean }) {
  const { pathname, search } = useLocation();
  return (
    <ul className="menu-itens">
      {secoesDoMenu(coordena).map((s) => {
        const dentro = s.de.test(pathname);
        const filho = dentro ? filhoAtual(s, pathname, search) : null;
        return (
          <li key={s.para}>
            <Link to={s.para} className={dentro ? 'menu-secao ativa' : 'menu-secao'} aria-current={dentro ? (pathname === s.para && !filho ? 'page' : 'true') : undefined}>
              <Icone nome={s.icone} />
              {s.nome}
            </Link>
            {s.filhos.length > 0 && (tudo || dentro) && (
              <ul className="menu-filhos">
                {s.filhos.map((f) => (
                  <li key={f.para}>
                    <Link to={f.para} aria-current={f.para === filho ? 'page' : undefined}>
                      {f.nome}
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </li>
        );
      })}
    </ul>
  );
}

/** Computador: fica ao lado do conteúdo. */
export function MenuLateral({ coordena }: { coordena: boolean }) {
  return (
    <nav className="menu-lateral" id="menu-lateral" aria-label="Menu lateral">
      <Itens coordena={coordena} />
      <SeletorTema />
    </nav>
  );
}

/** Celular e tablet: gaveta que abre por cima e fecha ao escolher, com Esc ou tocando fora. */
export function MenuGaveta({ coordena, aberto, onFechar }: { coordena: boolean; aberto: boolean; onFechar: () => void }) {
  const janela = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    if (aberto && janela.current) {
      janela.current.showModal();
      abrirGaveta(janela.current);
    } else janela.current?.close();
  }, [aberto]);
  return (
    <dialog
      ref={janela}
      className="menu-gaveta"
      aria-label="Menu"
      onClose={onFechar}
      onClick={(e) => {
        if (e.target === janela.current || (e.target as Element).closest('a')) onFechar();
      }}
    >
      {aberto && (
        <div className="menu-gaveta-dentro">
          <button type="button" className="menu-fechar" onClick={onFechar}>
            Fechar menu
          </button>
          {/* Antes dos itens: a lista é comprida, e embaixo ficaria escondido. */}
          <SeletorTema />
          <nav aria-label="Menu">
            <Itens coordena={coordena} tudo />
          </nav>
        </div>
      )}
    </dialog>
  );
}
