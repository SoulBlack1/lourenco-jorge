import { ehNumerico, pontuacaoMaxima, pontuacaoMinima, todosOsItens } from './pontuacao';
import { aceitaNaoTestado } from './preenchimento';
import type { DefinicaoEscala, FaixaInterpretacao, ItemEscala, Respostas } from './tipos';

/*
 * Funções de apresentação usadas pela interface de lançamento.
 * Só leem a definição e o resultado de `pontuacao.ts`; nenhum cálculo de escore mora aqui.
 */

/** Número com vírgula decimal e sinal de menos tipográfico (ex.: RASS −3). */
export function formatarNumero(n: number): string {
  const texto = Number.isInteger(n)
    ? String(Math.abs(n))
    : Math.abs(n).toLocaleString('pt-BR', { maximumFractionDigits: 1 });
  return n < 0 ? `−${texto}` : texto;
}

/** Pontos de uma opção com sinal quando a escala tem valores negativos (ex.: +2, 0, −3). */
export function formatarPontosOpcao(pontos: number, escalaTemNegativos: boolean): string {
  if (escalaTemNegativos && pontos > 0) return `+${pontos}`;
  return formatarNumero(pontos);
}

/** Itens cujo texto ainda precisa ser conferido na ficha oficial. */
export function itensAConferir(escala: DefinicaoEscala): ItemEscala[] {
  return todosOsItens(escala).filter((i) => !i.textoConferido);
}

export interface Progresso {
  /** Itens respondidos ou marcados como não testados, obrigatórios ou não. */
  respondidos: number;
  /** Total de itens. */
  total: number;
  /** Itens que precisam de resposta (ou da marca de não testado) e quantos já têm. */
  obrigatorios: number;
  obrigatoriosRespondidos: number;
  /** Todos os obrigatórios respondidos (sempre verdadeiro quando todos os itens são opcionais). */
  completo: boolean;
  /** Fração para a barra de progresso: dos obrigatórios, ou de todos quando não há obrigatórios. */
  fracao: number;
}

function progressoDe(itens: ItemEscala[], respostas: Respostas, naoTestados: string[]): Progresso {
  const respondido = (i: ItemEscala) => respostas[i.id] !== undefined || naoTestados.includes(i.id);
  const obrigatorios = itens.filter((i) => !i.opcional || aceitaNaoTestado(i));
  const obrigatoriosRespondidos = obrigatorios.filter(respondido).length;
  const respondidos = itens.filter(respondido).length;
  const fracao =
    obrigatorios.length > 0
      ? obrigatoriosRespondidos / obrigatorios.length
      : itens.length > 0
        ? respondidos / itens.length
        : 1;
  return {
    respondidos,
    total: itens.length,
    obrigatorios: obrigatorios.length,
    obrigatoriosRespondidos,
    completo: obrigatoriosRespondidos === obrigatorios.length,
    fracao,
  };
}

export function progressoPorDominio(escala: DefinicaoEscala, respostas: Respostas, naoTestados: string[] = []): (Progresso & { id: string })[] {
  return escala.dominios.map((d) => ({ id: d.id, ...progressoDe(d.itens, respostas, naoTestados) }));
}

export function progressoGeral(escala: DefinicaoEscala, respostas: Respostas, naoTestados: string[] = []): Progresso {
  return progressoDe(todosOsItens(escala), respostas, naoTestados);
}

export type LayoutOpcoes = 'regua' | 'segmentado' | 'compacto' | 'cartoes';

/**
 * Como desenhar as opções de um item:
 * - `regua`: opções cujo rótulo é o próprio número (ex.: dor de 0 a 10), em fila de botões numerados;
 * - `segmentado`: até 6 opções curtas e sem descrição, lado a lado como um controle segmentado;
 * - `compacto`: muitas opções curtas sem descrição (ex.: Glasgow 3 a 15 no APACHE II), em grade de botões;
 * - `cartoes`: opções com descrição, em grade de cartões.
 */
