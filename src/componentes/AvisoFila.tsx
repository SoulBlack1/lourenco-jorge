import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useFila } from '../lib/fila';

/** Faixa no topo de todas as telas enquanto houver ficha guardada no aparelho. */
export function AvisoFila() {
  const { itens, tentar } = useFila();
  const [tentando, setTentando] = useState(false);
  if (itens.length === 0) return null;
  const precisam = itens.filter((i) => i.situacao !== 'aguardando');
  const aguardam = itens.length - precisam.length;
  return (
    <div className="faixa-demo faixa-conexao" role="status">
      <span>
        {aguardam > 0 && (
          <>
            <strong>{aguardam === 1 ? '1 ficha guardada neste aparelho' : `${aguardam} fichas guardadas neste aparelho`}, ainda não enviada{aguardam > 1 && 's'}.</strong>{' '}
            O envio é automático quando a rede volta, com o app aberto.{' '}
          </>
        )}
        {precisam.map((i) => (
          <span key={i.id}>
            <strong>
              <Link to={`/plantao/${i.ficha.pacienteId}`}>{i.rotulo}</Link>:
            </strong>{' '}
            {i.situacao === 'conflito' ? 'outra pessoa salvou uma ficha antes da sua. Abra para decidir.' : `o banco recusou a ficha guardada. ${i.motivo ?? ''}`}{' '}
          </span>
        ))}
      </span>
      {itens.some((i) => i.situacao !== 'conflito') && <button
        type="button"
        className="botao-topo"
        disabled={tentando}
        onClick={() => {
          setTentando(true);
          void tentar().finally(() => setTentando(false));
        }}
      >
        {tentando ? 'Enviando…' : 'Enviar agora'}
      </button>}
    </div>
  );
}
