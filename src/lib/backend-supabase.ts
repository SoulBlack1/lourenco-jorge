import type { SupabaseClient } from '@supabase/supabase-js';
import type {
  AvaliacaoSalva,
  Backend,
  EstadoAcesso,
  MudancasPaciente,
  Paciente,
  PapelProfissional,
  RegistroAvaliacao,
} from './tipos-dados';
import { validarMudancas, validarNovoPaciente } from './validacao';

/*
 * Back-end real: Supabase Auth (e-mail e senha) + tabelas `profissionais`, `pacientes` e `avaliacoes`.
 * As regras de acesso ficam no banco (RLS); este arquivo só lê e grava.
 */

interface LinhaPaciente {
  id: string;
  prontuario: string;
  iniciais: string | null;
  leito: string | null;
  data_internacao: string | null;
  data_alta: string | null;
  criado_em: string;
}

interface LinhaAvaliacao {
  id: string;
  escala_id: string;
  escala_versao: string;
  paciente_id: string;
  respostas: Record<string, number>;
  pontuacao_total: number | string;
  pontuacao_maxima: number | null;
  faixa_texto: string | null;
  observacoes: string | null;
  avaliado_em: string;
  profissionais: { nome: string } | { nome: string }[] | null;
}

const COLUNAS_PACIENTE = 'id, prontuario, iniciais, leito, data_internacao, data_alta, criado_em';
const COLUNAS_AVALIACAO =
  'id, escala_id, escala_versao, paciente_id, respostas, pontuacao_total, pontuacao_maxima, faixa_texto, observacoes, avaliado_em, profissionais(nome)';

export function pacienteDaLinha(l: LinhaPaciente): Paciente {
  return {
    id: l.id,
    prontuario: l.prontuario,
    iniciais: l.iniciais,
    leito: l.leito,
    dataInternacao: l.data_internacao,
    dataAlta: l.data_alta,
    criadoEm: l.criado_em,
  };
}

export function avaliacaoDaLinha(l: LinhaAvaliacao): AvaliacaoSalva {
  const avaliador = Array.isArray(l.profissionais) ? l.profissionais[0] : l.profissionais;
  return {
    id: l.id,
    escalaId: l.escala_id,
    escalaVersao: l.escala_versao,
    pacienteId: l.paciente_id,
    respostas: l.respostas,
    // `numeric` do Postgres chega como texto em alguns casos.
    pontuacaoTotal: Number(l.pontuacao_total),
    pontuacaoMaxima: l.pontuacao_maxima,
    faixaTexto: l.faixa_texto,
    observacoes: l.observacoes,
    avaliadoEm: l.avaliado_em,
    avaliadorNome: avaliador?.nome ?? null,
  };
}

/** Mensagens do banco traduzidas para o profissional. */
function traduzirErro(e: { message: string; code?: string }): Error {
  if (e.code === '23505') return new Error('Já existe paciente com esse prontuário.');
  if (e.code === '42501') return new Error('Seu usuário não tem permissão para isso. Confira se o seu cadastro foi liberado.');
  if (/Invalid login credentials/i.test(e.message)) return new Error('E-mail ou senha incorretos.');
  if (/Email not confirmed/i.test(e.message)) return new Error('Confirme o e-mail pelo link que você recebeu antes de entrar.');
  return new Error(e.message);
}

export function criarBackendSupabase(cliente: SupabaseClient): Backend {
  const backend: Backend = {
    modo: 'supabase',

    async estadoAtual(): Promise<EstadoAcesso> {
      const { data } = await cliente.auth.getSession();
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

    async listarPacientes() {
      const { data, error } = await cliente.from('pacientes').select(COLUNAS_PACIENTE).order('prontuario');
      if (error) throw traduzirErro(error);
      return (data as LinhaPaciente[]).map(pacienteDaLinha);
    },

    async buscarPaciente(id) {
      const { data, error } = await cliente.from('pacientes').select(COLUNAS_PACIENTE).eq('id', id).maybeSingle();
      if (error) throw traduzirErro(error);
      return data ? pacienteDaLinha(data as LinhaPaciente) : null;
    },

    async criarPaciente(novo) {
      const limpo = validarNovoPaciente(novo);
      const { data, error } = await cliente
        .from('pacientes')
        .insert({
          prontuario: limpo.prontuario,
          iniciais: limpo.iniciais,
          leito: limpo.leito,
          data_internacao: limpo.dataInternacao,
        })
        .select(COLUNAS_PACIENTE)
        .single();
      if (error) throw traduzirErro(error);
      return pacienteDaLinha(data as LinhaPaciente);
    },

    async atualizarPaciente(id, mudancas: MudancasPaciente) {
      const atual = await backend.buscarPaciente(id);
      if (!atual) throw new Error('Paciente não encontrado.');
      const limpo = validarMudancas(atual, mudancas);
      const linha: Record<string, string | null> = {};
      if ('leito' in limpo) linha.leito = limpo.leito ?? null;
      if ('iniciais' in limpo) linha.iniciais = limpo.iniciais ?? null;
      if ('dataInternacao' in limpo) linha.data_internacao = limpo.dataInternacao ?? null;
      if ('dataAlta' in limpo) linha.data_alta = limpo.dataAlta ?? null;
      const { data, error } = await cliente.from('pacientes').update(linha).eq('id', id).select(COLUNAS_PACIENTE).single();
      if (error) throw traduzirErro(error);
      return pacienteDaLinha(data as LinhaPaciente);
    },

    async listarAvaliacoes(filtro = {}) {
      let consulta = cliente.from('avaliacoes').select(COLUNAS_AVALIACAO).order('avaliado_em', { ascending: true });
      if (filtro.pacienteId) consulta = consulta.eq('paciente_id', filtro.pacienteId);
      const { data, error } = await consulta;
      if (error) throw traduzirErro(error);
      return (data as unknown as LinhaAvaliacao[]).map(avaliacaoDaLinha);
    },

    async salvarAvaliacao(registro: RegistroAvaliacao) {
      const { data, error } = await cliente.from('avaliacoes').insert(registro).select('id').single();
      if (error) throw traduzirErro(error);
      return data as { id: string };
    },
  };
  return backend;
}
