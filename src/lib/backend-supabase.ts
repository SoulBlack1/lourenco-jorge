import { listaPorLeito, porLeito } from './resumo';
import { somarMeses, validarDesfecho, validarMes, type Desfecho } from './desfechos';
import { validarEdicao, type Edicao } from '../escalas/edicao';
import { escalaOriginal } from '../escalas/registro';
import { isAuthSessionMissingError, type SupabaseClient } from '@supabase/supabase-js';
import { normalizarBusca } from '../escalas/apresentacao';
import { mesmoConteudo } from './avaliacoes';
import { validarFaixa, type FaixaUnidade, type Grupo } from '../formularios/alertas';
import type { LinkDeAcesso } from '../formularios/equipe';
import type { FichaNoTempo } from '../formularios/evolucao-plantao';
import type { DadosPlantao, EscalaNoPlantao, Turno } from '../formularios/plantao';
import { ehFalhaDeRede, ErroFichaMudou, ErroJaGravada, ErroSemConexao, falhaPassageira } from './erros';
import { conferirSenhaAtual, erroDeSenha, type ConferirSenha } from './senha';
import type {
  AvaliacaoSalva,
  Backend,
  Conferencia,
  DuasEtapas,
  EstadoAcesso,
  Internacao,
  LinhaPesquisa,
  MudancasPaciente,
  Paciente,
  Pacote,
  PainelUnidade,
  PapelProfissional,
  RegistroAvaliacao,
  ResumoPaciente,
} from './tipos-dados';
import { inicioDoDia, ordenarPorLeito, validarConferencia, validarData, validarExportacao, validarFinalidade, validarIntervalo, validarMotivo, validarMudancas, validarNovoPaciente, validarPacote } from './validacao';

/*
 * Back-end real: Supabase Auth (e-mail e senha) + tabelas `profissionais`, `pacientes`, `internacoes`,
 * `avaliacoes` e `anulacoes`. As regras de acesso ficam no banco (RLS); este arquivo só lê e grava.
 */

/** Linha da view `resumo_pacientes`. */
interface LinhaPaciente {
  id: string;
  prontuario: string;
  iniciais: string | null;
  internacao_id: string | null;
  leito: string | null;
  data_internacao: string | null;
  data_alta: string | null;
  desfecho?: Desfecho | null;
  criado_em: string;
}

interface LinhaResumo extends LinhaPaciente {
  ultima_avaliacao: string | null;
  escalas: number;
  avaliacoes: number;
  atrasadas: number;
}

type Um<T> = T | T[] | null;

interface LinhaInternacao {
  id: string;
  paciente_id: string;
  leito: string | null;
  entrada: string | null;
  alta: string | null;
  desfecho?: Desfecho | null;
  criado_em: string;
  altas_desfeitas: { alta_anterior: string; desfecho_anterior?: Desfecho | null; desfeita_em: string; profissionais: Um<{ nome: string }> }[] | null;
}

interface LinhaAvaliacao {
  id: string;
  escala_id: string;
  escala_versao: string;
  paciente_id: string;
  internacao_id: string | null;
  respostas: Record<string, number>;
  pontuacao_total: number | string;
  pontuacao_maxima: number | null;
  faixa_texto: string | null;
  observacoes: string | null;
  avaliado_em: string;
  avaliador_id: string | null;
  profissionais: Um<{ nome: string }>;
  anulacoes: Um<{ motivo: string; criado_em: string; profissionais: Um<{ nome: string }> }>;
}

const COLUNAS_AVALIACAO =
  'id, escala_id, escala_versao, paciente_id, internacao_id, respostas, pontuacao_total, pontuacao_maxima, faixa_texto, observacoes, avaliado_em, avaliador_id, ' +
  'profissionais!avaliacoes_avaliador_profissional(nome), anulacoes(motivo, criado_em, profissionais(nome))';
const LOTE = 1000;

/** O PostgREST devolve relação de um para um como objeto ou lista, conforme a versão. */
function um<T>(v: Um<T> | undefined): T | null {
  return (Array.isArray(v) ? v[0] : v) ?? null;
}

export function pacienteDaLinha(l: LinhaPaciente): Paciente {
  return {
    id: l.id,
    prontuario: l.prontuario,
    iniciais: l.iniciais,
    internacaoId: l.internacao_id,
    leito: l.leito,
    dataInternacao: l.data_internacao,
    dataAlta: l.data_alta,
    desfecho: l.desfecho ?? null,
    criadoEm: l.criado_em,
  };
}

function resumoDaLinha(l: LinhaResumo): ResumoPaciente {
  return { paciente: pacienteDaLinha(l), ultima: l.ultima_avaliacao, escalas: l.escalas, avaliacoes: l.avaliacoes, atrasadas: l.atrasadas };
}

