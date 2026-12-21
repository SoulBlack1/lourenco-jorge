import type { SupabaseClient } from '@supabase/supabase-js';
import { normalizarBusca } from '../escalas/apresentacao';
import { mesmoConteudo } from './avaliacoes';
import { ehFalhaDeRede, ErroJaGravada, ErroSemConexao } from './erros';
import type {
  AvaliacaoSalva,
  Backend,
  EstadoAcesso,
  Internacao,
  MudancasPaciente,
  Paciente,
  PapelProfissional,
  RegistroAvaliacao,
  ResumoPaciente,
} from './tipos-dados';
import { validarData, validarMotivo, validarMudancas, validarNovoPaciente } from './validacao';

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
  criado_em: string;
}

interface LinhaResumo extends LinhaPaciente {
  ultima_avaliacao: string | null;
  escalas: number;
  avaliacoes: number;
}

type Um<T> = T | T[] | null;

interface LinhaInternacao {
  id: string;
  paciente_id: string;
  leito: string | null;
  entrada: string | null;
  alta: string | null;
  criado_em: string;
  altas_desfeitas: { alta_anterior: string; desfeita_em: string; profissionais: Um<{ nome: string }> }[] | null;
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

const COLUNAS_PACIENTE = 'id, prontuario, iniciais, internacao_id, leito, data_internacao, data_alta, criado_em';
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
    criadoEm: l.criado_em,
  };
}

function resumoDaLinha(l: LinhaResumo): ResumoPaciente {
  return { paciente: pacienteDaLinha(l), ultima: l.ultima_avaliacao, escalas: l.escalas, avaliacoes: l.avaliacoes };
}

function internacaoDaLinha(l: LinhaInternacao): Internacao {
  return {
    id: l.id,
    pacienteId: l.paciente_id,
    leito: l.leito,
    entrada: l.entrada,
    alta: l.alta,
    criadoEm: l.criado_em,
    altasDesfeitas: (l.altas_desfeitas ?? []).map((d) => ({
      altaAnterior: d.alta_anterior,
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
  if (e.code === '23505') {
    if (/pacientes_prontuario_unico/.test(e.message)) return new Error('Já existe paciente com esse prontuário.');
    if (/internacoes_uma_aberta/.test(e.message)) return new Error('Este paciente já tem uma internação aberta.');
    if (/anulacoes_pkey/.test(e.message)) return new Error('Esta avaliação já foi anulada.');
    return new Error('Este registro já existe.');
  }
  if (e.code === '23P01') return new Error('As datas se sobrepõem a outra internação deste paciente.');
  if (e.code === '42501') return new Error('Seu usuário não tem permissão para isso. Confira se o seu cadastro foi liberado.');
  if (/internacoes_alta_depois_entrada/.test(e.message)) return new Error('A data de alta não pode ser anterior à internação.');
  if (/avaliacoes_data_nao_futura/.test(e.message)) return new Error('A data da avaliação não pode estar no futuro.');
  if (/Invalid login credentials/i.test(e.message)) return new Error('E-mail ou senha incorretos.');
  if (/Email not confirmed/i.test(e.message)) return new Error('Confirme o e-mail pelo link que você recebeu antes de entrar.');
  return new Error(e.message);
}

/** Texto para `ilike`: `%`, `_` e `\\` digitados valem como letras. */
function padraoBusca(busca: string): string {
  return `%${normalizarBusca(busca).replace(/[\\%_]/g, '\\$&')}%`;
}

export function criarBackendSupabase(cliente: SupabaseClient): Backend {
  const backend: Backend = {
    modo: 'supabase',

    async estadoAtual(): Promise<EstadoAcesso> {
      // Sem rede e com o token vencido, `getSession` devolve sessão nula MAIS um erro: não é o mesmo que ter saído.
      const { data, error: erroSessao } = await cliente.auth.getSession();
      if (erroSessao && ehFalhaDeRede(erroSessao)) throw new ErroSemConexao();
      const usuario = data.session?.user;
      if (!usuario) return { tipo: 'anonimo' };
      const { data: perfil, error } = await cliente
        .from('profissionais')
        .select('id, nome, email, papel, ativo')
        .eq('id', usuario.id)
        .maybeSingle();
      if (error) throw traduzirErro(error);
      if (!perfil || !perfil.ativo) return { tipo: 'pendente', email: usuario.email ?? '' };
      return {
        tipo: 'ativo',
        profissional: { id: perfil.id, nome: perfil.nome, email: perfil.email, papel: perfil.papel as PapelProfissional },
      };
    },

    observar(aoMudar) {
      const { data } = cliente.auth.onAuthStateChange(() => {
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
      const { error } = await cliente.auth.signOut();
      if (error) throw traduzirErro(error);
    },

    async enviarRedefinicaoSenha(email, voltarPara) {
      const { error } = await cliente.auth.resetPasswordForEmail(email.trim(), { redirectTo: voltarPara });
      if (error) throw traduzirErro(error);
    },

    async definirNovaSenha(senha) {
      const { error } = await cliente.auth.updateUser({ password: senha });
      if (error) throw traduzirErro(error);
    },

    async listarPacientes({ busca = '', filtro = 'todos', limite = 50, deslocamento = 0 } = {}) {
      let consulta = cliente
        .from('resumo_pacientes')
        .select(`${COLUNAS_PACIENTE}, ultima_avaliacao, escalas, avaliacoes`, { count: 'exact' });
      if (filtro === 'internados') consulta = consulta.is('data_alta', null);
      if (filtro === 'alta') consulta = consulta.not('data_alta', 'is', null);
      if (normalizarBusca(busca)) consulta = consulta.ilike('busca', padraoBusca(busca));
      const { data, error, count } = await consulta
        .order('ultima_avaliacao', { ascending: false, nullsFirst: false })
        .order('prontuario')
        .order('id')
        .range(deslocamento, deslocamento + limite - 1);
      if (error) throw traduzirErro(error);
      return { itens: (data as unknown as LinhaResumo[]).map(resumoDaLinha), total: count ?? data.length };
    },

    async contarPacientes() {
      const contar = () => cliente.from('resumo_pacientes').select('id', { count: 'exact', head: true });
      const [internados, alta] = await Promise.all([contar().is('data_alta', null), contar().not('data_alta', 'is', null)]);
      const error = internados.error ?? alta.error;
      if (error) throw traduzirErro(error);
      return { internados: internados.count ?? 0, alta: alta.count ?? 0 };
    },

    async buscarPaciente(id) {
      const { data, error } = await cliente.from('resumo_pacientes').select(COLUNAS_PACIENTE).eq('id', id).maybeSingle();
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
        .select('id, paciente_id, leito, entrada, alta, criado_em, altas_desfeitas(alta_anterior, desfeita_em, profissionais(nome))')
        .eq('paciente_id', pacienteId)
        .order('entrada', { ascending: true, nullsFirst: true })
        .order('criado_em');
      if (error) throw traduzirErro(error);
      return (data as unknown as LinhaInternacao[]).map(internacaoDaLinha);
    },

    async registrarAlta(internacaoId, data) {
      await mudarInternacao(internacaoId, { alta: validarData(data, 'Data de alta') });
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
      if (error?.code === '42501') throw new Error('Só quem fez a avaliação ou a coordenação pode anular.');
      if (error) throw traduzirErro(error);
    },
  };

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
