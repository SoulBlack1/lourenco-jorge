import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { lerConvite } from '../formularios/equipe';
import { mensagemDe } from '../lib/erros';
import { useSessao } from '../lib/sessao';

/**
 * Primeiro acesso, pelo link que a coordenação mandou. O código só é usado ao tocar em Começar: abrir a página,
 * ou uma prévia automática do link, não o gasta.
 */
export function PaginaConvite() {
  const { backend, estado, sair, recarregar } = useSessao();
  const navegar = useNavigate();
  const [convite] = useState(() => lerConvite(window.location.hash));
  const [enviando, setEnviando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);

  // Tira o código do endereço e do histórico do aparelho.
  useEffect(() => {
    if (window.location.hash) window.history.replaceState(window.history.state, '', window.location.pathname);
  }, []);

  async function fazer(acao: () => Promise<void>) {
    setEnviando(true);
    setErro(null);
    try {
      await acao();
    } catch (e) {
      setErro(mensagemDe(e, 'Não foi possível abrir o convite.'));
    } finally {
      setEnviando(false);
    }
  }

  const outraPessoa = !enviando && estado.tipo !== 'anonimo' && estado.tipo !== 'carregando' && estado.tipo !== 'indisponivel';
  return (
    <main id="conteudo" className="pagina-entrar">
      <section className="cartao-entrar" aria-labelledby="titulo-convite">
        <h1 id="titulo-convite">Seu acesso ao app</h1>
        {!convite ? (
          <>
            <p>Abra esta página pelo link completo que a coordenação mandou. Se ele não funcionar, peça outro.</p>
            <Link to="/entrar" className="botao">
              Já tenho senha
            </Link>
          </>
        ) : outraPessoa ? (
          <>
            <p>Há uma conta aberta neste aparelho. Saia dela antes de usar o seu convite.</p>
            <button type="button" className="botao botao-primario largo" onClick={() => void fazer(sair)}>
              Sair da conta aberta
            </button>
          </>
        ) : (
          <>
            <p>Você foi cadastrado pela coordenação da fisioterapia. No próximo passo, crie a sua senha. Ela é só sua: não compartilhe.</p>
            <button
              type="button"
              className="botao botao-primario largo"
              disabled={enviando || !backend}
              onClick={() =>
                void fazer(async () => {
                  if (!backend?.aceitarConvite) throw new Error('Convites não funcionam no modo de demonstração.');
                  await backend.aceitarConvite(convite);
                  recarregar();
                  navegar('/redefinir-senha', { replace: true });
                })
              }
            >
              {enviando ? 'Abrindo…' : 'Começar'}
            </button>
          </>
        )}
        {erro && (
          <p className="erro" role="alert">
            {erro}
          </p>
        )}
      </section>
    </main>
  );
}
