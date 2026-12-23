import { versaoBase } from '../escalas/edicao';
import { validarRespostas } from '../escalas/pontuacao';
import type { DefinicaoEscala, Respostas } from '../escalas/tipos';
import type { ArmazenamentoSimples } from './backend-demo';
import { simulacao } from './simulacao';

/*
 * Rascunho das respostas ainda não salvas, para sobreviver a queda de rede e recarga da página.
 * Fica em `sessionStorage` (some ao fechar a aba), separado por profissional, paciente e escala.
 * As observações não entram, porque são texto livre.
 */

const PREFIXO = simulacao ? 'lourenco-jorge:demo:rascunho:v1:' : 'lourenco-jorge:rascunho:v1:';

export interface Rascunho {
  versaoEscala: string;
  respostas: Respostas;
  /** Itens marcados como não testados. Ausente em rascunho de versão anterior do app. */
  naoTestados?: string[];
  /** Valor do campo de data e hora; nulo quando o profissional não mexeu nele. */
  avaliadoEm: string | null;
  /** Id da avaliação: reenviar depois de recarregar não duplica. */
  idAvaliacao: string;
  /** Paciente escolhido, quando a escala foi aberta pelo catálogo. */
  pacienteId: string | null;
  salvoEm: string;
}

function armazenamento(): (ArmazenamentoSimples & { length: number; key(i: number): string | null }) | null {
  try {
    return typeof window === 'undefined' ? null : window.sessionStorage;
  } catch {
    return null;
  }
}

/** `pacienteId` nulo: escala aberta pelo catálogo, sem paciente fixo. */
export function chaveRascunho(usuarioId: string, pacienteId: string | null, escalaId: string): string {
  return `${PREFIXO}${usuarioId}:${pacienteId ?? 'catalogo'}:${escalaId}`;
}

/** Lê o rascunho se ele ainda serve para esta versão da escala. Texto editado não atrapalha: itens e pontos são os mesmos. */
export function lerRascunho(chave: string, escala: DefinicaoEscala, onde: ArmazenamentoSimples | null = armazenamento()): Rascunho | null {
  try {
    const r = JSON.parse(onde?.getItem(chave) ?? 'null') as Rascunho | null;
    if (!r || versaoBase(r.versaoEscala) !== versaoBase(escala.versao) || !r.idAvaliacao || Object.keys(r.respostas).length + (r.naoTestados?.length ?? 0) === 0) return null;
    validarRespostas(escala, r.respostas);
    return r;
  } catch {
    return null;
  }
}

export function gravarRascunho(chave: string, rascunho: Rascunho, onde: ArmazenamentoSimples | null = armazenamento()): void {
  try {
    onde?.setItem(chave, JSON.stringify(rascunho));
  } catch {
    // Armazenamento cheio ou bloqueado: o formulário continua funcionando, só sem rascunho.
  }
}

export function apagarRascunho(chave: string, onde: ArmazenamentoSimples | null = armazenamento()): void {
  try {
    onde?.removeItem(chave);
  } catch {
    // Nada a fazer.
  }
}

function apagarOnde(sai: (chave: string) => boolean, onde = armazenamento()): void {
  try {
    if (!onde) return;
    const chaves = Array.from({ length: onde.length }, (_, i) => onde.key(i)).filter((k): k is string => !!k?.startsWith(PREFIXO));
    for (const k of chaves) if (sai(k)) onde.removeItem(k);
  } catch {
    // Nada a fazer.
  }
}

/** Ao sair do app. */
export function apagarTodosRascunhos(onde = armazenamento()): void {
  apagarOnde(() => true, onde);
}

/** Outra pessoa entrou na mesma aba: os rascunhos da anterior não ficam. */
export function apagarRascunhosDeOutros(usuarioId: string, onde = armazenamento()): void {
  apagarOnde((k) => !k.startsWith(`${PREFIXO}${usuarioId}:`), onde);
}
