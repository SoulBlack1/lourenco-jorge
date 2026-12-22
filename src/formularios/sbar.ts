/*
 * SBAR (Situação, Breve histórico, Avaliação, Recomendação) para passagem de plantão.
 *
 * Não é escala: é uma estrutura de comunicação entre profissionais (Haig, Sutton e
 * Whittington, 2006). Os campos abaixo são do app; não reproduzem a ficha do site.
 */
import { formatarNumero } from '../escalas/apresentacao';
import { amplitudeDaEscala, diaDeInternacao, formatarData, formatarVariacao, type ResumoEscala } from '../escalas/evolucao';
import { lerVariacao } from '../escalas/sentido';
import type { Referencia } from '../escalas/tipos';
import type { Paciente, Reavaliacao } from '../lib/tipos-dados';
import type { FichaPlantao } from './plantao';
import { sbarDaFicha } from './reaproveitar';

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

/** Uma linha por escala: último valor, data, faixa e variação desde a anterior. */
function linhaDaEscala(r: ResumoEscala): string {
  const regra = r.escala.pontuacao?.modo === 'regra';
  const amp = amplitudeDaEscala(r.escala);
  const valor = regra ? r.ultimo.rotulo.replace(/\.$/, '') : `${r.ultimo.rotulo}${amp.tetoDoCampo ? '' : ` (escala de ${formatarNumero(amp.minimo)} a ${formatarNumero(amp.maximo)})`}`;
  const faixa = !regra && r.ultimo.faixa ? `, ${r.ultimo.faixa.replace(/\.$/, '')}` : '';
  const leitura = lerVariacao(r.escala, r.variacaoUltima);
  const variacao = !regra && r.variacaoUltima !== null ? `; ${formatarVariacao(r.variacaoUltima)} desde a anterior${leitura ? ` (${leitura.rotulo.toLowerCase()})` : ''}` : '';
  return `${r.escala.sigla ?? r.escala.nome}: ${valor}${faixa}, em ${formatarData(r.ultimo.x)}${variacao}`;
}

/** O que o app já sabe do paciente, para começar a passagem de plantão. O profissional revisa e completa. */
export function preencherSbar(paciente: Paciente, resumos: ResumoEscala[], prazos: Reavaliacao[], hoje = new Date(), ficha: FichaPlantao | null = null): Record<string, string> {
  const dia = diaDeInternacao(paciente.dataInternacao, hoje, paciente.dataAlta);
  const valores: Record<string, string> = {
    motivo: [`Prontuário ${paciente.prontuario}`, paciente.leito && `leito ${paciente.leito}`, dia !== null && `D${dia} de internação`].filter(Boolean).join(', ') + '.',
  };
  if (resumos.length > 0) valores.avaliacao = [...resumos].sort((a, b) => b.ultimo.x - a.ultimo.x).map(linhaDaEscala).join('\n');
  const atrasadas = prazos.filter((p) => new Date(p.venceEm) < hoje).map((p) => resumos.find((r) => r.escala.id === p.escalaId)?.escala.sigla ?? p.escalaId);
  if (atrasadas.length > 0) valores.recomendacao = `Reavaliar: ${atrasadas.join(', ')} (prazo vencido).`;
  // A ficha completa: não substitui o que veio das avaliações.
  for (const [id, texto] of Object.entries(ficha ? sbarDaFicha(ficha) : {})) valores[id] = valores[id] ? `${valores[id]}\n${texto}` : texto;
  return valores;
}
