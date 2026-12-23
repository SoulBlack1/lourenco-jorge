import { formatarNumero } from './apresentacao';
import { ehNumerico, pontuacaoMaxima, pontuacaoMinima, todosOsItens } from './pontuacao';
import { comparaveis } from './preenchimento';
import type { DefinicaoEscala, FaixaInterpretacao } from './tipos';
import type { AvaliacaoSalva } from '../lib/tipos-dados';

/*
 * Funções da evolução do paciente ao longo do tempo (gráficos e resumos).
 * Só leem as avaliações já gravadas e a definição da escala; nenhum escore é recalculado aqui.
 */

export interface PontoEvolucao {
  avaliacaoId: string;
  /** Instante da avaliação em ms. */
  x: number;
  y: number;
  /** Valor como aparece na tela (ex.: "−3", "12,4 kg", "Positivo"). */
  rotulo: string;
  faixa: string | null;
  avaliadorNome: string | null;
  observacoes: string | null;
}

export interface Amplitude {
  minimo: number;
  maximo: number;
  /** Verdadeiro quando o teto veio do limite do campo, não de um escore máximo (ex.: preensão em kg). */
  tetoDoCampo: boolean;
}

/**
 * Faixa de valores do eixo vertical de uma escala. Para escalas medidas sem teto clínico
 * (preensão em kg), usa o limite do campo que dá o resultado.
 */
export function amplitudeDaEscala(escala: DefinicaoEscala): Amplitude {
  const minimo = pontuacaoMinima(escala);
  const maximo = pontuacaoMaxima(escala);
  if (maximo !== null) return { minimo, maximo, tetoDoCampo: false };
  const modo = escala.pontuacao;
  const itens = todosOsItens(escala).filter((i) => (modo?.modo === 'item' ? i.id === modo.itemId : true));
  const teto = Math.max(...itens.filter(ehNumerico).map((i) => i.maximo));
  return { minimo, maximo: Number.isFinite(teto) ? teto : minimo + 1, tetoDoCampo: true };
}

/** Faixa de interpretação de um valor já gravado (só consulta; não recalcula escore). */
export function faixaDoValor(escala: DefinicaoEscala, valor: number): FaixaInterpretacao | undefined {
  return escala.interpretacao.faixas.find((f) => valor >= f.minimo && valor <= f.maximo);
}

/** Texto de um valor gravado, com a mesma regra da tela de lançamento. */
export function rotuloDoValor(escala: DefinicaoEscala, valor: number, faixaGravada?: string | null): string {
  if (escala.pontuacao?.modo === 'regra') {
    const faixa = faixaGravada ?? faixaDoValor(escala, valor)?.texto;
    if (faixa) return faixa;
  }
  const unidade = escala.unidade ? ` ${escala.unidade}` : '';
  return `${formatarNumero(valor)}${unidade}`;
}

/** Pontos de uma escala em ordem de data. */
export function serieDaEscala(escala: DefinicaoEscala, avaliacoes: AvaliacaoSalva[]): PontoEvolucao[] {
  return avaliacoes
    .filter((a) => a.escalaId === escala.id)
    .map((a) => ({
      avaliacaoId: a.id,
      x: new Date(a.avaliadoEm).getTime(),
      y: a.pontuacaoTotal,
      rotulo: rotuloDoValor(escala, a.pontuacaoTotal, a.faixaTexto),
      faixa: a.faixaTexto ?? faixaDoValor(escala, a.pontuacaoTotal)?.texto ?? null,
      avaliadorNome: a.avaliadorNome,
      observacoes: a.observacoes,
    }))
    .sort((p, q) => p.x - q.x);
}

export interface BandaFaixa {
  texto: string;
  /** Limites no eixo vertical (já presos à amplitude). */
  de: number;
  ate: number;
  /** Posição da faixa na ordem crescente, para o tom de fundo. */
  ordem: number;
}

/**
 * Faixas de interpretação como bandas de fundo do gráfico. Cada ponto inteiro ocupa
 * meio ponto para cada lado, para que faixas vizinhas se encostem (ex.: 0–10 e 11–20).
 */
