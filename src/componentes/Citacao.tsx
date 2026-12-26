import { formatarReferencia, linkDoi, linkPubmed, ROTULO_PAPEL } from '../escalas/citacao';
import { todosOsItens } from '../escalas/pontuacao';
import type { DefinicaoEscala } from '../escalas/tipos';

export function Citacao({ escala }: { escala: DefinicaoEscala }) {
  const editados = todosOsItens(escala).filter((i) => i.edicao).length;
  return (
    <section className="citacao" aria-labelledby="titulo-citacao">
      <h2 id="titulo-citacao">Autores e referências</h2>
      <p className="direitos">{escala.direitos}</p>
      {editados > 0 && (
        <p>
          <strong>Texto editado pela coordenação</strong> em {editados === 1 ? '1 item' : `${editados} itens`}. Pontos e faixas são os da escala original.
        </p>
      )}
      <details>
        <summary>
          Ver {escala.referencias.length === 1 ? 'a referência completa' : `as ${escala.referencias.length} referências completas`}
        </summary>
      <ul>
        {escala.referencias.map((r) => (
          <li key={r.doi ?? r.titulo}>
            <strong>{ROTULO_PAPEL[r.papel]}:</strong> {formatarReferencia(r)}{' '}
            {r.doi && (
              <a href={linkDoi(r.doi)} target="_blank" rel="noreferrer">
                DOI
              </a>
            )}
            {r.doi && r.pmid && ' · '}
            {r.pmid && (
              <a href={linkPubmed(r.pmid)} target="_blank" rel="noreferrer">
                PubMed
              </a>
            )}
          </li>
        ))}
      </ul>
      </details>
    </section>
  );
}
