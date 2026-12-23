import type { Internacao, MudancasPaciente, NovaConferencia, NovoPaciente, Paciente } from './tipos-dados';

/*
 * Regras do cadastro de paciente, iguais às restrições da migration
 * `20261221222352_profissionais_pacientes.sql` e, nas internações e anulações, às da fase 1 (`202612212330…` a `202612212331…`).
 */

const DATA = /^\d{4}-\d{2}-\d{2}$/;
/** Antes disto é erro de digitação no ano (ex.: 0226). */
export const DATA_MINIMA = '2000-01-01';
/** Até 4 letras, com ou sem acento. O app não guarda o nome do paciente. */
const INICIAIS = /^\p{L}{1,4}$/u;

function dataValida(texto: string): boolean {
  if (!DATA.test(texto)) return false;
  const [a, m, d] = texto.split('-').map(Number);
  const data = new Date(Date.UTC(a!, m! - 1, d!));
  return data.getUTCFullYear() === a && data.getUTCMonth() === m! - 1 && data.getUTCDate() === d;
}

function textoOuNulo(t: string | null | undefined): string | null {
  const limpo = t?.trim() ?? '';
  return limpo === '' ? null : limpo;
}

export interface PacienteLimpo {
  prontuario: string;
  iniciais: string | null;
  leito: string | null;
  dataInternacao: string | null;
}

export function validarIniciais(iniciais: string | null): string | null {
  if (iniciais === null) return null;
  const sem = iniciais.replace(/[\s.]/g, '').toUpperCase();
  if (!INICIAIS.test(sem)) throw new Error('Iniciais: use até 4 letras (sem o nome completo).');
  return sem;
}

export function validarData(texto: string | null, campo: string): string | null {
  if (texto === null) return null;
  if (!dataValida(texto)) throw new Error(`${campo}: data inválida.`);
  if (texto < DATA_MINIMA) throw new Error(`${campo}: confira o ano.`);
  return texto;
}

export function validarNovoPaciente(novo: NovoPaciente): PacienteLimpo {
  const prontuario = textoOuNulo(novo.prontuario);
  if (!prontuario) throw new Error('Informe o número do prontuário.');
  if (prontuario.length > 40) throw new Error('Prontuário muito longo.');
  return {
    prontuario,
    iniciais: validarIniciais(textoOuNulo(novo.iniciais)),
    leito: textoOuNulo(novo.leito),
    dataInternacao: validarData(textoOuNulo(novo.dataInternacao), 'Data de internação'),
  };
}

/** Confere as mudanças e devolve só os campos alterados, já limpos. */
export function validarMudancas(atual: Paciente, mudancas: MudancasPaciente): MudancasPaciente {
  const limpo: MudancasPaciente = {};
  if ('leito' in mudancas) limpo.leito = textoOuNulo(mudancas.leito);
  if ('iniciais' in mudancas) limpo.iniciais = validarIniciais(textoOuNulo(mudancas.iniciais));
  if ('dataInternacao' in mudancas) limpo.dataInternacao = validarData(textoOuNulo(mudancas.dataInternacao), 'Data de internação');
  const internacao = 'dataInternacao' in limpo ? limpo.dataInternacao : atual.dataInternacao;
  if (internacao && atual.dataAlta && atual.dataAlta < internacao) throw new Error('A data do desfecho não pode ser anterior à internação.');
  return limpo;
}

export function validarMotivo(motivo: string): string {
  const limpo = motivo.trim();
  if (limpo.length < 5) throw new Error('Escreva o motivo da anulação (pelo menos 5 letras).');
  if (limpo.length > 500) throw new Error('Motivo muito longo (até 500 letras).');
  return limpo;
}

/** Data (AAAA-MM-DD) de um instante no fuso do hospital, como `privado.dia_local` no banco. */
export function diaLocal(instante: string | Date): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Sao_Paulo', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date(instante));
}

/** Ordem das internações: por entrada (sem data vem antes) e, no mesmo dia, por cadastro. */
export function ordenarInternacoes<T extends Pick<Internacao, 'entrada' | 'criadoEm'>>(lista: T[]): T[] {
  return [...lista].sort((a, b) => (a.entrada ?? '').localeCompare(b.entrada ?? '') || a.criadoEm.localeCompare(b.criadoEm));
}

/** Internação que contém a data do atendimento; no dia de alta e reinternação, a mais nova. */
export function internacaoDaData(internacoes: Internacao[], avaliadoEm: string): Internacao | undefined {
  const dia = diaLocal(avaliadoEm);
  return ordenarInternacoes(internacoes)
    .reverse()
    .find((i) => (!i.entrada || i.entrada <= dia) && (!i.alta || dia <= i.alta));
}

export function validarConferencia(c: NovaConferencia): NovaConferencia {
  const fonte = c.fonte.trim();
  const observacao = textoOuNulo(c.observacao);
  if (fonte.length < 5) throw new Error('Informe a fonte conferida (ex.: ficha oficial, artigo e página).');
  if (c.situacao === 'diverge' && (observacao?.length ?? 0) < 5) throw new Error('Descreva o que está diferente da ficha.');
  return { ...c, fonte, observacao };
}

export function validarPacote(nome: string, escalas: string[]): { nome: string; escalas: string[] } {
  const limpo = nome.trim();
  if (limpo.length < 2 || limpo.length > 60) throw new Error('Dê um nome ao pacote (2 a 60 letras).');
  if (escalas.length === 0) throw new Error('Escolha pelo menos uma escala.');
  if (escalas.length > 12) throw new Error('Um pacote tem no máximo 12 escalas.');
  return { nome: limpo, escalas };
}

export function validarIntervalo(horas: number | null): number | null {
  if (horas === null) return null;
  if (!Number.isInteger(horas) || horas < 1 || horas > 2160) throw new Error('Use um número inteiro de horas, de 1 a 2160 (90 dias).');
  return horas;
}

export function validarFinalidade(finalidade: string): string {
  const limpa = finalidade.trim();
  if (limpa.length < 10) throw new Error('Descreva a finalidade (pelo menos 10 letras).');
  return limpa.slice(0, 500);
}

export function validarExportacao(p: { protocolo: string; finalidade: string }) {
  const protocolo = p.protocolo.trim();
  if (protocolo.length < 5) throw new Error('Informe o número do protocolo (CAAE ou equivalente).');
  return { protocolo, finalidade: validarFinalidade(p.finalidade) };
}

/** Leito em ordem natural (4 antes de 10); quem não tem leito vai para o fim. */
export function ordenarPorLeito<T extends { leito: string | null; prontuario: string }>(lista: T[]): T[] {
  return [...lista].sort(
    (a, b) =>
      Number(!a.leito) - Number(!b.leito) ||
      (a.leito ?? '').localeCompare(b.leito ?? '', 'pt-BR', { numeric: true }) ||
      a.prontuario.localeCompare(b.prontuario, 'pt-BR', { numeric: true }),
  );
}

/** Meia-noite de hoje em Brasília (o Brasil não tem mais horário de verão), em UTC. */
export function inicioDoDia(agora: Date): string {
  return new Date(`${diaLocal(agora)}T00:00:00-03:00`).toISOString();
}
