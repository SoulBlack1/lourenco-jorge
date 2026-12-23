/*
 * SBAR (Situação, Breve histórico, Avaliação, Recomendação) para passagem de plantão.
 *
 * Não é escala: é uma estrutura de comunicação entre profissionais (Haig, Sutton e
 * Whittington, 2006). Os campos abaixo são do app; não reproduzem a ficha do site.
 */
import { BUNDLE_PAV } from '../escalas/bundle-pav';
import { diaLocal } from '../lib/validacao';
import { pavDaUltima } from './pav';
import { formatarNumero } from '../escalas/apresentacao';
import { amplitudeDaEscala, diaDeInternacao, formatarData, formatarVariacao, type ResumoEscala } from '../escalas/evolucao';
import { lerVariacao } from '../escalas/sentido';
import type { Referencia } from '../escalas/tipos';
import type { Paciente, Reavaliacao } from '../lib/tipos-dados';
import { PALAVRA, resumirAlertas, textoFaixa, type Alerta, type FaixaUnidade } from './alertas';
import { lerVarias, type FichaPlantao } from './plantao';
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
  // Checklist não é escala: sem variação nem faixa.
  if (r.escala.rotuloResultado) return `${r.escala.sigla ?? r.escala.nome}: ${formatarNumero(r.ultimo.y)} de ${formatarNumero(amplitudeDaEscala(r.escala).maximo)} ${r.escala.rotuloResultado.toLowerCase()}, em ${formatarData(r.ultimo.x)}`;
  const regra = r.escala.pontuacao?.modo === 'regra';
  const amp = amplitudeDaEscala(r.escala);
  const valor = regra ? r.ultimo.rotulo.replace(/\.$/, '') : `${r.ultimo.rotulo}${amp.tetoDoCampo ? '' : ` (escala de ${formatarNumero(amp.minimo)} a ${formatarNumero(amp.maximo)})`}`;
  const faixa = !regra && r.ultimo.faixa ? `, ${r.ultimo.faixa.replace(/\.$/, '')}` : '';
  // Com itens diferentes respondidos nas duas vezes, a conta não diz melhora nem piora.
  const leitura = r.ultimaComparavel ? lerVariacao(r.escala, r.variacaoUltima) : null;
  const variacao = !regra && r.variacaoUltima !== null ? `; ${formatarVariacao(r.variacaoUltima)} desde a anterior${leitura ? ` (${leitura.rotulo.toLowerCase()})` : r.ultimaComparavel ? '' : ' (itens respondidos diferentes)'}` : '';
  return `${r.escala.sigla ?? r.escala.nome}: ${valor}${faixa}, em ${formatarData(r.ultimo.x)}${variacao}`;
}

const diaMes = (iso: string) => iso.split('-').reverse().slice(0, 2).join('/');

/**
 * Valores da ficha fora da faixa, críticos primeiro, com o dia da coleta. São os mesmos alertas da ficha.
 * As hipóteses da gasometria ficam de fora: são sugestão do app, não achado de quem passa o plantão.
 */
export function alertasNoSbar(ficha: FichaPlantao, faixas: FaixaUnidade[] = []): string[] {
  const { alertas, referencias } = resumirAlertas(ficha.dados, ficha.dia, faixas);
  const item = (a: Alerta) => {
    const ref = referencias.get(a.id)!;
    const situacao = a.avaliacao.situacao === 'normal' ? '' : `, ${PALAVRA[a.avaliacao.situacao]}`;
    return `${a.rotulo} ${a.texto}${ref.unidade && ` ${ref.unidade}`}${situacao} (ref. ${textoFaixa(ref)}${ref.daUnidade ? ', da unidade' : ''}${a.data ? `; coleta de ${diaMes(a.data)}` : ''})`;
  };
  const linha = (titulo: string, lista: Alerta[]) => (lista.length > 0 ? [`${titulo} (ficha de ${diaMes(ficha.dia)}): ${lista.map(item).join('; ')}`] : []);
  return [...linha('Valores críticos', alertas.filter((a) => a.avaliacao.critico)), ...linha('Outros fora da faixa', alertas.filter((a) => !a.avaliacao.critico))];
}

/** O que foi feito e observado no plantão, com o dia da ficha. */
function plantaoNoSbar(ficha: FichaPlantao): string[] {
  const v = ficha.dados.valores;
  const partes = [
    v.mobilidade && `mobilidade: ${lerVarias(v.mobilidade).join(', ')}`,
    (v.secrecao || v.secrecaoAspecto) && `secreção traqueal: ${[v.secrecao, v.secrecaoAspecto].filter(Boolean).join(', ')}`,
    v.hd && `hemodiálise: ${v.hd}`,
  ].filter(Boolean);
  return partes.length > 0 ? [`No plantão (ficha de ${diaMes(ficha.dia)}): ${partes.join('; ')}`] : [];
}

/** O que o app já sabe do paciente, para começar a passagem de plantão. O profissional revisa e completa. */
export function preencherSbar(paciente: Paciente, resumos: ResumoEscala[], prazos: Reavaliacao[], hoje = new Date(), ficha: FichaPlantao | null = null, faixas: FaixaUnidade[] = []): Record<string, string> {
  const dia = diaDeInternacao(paciente.dataInternacao, hoje, paciente.dataAlta);
  const valores: Record<string, string> = {
    motivo: [`Prontuário ${paciente.prontuario}`, paciente.leito && `leito ${paciente.leito}`, dia !== null && `D${dia} de internação`].filter(Boolean).join(', ') + '.',
  };
  if (resumos.length > 0) valores.avaliacao = [...resumos].sort((a, b) => b.ultimo.x - a.ultimo.x).map(linhaDaEscala).join('\n');
  const atrasadas = prazos.filter((p) => new Date(p.venceEm) < hoje).map((p) => resumos.find((r) => r.escala.id === p.escalaId)?.escala.sigla ?? p.escalaId);
  if (atrasadas.length > 0) valores.recomendacao = `Reavaliar: ${atrasadas.join(', ')} (prazo vencido).`;
  // A ficha completa: não substitui o que veio das avaliações.
  for (const [id, texto] of Object.entries(ficha ? sbarDaFicha(ficha) : {})) valores[id] = valores[id] ? `${valores[id]}\n${texto}` : texto;
  if (ficha) {
    valores.avaliacao = [...alertasNoSbar(ficha, faixas), valores.avaliacao, ...plantaoNoSbar(ficha)].filter(Boolean).join('\n');
    const pav = pavDaUltima(ficha);
    if (pav) {
      const feito = resumos.some((x) => x.escala.id === BUNDLE_PAV && diaLocal(new Date(x.ultimo.x)) === diaLocal(hoje));
      const falta = pav.faltaEot ? 'Preencher a Data da EOT na ficha.' : feito ? '' : 'Fazer o checklist de prevenção de PAV de hoje.';
      if (falta) valores.recomendacao = [falta, valores.recomendacao].filter(Boolean).join('\n');
    }
    if (ficha.dados.valores.tre) valores.dispositivos = [valores.dispositivos, `TRE: ${ficha.dados.valores.tre}`].filter(Boolean).join('\n');
  }
  return valores;
}
