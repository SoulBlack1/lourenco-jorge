import { mesmoConteudo } from './avaliacoes';
import { ErroJaGravada } from './erros';
import { filtrarPacientes, resumirPacientes } from './resumo';
import type {
  AvaliacaoSalva,
  Backend,
  EstadoAcesso,
  Internacao,
  MudancasPaciente,
  NovoPaciente,
  Paciente,
  Profissional,
  RegistroAvaliacao,
} from './tipos-dados';
import { diaLocal, internacaoDaData, ordenarInternacoes, validarData, validarMotivo, validarMudancas, validarNovoPaciente } from './validacao';

/*
 * Modo de demonstração: usado só quando o Supabase não está configurado.
 * Guarda tudo no armazenamento local do navegador, sem senha e sem servidor,
 * para ver o login, os pacientes e os gráficos funcionando antes do banco existir.
 * Não serve para dados reais de pacientes.
 */

export interface ArmazenamentoSimples {
  getItem(chave: string): string | null;
  setItem(chave: string, valor: string): void;
  removeItem(chave: string): void;
}

type PacienteGuardado = Pick<Paciente, 'id' | 'prontuario' | 'iniciais' | 'criadoEm'>;

interface DadosDemo {
  versao: 2;
  sessao: Profissional | null;
  /** Leito e datas ficam em `internacoes`. */
  pacientes: PacienteGuardado[];
  internacoes: Internacao[];
  avaliacoes: (AvaliacaoSalva & { criadoEm: string })[];
}

export const CHAVE_DEMO = 'lourenco-jorge:demonstracao:v2';

export const PROFISSIONAL_DEMO: Profissional = {
  id: 'demo-profissional',
  nome: 'Profissional de demonstração',
  email: 'demonstracao@local',
  papel: 'fisioterapeuta',
};

function vazio(): DadosDemo {
  return { versao: 2, sessao: null, pacientes: [], internacoes: [], avaliacoes: [] };
}

export interface OpcoesDemo {
  armazenamento: ArmazenamentoSimples;
  agora?: () => Date;
  gerarId?: () => string;
}

