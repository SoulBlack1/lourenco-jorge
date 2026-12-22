import { useLayoutEffect, useRef } from 'react';

interface Props {
  salvando: boolean;
  onFicar: () => void;
  onDescartar: () => void;
  onSalvar: () => void;
}

/** Pergunta antes de sair da ficha com texto não salvo. */
export function JanelaSair({ salvando, onFicar, onDescartar, onSalvar }: Props) {
  const janela = useRef<HTMLDialogElement>(null);
  useLayoutEffect(() => {
    const d = janela.current;
    d?.showModal();
    return () => d?.close();
  }, []);
  return (
    <dialog
      ref={janela}
      className="janela-sair"
      aria-labelledby="titulo-sair"
      onCancel={(e) => {
        e.preventDefault();
        if (!salvando) onFicar();
      }}
    >
      <h2 id="titulo-sair">A ficha tem mudanças não salvas</h2>
      <p>Se você sair agora sem salvar, o que escreveu será perdido.</p>
      <div className="acoes-linha">
        <button type="button" className="botao botao-primario" disabled={salvando} onClick={onSalvar}>
          {salvando ? 'Salvando…' : 'Salvar e sair'}
        </button>
        <button type="button" className="botao" disabled={salvando} onClick={onFicar}>
          Continuar na ficha
        </button>
        <button type="button" className="botao" disabled={salvando} onClick={onDescartar}>
          Sair sem salvar
        </button>
      </div>
    </dialog>
  );
}
