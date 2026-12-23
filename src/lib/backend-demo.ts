import { validarDesfecho, validarMes } from './desfechos';
import { validarEdicao, type Edicao } from '../escalas/edicao';
import { escalaOriginal } from '../escalas/registro';
import { diaDeInternacao } from '../escalas/evolucao';
import { mesmoConteudo } from './avaliacoes';
import { validarFaixa, type FaixaUnidade } from '../formularios/alertas';
import { fichaAtual, type EscalaNoPlantao, type FichaPlantao } from '../formularios/plantao';
import { ErroFichaMudou, ErroJaGravada, ErroSemConexao } from './erros';
import { filtrarPacientes, resumirPacientes } from './resumo';
import type {
  MembroEquipe,
  AvaliacaoSalva,
  Backend,
  Conferencia,
  EstadoAcesso,
  Exportacao,
  Internacao,
  MudancasPaciente,
  NovoPaciente,
  Paciente,
  Pacote,
  Profissional,
  Reavaliacao,
  RegistroAvaliacao,
} from './tipos-dados';
import { resumirUnidade, medianaDe } from './unidade';
import { validarConferencia, validarExportacao, validarFinalidade, validarIntervalo, validarPacote } from './validacao';
import { diaLocal, internacaoDaData, ordenarInternacoes, ordenarPorLeito, validarData, validarMotivo, validarMudancas, validarNovoPaciente } from './validacao';

/*
 * Modo de demonstração: em `/demonstracao` no site publicado, ou quando o Supabase não está configurado.
 * Guarda tudo no navegador, sem senha e sem servidor,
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
  avaliacoes: (AvaliacaoSalva & { criadoEm: string; duracao?: number | null })[];
  conferencias: Conferencia[];
  pacotes: Pacote[];
  intervalos: Record<string, number>;
  faixas: FaixaUnidade[];
  codigos: Record<string, string>;
  exportacoes: Exportacao[];
  equipe?: MembroEquipe[];
  edicoes?: Edicao[];
  fichas: (FichaPlantao & { internacaoId: string; anteriorId: string | null })[];
}

export const CHAVE_DEMO = 'lourenco-jorge:demonstracao:v2';

export const PROFISSIONAL_DEMO: Profissional = {
  id: 'demo-profissional',
  nome: 'Profissional de demonstração',
  email: 'demonstracao@local',
  papel: 'coordenador',
};

function vazio(): DadosDemo {
  return { versao: 2, sessao: null, pacientes: [], internacoes: [], avaliacoes: [], conferencias: [], pacotes: [], intervalos: {}, faixas: [], codigos: {}, exportacoes: [], fichas: [] };
}

const mesmaFaixa = (a: FaixaUnidade, b: Pick<FaixaUnidade, 'variavel' | 'grupo' | 'idadeDe'>) => a.variavel === b.variavel && a.grupo === b.grupo && a.idadeDe === b.idadeDe;

export interface OpcoesDemo {
  armazenamento: ArmazenamentoSimples;
  /** Para testar o modo avião: sem rede, salvar a ficha falha como falharia com o servidor. */
  semRede?: () => boolean;
  agora?: () => Date;
  gerarId?: () => string;
}