export function criarBackendDemo({ armazenamento, agora = () => new Date(), gerarId = () => crypto.randomUUID() }: OpcoesDemo): Backend & {
  apagarTudo(): void;
  importarExemplo(exemplo: { pacientes: Paciente[]; internacoes: Internacao[]; avaliacoes: AvaliacaoSalva[] }): void;
} {
  const ouvintes = new Set<() => void>();

  function ler(): DadosDemo {
    try {
      const bruto = armazenamento.getItem(CHAVE_DEMO);
      if (!bruto) return vazio();
      const dados = JSON.parse(bruto) as DadosDemo;
      return dados.versao === 2 ? dados : vazio();
    } catch {
      return vazio();
    }
  }

  function gravar(dados: DadosDemo) {
    armazenamento.setItem(CHAVE_DEMO, JSON.stringify(dados));
  }

  function avisar() {
    for (const f of ouvintes) f();
  }

  function exigirSessao(dados: DadosDemo): Profissional {
    if (!dados.sessao) throw new Error('Entre no app para continuar.');
    return dados.sessao;
  }

  function montarPaciente(dados: DadosDemo, p: PacienteGuardado): Paciente {
    const ultima = ordenarInternacoes(dados.internacoes.filter((i) => i.pacienteId === p.id)).pop();
    return {
      ...p,
      internacaoId: ultima?.id ?? null,
      leito: ultima?.leito ?? null,
      dataInternacao: ultima?.entrada ?? null,
      dataAlta: ultima?.alta ?? null,
    };
  }

  function acharInternacao(dados: DadosDemo, id: string): Internacao {
    const i = dados.internacoes.find((x) => x.id === id);
    if (!i) throw new Error('Internação não encontrada.');
    return i;
  }

  /** As mesmas conferências de `privado.conferir_internacao` no banco. */
  function conferirPeriodo(dados: DadosDemo, i: Internacao) {
    const hoje = diaLocal(agora());
    if (i.entrada && i.entrada > hoje) throw new Error('A data de internação não pode estar no futuro.');
    if (i.alta && i.alta > hoje) throw new Error('A data de alta não pode estar no futuro.');
    if (i.entrada && i.alta && i.alta < i.entrada) throw new Error('A data de alta não pode ser anterior à internação.');
    const fora = dados.avaliacoes.some(
      (a) => a.internacaoId === i.id && !a.anulacao && ((i.entrada && diaLocal(a.avaliadoEm) < i.entrada) || (i.alta && diaLocal(a.avaliadoEm) > i.alta)),
    );
    if (fora) throw new Error('Há avaliações desta internação fora do novo período. Confira as datas.');
  }

  function novaInternacaoEm(dados: DadosDemo, pacienteId: string, leito: string | null, entrada: string | null): Internacao {
    const outras = dados.internacoes.filter((i) => i.pacienteId === pacienteId);
    if (outras.some((i) => !i.alta)) throw new Error('Este paciente já tem uma internação aberta.');
    if (outras.some((i) => !entrada || i.alta! > entrada)) throw new Error('As datas se sobrepõem a outra internação deste paciente.');
    const nova: Internacao = { id: gerarId(), pacienteId, leito, entrada, alta: null, criadoEm: agora().toISOString(), altasDesfeitas: [] };
    conferirPeriodo(dados, nova);
    dados.internacoes.push(nova);
    return nova;
  }

  return {
    modo: 'demonstracao',

    async estadoAtual(): Promise<EstadoAcesso> {
      const { sessao } = ler();
      return sessao ? { tipo: 'ativo', profissional: sessao } : { tipo: 'anonimo' };
    },

    observar(aoMudar) {
      ouvintes.add(aoMudar);
      return () => ouvintes.delete(aoMudar);
    },

    async entrar() {
      const dados = ler();
      dados.sessao = PROFISSIONAL_DEMO;
      gravar(dados);
      avisar();
    },

    async sair() {
      const dados = ler();
      dados.sessao = null;
      gravar(dados);
      avisar();
    },

    async listarPacientes({ busca = '', filtro = 'todos', limite = 50, deslocamento = 0 } = {}) {
      const dados = ler();
      exigirSessao(dados);
      const todos = filtrarPacientes(resumirPacientes(dados.pacientes.map((p) => montarPaciente(dados, p)), dados.avaliacoes), filtro, busca);
      return { itens: todos.slice(deslocamento, deslocamento + limite), total: todos.length };
    },

    async contarPacientes() {
      const dados = ler();
      exigirSessao(dados);
      const alta = dados.pacientes.filter((p) => montarPaciente(dados, p).dataAlta !== null).length;
      return { internados: dados.pacientes.length - alta, alta };
    },

    async buscarPaciente(id) {
      const dados = ler();
      exigirSessao(dados);
      const p = dados.pacientes.find((x) => x.id === id);
      return p ? montarPaciente(dados, p) : null;
    },

    async criarPaciente(novo: NovoPaciente) {
      const dados = ler();
      exigirSessao(dados);
      const limpo = validarNovoPaciente(novo);
      if (dados.pacientes.some((p) => p.prontuario.toLowerCase() === limpo.prontuario.toLowerCase())) {
        throw new Error('Já existe paciente com esse prontuário.');
      }
      const paciente: PacienteGuardado = { id: gerarId(), prontuario: limpo.prontuario, iniciais: limpo.iniciais, criadoEm: agora().toISOString() };
      dados.pacientes.push(paciente);
      novaInternacaoEm(dados, paciente.id, limpo.leito, limpo.dataInternacao);
      gravar(dados);
      return montarPaciente(dados, paciente);
    },

    async atualizarPaciente(id, mudancas: MudancasPaciente) {
      const dados = ler();
      exigirSessao(dados);
      const guardado = dados.pacientes.find((p) => p.id === id);
      if (!guardado) throw new Error('Paciente não encontrado.');
      const atual = montarPaciente(dados, guardado);
      const limpo = validarMudancas(atual, mudancas);
      if ('iniciais' in limpo) guardado.iniciais = limpo.iniciais ?? null;
      if (atual.internacaoId) {
        const internacao = acharInternacao(dados, atual.internacaoId);
        if ('leito' in limpo) internacao.leito = limpo.leito ?? null;
        if ('dataInternacao' in limpo) internacao.entrada = limpo.dataInternacao ?? null;
        conferirPeriodo(dados, internacao);
      }
      gravar(dados);
      return montarPaciente(dados, guardado);
    },

    async listarInternacoes(pacienteId) {
      const dados = ler();
      exigirSessao(dados);
      return ordenarInternacoes(dados.internacoes.filter((i) => i.pacienteId === pacienteId));
    },

    async registrarAlta(internacaoId, data) {
      const dados = ler();
      exigirSessao(dados);
      const i = acharInternacao(dados, internacaoId);
      if (i.alta) throw new Error('Para mudar a data da alta, desfaça a alta e registre de novo.');
      i.alta = validarData(data, 'Data de alta');
      conferirPeriodo(dados, i);
      gravar(dados);
    },

    async desfazerAlta(internacaoId) {
      const dados = ler();
      const profissional = exigirSessao(dados);
      const i = acharInternacao(dados, internacaoId);
      if (!i.alta) return;
      if (ordenarInternacoes(dados.internacoes.filter((x) => x.pacienteId === i.pacienteId)).pop()?.id !== i.id) {
        throw new Error('Só a alta da última internação pode ser desfeita.');
      }
      i.altasDesfeitas.push({ altaAnterior: i.alta, desfeitaEm: agora().toISOString(), desfeitaPor: profissional.nome });
      i.alta = null;
      gravar(dados);
    },

    async novaInternacao(pacienteId, { leito, entrada }) {
      const dados = ler();
      exigirSessao(dados);
      if (!dados.pacientes.some((p) => p.id === pacienteId)) throw new Error('Paciente não encontrado.');
      novaInternacaoEm(dados, pacienteId, leito?.trim() || null, validarData(entrada, 'Data de internação'));
      gravar(dados);
    },

    async listarAvaliacoes({ pacienteId }) {
      const dados = ler();
      exigirSessao(dados);
      return dados.avaliacoes
        .filter((a) => a.pacienteId === pacienteId)
        .sort((a, b) => a.avaliadoEm.localeCompare(b.avaliadoEm))
        .map(({ criadoEm: _criadoEm, ...a }) => a);
    },

    async salvarAvaliacao(r: RegistroAvaliacao) {
      const dados = ler();
      const profissional = exigirSessao(dados);
      if (!dados.pacientes.some((p) => p.id === r.paciente_id)) throw new Error('Paciente não encontrado.');
      const existente = dados.avaliacoes.find((a) => a.id === r.id);
      if (existente) {
        if (mesmoConteudo(r, existente)) return { id: r.id };
        throw new ErroJaGravada();
      }
      const internacao = internacaoDaData(dados.internacoes.filter((i) => i.pacienteId === r.paciente_id), r.avaliado_em);
      if (!internacao) throw new Error('A data da avaliação está fora do período de internação do paciente.');
      dados.avaliacoes.push({
        id: r.id,
        escalaId: r.escala_id,
        escalaVersao: r.escala_versao,
        pacienteId: r.paciente_id,
        internacaoId: internacao.id,
        respostas: r.respostas,
        pontuacaoTotal: r.pontuacao_total,
        pontuacaoMaxima: r.pontuacao_maxima,
        faixaTexto: r.faixa_texto,
        observacoes: r.observacoes,
        avaliadoEm: r.avaliado_em,
        avaliadorId: profissional.id,
        avaliadorNome: profissional.nome,
        anulacao: null,
        criadoEm: agora().toISOString(),
      });
      gravar(dados);
      return { id: r.id };
    },

    async anularAvaliacao(avaliacaoId, motivo) {
      const dados = ler();
      const profissional = exigirSessao(dados);
      const a = dados.avaliacoes.find((x) => x.id === avaliacaoId);
      if (!a) throw new Error('Avaliação não encontrada.');
      if (a.avaliadorId !== profissional.id && profissional.papel !== 'coordenador') {
        throw new Error('Só quem fez a avaliação ou a coordenação pode anular.');
      }
      if (a.anulacao) throw new Error('Esta avaliação já foi anulada.');
      a.anulacao = { motivo: validarMotivo(motivo), autorNome: profissional.nome, anuladaEm: agora().toISOString() };
      gravar(dados);
    },

    apagarTudo() {
      armazenamento.removeItem(CHAVE_DEMO);
      avisar();
    },

    importarExemplo({ pacientes, internacoes, avaliacoes }) {
      const dados = ler();
      const existentes = new Set(dados.pacientes.map((p) => p.prontuario));
      const novos = pacientes.filter((p) => !existentes.has(p.prontuario));
      const ids = new Set(novos.map((p) => p.id));
      dados.pacientes.push(...novos.map(({ id, prontuario, iniciais, criadoEm }) => ({ id, prontuario, iniciais, criadoEm })));
      dados.internacoes.push(...internacoes.filter((i) => ids.has(i.pacienteId)));
      dados.avaliacoes.push(...avaliacoes.filter((a) => ids.has(a.pacienteId)).map((a) => ({ ...a, criadoEm: a.avaliadoEm })));
      gravar(dados);
      avisar();
    },
  };
}

export type BackendDemo = ReturnType<typeof criarBackendDemo>;

export function ehBackendDemo(b: Backend | null): b is BackendDemo {
  return b?.modo === 'demonstracao' && 'importarExemplo' in b;
}