export function bandasDaEscala(escala: DefinicaoEscala, amplitude = amplitudeDaEscala(escala)): BandaFaixa[] {
  return [...escala.interpretacao.faixas]
    .sort((a, b) => a.minimo - b.minimo)
    .map((f, ordem) => ({
      texto: f.texto,
      de: Math.max(f.minimo - 0.5, amplitude.minimo),
      ate: Math.min(f.maximo + 0.5, amplitude.maximo),
      ordem,
    }))
    .filter((b) => b.ate > b.de);
}

/** Valor em % da amplitude da escala (0 = mínimo, 100 = máximo), para comparar escalas num só eixo. */
export function normalizar(valor: number, amplitude: Amplitude): number {
  const largura = amplitude.maximo - amplitude.minimo;
  if (largura <= 0) return 0;
  const p = ((valor - amplitude.minimo) / largura) * 100;
  return Math.min(Math.max(p, 0), 100);
}

/** Marcas "redondas" do eixo numérico (passos de 1, 2 ou 5 × 10ⁿ), no máximo ~`alvo` marcas. */
export function ticksNumericos(minimo: number, maximo: number, alvo = 5): number[] {
  if (!(maximo > minimo)) return [minimo];
  const bruto = (maximo - minimo) / alvo;
  const potencia = 10 ** Math.floor(Math.log10(bruto));
  const passo = [1, 2, 5, 10].map((m) => m * potencia).find((p) => p >= bruto) ?? 10 * potencia;
  const inteiro = Math.max(passo, Number.isInteger(minimo) && Number.isInteger(maximo) ? 1 : 0);
  const inicio = Math.ceil(minimo / inteiro) * inteiro;
  const marcas: number[] = [];
  for (let v = inicio; v <= maximo + 1e-9; v += inteiro) marcas.push(Number(v.toFixed(6)));
  return marcas;
}

const DIA_MS = 24 * 60 * 60 * 1000;

/** Domínio do eixo de datas, com folga nas pontas; um ponto só fica no centro de um dia. */
export function dominioDatas(xs: number[]): [number, number] {
  if (xs.length === 0) return [0, DIA_MS];
  const min = Math.min(...xs);
  const max = Math.max(...xs);
  if (max - min < DIA_MS) return [min - DIA_MS / 2, max + DIA_MS / 2];
  const folga = (max - min) * 0.05;
  return [min - folga, max + folga];
}

/** Marcas do eixo de datas, em dias inteiros (meia-noite local), no máximo ~`alvo`. */
export function ticksDatas(inicio: number, fim: number, alvo = 5): number[] {
  const dias = Math.max(1, Math.ceil((fim - inicio) / DIA_MS));
  const passoDias = [1, 2, 3, 7, 14, 30, 60, 90].find((p) => dias / p <= alvo) ?? Math.ceil(dias / alvo);
  const primeiro = new Date(inicio);
  primeiro.setHours(0, 0, 0, 0);
  if (primeiro.getTime() < inicio) primeiro.setDate(primeiro.getDate() + 1);
  const marcas: number[] = [];
  for (const d = primeiro; d.getTime() <= fim; d.setDate(d.getDate() + passoDias)) marcas.push(d.getTime());
  return marcas;
}

export function formatarData(ms: number, comAno = false): string {
  return new Date(ms).toLocaleDateString('pt-BR', comAno ? { day: '2-digit', month: '2-digit', year: 'numeric' } : { day: '2-digit', month: '2-digit' });
}

export function formatarDataHora(ms: number): string {
  return new Date(ms).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' });
}

export interface ResumoEscala {
  escala: DefinicaoEscala;
  pontos: PontoEvolucao[];
  primeiro: PontoEvolucao;
  ultimo: PontoEvolucao;
  /** Diferença do último para o anterior; `null` com uma avaliação só. */
  variacaoUltima: number | null;
  /** Diferença do último para o primeiro; `null` com uma avaliação só. */
  variacaoTotal: number | null;
  /** Falso quando os itens respondidos não são os mesmos: a diferença não vale como melhora ou piora. */
  ultimaComparavel: boolean;
  totalComparavel: boolean;
  /** Avaliações (id) em que os itens respondidos não são os mesmos da anterior. */
  naoComparaveis: Set<string>;
}

