import type { Desfecho, InternacaoDoMes } from './desfechos';
import type { Edicao, NovaEdicao } from '../escalas/edicao';
import type { Respostas } from '../escalas/tipos';
import type { LinkDeAcesso, PessoaNova } from '../formularios/equipe';
import type { FaixaUnidade, NovaFaixa } from '../formularios/alertas';
import type { FichaNoTempo } from '../formularios/evolucao-plantao';
import type { DadosPlantao, EscalaNoPlantao, FichaPlantao, Turno } from '../formularios/plantao';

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

/** Profissional visto pela coordenação. */
export interface MembroEquipe extends Profissional {
  ativo: boolean;
  /** Falso até a pessoa abrir o link e definir a senha dela. */
  criouSenha: boolean;
  ultimoAcesso: string | null;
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
  /** Como terminou a última internação. Vazio com `dataAlta`: tipo não informado. */
  desfecho?: Desfecho | null;
  criadoEm: string;
}

/** Um período de internação. `alta` nula: internação aberta. */
export interface Internacao {
  id: string;
  pacienteId: string;
  leito: string | null;
  entrada: string | null;
  alta: string | null;
  desfecho?: Desfecho | null;
  criadoEm: string;
  altasDesfeitas: { altaAnterior: string; desfecho?: Desfecho | null; desfeitaEm: string; desfeitaPor: string | null }[];
}

/** Paciente na lista, com a contagem das avaliações válidas (sem as anuladas). */
export interface ResumoPaciente {
  paciente: Paciente;
  ultima: string | null;
  escalas: number;
  avaliacoes: number;
  /** Escalas com a reavaliação vencida, pelos intervalos da coordenação. */
  atrasadas: number;
}

export type FiltroPacientes = 'internados' | 'semhoje' | 'nunca' | 'reavaliar' | 'alta' | 'todos';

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
  /** Da primeira resposta ao salvar; nulo quando não dá para medir. */
  duracao_segundos: number | null;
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
 * - `segundo-fator`: a senha está certa, falta o código do aplicativo autenticador;
 * - `ativo`: pode ver e registrar.
 */
export type EstadoAcesso =
  | { tipo: 'anonimo' }
  | { tipo: 'pendente'; email: string }
  | { tipo: 'segundo-fator'; email: string }
  /** `duasEtapas`: esta sessão foi confirmada com o segundo fator (as ações da coordenação exigem). */
  | { tipo: 'ativo'; profissional: Profissional; duasEtapas?: boolean };

/** Resultado da conferência do texto de um item com a ficha oficial. */
export interface Conferencia {
  escalaId: string;
  escalaVersao: string;
  itemId: string;
  situacao: 'confere' | 'diverge';
  fonte: string;
  observacao: string | null;
  conferidoPor: string;
  conferidoEm: string;
}

export type NovaConferencia = Pick<Conferencia, 'escalaId' | 'escalaVersao' | 'itemId' | 'situacao' | 'fonte' | 'observacao'>;

/** Sequência de escalas definida pela coordenação (ex.: admissão). */
export interface Pacote {
  id: string;
  nome: string;
  escalas: string[];
}

export interface Reavaliacao {
  escalaId: string;
  ultima: string;
  horas: number;
  venceEm: string;
}

export interface TempoEscala {
  escalaId: string;
  medidas: number;
  /** Em segundos. */
  mediana: number;
  p90: number;
}

/** Números da unidade, já somados, sem identificar paciente. */
export interface PainelUnidade {
  inicio: string;
  internados: number;
  avaliadosHoje: number;
  comAtraso: number;
  altas: number;
  /** Média por semana, com uma medida por internação (a última da semana). */
  semanas: { escala: string; semana: string; media: number; n: number }[];
  /** Quem teve alta no período: primeira e última medida da internação. `n` = altas com a escala aplicada. */
  naAlta: { escala: string; n: number; medianaPrimeira: number | null; medianaUltima: number | null }[];
}

export interface LinhaPesquisa {
  codigo: string;
  internacao: number;
  /** Dia da internação (D1 = entrada). As datas não saem na exportação. */
  dia: number | null;
  escala: string;
  versao: string;
  pontuacao: number;
  maxima: number | null;
  respostas: Respostas;
}

export interface Exportacao {
  id: string;
  protocolo: string;
  finalidade: string;
  linhas: number;
  feitaEm: string;
}

export interface PacienteNoPlantao {
  pacienteId: string;
  internacaoId: string;
  prontuario: string;
  iniciais: string | null;
  leito: string | null;
  entrada: string | null;
  ficha: FichaPlantao | null;
  escalas: Record<string, EscalaNoPlantao>;
}

export interface NovaFicha {
  id: string;
  pacienteId: string;
  internacaoId: string;
  anteriorId: string | null;
  dia: string;
  turno: Turno;
  dados: DadosPlantao;
}

