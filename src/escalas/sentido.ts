import { formatarNumero } from './apresentacao';
import type { DefinicaoEscala } from './tipos';

/*
 * Sentido clínico da mudança de cada escala, para o app dizer se a variação é de melhora ou de piora.
 *
 * O sentido vem do resumo de interpretação que a própria definição da escala já traz. Escalas em que o
 * melhor valor depende da meta (sedação) ou que são só um código ficam neutras: o app mostra a variação e não opina.
 * A diferença mínima só existe onde a definição da escala já cita a fonte. Mudança aqui é decisão clínica.
 */

export type Sentido = 'maior-melhor' | 'menor-melhor' | 'neutro';

export interface SentidoEscala {
  sentido: Sentido;
  /** Menor variação importante para o paciente, com fonte. `de` e `ate` iguais quando é um valor só. */
  diferencaMinima?: { de: number; ate: number; fonte: string };
}

export const sentidos: Record<string, SentidoEscala> = {
  perme: { sentido: 'maior-melhor', diferencaMinima: { de: 7, ate: 7, fonte: 'Nawa et al., 2023' } },
  ims: { sentido: 'maior-melhor' },
  'fss-icu': { sentido: 'maior-melhor', diferencaMinima: { de: 2, ate: 5, fonte: 'Huang et al., 2016' } },
  cpax: { sentido: 'maior-melhor' },
  'mrc-ss': { sentido: 'maior-melhor' },
  'preensao-palmar': { sentido: 'maior-melhor' },
  glasgow: { sentido: 'maior-melhor' },
  braden: { sentido: 'maior-melhor' },
  barthel: { sentido: 'maior-melhor' },
  katz: { sentido: 'maior-melhor' },
  berg: { sentido: 'maior-melhor' },
  tinetti: { sentido: 'maior-melhor' },
  meem: { sentido: 'maior-melhor' },
  moca: { sentido: 'maior-melhor' },
  bps: { sentido: 'menor-melhor' },
  'dor-numerica': { sentido: 'menor-melhor' },
  'curb-65': { sentido: 'menor-melhor' },
  nihss: { sentido: 'menor-melhor' },
  'apache-ii': { sentido: 'menor-melhor' },
  cornell: { sentido: 'menor-melhor' },
  'cam-icu': { sentido: 'menor-melhor' },
  fugulin: { sentido: 'menor-melhor' },
  perroca: { sentido: 'menor-melhor' },
  // A meta de sedação é da prescrição: subir pode ser bom ou ruim.
  rass: { sentido: 'neutro' },
  ramsay: { sentido: 'neutro' },
  // Checklist de cuidados da equipe: não mede o paciente.
  'bundle-pav': { sentido: 'neutro' },
  // Código de três eixos, não uma nota.
  wifi: { sentido: 'neutro' },
};

export interface LeituraVariacao {
  tom: 'melhora' | 'piora';
  /** "Melhora" ou "Piora". */
  rotulo: string;
  /** Comparação com a diferença mínima, quando a escala tem uma com fonte. */
  detalhe: string | null;
}

/** Lê uma variação. `null` quando não mudou ou quando a escala é neutra. */
export function lerVariacao(escala: DefinicaoEscala, variacao: number | null): LeituraVariacao | null {
  const s = sentidos[escala.id];
  if (!s || s.sentido === 'neutro' || !variacao) return null;
  const melhora = s.sentido === 'maior-melhor' ? variacao > 0 : variacao < 0;
  const d = s.diferencaMinima;
  const tamanho = Math.abs(variacao);
  let detalhe: string | null = null;
  if (d) {
    const valor = d.de === d.ate ? formatarNumero(d.de) : `${formatarNumero(d.de)} a ${formatarNumero(d.ate)}`;
    const posicao = tamanho < d.de ? 'abaixo da' : tamanho >= d.ate ? 'atinge a' : 'dentro da faixa da';
    detalhe = `${posicao} diferença mínima importante (${valor} pontos; ${d.fonte})`;
  }
  return { tom: melhora ? 'melhora' : 'piora', rotulo: melhora ? 'Melhora' : 'Piora', detalhe };
}
