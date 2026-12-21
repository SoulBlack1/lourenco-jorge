import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useSessao } from '../lib/sessao';
import { PaginaAcessoPendente } from '../paginas/PaginaEntrar';

/** Só mostra as rotas internas para profissional com acesso liberado. */
export function RotaProtegida() {
  const { estado } = useSessao();
  const local = useLocation();
  if (estado.tipo === 'carregando') {
    return (
      <main id="conteudo">
        <p className="dica" role="status">
          Carregando…
        </p>
      </main>
    );
  }
  if (estado.tipo === 'anonimo') return <Navigate to="/entrar" replace state={{ de: local.pathname + local.search }} />;
  if (estado.tipo === 'pendente') return <PaginaAcessoPendente email={estado.email} />;
  return <Outlet />;
}