function internacaoDaLinha(l: LinhaInternacao): Internacao {
  return {
    id: l.id,
    pacienteId: l.paciente_id,
    leito: l.leito,
    entrada: l.entrada,
    alta: l.alta,
    desfecho: l.desfecho ?? null,
    criadoEm: l.criado_em,
    altasDesfeitas: (l.altas_desfeitas ?? []).map((d) => ({
      altaAnterior: d.alta_anterior,
      desfecho: d.desfecho_anterior ?? null,
      desfeitaEm: d.desfeita_em,
      desfeitaPor: um(d.profissionais)?.nome ?? null,
    })),
  };
}

export function avaliacaoDaLinha(l: LinhaAvaliacao): AvaliacaoSalva {
  const anulacao = um(l.anulacoes);
  return {
    id: l.id,
    escalaId: l.escala_id,
    escalaVersao: l.escala_versao,
    pacienteId: l.paciente_id,
    internacaoId: l.internacao_id,
    respostas: l.respostas,
    // `numeric` do Postgres chega como texto em alguns casos.
    pontuacaoTotal: Number(l.pontuacao_total),
    pontuacaoMaxima: l.pontuacao_maxima,
    faixaTexto: l.faixa_texto,
    observacoes: l.observacoes,
    avaliadoEm: l.avaliado_em,
    avaliadorId: l.avaliador_id,
    avaliadorNome: um(l.profissionais)?.nome ?? null,
    anulacao: anulacao && { motivo: anulacao.motivo, anuladaEm: anulacao.criado_em, autorNome: um(anulacao.profissionais)?.nome ?? null },
  };
}

/** Mensagens do banco traduzidas para o profissional. */
export function traduzirErro(e: { message: string; code?: string; name?: string }): Error {
  if (ehFalhaDeRede(e)) return new ErroSemConexao();
  const passageira = falhaPassageira(e.code);
  if (passageira) return passageira;
  if (e.code === '23505') {
    if (/pacientes_prontuario_unico/.test(e.message)) return new Error('Já existe paciente com esse prontuário.');
    if (/internacoes_uma_aberta/.test(e.message)) return new Error('Este paciente já tem uma internação aberta.');
    if (/pacotes_nome_unico/.test(e.message)) return new Error('Já existe um pacote com esse nome.');
    if (/anulacoes_pkey/.test(e.message)) return new Error('Esta avaliação já foi anulada.');
    return new Error('Este registro já existe.');
  }
  if (e.code === '23P01') return new Error('As datas se sobrepõem a outra internação deste paciente.');
  if (e.code === '42501') return new Error('Seu usuário não tem permissão para isso. Confira se o seu cadastro foi liberado.');
  if (/internacoes_alta_depois_entrada/.test(e.message)) return new Error('A data do desfecho não pode ser anterior à internação.');
  if (/avaliacoes_data_nao_futura/.test(e.message)) return new Error('A data da avaliação não pode estar no futuro.');
  if (/invalid totp|mfa.*(code|verif)/i.test(e.message)) return new Error('Código incorreto ou vencido. Use o código que está aparecendo agora no aplicativo.');
  if (/Invalid login credentials/i.test(e.message)) return new Error('E-mail ou senha incorretos.');
  if (/Email not confirmed/i.test(e.message)) return new Error('Confirme o e-mail pelo link que você recebeu antes de entrar.');
  // Mensagens das migrations antigas, de quando só existia alta.
  return new Error(e.message.replace('A data de alta', 'A data do desfecho').replace('Só a alta da última internação pode ser desfeita', 'Só o desfecho da última internação pode ser desfeito').replace('Para mudar a data da alta, desfaça a alta', 'Para mudar a data, desfaça o desfecho'));
}

/** Texto para `ilike`: `%`, `_` e `\\` digitados valem como letras. */
function padraoBusca(busca: string): string {
  return `%${normalizarBusca(busca).replace(/[\\%_]/g, '\\$&')}%`;
}

/** Tabela ou view que ainda não existe: a migration não foi aplicada. */
function faltaNoBanco(e: { code?: string }): boolean {
  return e.code === 'PGRST205' || e.code === 'PGRST202' || e.code === '42P01';
}

function daCoordenacao(e: { message: string; code?: string }): Error {
  if (faltaNoBanco(e)) return new Error('O banco ainda não tem esta função. A migration nova precisa ser aplicada antes.');
  return e.code === '42501' ? new Error('Só a coordenação, com a verificação em duas etapas ativa, pode fazer isso.') : traduzirErro(e);
}

