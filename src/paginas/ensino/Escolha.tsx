import { useId } from 'react';

const LETRAS = 'ABCDE';

/** Alternativas de pergunta e de caso. Depois da resposta, todas mostram o porquê. */
export function Escolha({ nome, opcoes, certa, escolhida, onEscolher }: { nome: string; opcoes: { texto: string; porque: string }[]; certa: number; escolhida: number | null; onEscolher: (i: number) => void }) {
  const id = useId();
  const respondida = escolhida !== null;
  return (
    <>
      <ol className="alternativas" aria-label={nome}>
        {opcoes.map((o, i) => {
          const estado = !respondida ? '' : i === certa ? 'certa' : i === escolhida ? 'errada' : 'outra';
          return (
            <li key={o.texto} className={estado}>
              <button type="button" onClick={() => onEscolher(i)} disabled={respondida} aria-describedby={respondida && o.porque ? `${id}-${i}` : undefined}>
                <span className="alternativa-letra" aria-hidden="true">{estado === 'certa' ? '✓' : estado === 'errada' ? '✕' : LETRAS[i]}</span>
                <span>
                  {o.texto}
                  {respondida && i === certa && <span className="visualmente-oculto"> (resposta certa)</span>}
                  {respondida && i === escolhida && i !== certa && <span className="visualmente-oculto"> (sua resposta, errada)</span>}
                </span>
              </button>
              {respondida && o.porque && <p id={`${id}-${i}`}>{o.porque}</p>}
            </li>
          );
        })}
      </ol>
      <p role="status" className={respondida ? `resultado-escolha ${escolhida === certa ? 'bom' : 'ruim'}` : 'visualmente-oculto'}>
        {respondida && (escolhida === certa ? 'Certo.' : `Não é essa. A certa é a ${LETRAS[certa]}.`)}
      </p>
    </>
  );
}
