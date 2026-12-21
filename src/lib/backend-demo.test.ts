import { describe, expect, it } from 'vitest';
import { calcularPontuacao } from '../escalas/pontuacao';
import { buscarEscala } from '../escalas/registro';
import { montarRegistro } from './avaliacoes';
import { avaliacaoDaLinha, pacienteDaLinha } from './backend-supabase';
import { CHAVE_DEMO, criarBackendDemo, type ArmazenamentoSimples } from './backend-demo';
import { gerarDadosExemplo, respostasDeNivel } from './dados-exemplo';
import { validarMudancas, validarNovoPaciente } from './validacao';

function memoria(): ArmazenamentoSimples & { dados: Map<string, string> } {
  const dados = new Map<string, string>();
  return {
    dados,
    getItem: (k) => dados.get(k) ?? null,
    setItem: (k, v) => void dados.set(k, v),
    removeItem: (k) => void dados.delete(k),
  };
}

function novoBackend() {
  let n = 0;
  const armazenamento = memoria();
  const backend = criarBackendDemo({ armazenamento, gerarId: () => `id-${++n}`, agora: () => new Date('2026-12-21T12:00:00Z') });
  return { backend, armazenamento };
}

describe('modo de demonstração', () => {
  it('exige entrar antes de ler dados', async () => {
    const { backend } = novoBackend();
    expect(await backend.estadoAtual()).toEqual({ tipo: 'anonimo' });
    await expect(backend.listarPacientes()).rejects.toThrow(/Entre/);
  });

  it('entra, cadastra paciente, salva avaliação e lê de volta', async () => {
    const { backend } = novoBackend();
    let avisos = 0;
    backend.observar(() => avisos++);
    await backend.entrar('', '');
    expect(avisos).toBe(1);
    expect((await backend.estadoAtual()).tipo).toBe('ativo');

    const p = await backend.criarPaciente({ prontuario: ' 555 ', iniciais: 'j. s.', leito: 'UTI 1', dataInternacao: '2026-12-15' });
    expect(p).toMatchObject({ prontuario: '555', iniciais: 'JS', leito: 'UTI 1', dataAlta: null });
    await expect(backend.criarPaciente({ prontuario: '555' })).rejects.toThrow(/Já existe/);

    const perme = buscarEscala('perme')!;
    const registro = montarRegistro({
      escala: perme,
      respostas: respostasDeNivel(perme, 0.5),
      pacienteId: p.id,
      avaliadoEm: new Date('2026-12-20T10:00:00Z'),
      agora: new Date('2026-12-21T12:00:00Z'),
    });
    await backend.salvarAvaliacao(registro);
    const lidas = await backend.listarAvaliacoes({ pacienteId: p.id });
    expect(lidas).toHaveLength(1);
    expect(lidas[0]).toMatchObject({ escalaId: 'perme', avaliadorNome: 'Profissional de demonstração', avaliadoEm: '2026-12-20T10:00:00.000Z' });
    expect(lidas[0]).not.toHaveProperty('criadoEm');
  });

  it('registra alta e recusa alta antes da internação', async () => {
    const { backend } = novoBackend();
    await backend.entrar('', '');
    const p = await backend.criarPaciente({ prontuario: '1', dataInternacao: '2026-12-10' });
    expect((await backend.atualizarPaciente(p.id, { dataAlta: '2026-12-18' })).dataAlta).toBe('2026-12-18');
    await expect(backend.atualizarPaciente(p.id, { dataAlta: '2026-12-01' })).rejects.toThrow(/anterior/);
    expect((await backend.atualizarPaciente(p.id, { dataAlta: null })).dataAlta).toBeNull();
  });

  it('não salva avaliação de paciente inexistente', async () => {
    const { backend } = novoBackend();
    await backend.entrar('', '');
    const rass = buscarEscala('rass')!;
    await expect(backend.salvarAvaliacao(montarRegistro({ escala: rass, respostas: { nivel: 0 }, pacienteId: 'nao-existe' }))).rejects.toThrow(
      /não encontrado/,
    );
  });

  it('importa exemplo sem duplicar e apaga tudo', async () => {
    const { backend, armazenamento } = novoBackend();
    await backend.entrar('', '');
    const { pacientes, avaliacoes } = gerarDadosExemplo(new Date(2026, 11, 21, 15));
    backend.importarExemplo(pacientes, avaliacoes);
    backend.importarExemplo(pacientes, avaliacoes);
    expect(await backend.listarPacientes()).toHaveLength(3);
    expect(await backend.listarAvaliacoes()).toHaveLength(avaliacoes.length);
    backend.apagarTudo();
    expect(armazenamento.dados.has(CHAVE_DEMO)).toBe(false);
  });

  it('ignora armazenamento corrompido', async () => {
    const { backend, armazenamento } = novoBackend();
    armazenamento.setItem(CHAVE_DEMO, '{quebrado');
    expect(await backend.estadoAtual()).toEqual({ tipo: 'anonimo' });
  });
});

