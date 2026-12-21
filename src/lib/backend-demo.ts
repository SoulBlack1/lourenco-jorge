import type {
  AvaliacaoSalva,
  Backend,
  EstadoAcesso,
  MudancasPaciente,
  NovoPaciente,
  Paciente,
  Profissional,
  RegistroAvaliacao,
} from './tipos-dados';
import { validarNovoPaciente, validarMudancas } from './validacao';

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

interface DadosDemo {
  versao: 1;
  sessao: Profissional | null;
  pacientes: Paciente[];
  avaliacoes: (AvaliacaoSalva & { criadoEm: string })[];
}

export const CHAVE_DEMO = 'lourenco-jorge:demonstracao:v1';

export const PROFISSIONAL_DEMO: Profissional = {
  id: 'demo-profissional',
  nome: 'Profissional de demonstração',
  email: 'demonstracao@local',
  papel: 'fisioterapeuta',
};

function vazio(): DadosDemo {
  return { versao: 1, sessao: null, pacientes: [], avaliacoes: [] };
}

export interface OpcoesDemo {
  armazenamento: ArmazenamentoSimples;
  agora?: () => Date;
  gerarId?: () => string;
}

export function criarBackendDemo({ armazenamento, agora = () => new Date(), gerarId = () => crypto.randomUUID() }: OpcoesDemo): Backend & {
  apagarTudo(): void;
  importarExemplo(pacientes: Paciente[], avaliacoes: AvaliacaoSalva[]): void;
} {
  const ouvintes = new Set<() => void>();

  function ler(): DadosDemo {
    try {
      const bruto = armazenamento.getItem(CHAVE_DEMO);
      if (!bruto) return vazio();
      const dados = JSON.parse(bruto) as DadosDemo;
      return dados.versao === 1 ? dados : vazio();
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

    async listarPacientes() {
      const dados = ler();
      exigirSessao(dados);
      return [...dados.pacientes].sort((a, b) => a.prontuario.localeCompare(b.prontuario, 'pt-BR', { numeric: true }));
    },

    async buscarPaciente(id) {
      const dados = ler();
      exigirSessao(dados);
      return dados.pacientes.find((p) => p.id === id) ?? null;
    },

    async criarPaciente(novo: NovoPaciente) {
      const dados = ler();
      exigirSessao(dados);
      const limpo = validarNovoPaciente(novo);
      if (dados.pacientes.some((p) => p.prontuario.toLowerCase() === limpo.prontuario.toLowerCase())) {
        throw new Error(`Já existe paciente com o prontuário ${limpo.prontuario}.`);
      }
      const paciente: Paciente = {
        id: gerarId(),
        prontuario: limpo.prontuario,
        iniciais: limpo.iniciais,
        leito: limpo.leito,
        dataInternacao: limpo.dataInternacao,
        dataAlta: null,
        criadoEm: agora().toISOString(),
      };
      dados.pacientes.push(paciente);
      gravar(dados);
      return paciente;
    },

    async atualizarPaciente(id, mudancas: MudancasPaciente) {
      const dados = ler();
      exigirSessao(dados);
      const paciente = dados.pacientes.find((p) => p.id === id);
      if (!paciente) throw new Error('Paciente não encontrado.');
      Object.assign(paciente, validarMudancas(paciente, mudancas));
      gravar(dados);
      return { ...paciente };
    },

    async listarAvaliacoes(filtro = {}) {
      const dados = ler();
      exigirSessao(dados);
      return dados.avaliacoes
        .filter((a) => !filtro.pacienteId || a.pacienteId === filtro.pacienteId)
        .sort((a, b) => a.avaliadoEm.localeCompare(b.avaliadoEm))
        .map(({ criadoEm: _criadoEm, ...a }) => a);
    },

    async salvarAvaliacao(r: RegistroAvaliacao) {
      const dados = ler();
      const profissional = exigirSessao(dados);
      if (!dados.pacientes.some((p) => p.id === r.paciente_id)) throw new Error('Paciente não encontrado.');
      const id = gerarId();
      dados.avaliacoes.push({
        id,
        escalaId: r.escala_id,
        escalaVersao: r.escala_versao,
        pacienteId: r.paciente_id,
        respostas: r.respostas,
        pontuacaoTotal: r.pontuacao_total,
        pontuacaoMaxima: r.pontuacao_maxima,
        faixaTexto: r.faixa_texto,
        observacoes: r.observacoes,
        avaliadoEm: r.avaliado_em,
        avaliadorNome: profissional.nome,
        criadoEm: agora().toISOString(),
      });
      gravar(dados);
      return { id };
    },

    apagarTudo() {
      armazenamento.removeItem(CHAVE_DEMO);
      avisar();
    },

    importarExemplo(pacientes, avaliacoes) {
      const dados = ler();
      const existentes = new Set(dados.pacientes.map((p) => p.prontuario));
      const novos = pacientes.filter((p) => !existentes.has(p.prontuario));
      const ids = new Set(novos.map((p) => p.id));
      dados.pacientes.push(...novos);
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
