import { isRouteErrorResponse, useRouteError } from 'react-router-dom';
import { Botao } from '../componentes/ui';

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
          <Botao tom="primario" onClick={() => window.location.reload()}>
            Recarregar
          </Botao>
        )}
        <Botao para="/pacientes">Ir para pacientes</Botao>
      </p>
    </main>
  );
}