describe('dados de exemplo', () => {
  it('cada avaliação é válida e completa na sua escala, e nenhuma fica no futuro', () => {
    const hoje = new Date(2026, 11, 21, 15);
    const { pacientes, avaliacoes } = gerarDadosExemplo(hoje);
    expect(pacientes.map((p) => p.prontuario)).toEqual(['DEMO-0001', 'DEMO-0002', 'DEMO-0003']);
    for (const a of avaliacoes) {
      const escala = buscarEscala(a.escalaId)!;
      const r = calcularPontuacao(escala, a.respostas);
      expect(r.completa, a.id).toBe(true);
      expect(r.total, a.id).toBe(a.pontuacaoTotal);
      expect(new Date(a.avaliadoEm).getTime()).toBeLessThanOrEqual(hoje.getTime());
    }
  });

  it('o paciente de exemplo melhora no Perme ao longo dos dias', () => {
    const { avaliacoes } = gerarDadosExemplo(new Date(2026, 11, 21, 15));
    const perme = avaliacoes.filter((a) => a.pacienteId === 'exemplo-p1' && a.escalaId === 'perme').map((a) => a.pontuacaoTotal);
    expect(perme.length).toBe(6);
    expect([...perme].sort((a, b) => a - b)).toEqual(perme);
  });
});

describe('validação do cadastro', () => {
  it('exige prontuário e recusa nome no campo de iniciais', () => {
    expect(() => validarNovoPaciente({ prontuario: '  ' })).toThrow(/prontuário/);
    expect(() => validarNovoPaciente({ prontuario: '1', iniciais: 'Maria' })).toThrow(/Iniciais/);
    expect(validarNovoPaciente({ prontuario: '1', iniciais: 'é' }).iniciais).toBe('É');
    expect(() => validarNovoPaciente({ prontuario: '1', dataInternacao: '2026-02-30' })).toThrow(/data inválida/);
  });

  it('só devolve os campos alterados', () => {
    const atual = { id: 'x', prontuario: '1', iniciais: null, leito: 'A', dataInternacao: '2026-12-01', dataAlta: null, criadoEm: '' };
    expect(validarMudancas(atual, { leito: '  ' })).toEqual({ leito: null });
  });
});

describe('montagem do registro', () => {
  const rass = buscarEscala('rass')!;
  const agora = new Date('2026-12-21T12:00:00Z');

  it('guarda a faixa e a data da avaliação', () => {
    const r = montarRegistro({ escala: rass, respostas: { nivel: 0 }, pacienteId: 'p', avaliadoEm: new Date('2026-12-21T08:00:00Z'), agora });
    expect(r).toMatchObject({ paciente_id: 'p', faixa_texto: 'Alerta e calmo.', avaliado_em: '2026-12-21T08:00:00.000Z' });
  });

  it('recusa data no futuro e data inválida', () => {
    expect(() => montarRegistro({ escala: rass, respostas: { nivel: 0 }, pacienteId: 'p', avaliadoEm: new Date('2026-12-22T12:00:00Z'), agora })).toThrow(/futuro/);
    expect(() => montarRegistro({ escala: rass, respostas: { nivel: 0 }, pacienteId: 'p', avaliadoEm: new Date('x'), agora })).toThrow(/inválida/);
  });
});

describe('leitura das linhas do Supabase', () => {
  it('converte nomes de colunas e número que chega como texto', () => {
    expect(
      avaliacaoDaLinha({
        id: 'a',
        escala_id: 'perme',
        escala_versao: '1',
        paciente_id: 'p',
        respostas: {},
        pontuacao_total: '12.5',
        pontuacao_maxima: 32,
        faixa_texto: null,
        observacoes: null,
        avaliado_em: '2026-12-20T10:00:00Z',
        profissionais: [{ nome: 'Ana' }],
      }),
    ).toMatchObject({ escalaId: 'perme', pontuacaoTotal: 12.5, avaliadorNome: 'Ana' });
    expect(
      pacienteDaLinha({ id: 'p', prontuario: '1', iniciais: null, leito: null, data_internacao: '2026-12-01', data_alta: null, criado_em: 'x' }),
    ).toMatchObject({ dataInternacao: '2026-12-01', dataAlta: null });
  });
});
