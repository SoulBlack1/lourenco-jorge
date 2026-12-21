import { formatarReferencia, linkDoi, linkPubmed, ROTULO_PAPEL } from '../escalas/citacao';
import type { DefinicaoEscala } from '../escalas/tipos';

export function Citacao({ escala }: { escala: DefinicaoEscala }) {
  return (
    <section className="citacao" aria-labelledby="titulo-citacao">
      <h2 id="titulo-citacao">Autores e referências</h2>
      <p className="direitos">{escala.direitos}</p>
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
    </section>
  );
}