export function layoutOpcoes(item: ItemEscala): LayoutOpcoes {
  if (ehNumerico(item)) return 'cartoes';
  if (item.opcoes.length >= 5 && item.opcoes.every((o) => o.rotulo === String(o.pontos))) return 'regua';
  const curtas = item.opcoes.every((o) => !o.descricao && o.rotulo.length <= 18);
  if (!curtas) return 'cartoes';
  return item.opcoes.length <= 6 ? 'segmentado' : 'compacto';
}

export interface SegmentoFaixa {
  faixa: FaixaInterpretacao;
  /** Início e largura do segmento em % da escala. */
  inicio: number;
  largura: number;
}

/**
 * Faixas de interpretação desenhadas sobre a régua do escore. `null` quando a régua não faz
 * sentido: escore sem teto (medida em kg), escala sem faixas, ou resultado por regra
 * (ex.: código W-I-fI ou CAM-ICU positivo/negativo).
 */
export function reguaDeFaixas(escala: DefinicaoEscala): SegmentoFaixa[] | null {
  if (escala.pontuacao?.modo === 'regra') return null;
  const maximo = pontuacaoMaxima(escala);
  const minimo = pontuacaoMinima(escala);
  if (maximo === null || maximo <= minimo || escala.interpretacao.faixas.length === 0) return null;
  // Cada ponto inteiro ocupa uma "casa" da régua, para que faixas de um ponto só apareçam.
  const casas = maximo - minimo + 1;
  return [...escala.interpretacao.faixas]
    .sort((a, b) => a.minimo - b.minimo)
    .map((faixa) => ({
      faixa,
      inicio: ((faixa.minimo - minimo) / casas) * 100,
      largura: ((faixa.maximo - faixa.minimo + 1) / casas) * 100,
    }));
}

/** Posição do escore na régua, em % (centro da casa do ponto). */
export function posicaoNaRegua(escala: DefinicaoEscala, total: number): number | null {
  const maximo = pontuacaoMaxima(escala);
  const minimo = pontuacaoMinima(escala);
  if (maximo === null || maximo <= minimo) return null;
  const casas = maximo - minimo + 1;
  const limitado = Math.min(Math.max(total, minimo), maximo);
  return ((limitado - minimo + 0.5) / casas) * 100;
}

/** Texto curto do tipo de resultado, usado no catálogo. */
export function resumoResultado(escala: DefinicaoEscala): string {
  if (escala.descricaoResultado) return escala.descricaoResultado;
  const max = pontuacaoMaxima(escala);
  const min = pontuacaoMinima(escala);
  if (escala.pontuacao?.modo === 'regra' && min === 0 && max === 1) return 'positivo ou negativo';
  if (max === null) return `medida em ${escala.unidade ?? ''}`.trim();
  return `${formatarNumero(min)} a ${formatarNumero(max)} pontos`;
}

/** Remove acentos e caixa para a busca do catálogo. */
export function normalizarBusca(texto: string): string {
  return texto.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase().trim();
}

export function escalaCombinaComBusca(escala: DefinicaoEscala, busca: string): boolean {
  const alvo = normalizarBusca(busca);
  if (!alvo) return true;
  return [escala.nome, escala.sigla, escala.nomeOriginal, escala.descricao]
    .filter((t): t is string => !!t)
    .some((t) => normalizarBusca(t).includes(alvo));
}

/**
 * Valor seguinte de um campo numérico ao tocar em − ou +, preso aos limites do item
 * e arredondado ao passo (evita 0.30000000000000004).
 */
export function passoNumerico(atual: number | undefined, direcao: 1 | -1, item: { minimo: number; maximo: number; passo: number }): number {
  const casas = (String(item.passo).split('.')[1] ?? '').length;
  const base = atual ?? (direcao === 1 ? item.minimo - item.passo : item.minimo);
  const proximo = Number((base + direcao * item.passo).toFixed(casas));
  return Math.min(Math.max(proximo, item.minimo), item.maximo);
}

/** Nome curto para a lista: a sigla ou, sem ela, o nome próprio ("Escala de Braden" vira "Braden"). */
export function apelidoDaEscala(escala: Pick<DefinicaoEscala, 'sigla' | 'nome'>): string {
  return escala.sigla ?? / de (\p{Lu}\p{L}+)$/u.exec(escala.nome)?.[1] ?? escala.nome.split(' ')[0]!;
}
