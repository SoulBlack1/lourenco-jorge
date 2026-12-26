import { useState, type FormEvent } from 'react';
import { ErroCarregar } from '../componentes/ErroCarregar';
import { mensagemDe } from '../lib/erros';
import { useCarregar, useSessao } from '../lib/sessao';
import { SeletorTema } from '../componentes/SeletorTema';
import { SenhaEAparelhos } from '../componentes/SenhaEAparelhos';
import { Botao } from '../componentes/ui';

function CampoCodigo({ valor, onMudar }: { valor: string; onMudar: (v: string) => void }) {
  return (
    <label>
      Código de 6 números
      <input
        value={valor}
        onChange={(e) => onMudar(e.target.value)}
        inputMode="numeric"
        autoComplete="one-time-code"
        maxLength={7}
        autoFocus
        required
      />
    </label>
  );
}

/** Depois da senha, para quem cadastrou o aplicativo autenticador. */
export function PaginaSegundoFator({ email, titulo = 'Código de verificação', acao = 'Entrar' }: { email: string; titulo?: string; acao?: string }) {
  const { backend, recarregar, sair } = useSessao();
  const [codigo, setCodigo] = useState('');
  const [erro, setErro] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);

  async function enviar(e: FormEvent) {
    e.preventDefault();
    setEnviando(true);
    setErro(null);
    try {
      await backend?.duasEtapas?.verificar(codigo);
      recarregar();
    } catch (falha) {
      setErro(mensagemDe(falha, 'Não foi possível verificar o código.'));
      setCodigo('');
    } finally {
      setEnviando(false);
    }
  }

  return (
    <main id="conteudo" className="pagina-entrar">
      <section className="cartao-entrar" aria-labelledby="titulo-codigo">
        <h1 id="titulo-codigo">{titulo}</h1>
        <p>
          Abra o aplicativo autenticador e digite o código de <strong>{email}</strong>.
        </p>
        <form onSubmit={enviar} className="form-entrar" noValidate>
          <CampoCodigo valor={codigo} onMudar={setCodigo} />
          <Botao tom="primario" largo type="submit" disabled={enviando}>
            {enviando ? 'Verificando…' : acao}
          </Botao>
          <Botao tom="discreto" largo onClick={() => void sair().catch(() => recarregar())}>
            Sair
          </Botao>
        </form>
        {erro && (
          <p className="erro" role="alert">
            {erro}
          </p>
        )}
        <p className="dica">Perdeu o celular? Só quem administra o Supabase consegue remover o autenticador da sua conta.</p>
      </section>
    </main>
  );
}

/** Minha conta: duas etapas, senha e outros aparelhos. */
export function PaginaConta() {
  const { backend, estado, recarregar } = useSessao();
  const mfa = backend?.duasEtapas;
  const fatores = useCarregar(mfa ? () => mfa.listar() : null, []);
  const [cadastro, setCadastro] = useState<{ id: string; qr: string; segredo: string } | null>(null);
  const [codigo, setCodigo] = useState('');
  const [erro, setErro] = useState<string | null>(null);
  const [ocupado, setOcupado] = useState(false);
  const [removendo, setRemovendo] = useState(false);
  const ativo = estado.tipo === 'ativo' ? estado : null;

  async function fazer(acao: () => Promise<void>) {
    setOcupado(true);
    setErro(null);
    try {
      await acao();
    } catch (falha) {
      setErro(mensagemDe(falha, 'Não foi possível concluir.'));
    } finally {
      setOcupado(false);
    }
  }

  const fator = fatores.dados?.[0];
  return (
    <main id="conteudo" className="pagina-estreita">
      <h1>Minha conta</h1>
      {ativo && (
        <p>
          {ativo.profissional.nome} · {ativo.profissional.email} · {ativo.profissional.papel === 'coordenador' ? 'coordenação' : 'fisioterapeuta'}
        </p>
      )}
      <section className="secao" aria-labelledby="titulo-tema">
        <h2 id="titulo-tema">Tema</h2>
        <SeletorTema semTitulo />
        <p className="dica">Vale só neste aparelho. No automático, o app acompanha o tema do celular ou do computador. A impressão sai sempre clara.</p>
      </section>
      <section className="secao" aria-labelledby="titulo-mfa">
        <h2 id="titulo-mfa">Verificação em duas etapas</h2>
        <p>
          Além da senha, o app pede um código do aplicativo autenticador (como Google Authenticator ou o de um gerenciador de senhas). Para
          a coordenação, é obrigatória nas ações de coordenação.
        </p>
        <ErroCarregar erro={fatores.erro} onTentar={fatores.atualizar} />
        {!mfa ? (
          <p className="dica">Indisponível no modo de demonstração.</p>
        ) : cadastro ? (
          <form
            className="form-entrar"
            noValidate
            onSubmit={(e) => {
              e.preventDefault();
              void fazer(async () => {
                await mfa.confirmar(cadastro.id, codigo);
                setCadastro(null);
                setCodigo('');
                fatores.atualizar();
                recarregar();
              });
            }}
          >
            <ol className="passos">
              <li>
                Leia o código com o aplicativo autenticador:
                <img className="qr" src={cadastro.qr} alt="Código QR para o aplicativo autenticador" width={200} height={200} />
              </li>
              <li>
                Se não puder ler, digite esta chave no aplicativo: <code className="segredo">{cadastro.segredo}</code>
              </li>
              <li>Digite abaixo o código que aparecer.</li>
            </ol>
            <CampoCodigo valor={codigo} onMudar={setCodigo} />
            <div className="acoes-linha">
              <Botao tom="primario" type="submit" disabled={ocupado}>
                Ativar
              </Botao>
              <Botao onClick={() => setCadastro(null)}>
                Cancelar
              </Botao>
            </div>
          </form>
        ) : fator ? (
          <>
            <p className="sucesso">Ativa desde {new Date(fator.criadoEm).toLocaleDateString('pt-BR')}.</p>
            {removendo ? (
              <div className="acoes-linha">
                <span>Desativar deixa a conta só com a senha.</span>
                <Botao tom="perigo"
                 
                 
                  disabled={ocupado}
                  onClick={() =>
                    void fazer(async () => {
                      await mfa.remover(fator.id);
                      setRemovendo(false);
                      fatores.atualizar();
                      recarregar();
                    })
                  }
                >
                  Desativar
                </Botao>
                <Botao onClick={() => setRemovendo(false)}>
                  Manter
                </Botao>
              </div>
            ) : (
              <Botao onClick={() => setRemovendo(true)}>
                Desativar…
              </Botao>
            )}
          </>
        ) : (
          fatores.dados && (
            <Botao tom="primario" disabled={ocupado} onClick={() => void fazer(async () => setCadastro(await mfa.iniciar()))}>
              Ativar verificação em duas etapas
            </Botao>
          )
        )}
        {erro && (
          <p className="erro" role="alert">
            {erro}
          </p>
        )}
      </section>
      {ativo && <SenhaEAparelhos email={ativo.profissional.email} />}
    </main>
  );
}
