import { isRouteErrorResponse, useRouteError } from 'react-router-dom';

/** Endereço inexistente ou falha ao desenhar uma tela. */
export function PaginaErro() {
  const erro = useRouteError();
  const naoExiste = isRouteErrorResponse(erro) && erro.status === 404;
  return (
    <main id="conteudo">
      <h1>{naoExiste ? 'Página não encontrada' : 'Algo deu errado nesta tela'}</h1>
      <p>{naoExiste ? 'O endereço não existe ou mudou.' : 'O que já foi salvo continua guardado. Recarregue a página para continuar.'}</p>
      <p className="acoes-linha">
        {!naoExiste && (
          <button type="button" className="botao botao-primario" onClick={() => window.location.reload()}>
            Recarregar
          </button>
        )}
        <a href="/pacientes" className="botao">
          Ir para pacientes
        </a>
      </p>
    </main>
  );
}
