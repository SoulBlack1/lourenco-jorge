import { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { ehBackendDemo } from '../lib/eh-demo';
import { useFila } from '../lib/fila';
import { mensagemDe } from '../lib/erros';
import { apagarTodosRascunhos } from '../lib/rascunho';
import { useSessao } from '../lib/sessao';
import { BASE_SIMULACAO, simulacao } from '../lib/simulacao';
import { Icone } from './Icone';

interface Props {
  /** Abre ou recolhe o menu lateral. Ausente para quem não entrou. */
  onMenu?: () => void;
  menuAberto?: boolean;
}

export function Topo({ onMenu, menuAberto }: Props) {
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
          {onMenu && (
            <button type="button" className="botao-menu" aria-label="Menu" title={menuAberto ? 'Recolher o menu lateral' : 'Mostrar o menu lateral'} onClick={onMenu}>
              <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true" focusable="false">
                <path d="M4 7h16M4 12h16M4 17h16" />
              </svg>
              <span>Menu</span>
            </button>
          )}
          <Link to={ativo ? '/pacientes' : '/entrar'} className="topo-marca">
            <span className="topo-logo" aria-hidden="true">UF</span>
            <span>
              UTIfast <span className="topo-sub">Fisioterapia</span>
            </span>
          </Link>
          {ativo && (
            <nav className="topo-nav" aria-label="Principal">
              {/* No celular, esta barra desce para o pé da tela, ao alcance do polegar. */}
              <NavLink to="/pacientes"><Icone nome="pacientes" />Pacientes</NavLink>
              <NavLink to="/plantao"><Icone nome="plantao" />Plantão</NavLink>
              <NavLink to="/unidade"><Icone nome="unidade" />Unidade</NavLink>
              <NavLink to="/" end><Icone nome="escalas" />Escalas</NavLink>
              {ativo.papel === 'coordenador' && <NavLink to="/coordenacao"><Icone nome="coordenacao" />Coordenação</NavLink>}
            </nav>
          )}
          <div className="topo-usuario">
            {!ehBackendDemo(backend) && (
              // Outra aba: a ficha aberta aqui continua como está.
              <a className="botao-topo" href={`${BASE_SIMULACAO}/plantao`} target="_blank" rel="noopener" aria-label="Demonstração com pacientes inventados (abre em outra aba)" title="Ver o app com pacientes inventados">
                Demo<span className="so-largo">nstração</span>
              </a>
            )}
            {ativo && !simulacao && (
              <>
                <Link to="/conta" className="topo-nome" title={`Minha conta: ${ativo.email}`}>
                  {ativo.nome}
                </Link>
                <button type="button" className="botao-topo" data-sair onClick={sair} disabled={saindo}>
                  {saindo ? 'Saindo…' : 'Sair'}
                </button>
              </>
            )}
            {simulacao && (
              <a className="botao-topo" href="/">
                Sair da demo<span className="so-largo">nstração</span>
              </a>
            )}
          </div>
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
            {simulacao ? (
              <>
                <strong>Simulação.</strong> Pacientes e valores inventados<span className="so-largo">, pode mexer à vontade</span>: nada vai para o banco<span className="so-largo"> e tudo some ao fechar a aba</span>.
              </>
            ) : (
              <>
                <strong>Modo de demonstração.</strong> Banco ainda não configurado: os dados ficam só neste navegador. Não use dados reais de pacientes.
              </>
            )}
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
                    // Na simulação, recarregar traz os pacientes inventados de volta.
                    if (simulacao) window.location.assign(`${BASE_SIMULACAO}/plantao`);
                    else navegar('/entrar', { replace: true });
                  }}
                >
                  {simulacao ? 'Recomeçar mesmo' : 'Apagar tudo'}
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
                  {simulacao ? 'Recomeçar' : 'Apagar dados de demonstração'}
                </button>
              </span>
            ))}
        </div>
      )}
    </>
  );
}
