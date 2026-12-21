import type { Respostas } from '../escalas/tipos';

/*
 * Tipos dos dados guardados pelo app (profissionais, pacientes, avaliações).
 * São os mesmos para o banco Supabase e para o modo de demonstração local.
 */

export type PapelProfissional = 'fisioterapeuta' | 'coordenador';

export interface Profissional {
  id: string;
  nome: string;
  email: string;
  papel: PapelProfissional;
}

/** Paciente identificado pelo prontuário. O app não guarda o nome. */
export interface Paciente {
  id: string;
  prontuario: string;
  /** Iniciais opcionais (até 4 letras), para conferência à beira do leito. */
  iniciais: string | null;
  leito: string | null;
  /** Datas no formato AAAA-MM-DD. */
  dataInternacao: string | null;
  dataAlta: string | null;
  criadoEm: string;
}

export interface NovoPaciente {
  prontuario: string;
  iniciais?: string;
  leito?: string;
  dataInternacao?: string;
}

/** Campos do paciente que a equipe pode alterar depois do cadastro. */
export type MudancasPaciente = Partial<Pick<Paciente, 'leito' | 'iniciais' | 'dataInternacao' | 'dataAlta'>>;

/** Linha pronta para gravar, montada por `montarRegistro` em `avaliacoes.ts`. */
export interface RegistroAvaliacao {
  escala_id: string;
  escala_versao: string;
  paciente_id: string;
  respostas: Respostas;
  pontuacao_total: number;
  pontuacao_maxima: number | null;
  faixa_texto: string | null;
  observacoes: string | null;
  /** ISO 8601. Quando o atendimento foi feito (pode ser anterior ao registro). */
  avaliado_em: string;
}

/** Avaliação já gravada, como o app lê de volta. */
export interface AvaliacaoSalva {
  id: string;
  escalaId: string;
  escalaVersao: string;
  pacienteId: string;
  respostas: Respostas;
  pontuacaoTotal: number;
  pontuacaoMaxima: number | null;
  faixaTexto: string | null;
  observacoes: string | null;
  avaliadoEm: string;
  avaliadorNome: string | null;
}

/**
 * Situação de quem abriu o app:
 * - `anonimo`: não entrou;
 * - `pendente`: entrou, mas o cadastro de profissional ainda não foi liberado;
 * - `ativo`: pode ver e registrar.
 */
export type EstadoAcesso =
  | { tipo: 'anonimo' }
  | { tipo: 'pendente'; email: string }
  | { tipo: 'ativo'; profissional: Profissional };

/**
 * O que o app precisa do back-end. Há duas implementações: Supabase (`backend-supabase.ts`)
 * e o modo de demonstração, que guarda tudo no navegador (`backend-demo.ts`).
 */
export interface Backend {
  modo: 'supabase' | 'demonstracao';
  estadoAtual(): Promise<EstadoAcesso>;
  /** Avisa quando a sessão muda (entrou, saiu, token renovado). Retorna a função que cancela. */
  observar(aoMudar: () => void): () => void;
  entrar(email: string, senha: string): Promise<void>;
  sair(): Promise<void>;
  /** Envia o e-mail de redefinição de senha. Só existe com Supabase. */
  enviarRedefinicaoSenha?(email: string, voltarPara: string): Promise<void>;
  /** Grava a nova senha depois que o profissional abriu o link do e-mail. Só existe com Supabase. */
  definirNovaSenha?(senha: string): Promise<void>;

  listarPacientes(): Promise<Paciente[]>;
  buscarPaciente(id: string): Promise<Paciente | null>;
  criarPaciente(novo: NovoPaciente): Promise<Paciente>;
  atualizarPaciente(id: string, mudancas: MudancasPaciente): Promise<Paciente>;

  /** Avaliações, da mais antiga para a mais recente. Sem `pacienteId`, traz as de todos os pacientes. */
  listarAvaliacoes(filtro?: { pacienteId?: string }): Promise<AvaliacaoSalva[]>;
  salvarAvaliacao(registro: RegistroAvaliacao): Promise<{ id: string }>;
}
