import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useFila } from '../lib/fila';

const dataCurta = (iso: string) => new Date(iso).toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' });

/** Fichas guardadas que passaram do prazo: o texto já foi apagado, e a pessoa precisa saber que não chegou ao plantão. */
function AvisoVencidas() {
  const { vencidas, dispensarVencidas } = useFila();
  if (vencidas.length === 0) return null;
  return (
    <div className="faixa-demo" role="status">
      <span>
        {vencidas.map((v) => (
          <span key={v.id}>
            <strong>A ficha guardada neste aparelho em {dataCurta(v.guardadaEm)} venceu e não foi enviada.</strong> O texto foi apagado depois de 48 horas.{' '}
            {v.pacienteId && <Link to={`/plantao/${v.pacienteId}`}>Conferir o plantão deste paciente</Link>}{' '}
          </span>
        ))}
      </span>
      <button type="button" className="botao-topo" onClick={() => void dispensarVencidas()}>
        Entendi
      </button>
    </div>
  );
}

/** Faixa no topo de todas as telas enquanto houver ficha guardada no aparelho. */
export function AvisoFila() {
  return (
    <>
      <AvisoVencidas />
      <AvisoGuardadas />
    </>
  );
}

function AvisoGuardadas() {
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
            {i.situacao === 'conflito' ? 'há no banco uma versão mais nova que a sua. Abra para decidir.' : `o banco recusou a ficha guardada. ${i.motivo ?? ''}`}{' '}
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
