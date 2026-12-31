import { isRouteErrorResponse, useRouteError } from 'react-router-dom';
import { Botao } from '../componentes/ui';

/** O arquivo da tela não chegou: rede fora, ou o site foi atualizado com o app aberto. Cada navegador diz de um jeito. */
const NAO_BAIXOU = /dynamically imported module|importing a module script failed|unable to preload css/i;

/** Endereço inexistente ou falha ao desenhar uma tela. */
export function PaginaErro() {
  const erro = useRouteError();
  const naoExiste = isRouteErrorResponse(erro) && erro.status === 404;
  const naoBaixou = erro instanceof Error && NAO_BAIXOU.test(erro.message);
  const titulo = naoExiste ? 'Página não encontrada' : naoBaixou ? 'Esta tela não chegou ao aparelho' : 'Algo deu errado nesta tela';
  const texto = naoExiste
    ? 'O endereço não existe ou mudou.'
    : naoBaixou
      ? 'O que já foi salvo continua guardado. Confira a rede e recarregue a página.'
      : 'O que já foi salvo continua guardado. Recarregue a página para continuar.';
  return (
    <main id="conteudo">
      <h1>{titulo}</h1>
      <p>{texto}</p>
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
