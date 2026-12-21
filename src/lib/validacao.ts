import type { MudancasPaciente, NovoPaciente, Paciente } from './tipos-dados';

/*
 * Regras do cadastro de paciente, iguais às restrições da migration
 * `supabase/migrations/20261221222352_profissionais_pacientes.sql`.
 */

const DATA = /^\d{4}-\d{2}-\d{2}$/;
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
  if ('dataAlta' in mudancas) limpo.dataAlta = validarData(textoOuNulo(mudancas.dataAlta), 'Data de alta');
  const internacao = 'dataInternacao' in limpo ? limpo.dataInternacao : atual.dataInternacao;
  const alta = 'dataAlta' in limpo ? limpo.dataAlta : atual.dataAlta;
  if (internacao && alta && alta < internacao) throw new Error('A data de alta não pode ser anterior à internação.');
  return limpo;
}