export function criarBackendDemo({ armazenamento, semRede = () => typeof navigator !== 'undefined' && navigator.onLine === false, agora = () => new Date(), gerarId = () => crypto.randomUUID() }: OpcoesDemo): Backend & {
  apagarTudo(): void;
  importarExemplo(exemplo: { pacientes: Paciente[]; internacoes: Internacao[]; avaliacoes: AvaliacaoSalva[]; fichas?: DadosDemo['fichas'] }): void;
} {
  const ouvintes = new Set<() => void>();

  function ler(): DadosDemo {
    try {
      const bruto = armazenamento.getItem(CHAVE_DEMO);
      if (!bruto) return vazio();
      const dados = JSON.parse(bruto) as DadosDemo;
      return dados.versao === 2 ? { ...vazio(), ...dados } : vazio();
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
      desfecho: ultima?.desfecho ?? null,
    };
  }

  function reavaliacoesDe(dados: DadosDemo, pacienteId: string): Reavaliacao[] {
    const paciente = dados.pacientes.find((p) => p.id === pacienteId);
    const atual = paciente && montarPaciente(dados, paciente);
    if (!atual || atual.dataAlta) return [];
    const ultimas = new Map<string, string>();
    for (const a of dados.avaliacoes) {
      if (a.pacienteId !== pacienteId || a.anulacao || a.internacaoId !== atual.internacaoId) continue;
      if ((ultimas.get(a.escalaId) ?? '') < a.avaliadoEm) ultimas.set(a.escalaId, a.avaliadoEm);
    }
    return [...ultimas]
      .filter(([escalaId]) => dados.intervalos[escalaId] !== undefined)
      .map(([escalaId, ultima]) => {
        const horas = dados.intervalos[escalaId]!;
        return { escalaId, ultima, horas, venceEm: new Date(new Date(ultima).getTime() + horas * 36e5).toISOString() };
      })
      .sort((a, b) => a.venceEm.localeCompare(b.venceEm));
  }

  function resumos(dados: DadosDemo) {
    const hoje = agora().toISOString();
    return resumirPacientes(dados.pacientes.map((p) => montarPaciente(dados, p)), dados.avaliacoes).map((r) => ({
      ...r,
      atrasadas: reavaliacoesDe(dados, r.paciente.id).filter((x) => x.venceEm < hoje).length,
    }));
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
    if (i.alta && i.alta > hoje) throw new Error('A data do desfecho não pode estar no futuro.');
    if (i.entrada && i.alta && i.alta < i.entrada) throw new Error('A data do desfecho não pode ser anterior à internação.');
    const fora = dados.avaliacoes.some(
      (a) => a.internacaoId === i.id && !a.anulacao && ((i.entrada && diaLocal(a.avaliadoEm) < i.entrada) || (i.alta && diaLocal(a.avaliadoEm) > i.alta)),
    );
    if (fora) throw new Error('Há avaliações desta internação fora do novo período. Confira as datas.');
  }

  function novaInternacaoEm(dados: DadosDemo, pacienteId: string, leito: string | null, entrada: string | null): Internacao {
    const outras = dados.internacoes.filter((i) => i.pacienteId === pacienteId);
    if (outras.some((i) => i.desfecho === 'obito')) throw new Error('Este paciente tem óbito registrado. Se foi engano, desfaça o desfecho antes.');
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
      return sessao ? { tipo: 'ativo', profissional: sessao, duasEtapas: true } : { tipo: 'anonimo' };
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
      const todos = filtrarPacientes(resumos(dados), filtro, busca);
      return { itens: todos.slice(deslocamento, deslocamento + limite), total: todos.length };
    },

    async contarPacientes() {
      const dados = ler();
      exigirSessao(dados);
      const alta = dados.pacientes.filter((p) => montarPaciente(dados, p).dataAlta !== null).length;
      return { internados: dados.pacientes.length - alta, alta, reavaliar: resumos(dados).filter((r) => r.atrasadas > 0).length };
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

    async registrarAlta(internacaoId, data, desfecho) {
      const dados = ler();
      exigirSessao(dados);
      const i = acharInternacao(dados, internacaoId);
      if (i.alta) throw new Error('Para mudar a data, desfaça o desfecho e registre de novo.');
      i.alta = validarData(data, 'Data do desfecho');
      i.desfecho = desfecho ? validarDesfecho(desfecho) : null;
      conferirPeriodo(dados, i);
      gravar(dados);
    },

    async informarDesfecho(internacaoId, desfecho) {
      const dados = ler();
      exigirSessao(dados);
      const i = acharInternacao(dados, internacaoId);
      if (!i.alta) throw new Error('Registre o desfecho com a data.');
      if (i.desfecho) throw new Error('Para mudar o tipo, desfaça o desfecho e registre de novo.');
      const depois = ordenarInternacoes(dados.internacoes.filter((x) => x.pacienteId === i.pacienteId)).pop()?.id !== i.id;
      if (desfecho === 'obito' && depois) throw new Error('Este paciente tem internação depois desta. Confira o tipo.');
      i.desfecho = validarDesfecho(desfecho);
      gravar(dados);
    },

    async listarInternacoesDoMes(mes) {
      const dados = ler();
      exigirSessao(dados);
      const prefixo = `${validarMes(mes)}-`;
      return dados.internacoes
        .filter((i) => i.alta?.startsWith(prefixo) || i.entrada?.startsWith(prefixo))
        .map((i) => {
          const p = dados.pacientes.find((x) => x.id === i.pacienteId);
          return { id: i.id, pacienteId: i.pacienteId, prontuario: p?.prontuario ?? '', iniciais: p?.iniciais ?? null, entrada: i.entrada, alta: i.alta, desfecho: i.desfecho ?? null };
        });
    },

    async desfazerAlta(internacaoId) {
      const dados = ler();
      const profissional = exigirSessao(dados);
      const i = acharInternacao(dados, internacaoId);
      if (!i.alta) return;
      if (ordenarInternacoes(dados.internacoes.filter((x) => x.pacienteId === i.pacienteId)).pop()?.id !== i.id) {
        throw new Error('Só o desfecho da última internação pode ser desfeito.');
      }
      i.altasDesfeitas.push({ altaAnterior: i.alta, desfecho: i.desfecho ?? null, desfeitaEm: agora().toISOString(), desfeitaPor: profissional.nome });
      i.alta = null;
      i.desfecho = null;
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
        .map(({ criadoEm: _criadoEm, duracao: _duracao, ...a }) => a);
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
        duracao: r.duracao_segundos,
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

    async listarConferencias() {
      const dados = ler();
      exigirSessao(dados);
      return dados.conferencias;
    },

    async registrarConferencia(nova) {
      const dados = ler();
      const profissional = exigirSessao(dados);
      const c = { ...validarConferencia(nova), conferidoPor: profissional.nome, conferidoEm: agora().toISOString() };
      dados.conferencias = [
        ...dados.conferencias.filter((x) => x.escalaId !== c.escalaId || x.escalaVersao !== c.escalaVersao || x.itemId !== c.itemId),
        c,
      ];
      gravar(dados);
    },

    async listarEdicoes() {
      const dados = ler();
      exigirSessao(dados);
      return dados.edicoes ?? [];
    },

    async editarItem(nova) {
      const dados = ler();
      const profissional = exigirSessao(dados);
      const e = validarEdicao(escalaOriginal(nova.escalaId), nova);
      dados.edicoes = [...(dados.edicoes ?? []), { ...e, ordem: (dados.edicoes?.length ?? 0) + 1, editadoPor: profissional.nome, editadoEm: agora().toISOString() }];
      gravar(dados);
    },

    async listarPacotes() {
      const dados = ler();
      exigirSessao(dados);
      return [...dados.pacotes].sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR'));
    },

    async salvarPacote({ id, nome, escalas }) {
      const dados = ler();
      exigirSessao(dados);
      const limpo = validarPacote(nome, escalas);
      if (dados.pacotes.some((p) => p.id !== id && p.nome.toLowerCase() === limpo.nome.toLowerCase())) {
        throw new Error('Já existe um pacote com esse nome.');
      }
      dados.pacotes = [...dados.pacotes.filter((p) => p.id !== id), { id: id ?? gerarId(), ...limpo }];
      gravar(dados);
    },

    async desativarPacote(id) {
      const dados = ler();
      exigirSessao(dados);
      dados.pacotes = dados.pacotes.filter((p) => p.id !== id);
      gravar(dados);
    },

    async listarIntervalos() {
      const dados = ler();
      exigirSessao(dados);
      return dados.intervalos;
    },

    async definirIntervalo(escalaId, horas) {
      const dados = ler();
      exigirSessao(dados);
      const h = validarIntervalo(horas);
      if (h === null) delete dados.intervalos[escalaId];
      else dados.intervalos[escalaId] = h;
      gravar(dados);
    },

    async listarReavaliacoes(pacienteId) {
      const dados = ler();
      exigirSessao(dados);
      return reavaliacoesDe(dados, pacienteId);
    },

    async listarFaixas() {
      const dados = ler();
      exigirSessao(dados);
      return dados.faixas;
    },

    async definirFaixa(nova) {
      const dados = ler();
      const profissional = exigirSessao(dados);
      const f = { ...validarFaixa(nova), definidaPor: profissional.nome, definidaEm: agora().toISOString() };
      dados.faixas = [...dados.faixas.filter((x) => !mesmaFaixa(x, f)), f];
      gravar(dados);
    },

    async removerFaixa(faixa) {
      const dados = ler();
      exigirSessao(dados);
      dados.faixas = dados.faixas.filter((x) => !mesmaFaixa(x, faixa));
      gravar(dados);
    },

    async temposPorEscala() {
      const dados = ler();
      exigirSessao(dados);
      const porEscala = new Map<string, number[]>();
      for (const a of dados.avaliacoes) {
        if (a.anulacao || typeof a.duracao !== 'number') continue;
        porEscala.set(a.escalaId, [...(porEscala.get(a.escalaId) ?? []), a.duracao]);
      }
      return [...porEscala].map(([escalaId, t]) => ({ escalaId, medidas: t.length, mediana: Math.round(medianaDe(t, 0.5)!), p90: Math.round(medianaDe(t, 0.9)!) }));
    },

    async painelUnidade(escalas) {
      const dados = ler();
      exigirSessao(dados);
      return {
        ...resumirUnidade(dados.internacoes, dados.avaliacoes, escalas, agora()),
        comAtraso: resumos(dados).filter((r) => r.atrasadas > 0).length,
      };
    },

    async exportarPesquisa(pedido) {
      const dados = ler();
      exigirSessao(dados);
      const { protocolo, finalidade } = validarExportacao(pedido);
      const linhas = dados.avaliacoes
        .filter((a) => !a.anulacao)
        .map((a) => {
          dados.codigos[a.pacienteId] ??= `P${gerarId().replaceAll('-', '').slice(0, 10).toUpperCase()}`;
          const doPaciente = ordenarInternacoes(dados.internacoes.filter((i) => i.pacienteId === a.pacienteId));
          const ordem = doPaciente.findIndex((i) => i.id === a.internacaoId);
          return {
            codigo: dados.codigos[a.pacienteId]!,
            internacao: ordem + 1,
            dia: diaDeInternacao(doPaciente[ordem]?.entrada ?? null, new Date(`${diaLocal(a.avaliadoEm)}T12:00`)),
            escala: a.escalaId,
            versao: a.escalaVersao,
            pontuacao: a.pontuacaoTotal,
            maxima: a.pontuacaoMaxima,
            respostas: a.respostas,
          };
        });
      dados.exportacoes.unshift({ id: gerarId(), protocolo, finalidade, linhas: linhas.length, feitaEm: agora().toISOString() });
      gravar(dados);
      return linhas;
    },

    async listarExportacoes() {
      const dados = ler();
      exigirSessao(dados);
      return dados.exportacoes;
    },

    async listarEquipe() {
      const dados = ler();
      const eu = exigirSessao(dados);
      return [{ ...eu, ativo: true, criouSenha: true, ultimoAcesso: agora().toISOString() }, ...(dados.equipe ?? [])].sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR'));
    },

    async convidar(pessoas) {
      const dados = ler();
      exigirSessao(dados);
      const equipe = (dados.equipe ??= []);
      const resultado = pessoas.map(({ nome, email }) => {
        if (equipe.some((m) => m.email === email)) return { email, erro: 'Já tem cadastro. Veja na lista da equipe.' };
        equipe.push({ id: gerarId(), nome: nome || email.split('@')[0]!, email, papel: 'fisioterapeuta', ativo: true, criouSenha: false, ultimoAcesso: null });
        return { email, link: { codigo: 'demonstracao', tipo: 'invite' as const } };
      });
      gravar(dados);
      return resultado;
    },

    async novoLink() {
      exigirSessao(ler());
      return { codigo: 'demonstracao', tipo: 'recovery' };
    },

    async salvarMembro({ id, nome, papel, ativo }) {
      const dados = ler();
      exigirSessao(dados);
      if (nome.trim().length < 2) throw new Error('O nome precisa ter de 2 a 120 letras.');
      const m = dados.equipe?.find((x) => x.id === id);
      if (!m) throw new Error('Na demonstração, o seu próprio cadastro não muda.');
      Object.assign(m, { nome: nome.trim(), papel, ativo });
      gravar(dados);
    },

    async registrarExportacaoPaciente({ internacaoId, finalidade }) {
      const dados = ler();
      exigirSessao(dados);
      acharInternacao(dados, internacaoId);
      validarFinalidade(finalidade);
    },

    async listarPlantao() {
      const dados = ler();
      exigirSessao(dados);
      const abertas = dados.internacoes.filter((i) => !i.alta);
      return ordenarPorLeito(
        abertas.map((i) => {
          const p = dados.pacientes.find((x) => x.id === i.pacienteId)!;
          const escalas: Record<string, EscalaNoPlantao> = {};
          for (const a of dados.avaliacoes) {
            if (a.internacaoId !== i.id || a.anulacao) continue;
            const e = escalas[a.escalaId];
            const maximo = Math.max(e?.maximo ?? a.pontuacaoTotal, a.pontuacaoTotal);
            escalas[a.escalaId] = !e || a.avaliadoEm > e.em ? { valor: a.pontuacaoTotal, faixa: a.faixaTexto, em: a.avaliadoEm, maximo } : { ...e, maximo };
          }
          const ficha = fichaAtual(dados.fichas.filter((f) => f.internacaoId === i.id));
          return { pacienteId: p.id, internacaoId: i.id, prontuario: p.prontuario, iniciais: p.iniciais, leito: i.leito, entrada: i.entrada, ficha, escalas };
        }),
      );
    },

    async listarFichas(internacaoId) {
      const dados = ler();
      exigirSessao(dados);
      return dados.fichas.filter((f) => f.internacaoId === internacaoId);
    },

    async listarFichasNoTempo(internacaoId) {
      const dados = ler();
      exigirSessao(dados);
      return dados.fichas.filter((f) => f.internacaoId === internacaoId).map((f) => ({ dia: f.dia, turno: f.turno, valores: f.dados.valores, exames: f.dados.exames }));
    },

    async salvarFicha(f) {
      if (semRede()) throw new ErroSemConexao();
      const dados = ler();
      const profissional = exigirSessao(dados);
      if (dados.fichas.some((x) => x.id === f.id)) return;
      const ultima = dados.fichas.find((x) => x.internacaoId === f.internacaoId);
      if ((ultima?.id ?? null) !== f.anteriorId) throw new ErroFichaMudou();
      const i = acharInternacao(dados, f.internacaoId);
      if ((i.entrada && f.dia < i.entrada) || (i.alta && f.dia > i.alta)) throw new Error('O dia do plantão está fora da internação do paciente.');
      if (f.dia > diaLocal(agora())) throw new Error('O dia do plantão não pode estar no futuro.');
      dados.fichas.unshift({
        id: f.id,
        internacaoId: f.internacaoId,
        anteriorId: f.anteriorId,
        dia: f.dia,
        turno: f.turno,
        dados: f.dados,
        autor: profissional.nome,
        criadoEm: agora().toISOString(),
      });
      gravar(dados);
    },

    apagarTudo() {
      armazenamento.removeItem(CHAVE_DEMO);
      avisar();
    },

    importarExemplo({ pacientes, internacoes, avaliacoes, fichas = [] }) {
      const dados = ler();
      const existentes = new Set(dados.pacientes.map((p) => p.prontuario));
      const novos = pacientes.filter((p) => !existentes.has(p.prontuario));
      const ids = new Set(novos.map((p) => p.id));
      dados.pacientes.push(...novos.map(({ id, prontuario, iniciais, criadoEm }) => ({ id, prontuario, iniciais, criadoEm })));
      dados.internacoes.push(...internacoes.filter((i) => ids.has(i.pacienteId)));
      dados.avaliacoes.push(...avaliacoes.filter((a) => ids.has(a.pacienteId)).map((a) => ({ ...a, criadoEm: a.avaliadoEm })));
      const abertas = new Set(internacoes.filter((i) => ids.has(i.pacienteId)).map((i) => i.id));
      dados.fichas.push(...fichas.filter((f) => abertas.has(f.internacaoId)));
      gravar(dados);
      avisar();
    },
  };
}

export type BackendDemo = ReturnType<typeof criarBackendDemo>;

