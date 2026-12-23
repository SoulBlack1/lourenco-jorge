import { diaDeInternacao } from '../escalas/evolucao';

/*
 * Como terminou cada internação na UTI. No banco, a coluna `desfecho` de `internacoes`
 * (migration `20261223170000_desfechos.sql`); `null` é saída registrada sem o tipo, como as anteriores a esta função.
 */
export const DESFECHOS = {
  alta_enfermaria: { nome: 'Alta da UTI para a enfermaria', curto: 'Alta para a enfermaria', plural: 'Altas para a enfermaria' },
  alta_hospitalar: { nome: 'Alta hospitalar', curto: 'Alta hospitalar', plural: 'Altas hospitalares' },
  transferencia: { nome: 'Transferência para outro hospital', curto: 'Transferência', plural: 'Transferências' },
  obito: { nome: 'Óbito', curto: 'Óbito', plural: 'Óbitos' },
} as const;
export type Desfecho = keyof typeof DESFECHOS;
export const TIPOS_DESFECHO = Object.keys(DESFECHOS) as Desfecho[];

export const SEM_TIPO = 'Saída sem tipo';
export const nomeCurto = (d: Desfecho | null | undefined): string => (d ? DESFECHOS[d].curto : SEM_TIPO);

export function validarDesfecho(d: string | null | undefined): Desfecho {
  if (!d || !Object.hasOwn(DESFECHOS, d)) throw new Error('Escolha o tipo de desfecho.');
  return d as Desfecho;
}

/** Uma internação que começou ou terminou no mês consultado. */
export interface InternacaoDoMes {
  id: string;
  pacienteId: string;
  prontuario: string;
  iniciais: string | null;
  entrada: string | null;
  alta: string | null;
  desfecho: Desfecho | null;
}

const doMes = (data: string | null, mes: string) => data !== null && data.startsWith(`${mes}-`);

export interface ResumoMes {
  entradas: number;
  /** Terminadas no mês, da saída mais recente para a mais antiga. */
  saidas: InternacaoDoMes[];
  porTipo: Record<Desfecho, number>;
  semTipo: number;
  /** Média de dias dos que saíram no mês, contando o dia da entrada e o da saída. Só quem tem data de entrada. */
  permanencia: number | null;
  /** Quantas saídas entraram na média. */
  comPermanencia: number;
}

/** Entrada conta no mês em que a pessoa entrou; desfecho, no mês em que saiu. */
export function resumirMes(lista: InternacaoDoMes[], mes: string): ResumoMes {
  const saidas = lista
    .filter((i) => doMes(i.alta, mes))
    .sort((a, b) => b.alta!.localeCompare(a.alta!) || a.prontuario.localeCompare(b.prontuario, 'pt-BR', { numeric: true }));
  const dias = saidas.map((i) => diaDeInternacao(i.entrada, undefined, i.alta)).filter((d) => d !== null);
  return {
    entradas: lista.filter((i) => doMes(i.entrada, mes)).length,
    saidas,
    porTipo: Object.fromEntries(TIPOS_DESFECHO.map((t) => [t, saidas.filter((i) => i.desfecho === t).length])) as Record<Desfecho, number>,
    semTipo: saidas.filter((i) => !i.desfecho).length,
    permanencia: dias.length === 0 ? null : Math.round((dias.reduce((s, d) => s + d, 0) / dias.length) * 10) / 10,
    comPermanencia: dias.length,
  };
}

export function validarMes(mes: string): string {
  if (!/^20\d{2}-(0[1-9]|1[0-2])$/.test(mes)) throw new Error('Mês inválido.');
  return mes;
}
export function somarMeses(mes: string, n: number): string {
  const [a, m] = mes.split('-').map(Number);
  return new Date(Date.UTC(a!, m! - 1 + n, 1)).toISOString().slice(0, 7);
}
/** "Dezembro de 2026" */
export function nomeDoMes(mes: string): string {
  const [a, m] = mes.split('-').map(Number);
  const nome = new Intl.DateTimeFormat('pt-BR', { month: 'long', timeZone: 'UTC' }).format(new Date(Date.UTC(a!, m! - 1, 1)));
  return `${nome[0]!.toUpperCase()}${nome.slice(1)} de ${a}`;
}