/** Segundo fator por aplicativo autenticador (TOTP), pelo Supabase Auth. */
function criarDuasEtapas(cliente: SupabaseClient): DuasEtapas {
  async function fatores() {
    const { data, error } = await cliente.auth.mfa.listFactors();
    if (error) throw traduzirErro(error);
    return data.all.filter((f) => f.factor_type === 'totp');
  }
  async function usarCodigo(factorId: string, codigo: string) {
    const code = codigo.replace(/\s/g, '');
    if (!/^\d{6}$/.test(code)) throw new Error('O código tem 6 números.');
    const { error } = await cliente.auth.mfa.challengeAndVerify({ factorId, code });
    if (error) throw traduzirErro(error);
  }
  async function remover(id: string) {
    const { error } = await cliente.auth.mfa.unenroll({ factorId: id });
    if (error) throw traduzirErro(error);
  }
  return {
    async listar() {
      return (await fatores()).filter((f) => f.status === 'verified').map((f) => ({ id: f.id, criadoEm: f.created_at }));
    },
    async iniciar() {
      // Cadastros começados e não confirmados impedem começar outro.
      for (const f of await fatores()) if (f.status !== 'verified') await remover(f.id);
      const { data, error } = await cliente.auth.mfa.enroll({ factorType: 'totp', friendlyName: `Autenticador ${Date.now()}` });
      if (error) throw traduzirErro(error);
      return { id: data.id, qr: data.totp.qr_code, segredo: data.totp.secret };
    },
    confirmar: usarCodigo,
    async remover(id) {
      await remover(id);
      await cliente.auth.refreshSession();
    },
    async verificar(codigo) {
      const fator = (await fatores()).find((f) => f.status === 'verified');
      if (!fator) throw new Error('Nenhum aplicativo autenticador cadastrado.');
      await usarCodigo(fator.id, codigo);
    },
  };
}

