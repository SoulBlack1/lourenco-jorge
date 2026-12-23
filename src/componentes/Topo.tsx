import { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { ehBackendDemo } from '../lib/backend-demo';
import { useFila } from '../lib/fila';
import { mensagemDe } from '../lib/erros';
import { apagarTodosRascunhos } from '../lib/rascunho';
import { useSessao } from '../lib/sessao';

export function Topo() {
  const { backend, estado, erro, recarregar, sair: encerrar } = useSessao();
  const fila = useFila();
  const navegar = useNavigate();
  const [confirmandoApagar, setConfirmandoApagar] = useState(false);
  const [erroSair, setErroSair] = useState<string | null>(null);
  const [saindo, setSaindo] = useState(false);
  const ativo = estado.tipo === 'ativo' ? estado.profissional : null;

  async function sair() {
    setErroSair(null);
    const n = fila.itens.length;
    if (n > 0 && !window.confirm(`${n === 1 ? 'Há 1 ficha guardada' : `Há ${n} fichas guardadas`} neste aparelho que ainda não ${n === 1 ? 'foi enviada' : 'foram enviadas'}. Sair apaga. Sair mesmo assim?`)) return;
    setSaindo(true); // Sem rede e com o token vencido, leva alguns segundos.
    try {
      await encerrar();
      await fila.apagarTudo().catch(() => undefined);
    } catch (e) {
      setErroSair(`Você ainda não saiu. ${mensagemDe(e, 'Tente de novo.')}`);
      return;
    } finally {
      setSaindo(false);
    }
    navegar('/entrar', { replace: true });
  }

  return (
    <>
      <header className="topo">
        <div className="topo-linha">
          <Link to={ativo ? '/pacientes' : '/entrar'} className="topo-marca">
            <span className="topo-logo" aria-hidden="true">UF</span>
            <span>
              UTIfast <span className="topo-sub">Fisioterapia</span>
            </span>
          </Link>
          {ativo && (
            <nav className="topo-nav" aria-label="Principal">
              <NavLink to="/pacientes">Pacientes</NavLink>
              <NavLink to="/plantao">Plantão</NavLink>
              <NavLink to="/unidade">Unidade</NavLink>
              <NavLink to="/" end>
                Escalas
              </NavLink>
              {ativo.papel === 'coordenador' && <NavLink to="/coordenacao">Coordenação</NavLink>}
            </nav>
          )}
          {ativo && (
            <div className="topo-usuario">
              <Link to="/conta" className="topo-nome" title={`Minha conta: ${ativo.email}`}>
                {ativo.nome}
              </Link>
              <button type="button" className="botao-topo" data-sair onClick={sair} disabled={saindo}>
                {saindo ? 'Saindo…' : 'Sair'}
              </button>
            </div>
          )}
        </div>
      </header>
      {ativo && (erroSair ?? erro) && (
        <div className="faixa-demo faixa-conexao" role="alert">
          <span>{erroSair ?? <><strong>{erro}</strong> O que está preenchido nesta tela continua aqui.</>}</span>
          <button type="button" className="botao-topo" onClick={erroSair ? sair : recarregar}>
            Tentar de novo
          </button>
        </div>
      )}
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
                    apagarTodosRascunhos();
                    void fila.apagarTudo();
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
              <span className="acoes-linha">
                <Link to="/roteiro-teste" className="botao-topo">
                  Roteiro de teste
                </Link>
                <button type="button" className="botao-topo" onClick={() => setConfirmandoApagar(true)}>
                  Apagar dados de demonstração
                </button>
              </span>
            ))}
        </div>
      )}
    </>
  );
}
