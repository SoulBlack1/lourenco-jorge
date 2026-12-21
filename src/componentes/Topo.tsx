import { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { ehBackendDemo } from '../lib/backend-demo';
import { useSessao } from '../lib/sessao';

export function Topo() {
  const { backend, estado } = useSessao();
  const navegar = useNavigate();
  const [confirmandoApagar, setConfirmandoApagar] = useState(false);
  const ativo = estado.tipo === 'ativo' ? estado.profissional : null;

  async function sair() {
    await backend?.sair();
    navegar('/entrar', { replace: true });
  }

  return (
    <>
      <header className="topo">
        <div className="topo-linha">
          <Link to={ativo ? '/pacientes' : '/entrar'} className="topo-marca">
            <span className="topo-logo" aria-hidden="true">LJ</span>
            <span>
              Lourenço Jorge <span className="topo-sub">Fisioterapia</span>
            </span>
          </Link>
          {ativo && (
            <nav className="topo-nav" aria-label="Principal">
              <NavLink to="/pacientes">Pacientes</NavLink>
              <NavLink to="/" end>
                Escalas
              </NavLink>
            </nav>
          )}
          {ativo && (
            <div className="topo-usuario">
              <span className="topo-nome" title={ativo.email}>
                {ativo.nome}
              </span>
              <button type="button" className="botao-topo" onClick={sair}>
                Sair
              </button>
            </div>
          )}
        </div>
      </header>
      {ehBackendDemo(backend) && (
        <div className="faixa-demo" role="note">
          <span>
            <strong>Modo de demonstração.</strong> Banco ainda não configurado: os dados ficam só neste navegador. Não use dados
            reais de pacientes.
          </span>
          {ativo &&
            (confirmandoApagar ? (
              <span className="acoes-linha">
                <button
                  type="button"
                  className="botao-topo perigo"
                  onClick={() => {
                    backend.apagarTudo();
                    setConfirmandoApagar(false);
                    navegar('/entrar', { replace: true });
                  }}
                >
                  Apagar tudo
                </button>
                <button type="button" className="botao-topo" onClick={() => setConfirmandoApagar(false)}>
                  Manter
                </button>
              </span>
            ) : (
              <button type="button" className="botao-topo" onClick={() => setConfirmandoApagar(true)}>
                Apagar dados de demonstração
              </button>
            ))}
        </div>
      )}
    </>
  );
}