/**
 * Uma linha por escala aplicada ao paciente, na ordem da primeira aplicação.
 * Avaliações anuladas e escalas que não existem mais no app (id desconhecido) ficam de fora.
 */
export function resumoPorEscala(todas: AvaliacaoSalva[], buscar: (id: string) => DefinicaoEscala | undefined): ResumoEscala[] {
  const avaliacoes = todas.filter((a) => !a.anulacao);
  const ordem: string[] = [];
  for (const a of [...avaliacoes].sort((p, q) => p.avaliadoEm.localeCompare(q.avaliadoEm))) {
    if (!ordem.includes(a.escalaId)) ordem.push(a.escalaId);
  }
  const resumos: ResumoEscala[] = [];
  const porId = new Map(avaliacoes.map((a) => [a.id, a.respostas]));
  const respostasDe = (p: PontoEvolucao) => porId.get(p.avaliacaoId) ?? {};
  for (const id of ordem) {
    const escala = buscar(id);
    if (!escala) continue;
    const pontos = serieDaEscala(escala, avaliacoes);
    const primeiro = pontos[0];
    const ultimo = pontos[pontos.length - 1];
    if (!primeiro || !ultimo) continue;
    const anterior = pontos[pontos.length - 2];
    resumos.push({
      escala,
      pontos,
      primeiro,
      ultimo,
      variacaoUltima: anterior ? arredondar(ultimo.y - anterior.y) : null,
      variacaoTotal: pontos.length > 1 ? arredondar(ultimo.y - primeiro.y) : null,
      ultimaComparavel: !anterior || comparaveis(escala, respostasDe(anterior), respostasDe(ultimo)),
      totalComparavel: comparaveis(escala, respostasDe(primeiro), respostasDe(ultimo)),
      naoComparaveis: new Set(pontos.filter((p, i) => i > 0 && !comparaveis(escala, respostasDe(pontos[i - 1]!), respostasDe(p))).map((p) => p.avaliacaoId)),
    });
  }
  return resumos;
}

function arredondar(n: number): number {
  return Math.round(n * 10) / 10;
}

/** Variação com sinal (ex.: "+5", "−2,5", "0"). Não diz se é melhora ou piora: isso muda de escala para escala. */
export function formatarVariacao(n: number): string {
  if (n > 0) return `+${formatarNumero(n)}`;
  return formatarNumero(n);
}

/** Número de cores do gráfico combinado (paleta categórica fixa). */
export const CORES_SERIES = 8;

/**
 * Cor de cada escala no gráfico combinado: segue a ordem da primeira aplicação e não muda
 * quando o profissional esconde uma linha. Da 9ª escala em diante não há cor (ficam só nos gráficos individuais).
 */
export function coresDasEscalas(resumos: ResumoEscala[]): Map<string, number> {
  const cores = new Map<string, number>();
  resumos.slice(0, CORES_SERIES).forEach((r, i) => cores.set(r.escala.id, i + 1));
  return cores;
}

/** Dias desde a internação (D1 = dia da internação), ou `null` sem data. */
export function diaDeInternacao(dataInternacao: string | null, hoje = new Date(), dataAlta: string | null = null): number | null {
  if (!dataInternacao) return null;
  const [a, m, d] = dataInternacao.split('-').map(Number);
  if (!a || !m || !d) return null;
  const inicio = new Date(a, m - 1, d);
  let fim = new Date(hoje.getFullYear(), hoje.getMonth(), hoje.getDate());
  if (dataAlta) {
    const [aa, ma, da] = dataAlta.split('-').map(Number);
    if (aa && ma && da) fim = new Date(aa, ma - 1, da);
  }
  return Math.round((fim.getTime() - inicio.getTime()) / DIA_MS) + 1;
}

export function textoDias(n: number): string {
  return n === 1 ? '1 dia de internação' : `${n} dias de internação`;
}
