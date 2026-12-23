import { useState, type FormEvent } from 'react';
import { mensagemDe } from '../lib/erros';
import { problemaDaSenha } from '../lib/senha';
import { useSessao } from '../lib/sessao';
import { Botao } from './ui';

type Mensagem = { ok: boolean; texto: string } | null;

function Retorno({ mensagem }: { mensagem: Mensagem }) {
  if (!mensagem) return null;
  return (
    <p className={mensagem.ok ? 'sucesso' : 'erro'} role={mensagem.ok ? 'status' : 'alert'}>
      {mensagem.texto}
    </p>
  );
}

/** Minha conta: trocar a senha e encerrar a sessão nos outros aparelhos. */
export function SenhaEAparelhos({ email }: { email: string }) {
  const { backend } = useSessao();
  const [trocando, setTrocando] = useState(false);
  const [atual, setAtual] = useState('');
  const [nova, setNova] = useState('');
  const [confirmacao, setConfirmacao] = useState('');
  const [ocupado, setOcupado] = useState(false);
  const [daSenha, setDaSenha] = useState<Mensagem>(null);
  const [dosAparelhos, setDosAparelhos] = useState<Mensagem>(null);

  function fechar() {
    setTrocando(false);
    setAtual('');
    setNova('');
    setConfirmacao('');
  }

  async function trocar(e: FormEvent) {
    e.preventDefault();
    const problema = atual ? problemaDaSenha(nova, confirmacao) : 'Digite a senha atual.';
    if (problema) return setDaSenha({ ok: false, texto: problema });
    setOcupado(true);
    setDaSenha(null);
    try {
      await backend!.trocarSenha!(atual, nova);
      fechar();
      setDaSenha({ ok: true, texto: 'Senha trocada. Use a nova na próxima vez que entrar.' });
    } catch (falha) {
      setDaSenha({ ok: false, texto: mensagemDe(falha, 'Não foi possível trocar a senha.') });
    } finally {
      setOcupado(false);
    }
  }

  async function sairDosOutros() {
    setOcupado(true);
    setDosAparelhos(null);
    try {
      await backend!.sairDosOutros!();
      setDosAparelhos({ ok: true, texto: 'Pronto. Os outros aparelhos vão pedir a senha de novo, em geral em até uma hora.' });
    } catch (falha) {
      setDosAparelhos({ ok: false, texto: mensagemDe(falha, 'Não foi possível sair dos outros aparelhos.') });
    } finally {
      setOcupado(false);
    }
  }

  return (
    <>
      <section className="secao" aria-labelledby="titulo-senha">
        <h2 id="titulo-senha">Senha</h2>
        {!backend?.trocarSenha ? (
          <p className="dica">Indisponível no modo de demonstração.</p>
        ) : trocando ? (
          <form className="form-entrar" noValidate onSubmit={(e) => void trocar(e)}>
            {/* Diz ao gerenciador de senhas de quem é a senha. */}
            <input type="email" value={email} autoComplete="username" readOnly hidden />
            <label>
              Senha atual
              <input type="password" value={atual} onChange={(e) => setAtual(e.target.value)} autoComplete="current-password" autoFocus />
            </label>
            <label>
              Nova senha
              <input type="password" value={nova} onChange={(e) => setNova(e.target.value)} autoComplete="new-password" />
            </label>
            <label>
              Repita a nova senha
              <input type="password" value={confirmacao} onChange={(e) => setConfirmacao(e.target.value)} autoComplete="new-password" />
            </label>
            <div className="acoes-linha">
              <Botao tom="primario" type="submit" disabled={ocupado}>
                {ocupado ? 'Trocando…' : 'Trocar senha'}
              </Botao>
              <Botao
                disabled={ocupado}
                onClick={() => {
                  fechar();
                  setDaSenha(null);
                }}
              >
                Cancelar
              </Botao>
            </div>
          </form>
        ) : (
          <Botao
            onClick={() => {
              setDaSenha(null);
              setTrocando(true);
            }}
          >
            Trocar senha…
          </Botao>
        )}
        <Retorno mensagem={daSenha} />
      </section>
      {backend?.sairDosOutros && (
        <section className="secao" aria-labelledby="titulo-aparelhos">
          <h2 id="titulo-aparelhos">Outros aparelhos</h2>
          <p>O botão Sair vale só para este aparelho. Se você perdeu o celular ou esqueceu a conta aberta em outro lugar, encerre por aqui.</p>
          <Botao disabled={ocupado} onClick={() => void sairDosOutros()}>
            Sair dos outros aparelhos
          </Botao>
          <Retorno mensagem={dosAparelhos} />
        </section>
      )}
    </>
  );
}
