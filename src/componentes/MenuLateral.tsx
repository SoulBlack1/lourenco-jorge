import { useEffect, useRef } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { abrirGaveta } from '../lib/movimento';
import { Icone } from './Icone';
import { filhoAtual, secoesDoMenu } from './menu';
import { SeletorTema } from './SeletorTema';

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
