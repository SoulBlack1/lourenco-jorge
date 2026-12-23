import { useLayoutEffect, useRef, useState, type FormEvent } from 'react';
import { mensagemDe } from '../lib/erros';
import { useFila } from '../lib/fila';
import { useSessao } from '../lib/sessao';
import { Botao } from './ui';
import './janela-sessao.css';

/** A sessão caiu com a tela aberta. Cobre tudo e pede a senha (ou o código); o que estava preenchido continua embaixo. */
export function JanelaSessao({ falta, email }: { falta: 'senha' | 'codigo'; email: string }) {
  const { backend, erro: erroSessao, recarregar, sair } = useSessao();
  const fila = useFila();
  const janela = useRef<HTMLDialogElement>(null);
  const [valor, setValor] = useState('');
  const [erro, setErro] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);

  useLayoutEffect(() => {
    const d = janela.current!;
    const focoAntes = document.activeElement;
    let viva = true;
    const porCima = () => {
      if (!viva) return;
      if (d.open) d.close();
      d.showModal();
      // O e-mail vem primeiro e é só leitura: o foco vai para o campo que falta.
      d.querySelector<HTMLInputElement>('input:not([readonly])')?.focus();
    };
    porCima();
    // O "voltar" do celular pode abrir outra janela da tela coberta, e o Esc insistente fecha esta: ela volta para cima.
    const olheiro = new MutationObserver((ms) => ms.some((m) => m.target !== d && (m.target as Element).matches('dialog[open]')) && porCima());
    olheiro.observe(document.body, { subtree: true, attributes: true, attributeFilter: ['open'] });
    const aoFechar = () => !d.open && porCima();
    d.addEventListener('close', aoFechar);
    return () => {
      viva = false;
      olheiro.disconnect();
      d.removeEventListener('close', aoFechar);
      d.close();
      // A tela só volta a aceitar foco depois que deixa de estar escondida.
      setTimeout(() => focoAntes instanceof HTMLElement && focoAntes.isConnected && focoAntes.focus({ preventScroll: true }));
    };
  }, []);

  async function enviar(e: FormEvent) {
    e.preventDefault();
    if (!backend) return;
    setEnviando(true);
    setErro(null);
    try {
      if (falta === 'senha') {
        if (!valor) throw new Error('Digite a senha.');
        await backend.entrar(email, valor);
      } else await backend.duasEtapas?.verificar(valor);
      recarregar();
    } catch (falha) {
      setErro(mensagemDe(falha, 'Não foi possível entrar.'));
    } finally {
      setValor('');
      setEnviando(false);
    }
  }

  async function encerrar() {
    const n = fila.itens.length;
    const guardadas = n === 0 ? '' : n === 1 ? ' A ficha guardada neste aparelho também é apagada.' : ` As ${n} fichas guardadas neste aparelho também são apagadas.`;
    if (!window.confirm(`Sair do app? O que não foi salvo nesta tela será perdido.${guardadas}`)) return;
    try {
      await sair();
      await fila.apagarTudo().catch(() => undefined);
    } catch (falha) {
      setErro(`Você ainda não saiu. ${mensagemDe(falha, 'Tente de novo.')}`);
    }
  }

  return (
    <dialog ref={janela} className="janela-sair janela-sessao" aria-labelledby="titulo-sessao" onCancel={(e) => e.preventDefault()}>
      <h2 id="titulo-sessao">{falta === 'senha' ? 'Entre de novo para continuar' : 'Digite o código para continuar'}</h2>
      <p>
        {falta === 'senha' ? 'Sua sessão foi encerrada.' : 'Sua conta agora pede o código do aplicativo autenticador.'} O que você preencheu continua nesta tela.
      </p>
      <form className="form-entrar" onSubmit={enviar} noValidate>
        <label>
          E-mail
          <input type="email" value={email} readOnly autoComplete="username" />
        </label>
        <label>
          {falta === 'senha' ? 'Senha' : 'Código de 6 números'}
          {falta === 'senha' ? (
            <input type="password" autoComplete="current-password" value={valor} onChange={(e) => setValor(e.target.value)} />
          ) : (
            <input inputMode="numeric" autoComplete="one-time-code" maxLength={7} value={valor} onChange={(e) => setValor(e.target.value)} />
          )}
        </label>
        {(erro ?? erroSessao) && (
          <p className="erro" role="alert">
            {erro ?? erroSessao}
          </p>
        )}
        <div className="acoes-linha">
          <Botao tom="primario" type="submit" disabled={enviando}>
            {enviando ? 'Entrando…' : 'Continuar'}
          </Botao>
          <Botao disabled={enviando} onClick={() => void encerrar()}>
            Não sou eu: sair
          </Botao>
        </div>
      </form>
    </dialog>
  );
}
