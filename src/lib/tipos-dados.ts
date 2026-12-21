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

/**
 * Paciente identificado pelo prontuário. O app não guarda o nome.
 * Leito e datas são os da última internação (ver `Internacao`).
 */
export interface Paciente {
  id: string;
  prontuario: string;
  /** Iniciais opcionais (até 4 letras), para conferência à beira do leito. */
  iniciais: string | null;
  internacaoId: string | null;
  leito: string | null;
  /** Datas no formato AAAA-MM-DD. */
  dataInternacao: string | null;
  dataAlta: string | null;
  criadoEm: string;
}

/** Um período de internação. `alta` nula: internação aberta. */
export interface Internacao {
  id: string;
  pacienteId: string;
  leito: string | null;
  entrada: string | null;
  alta: string | null;
  criadoEm: string;
  altasDesfeitas: { altaAnterior: string; desfeitaEm: string; desfeitaPor: string | null }[];
}

/** Paciente na lista, com a contagem das avaliações válidas (sem as anuladas). */
export interface ResumoPaciente {
  paciente: Paciente;
  ultima: string | null;
  escalas: number;
  avaliacoes: number;
}

export type FiltroPacientes = 'internados' | 'alta' | 'todos';

export interface ConsultaPacientes {
  busca?: string;
  filtro?: FiltroPacientes;
  limite?: number;
  deslocamento?: number;
}

export interface NovoPaciente {
  prontuario: string;
  iniciais?: string;
  leito?: string;
  dataInternacao?: string;
}

/** Campos do paciente que a equipe pode alterar depois do cadastro. */
export type MudancasPaciente = Partial<Pick<Paciente, 'leito' | 'iniciais' | 'dataInternacao'>>;

/** Linha pronta para gravar, montada por `montarRegistro` em `avaliacoes.ts`. */
export interface RegistroAvaliacao {
  /** Criado no aparelho. Reenviar com o mesmo id não duplica a avaliação. */
  id: string;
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
  internacaoId: string | null;
  respostas: Respostas;
  pontuacaoTotal: number;
  pontuacaoMaxima: number | null;
  faixaTexto: string | null;
  observacoes: string | null;
  avaliadoEm: string;
  avaliadorId: string | null;
  avaliadorNome: string | null;
  /** Preenchida quando a avaliação foi anulada. Ela continua no histórico, mas não conta. */
  anulacao: Anulacao | null;
}

export interface Anulacao {
  motivo: string;
  autorNome: string | null;
  anuladaEm: string;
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

  /** Uma página da lista, da avaliação mais recente para a mais antiga. `total` conta todas as páginas. */
  listarPacientes(consulta?: ConsultaPacientes): Promise<{ itens: ResumoPaciente[]; total: number }>;
  contarPacientes(): Promise<{ internados: number; alta: number }>;
  buscarPaciente(id: string): Promise<Paciente | null>;
  /** Cadastra o paciente já com a primeira internação. */
  criarPaciente(novo: NovoPaciente): Promise<Paciente>;
  /** Leito e data de internação mudam na última internação. */
  atualizarPaciente(id: string, mudancas: MudancasPaciente): Promise<Paciente>;

  /** Internações do paciente, da mais antiga para a mais recente. */
  listarInternacoes(pacienteId: string): Promise<Internacao[]>;
  registrarAlta(internacaoId: string, data: string): Promise<void>;
  /** Só na última internação. A data anterior e o autor ficam registrados. */
  desfazerAlta(internacaoId: string): Promise<void>;
  novaInternacao(pacienteId: string, dados: { leito?: string; entrada: string }): Promise<void>;

  /** Todas as avaliações do paciente, inclusive as anuladas, da mais antiga para a mais recente. */
  listarAvaliacoes(filtro: { pacienteId: string }): Promise<AvaliacaoSalva[]>;
  /**
   * Grava a avaliação. Se o id já estiver gravado com o mesmo conteúdo, confirma sem duplicar;
   * com conteúdo diferente, lança `ErroJaGravada`.
   */
  salvarAvaliacao(registro: RegistroAvaliacao): Promise<{ id: string }>;
  /** Só quem avaliou ou a coordenação. Não tem volta. */
  anularAvaliacao(avaliacaoId: string, motivo: string): Promise<void>;
}
