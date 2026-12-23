import { useEffect, useRef } from 'react';
import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useSessao } from '../lib/sessao';
import { ErroCarregar } from './ErroCarregar';
import { ProvedorConferencias } from '../lib/conferencias';
import { JanelaSessao } from './JanelaSessao';
import { PaginaSegundoFator } from '../paginas/PaginaConta';
import { PaginaAcessoPendente } from '../paginas/PaginaEntrar';

/** Intervalo mínimo entre duas conferências do acesso ao trocar de página. */
const CONFERIR_ACESSO_MS = 60_000;

/** Só mostra as rotas internas para profissional com acesso liberado. */
export function RotaProtegida() {
  const { estado, tranca, erro, recarregar, saiu } = useSessao();
  const local = useLocation();
  // O acesso pode mudar com o app aberto (autenticador ativado em outro aparelho, acesso desligado). Confere ao trocar
  // de página, e não a qualquer hora, para nunca fechar um formulário no meio do preenchimento.
  const conferidoEm = useRef(Date.now());
  useEffect(() => {
    if (Date.now() - conferidoEm.current < CONFERIR_ACESSO_MS) return;
    conferidoEm.current = Date.now();
    recarregar();
  }, [local.pathname, recarregar]);
  if (estado.tipo === 'carregando') {
    return (
      <main id="conteudo">
        <p className="dica" role="status">
          Carregando…
        </p>
      </main>
    );
  }
  if (estado.tipo === 'indisponivel') {
    return (
      <main id="conteudo" className="pagina-estreita">
        <h1>Sem conexão</h1>
        <p>Não foi possível verificar o seu acesso. Isso não quer dizer que você saiu do app.</p>
        <ErroCarregar erro={erro} onTentar={recarregar} />
      </main>
    );
  }
  if (estado.tipo === 'anonimo') return <Navigate to="/entrar" replace state={saiu() ? null : { de: local.pathname + local.search }} />;
  if (estado.tipo === 'pendente') return <PaginaAcessoPendente email={estado.email} />;
  if (estado.tipo === 'segundo-fator') return <PaginaSegundoFator email={estado.email} />;
  return (
    // A chave é a pessoa: se outra entrar por outra aba, o que a anterior preenchia não passa para ela.
    <ProvedorConferencias key={estado.profissional.id}>
      <div className={tranca ? 'tela-protegida coberta' : 'tela-protegida'}>
        <Outlet />
      </div>
      {tranca && <JanelaSessao key={tranca} falta={tranca} email={estado.profissional.email} />}
    </ProvedorConferencias>
  );
}