/** Cadastro do aplicativo autenticador. Só existe com Supabase. */
export interface DuasEtapas {
  listar(): Promise<{ id: string; criadoEm: string }[]>;
  iniciar(): Promise<{ id: string; qr: string; segredo: string }>;
  confirmar(id: string, codigo: string): Promise<void>;
  remover(id: string): Promise<void>;
  /** Código pedido depois da senha. */
  verificar(codigo: string): Promise<void>;
}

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
  /** Sai só deste aparelho, mesmo sem rede. */
  sair(): Promise<void>;
  /** Encerra a sessão da pessoa nos outros aparelhos e mantém a deste. Só existe com Supabase. */
  sairDosOutros?(): Promise<void>;
  /** Envia o e-mail de redefinição de senha. Só existe com Supabase. */
  enviarRedefinicaoSenha?(email: string, voltarPara: string): Promise<void>;
  /** Grava a nova senha depois que o profissional abriu o link do e-mail. Só existe com Supabase. */
  definirNovaSenha?(senha: string): Promise<void>;
  /** Troca a senha de quem está dentro, conferindo antes a atual. Só existe com Supabase. */
  trocarSenha?(atual: string, nova: string): Promise<void>;

  /** Uma página da lista, da avaliação mais recente para a mais antiga. `total` conta todas as páginas. */
  listarPacientes(consulta?: ConsultaPacientes): Promise<{ itens: ResumoPaciente[]; total: number }>;
  contarPacientes(): Promise<{ internados: number; alta: number; reavaliar: number }>;
  buscarPaciente(id: string): Promise<Paciente | null>;
  /** Cadastra o paciente já com a primeira internação. */
  criarPaciente(novo: NovoPaciente): Promise<Paciente>;
  /** Leito e data de internação mudam na última internação. */
  atualizarPaciente(id: string, mudancas: MudancasPaciente): Promise<Paciente>;

  /** Internações do paciente, da mais antiga para a mais recente. */
  listarInternacoes(pacienteId: string): Promise<Internacao[]>;
  /** Encerra a internação. Sem tipo, fica como "tipo não informado". */
  registrarAlta(internacaoId: string, data: string, desfecho?: Desfecho): Promise<void>;
  /** Completa o tipo de uma saída que ficou sem ele. Para trocar um já informado, desfaça e registre de novo. */
  informarDesfecho(internacaoId: string, desfecho: Desfecho): Promise<void>;
  /** Internações que começaram ou terminaram no mês (AAAA-MM). */
  listarInternacoesDoMes(mes: string): Promise<InternacaoDoMes[]>;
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

  duasEtapas?: DuasEtapas;

  /** A conferência mais recente de cada item. */
  listarConferencias(): Promise<Conferencia[]>;
  registrarConferencia(nova: NovaConferencia): Promise<void>;

  /** Todas as edições dos textos das escalas, da mais antiga para a mais nova. Vazio se o banco ainda não tem a tabela. */
  listarEdicoes(): Promise<Edicao[]>;
  /** Só a coordenação. A edição anterior continua no histórico. */
  editarItem(nova: NovaEdicao): Promise<void>;

  listarPacotes(): Promise<Pacote[]>;
  /** Sem `id`, cria. */
  salvarPacote(pacote: { id?: string; nome: string; escalas: string[] }): Promise<void>;
  desativarPacote(id: string): Promise<void>;

  /** Horas entre avaliações, por escala. Escala ausente não tem prazo. */
  listarIntervalos(): Promise<Record<string, number>>;
  definirIntervalo(escalaId: string, horas: number | null): Promise<void>;
  /** Prazos do paciente na internação aberta. */
  listarReavaliacoes(pacienteId: string): Promise<Reavaliacao[]>;

  /** Faixas de referência definidas pela coordenação. Vazio: valem as do app. */
  listarFaixas(): Promise<FaixaUnidade[]>;
  definirFaixa(nova: NovaFaixa): Promise<void>;
  /** Volta à faixa do app. A anterior continua no histórico do banco. */
  removerFaixa(faixa: FaixaUnidade): Promise<void>;

  temposPorEscala(): Promise<TempoEscala[]>;
  painelUnidade(escalas: string[]): Promise<PainelUnidade>;

  /** Só a coordenação. Cada exportação fica registrada. */
  exportarPesquisa(pedido: { protocolo: string; finalidade: string }): Promise<LinhaPesquisa[]>;
  listarExportacoes(): Promise<Exportacao[]>;
  /** Só a coordenação. Registra quem exportou os dados de um paciente, e para quê, antes de gerar o arquivo. */
  registrarExportacaoPaciente(pedido: { internacaoId: string; finalidade: string }): Promise<void>;

  /** Profissionais com e sem acesso. Só a coordenação. */
  listarEquipe(): Promise<MembroEquipe[]>;
  /** Cria a conta de cada pessoa, já liberada, e devolve o link de primeiro acesso ou o motivo da falha. */
  convidar(pessoas: PessoaNova[]): Promise<{ email: string; link?: LinkDeAcesso; erro?: string }[]>;
  /** Outro link para quem ainda não criou a senha. */
  novoLink(profissionalId: string): Promise<LinkDeAcesso>;
  salvarMembro(membro: Pick<MembroEquipe, 'id' | 'nome' | 'papel' | 'ativo'>): Promise<void>;
  /** Usa o link de primeiro acesso e abre a sessão da pessoa. Só existe com Supabase. */
  aceitarConvite?(link: LinkDeAcesso): Promise<void>;

  /** Todos os internados, com a ficha de plantão mais recente (se houver) e as escalas da internação, por leito. */
  listarPlantao(): Promise<PacienteNoPlantao[]>;
  /** Fichas da internação, da mais nova para a mais antiga. */
  listarFichas(internacaoId: string): Promise<FichaPlantao[]>;
  /** Tudo o que os gráficos usam das fichas da internação, sem limite de versões, da salva por último para a primeira. */
  listarFichasNoTempo(internacaoId: string): Promise<FichaNoTempo[]>;
  /**
   * Grava uma versão nova sobre `anteriorId`. Se alguém salvou outra depois dela, lança `ErroFichaMudou`.
   * Reenviar com o mesmo id confirma sem duplicar.
   */
  salvarFicha(ficha: NovaFicha): Promise<void>;
}
