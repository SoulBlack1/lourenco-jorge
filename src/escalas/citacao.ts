import type { Referencia } from './tipos';

export const ROTULO_PAPEL: Record<Referencia['papel'], string> = {
  original: 'Escala original',
  'validacao-brasileira': 'Tradução, adaptação e validação brasileira',
  propriedades: 'Propriedades clínicas',
  'ponto-de-corte': 'Ponto de corte',
  outra: 'Outra referência',
};

/** Formata uma referência no estilo Vancouver simplificado. */
export function formatarReferencia(r: Referencia): string {
  const partes = [`${r.autores}.`, `${r.titulo}.`, `${r.periodico}.`];
  let ano = `${r.ano}`;
  if (r.volume) ano += `;${r.volume}`;
  if (r.paginas) ano += `:${r.paginas}`;
  partes.push(`${ano}.`);
  if (r.pmid) partes.push(`PMID: ${r.pmid}.`);
  if (r.doi) partes.push(`DOI: ${r.doi}.`);
  return partes.join(' ');
}

export function linkDoi(doi: string): string {
  return `https://doi.org/${doi}`;
}

export function linkPubmed(pmid: string): string {
  return `https://pubmed.ncbi.nlm.nih.gov/${pmid}/`;
}