export function criarBackendSupabase(cliente: SupabaseClient, conferirSenha: ConferirSenha = conferirSenhaAtual): Backend {
  /** Criação de contas: roda no servidor, porque a chave que cria conta não pode estar no navegador. */
  async function chamarEquipe<T>(corpo: unknown): Promise<T> {
    const { data, error } = await cliente.functions.invoke('equipe', { body: corpo as Record<string, unknown> });
    if (!error) return data as T;
    const resposta = (error as { context?: unknown }).context;
    const detalhe = resposta instanceof Response ? ((await resposta.json().catch(() => null)) as { erro?: string } | null) : null;
    throw new Error(detalhe?.erro ?? 'Não deu para falar com o servidor. Confira a conexão e tente de novo.');
  }

  const backend: Backend = {
    modo: 'supabase',

    async estadoAtual(): Promise<EstadoAcesso> {
      // Sem rede e com o token vencido, `getSession` devolve sessão nula MAIS um erro: não é o mesmo que ter saído.
      const { data, error: erroSessao } = await cliente.auth.getSession();
      if (erroSessao && ehFalhaDeRede(erroSessao)) throw new ErroSemConexao();
      const usuario = data.session?.user;
      if (!usuario) return { tipo: 'anonimo' };
      // As duas perguntas vão juntas: em rede ruim, uma depois da outra atrasa a abertura do app.
      const [{ data: perfil, error }, { data: nivel, error: erroNivel }] = await Promise.all([
        cliente.from('profissionais').select('id, nome, email, papel, ativo').eq('id', usuario.id).maybeSingle(),
        // Com o token, a pergunta vai ao servidor. A sessão guardada no aparelho não sabe que o autenticador foi ativado
        // em outro lugar: o banco já não devolveria nada, e a tela mostraria listas vazias em vez de pedir o código.
        cliente.auth.mfa.getAuthenticatorAssuranceLevel(data.session!.access_token),
      ]);
      // Sessão encerrada no servidor (ativar o autenticador encerra as outras): é preciso entrar de novo.
      // Vem antes do perfil, que nesse caso pode voltar vazio ou com erro de permissão.
      if (erroNivel && isAuthSessionMissingError(erroNivel)) return { tipo: 'anonimo' };
      if (error) throw traduzirErro(error);
      if (!perfil || !perfil.ativo) return { tipo: 'pendente', email: usuario.email ?? '' };
      if (erroNivel) throw traduzirErro(erroNivel);
      if (nivel.nextLevel === 'aal2' && nivel.currentLevel !== 'aal2') return { tipo: 'segundo-fator', email: usuario.email ?? '' };
      return {
        tipo: 'ativo',
        duasEtapas: nivel.currentLevel === 'aal2',
        profissional: { id: perfil.id, nome: perfil.nome, email: perfil.email, papel: perfil.papel as PapelProfissional },
      };
    },

    observar(aoMudar) {
      const { data } = cliente.auth.onAuthStateChange((evento) => {
        // Só diz que a sessão guardada foi lida; ao abrir, o app já confere o acesso por conta própria.
        if (evento === 'INITIAL_SESSION') return;
        // Sai do callback antes de consultar o banco (recomendação do supabase-js).
        setTimeout(aoMudar, 0);
      });
      return () => data.subscription.unsubscribe();
    },

    async entrar(email, senha) {
      const { error } = await cliente.auth.signInWithPassword({ email: email.trim(), password: senha });
      if (error) throw traduzirErro(error);
    },

    async sair() {
      // `local`: a sessão sai deste aparelho antes do aviso ao servidor. O padrão da biblioteca depende da rede e
      // derruba os outros aparelhos da pessoa.
      const { error } = await cliente.auth.signOut({ scope: 'local' });
      if (!error) return;
      // Só o aviso ao servidor falhou? Então a pessoa já saiu.
      const { data, error: aindaGuardada } = await cliente.auth.getSession();
      if (data.session || aindaGuardada) throw traduzirErro(error);
    },

    async sairDosOutros() {
      const { error } = await cliente.auth.signOut({ scope: 'others' });
      if (error) throw traduzirErro(error);
    },

    async enviarRedefinicaoSenha(email, voltarPara) {
      const { error } = await cliente.auth.resetPasswordForEmail(email.trim(), { redirectTo: voltarPara });
      if (error) throw traduzirErro(error);
    },

    async definirNovaSenha(senha) {
      const { error } = await cliente.auth.updateUser({ password: senha });
      if (error) throw erroDeSenha(error) ?? traduzirErro(error);
    },

    async trocarSenha(atual, nova) {
      const { data, error } = await cliente.auth.getSession();
      if (error) throw traduzirErro(error);
      if (!data.session?.user.email) throw new Error('Entre de novo para trocar a senha.');
      await conferirSenha(data.session.user.email, atual);
      await backend.definirNovaSenha!(nova);
    },

    async listarPacientes({ busca = '', filtro = 'todos', limite = 50, deslocamento = 0 } = {}) {
      let consulta = cliente
        .from('resumo_pacientes')
        // `*`: a coluna `desfecho` pode ainda não existir no banco.
        .select('*', { count: 'exact' });
      if (filtro === 'internados') consulta = consulta.is('data_alta', null);
      if (filtro === 'semhoje') consulta = consulta.is('data_alta', null).or(`ultima_avaliacao.is.null,ultima_avaliacao.lt.${inicioDoDia(new Date())}`);
      if (filtro === 'nunca') consulta = consulta.is('data_alta', null).is('ultima_avaliacao', null);
      if (filtro === 'reavaliar') consulta = consulta.gt('atrasadas', 0);
      if (filtro === 'alta') consulta = consulta.not('data_alta', 'is', null);
      if (normalizarBusca(busca)) consulta = consulta.ilike('busca', padraoBusca(busca));
      const ordenada = listaPorLeito(filtro)
        ? consulta.order('leito', { ascending: true, nullsFirst: false })
        : consulta.order('ultima_avaliacao', { ascending: false, nullsFirst: false });
      const { data, error, count } = await ordenada
        .order('prontuario')
        .order('id')
        .range(deslocamento, deslocamento + limite - 1);
      if (error) throw traduzirErro(error);
      const itens = (data as unknown as LinhaResumo[]).map(resumoDaLinha);
      // O banco ordena o leito como texto; aqui "UTI 2" vem antes de "UTI 10".
      return { itens: listaPorLeito(filtro) ? itens.sort(porLeito) : itens, total: count ?? data.length };
    },

    async contarPacientes() {
      const contar = () => cliente.from('resumo_pacientes').select('id', { count: 'exact', head: true });
      const [internados, alta, reavaliar] = await Promise.all([
        contar().is('data_alta', null),
        contar().not('data_alta', 'is', null),
        contar().gt('atrasadas', 0),
      ]);
      const error = internados.error ?? alta.error ?? reavaliar.error;
      if (error) throw traduzirErro(error);
      return { internados: internados.count ?? 0, alta: alta.count ?? 0, reavaliar: reavaliar.count ?? 0 };
    },

    async buscarPaciente(id) {
      const { data, error } = await cliente.from('resumo_pacientes').select('*').eq('id', id).maybeSingle();
      if (error) throw traduzirErro(error);
      return data ? pacienteDaLinha(data as unknown as LinhaPaciente) : null;
    },

    async criarPaciente(novo) {
      const limpo = validarNovoPaciente(novo);
      const { data, error } = await cliente.rpc('criar_paciente', {
        p_prontuario: limpo.prontuario,
        p_iniciais: limpo.iniciais,
        p_leito: limpo.leito,
        p_entrada: limpo.dataInternacao,
      });
      if (error) throw traduzirErro(error);
      return lerPaciente(data as string);
    },

    async atualizarPaciente(id, mudancas: MudancasPaciente) {
      const atual = await lerPaciente(id);
      const limpo = validarMudancas(atual, mudancas);
      if ('iniciais' in limpo) {
        const { error } = await cliente.from('pacientes').update({ iniciais: limpo.iniciais ?? null }).eq('id', id).select('id').single();
        if (error) throw traduzirErro(error);
      }
      const linha: Record<string, string | null> = {};
      if ('leito' in limpo) linha.leito = limpo.leito ?? null;
      if ('dataInternacao' in limpo) linha.entrada = limpo.dataInternacao ?? null;
      if (Object.keys(linha).length > 0 && atual.internacaoId) await mudarInternacao(atual.internacaoId, linha);
      return lerPaciente(id);
    },

    async listarInternacoes(pacienteId) {
      const { data, error } = await cliente
        .from('internacoes')
        .select('*, altas_desfeitas(*, profissionais(nome))')
        .eq('paciente_id', pacienteId)
        .order('entrada', { ascending: true, nullsFirst: true })
        .order('criado_em');
      if (error) throw traduzirErro(error);
      return (data as unknown as LinhaInternacao[]).map(internacaoDaLinha);
    },

    async registrarAlta(internacaoId, data, desfecho) {
      await mudarInternacao(internacaoId, { alta: validarData(data, 'Data do desfecho'), ...(desfecho && { desfecho: validarDesfecho(desfecho) }) });
    },

    async informarDesfecho(internacaoId, desfecho) {
      await mudarInternacao(internacaoId, { desfecho: validarDesfecho(desfecho) });
    },

    async listarInternacoesDoMes(mes) {
      const de = `${validarMes(mes)}-01`;
      const ate = `${somarMeses(mes, 1)}-01`;
      const linhas: (LinhaInternacao & { pacientes: Um<{ prontuario: string; iniciais: string | null }> })[] = [];
      for (;;) {
        const { data, error, count } = await cliente
          .from('internacoes')
          .select('*, pacientes(prontuario, iniciais)', { count: 'exact' })
          .or(`and(alta.gte.${de},alta.lt.${ate}),and(entrada.gte.${de},entrada.lt.${ate})`)
          .order('id')
          .range(linhas.length, linhas.length + LOTE - 1);
        if (error) throw traduzirErro(error);
        linhas.push(...(data as unknown as typeof linhas));
        if (data.length === 0 || linhas.length >= (count ?? 0)) break;
      }
      return linhas.map((l) => {
        const p = um(l.pacientes);
        return { id: l.id, pacienteId: l.paciente_id, prontuario: p?.prontuario ?? '', iniciais: p?.iniciais ?? null, entrada: l.entrada, alta: l.alta, desfecho: l.desfecho ?? null };
      });
    },

    async desfazerAlta(internacaoId) {
      await mudarInternacao(internacaoId, { alta: null });
    },

    async novaInternacao(pacienteId, { leito, entrada }) {
      const { error } = await cliente
        .from('internacoes')
        .insert({ paciente_id: pacienteId, leito: leito?.trim() || null, entrada: validarData(entrada, 'Data de internação') });
      if (error) throw traduzirErro(error);
    },

    async listarAvaliacoes({ pacienteId }) {
      // Em lotes: a API corta cada resposta num número máximo de linhas, sem avisar.
      const linhas: LinhaAvaliacao[] = [];
      for (;;) {
        const { data, error, count } = await cliente
          .from('avaliacoes')
          .select(COLUNAS_AVALIACAO, { count: 'exact' })
          .eq('paciente_id', pacienteId)
          .order('avaliado_em', { ascending: true })
          .order('id')
          .range(linhas.length, linhas.length + LOTE - 1);
        if (error) throw traduzirErro(error);
        linhas.push(...(data as unknown as LinhaAvaliacao[]));
        if (data.length === 0 || linhas.length >= (count ?? 0)) return linhas.map(avaliacaoDaLinha);
      }
    },

    async salvarAvaliacao(registro: RegistroAvaliacao) {
      const { error } = await cliente.from('avaliacoes').insert(registro);
      if (!error) return { id: registro.id };
      // Mesmo id: uma tentativa anterior chegou ao banco e só a resposta se perdeu.
      if (error.code === '23505' && /avaliacoes_pkey/.test(error.message)) {
        const { data, error: erroLeitura } = await cliente.from('avaliacoes').select(COLUNAS_AVALIACAO).eq('id', registro.id).maybeSingle();
        if (erroLeitura) throw traduzirErro(erroLeitura);
        if (data && mesmoConteudo(registro, avaliacaoDaLinha(data as unknown as LinhaAvaliacao))) return { id: registro.id };
        throw new ErroJaGravada();
      }
      throw traduzirErro(error);
    },

    async anularAvaliacao(avaliacaoId, motivo) {
      const { error } = await cliente.from('anulacoes').insert({ avaliacao_id: avaliacaoId, motivo: validarMotivo(motivo) });
      if (error?.code === '42501') {
        throw new Error('Só quem fez a avaliação ou a coordenação (com a verificação em duas etapas ativa) pode anular.');
      }
      if (error) throw traduzirErro(error);
    },

    duasEtapas: criarDuasEtapas(cliente),

    async listarConferencias() {
      const { data, error } = await cliente
        .from('conferencias_atuais')
        .select('escala_id, escala_versao, item_id, situacao, fonte, observacao, conferido_por, conferido_em');
      if (error) throw traduzirErro(error);
      return data.map((l) => ({
        escalaId: l.escala_id as string,
        escalaVersao: l.escala_versao as string,
        itemId: l.item_id as string,
        situacao: l.situacao as Conferencia['situacao'],
        fonte: l.fonte as string,
        observacao: l.observacao as string | null,
        conferidoPor: l.conferido_por as string,
        conferidoEm: l.conferido_em as string,
      }));
    },

    async registrarConferencia(nova) {
      const c = validarConferencia(nova);
      const { error } = await cliente.from('conferencias_texto').insert({
        escala_id: c.escalaId,
        escala_versao: c.escalaVersao,
        item_id: c.itemId,
        situacao: c.situacao,
        fonte: c.fonte,
        observacao: c.observacao,
      });
      if (error) throw daCoordenacao(error);
    },

    async listarEdicoes() {
      const { data, error } = await cliente
        .from('edicoes_escala')
        .select('ordem, escala_id, item_id, textos, motivo, editado_em, profissionais (nome)')
        .order('ordem')
        .limit(10_000);
      // O site pode ser publicado antes da migration: sem a tabela, valem os textos do app.
      if (error && faltaNoBanco(error)) return [];
      if (error) throw traduzirErro(error);
      return data.map((l): Edicao => ({
        ordem: Number(l.ordem),
        escalaId: l.escala_id as string,
        itemId: l.item_id as string,
        textos: l.textos as Edicao['textos'],
        motivo: l.motivo as string,
        editadoPor: (l.profissionais as unknown as { nome: string } | null)?.nome ?? 'coordenação',
        editadoEm: l.editado_em as string,
      }));
    },

    async editarItem(nova) {
      const e = validarEdicao(escalaOriginal(nova.escalaId), nova);
      const { error } = await cliente.from('edicoes_escala').insert({ escala_id: e.escalaId, item_id: e.itemId, textos: e.textos, motivo: e.motivo });
      if (error) throw daCoordenacao(error);
    },

    async listarPacotes() {
      const { data, error } = await cliente.from('pacotes').select('id, nome, escalas').eq('ativo', true).order('nome');
      if (error) throw traduzirErro(error);
      return data as Pacote[];
    },

    async salvarPacote({ id, nome, escalas }) {
      const linha = validarPacote(nome, escalas);
      if (!id) {
        const { error } = await cliente.from('pacotes').insert(linha);
        if (error) throw daCoordenacao(error);
        return;
      }
      await mudarPacote(id, linha);
    },

    async desativarPacote(id) {
      await mudarPacote(id, { ativo: false });
    },

    async listarIntervalos() {
      const { data, error } = await cliente.from('intervalos_reavaliacao').select('escala_id, horas');
      if (error) throw traduzirErro(error);
      return Object.fromEntries(data.map((l) => [l.escala_id as string, l.horas as number]));
    },

    async definirIntervalo(escalaId, horas) {
      const { error } = await cliente.rpc('definir_intervalo', { p_escala: escalaId, p_horas: validarIntervalo(horas) });
      if (error) throw daCoordenacao(error);
    },

    async listarReavaliacoes(pacienteId) {
      const { data, error } = await cliente
        .from('reavaliacoes')
        .select('escala_id, ultima, horas, vence_em')
        .eq('paciente_id', pacienteId)
        .order('vence_em');
      if (error) throw traduzirErro(error);
      return data.map((l) => ({ escalaId: l.escala_id as string, ultima: l.ultima as string, horas: l.horas as number, venceEm: l.vence_em as string }));
    },

    async listarFaixas() {
      const { data, error } = await cliente
        .from('faixas_atuais')
        .select('variavel, grupo, idade_de, critico_ate, de, ate, critico_desde, fonte, definida_por, definida_em');
      // O site pode ser publicado antes da migration: sem a tabela, valem as faixas do app.
      if (error && faltaNoBanco(error)) return [];
      if (error) throw traduzirErro(error);
      return data.map((l): FaixaUnidade => ({
        variavel: l.variavel as string,
        grupo: l.grupo as Grupo,
        idadeDe: l.idade_de as number | null,
        criticoAte: l.critico_ate as number | null,
        de: l.de as number | null,
        ate: l.ate as number | null,
        criticoDesde: l.critico_desde as number | null,
        fonte: l.fonte as string,
        definidaPor: l.definida_por as string,
        definidaEm: l.definida_em as string,
      }));
    },

    async definirFaixa(nova) {
      const f = validarFaixa(nova);
      const { error } = await cliente.from('faixas_referencia').insert({
        variavel: f.variavel, grupo: f.grupo, idade_de: f.idadeDe, critico_ate: f.criticoAte, de: f.de, ate: f.ate, critico_desde: f.criticoDesde, fonte: f.fonte,
      });
      if (error) throw daCoordenacao(error);
    },

    async removerFaixa(f) {
      const { error } = await cliente.from('faixas_referencia').insert({ variavel: f.variavel, grupo: f.grupo, idade_de: f.idadeDe, removida: true, fonte: 'Volta à faixa do app' });
      if (error) throw daCoordenacao(error);
    },

    async temposPorEscala() {
      const { data, error } = await cliente.from('tempo_por_escala').select('escala_id, medidas, mediana, p90').order('escala_id');
      if (error) throw traduzirErro(error);
      return data.map((l) => ({ escalaId: l.escala_id as string, medidas: l.medidas as number, mediana: l.mediana as number, p90: l.p90 as number }));
    },

    async painelUnidade(escalas) {
      const { data, error } = await cliente.rpc('painel_unidade', { p_escalas: escalas });
      if (error) throw traduzirErro(error);
      const d = data as {
        inicio: string;
        internados: number;
        avaliados_hoje: number;
        com_atraso: number;
        altas: number;
        semanas: PainelUnidade['semanas'];
        na_alta: { escala: string; n: number; mediana_primeira: number | null; mediana_ultima: number | null }[];
      };
      return {
        inicio: d.inicio,
        internados: d.internados,
        avaliadosHoje: d.avaliados_hoje,
        comAtraso: d.com_atraso,
        altas: d.altas,
        semanas: d.semanas,
        naAlta: d.na_alta.map((x) => ({ escala: x.escala, n: x.n, medianaPrimeira: x.mediana_primeira, medianaUltima: x.mediana_ultima })),
      };
    },

    async exportarPesquisa(pedido) {
      const { protocolo, finalidade } = validarExportacao(pedido);
      const { data, error } = await cliente.rpc('exportar_pesquisa', { p_protocolo: protocolo, p_finalidade: finalidade });
      if (error) throw daCoordenacao(error);
      return data as LinhaPesquisa[];
    },

    async listarExportacoes() {
      const { data, error } = await cliente
        .from('exportacoes_pesquisa')
        .select('id, protocolo, finalidade, linhas, feita_em')
        .order('feita_em', { ascending: false })
        .limit(50);
      if (error) throw traduzirErro(error);
      return data.map((l) => ({
        id: l.id as string,
        protocolo: l.protocolo as string,
        finalidade: l.finalidade as string,
        linhas: l.linhas as number,
        feitaEm: l.feita_em as string,
      }));
    },

    async listarPlantao() {
      const { data, error } = await cliente
        .from('plantao_atual')
        .select('paciente_id, internacao_id, prontuario, iniciais, leito, entrada, ficha_id, dia, turno, dados, criado_em, autor, escalas');
      if (error) throw traduzirErro(error);
      return ordenarPorLeito(
        data.map((l) => ({
          pacienteId: l.paciente_id as string,
          internacaoId: l.internacao_id as string,
          prontuario: l.prontuario as string,
          iniciais: l.iniciais as string | null,
          leito: l.leito as string | null,
          entrada: l.entrada as string | null,
          escalas: l.escalas as Record<string, EscalaNoPlantao>,
          ficha: l.ficha_id
            ? {
                id: l.ficha_id as string,
                dia: l.dia as string,
                turno: l.turno as Turno,
                dados: l.dados as DadosPlantao,
                autor: l.autor as string | null,
                criadoEm: l.criado_em as string,
              }
            : null,
        })),
      );
    },

    async listarEquipe() {
      const { data, error } = await cliente.rpc('listar_equipe');
      if (error) throw daCoordenacao(error);
      return (data as { id: string; nome: string; email: string; papel: PapelProfissional; ativo: boolean; criou_senha: boolean; ultimo_acesso: string | null }[]).map((m) => ({
        id: m.id,
        nome: m.nome,
        email: m.email,
        papel: m.papel,
        ativo: m.ativo,
        criouSenha: m.criou_senha,
        ultimoAcesso: m.ultimo_acesso,
      }));
    },

    async convidar(pessoas) {
      const { resultado } = await chamarEquipe<{ resultado: { email: string; codigo?: string; tipo?: LinkDeAcesso['tipo']; erro?: string }[] }>({ pessoas });
      return resultado.map(({ email, codigo, tipo, erro }) => (codigo && tipo ? { email, link: { codigo, tipo } } : { email, erro: erro ?? 'Não foi possível criar o acesso.' }));
    },

    async novoLink(id) {
      return chamarEquipe<LinkDeAcesso>({ novoLink: id });
    },

    async salvarMembro({ id, nome, papel, ativo }) {
      const { error } = await cliente.rpc('salvar_profissional', { p_id: id, p_nome: nome, p_papel: papel, p_ativo: ativo });
      if (error) throw error.code === '23514' || error.code === 'P0002' ? new Error(error.message) : daCoordenacao(error);
    },

    async aceitarConvite({ codigo, tipo }) {
      const { error } = await cliente.auth.verifyOtp({ token_hash: codigo, type: tipo });
      if (!error) return;
      if (ehFalhaDeRede(error)) throw new ErroSemConexao();
      throw new Error('Este link venceu ou já foi usado. Peça outro à coordenação.');
    },

    async registrarExportacaoPaciente({ internacaoId, finalidade }) {
      const { error } = await cliente.from('exportacoes_paciente').insert({ internacao_id: internacaoId, finalidade: validarFinalidade(finalidade) });
      if (error) throw daCoordenacao(error);
    },

    async listarFichas(internacaoId) {
      const { data, error } = await cliente
        .from('fichas_plantao')
        .select('id, dia, turno, dados, criado_em, profissionais(nome)')
        .eq('internacao_id', internacaoId)
        .order('criado_em', { ascending: false })
        .limit(100);
      if (error) throw traduzirErro(error);
      return data.map((l) => ({
        id: l.id as string,
        dia: l.dia as string,
        turno: l.turno as Turno,
        dados: l.dados as DadosPlantao,
        autor: um(l.profissionais as unknown as Um<{ nome: string }>)?.nome ?? null,
        criadoEm: l.criado_em as string,
      }));
    },

    async listarFichasNoTempo(internacaoId) {
      const fichas: FichaNoTempo[] = [];
      for (;;) {
        const { data, error, count } = await cliente
          .from('fichas_plantao')
          .select('dia, turno, valores:dados->valores, exames:dados->exames', { count: 'exact' })
          .eq('internacao_id', internacaoId)
          .order('criado_em', { ascending: false })
          .order('id')
          .range(fichas.length, fichas.length + LOTE - 1);
        if (error) throw traduzirErro(error);
        fichas.push(...(data as unknown as FichaNoTempo[]));
        if (data.length === 0 || fichas.length >= (count ?? 0)) return fichas;
      }
    },

    async salvarFicha(f) {
      const { error } = await cliente.from('fichas_plantao').insert({
        id: f.id,
        paciente_id: f.pacienteId,
        internacao_id: f.internacaoId,
        anterior_id: f.anteriorId,
        dia: f.dia,
        turno: f.turno,
        dados: f.dados,
      });
      if (!error) return;
      if (error.code === '23505') {
        // Mesmo id já gravado: a tentativa anterior chegou e só a resposta se perdeu. O app usa um id novo a cada mudança.
        const { data, error: erroLeitura } = await cliente.from('fichas_plantao').select('id').eq('id', f.id).maybeSingle();
        if (erroLeitura) throw traduzirErro(erroLeitura);
        if (data) return;
        throw new ErroFichaMudou();
      }
      throw traduzirErro(error);
    },
  };

  async function mudarPacote(id: string, linha: Record<string, unknown>) {
    const { data, error } = await cliente.from('pacotes').update(linha).eq('id', id).select('id');
    if (error?.code === 'PGRST204') throw new Error('O banco ainda não guarda o tipo de desfecho. A migration nova precisa ser aplicada antes.');
    if (error) throw daCoordenacao(error);
    if (data.length === 0) throw new Error('Só a coordenação, com a verificação em duas etapas, muda pacotes.');
  }

  async function lerPaciente(id: string): Promise<Paciente> {
    const p = await backend.buscarPaciente(id);
    if (!p) throw new Error('Paciente não encontrado.');
    return p;
  }

  async function mudarInternacao(id: string, linha: Record<string, string | null>) {
    const { data, error } = await cliente.from('internacoes').update(linha).eq('id', id).select('id');
    if (error) throw traduzirErro(error);
    if (data.length === 0) throw new Error('Internação não encontrada.');
  }

  return backend;
}
