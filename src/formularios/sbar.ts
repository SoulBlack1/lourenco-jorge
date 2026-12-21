/*
 * SBAR (Situação, Breve histórico, Avaliação, Recomendação) para passagem de plantão.
 *
 * Não é escala: é uma estrutura de comunicação entre profissionais (Haig, Sutton e
 * Whittington, 2006). Os campos abaixo são do app; não reproduzem a ficha do site.
 */
import type { Referencia } from '../escalas/tipos';

export interface CampoSbar {
  id: string;
  rotulo: string;
  ajuda?: string;
}

export interface SecaoSbar {
  letra: 'S' | 'B' | 'A' | 'R';
  titulo: string;
  campos: CampoSbar[];
}

export const secoesSbar: SecaoSbar[] = [
  {
    letra: 'S',
    titulo: 'Situação',
    campos: [
      { id: 'motivo', rotulo: 'O que está acontecendo agora', ajuda: 'Motivo da internação ou da comunicação.' },
      { id: 'sinais_vitais', rotulo: 'Sinais vitais e queixa atual' },
    ],
  },
  {
    letra: 'B',
    titulo: 'Breve histórico',
    campos: [
      { id: 'diagnostico', rotulo: 'Diagnóstico e comorbidades' },
      { id: 'alergias', rotulo: 'Alergias' },
      { id: 'dispositivos', rotulo: 'Dispositivos, acessos e suporte ventilatório' },
      { id: 'medicacoes', rotulo: 'Antibióticos e medicações relevantes' },
      { id: 'isolamento', rotulo: 'Isolamento e culturas' },
    ],
  },
  {
    letra: 'A',
    titulo: 'Avaliação',
    campos: [
      { id: 'avaliacao', rotulo: 'O que você acha que está acontecendo', ajuda: 'Inclua escalas aplicadas (Braden, Morse, Glasgow...).' },
      { id: 'riscos', rotulo: 'Riscos identificados' },
    ],
  },
  {
    letra: 'R',
    titulo: 'Recomendação',
    campos: [
      { id: 'recomendacao', rotulo: 'O que precisa ser feito e por quem' },
      { id: 'pendencias', rotulo: 'Exames e pareceres pendentes' },
    ],
  },
];

export const referenciaSbar: Referencia = {
  papel: 'original',
  autores: 'Haig KM, Sutton S, Whittington J',
  ano: 2006,
  titulo: 'SBAR: a shared mental model for improving communication between clinicians',
  periodico: 'Joint Commission Journal on Quality and Patient Safety',
  volume: '32(3)',
  paginas: '167-175',
  pmid: '16617948',
  doi: '10.1016/s1553-7250(06)32022-3',
};

/** Monta o texto da passagem de plantão, só com os campos preenchidos. */
export function textoSbar(valores: Record<string, string>): string {
  const blocos: string[] = [];
  for (const secao of secoesSbar) {
    const linhas = secao.campos
      .map((c) => [c, valores[c.id]?.trim() ?? ''] as const)
      .filter(([, v]) => v !== '')
      .map(([c, v]) => `- ${c.rotulo}: ${v}`);
    if (linhas.length) blocos.push(`${secao.letra} · ${secao.titulo}\n${linhas.join('\n')}`);
  }
  return blocos.join('\n\n');
}
