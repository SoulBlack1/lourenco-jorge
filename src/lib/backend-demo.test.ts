import { describe, expect, it } from 'vitest';
import { calcularPontuacao } from '../escalas/pontuacao';
import { ErroJaGravada } from './erros';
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

  it('registra alta, recusa alta antes da internação e guarda a alta desfeita', async () => {
    const { backend } = novoBackend();
    await backend.entrar('', '');
    const p = await backend.criarPaciente({ prontuario: '1', dataInternacao: '2026-12-10' });
    await expect(backend.registrarAlta(p.internacaoId!, '2026-12-01')).rejects.toThrow(/anterior/);
    await backend.registrarAlta(p.internacaoId!, '2026-12-18');
    expect((await backend.buscarPaciente(p.id))!.dataAlta).toBe('2026-12-18');
    await backend.desfazerAlta(p.internacaoId!);
    const [i] = await backend.listarInternacoes(p.id);
    expect(i).toMatchObject({ alta: null, altasDesfeitas: [{ altaAnterior: '2026-12-18', desfeitaPor: 'Profissional de demonstração' }] });
  });

  it('separa duas internações e liga cada avaliação ao seu período', async () => {
    const { backend } = novoBackend();
    await backend.entrar('', '');
    const p = await backend.criarPaciente({ prontuario: '1', dataInternacao: '2026-12-01' });
    await expect(backend.novaInternacao(p.id, { entrada: '2026-12-12' })).rejects.toThrow(/aberta/);
    await backend.registrarAlta(p.internacaoId!, '2026-12-10');
    await expect(backend.novaInternacao(p.id, { entrada: '2026-12-05' })).rejects.toThrow(/sobrepõem/);
    await backend.novaInternacao(p.id, { entrada: '2026-12-15', leito: 'UTI 2' });
    await expect(backend.desfazerAlta(p.internacaoId!)).rejects.toThrow(/última/);

    const rass = buscarEscala('rass')!;
    const salvar = (dia: string) =>
      backend.salvarAvaliacao(montarRegistro({ escala: rass, respostas: { nivel: 0 }, pacienteId: p.id, avaliadoEm: new Date(`${dia}T15:00:00Z`), agora: new Date('2026-12-21T12:00:00Z') }));
    await salvar('2026-12-08');
    await salvar('2026-12-16');
    await expect(salvar('2026-12-12')).rejects.toThrow(/fora do período/);
    const [primeira, segunda] = await backend.listarInternacoes(p.id);
    expect((await backend.listarAvaliacoes({ pacienteId: p.id })).map((a) => a.internacaoId)).toEqual([primeira!.id, segunda!.id]);
    expect((await backend.buscarPaciente(p.id))!).toMatchObject({ leito: 'UTI 2', dataInternacao: '2026-12-15', dataAlta: null });
  });

  it('anulada sai do resumo, fica no histórico e não se anula de novo', async () => {
    const { backend } = novoBackend();
    await backend.entrar('', '');
    const p = await backend.criarPaciente({ prontuario: '1', dataInternacao: '2026-12-01' });
    const registro = montarRegistro({ escala: buscarEscala('rass')!, respostas: { nivel: 0 }, pacienteId: p.id, avaliadoEm: new Date('2026-12-20T12:00:00Z') });
    await backend.salvarAvaliacao(registro);
    await expect(backend.anularAvaliacao(registro.id, '  ')).rejects.toThrow(/motivo/);
    await backend.anularAvaliacao(registro.id, 'paciente errado');
    expect((await backend.listarPacientes()).itens[0]).toMatchObject({ avaliacoes: 0, escalas: 0, ultima: null });
    expect((await backend.listarAvaliacoes({ pacienteId: p.id }))[0]!.anulacao).toMatchObject({ motivo: 'paciente errado' });
    await expect(backend.anularAvaliacao(registro.id, 'outra vez')).rejects.toThrow(/já foi anulada/);
  });

  it('reenviar a mesma avaliação não duplica; com respostas diferentes, avisa', async () => {
    const { backend } = novoBackend();
    await backend.entrar('', '');
    const p = await backend.criarPaciente({ prontuario: '1', dataInternacao: '2026-12-01' });
    const registro = montarRegistro({ escala: buscarEscala('rass')!, respostas: { nivel: 0 }, pacienteId: p.id, avaliadoEm: new Date('2026-12-20T12:00:00Z') });
    await backend.salvarAvaliacao(registro);
    await expect(backend.salvarAvaliacao(registro)).resolves.toEqual({ id: registro.id });
    await expect(backend.salvarAvaliacao({ ...registro, respostas: { nivel: 1 } })).rejects.toBeInstanceOf(ErroJaGravada);
    expect(await backend.listarAvaliacoes({ pacienteId: p.id })).toHaveLength(1);
  });

  it('pagina a lista e conta certo com mais de 1.000 avaliações', async () => {
    const { backend } = novoBackend();
    await backend.entrar('', '');
    const base = gerarDadosExemplo(new Date(2026, 11, 21, 15));
    const pacientes = Array.from({ length: 120 }, (_, i) => ({ ...base.pacientes[0]!, id: `p${i}`, prontuario: `V-${i}` }));
    const avaliacoes = pacientes.flatMap((p, i) =>
      Array.from({ length: 10 }, (_, k) => ({ ...base.avaliacoes[0]!, id: `${p.id}-${k}`, pacienteId: p.id, avaliadoEm: new Date(Date.UTC(2026, 10, 1 + k, 0, i)).toISOString() })),
    );
    backend.importarExemplo({ pacientes, internacoes: [], avaliacoes });
    const paginas = [0, 50, 100].map((deslocamento) => backend.listarPacientes({ deslocamento }));
    const itens = (await Promise.all(paginas)).flatMap((x) => x.itens);
    expect(new Set(itens.map((r) => r.paciente.id)).size).toBe(120);
    for (const r of itens) {
      const i = Number(r.paciente.id.slice(1));
      expect(r).toMatchObject({ avaliacoes: 10, escalas: 1, ultima: new Date(Date.UTC(2026, 10, 10, 0, i)).toISOString() });
    }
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
    const exemplo = gerarDadosExemplo(new Date(2026, 11, 21, 15));
    backend.importarExemplo(exemplo);
    backend.importarExemplo(exemplo);
    const { itens } = await backend.listarPacientes();
    expect(itens).toHaveLength(3);
    expect(itens.reduce((n, r) => n + r.avaliacoes, 0)).toBe(exemplo.avaliacoes.length);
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
    const atual = { id: 'x', prontuario: '1', iniciais: null, internacaoId: 'i', leito: 'A', dataInternacao: '2026-12-01', dataAlta: null, criadoEm: '' };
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
        internacao_id: 'i',
        avaliador_id: 'u',
        anulacoes: { motivo: 'engano', criado_em: '2026-12-21T10:00:00Z', profissionais: { nome: 'Eva' } },
        respostas: {},
        pontuacao_total: '12.5',
        pontuacao_maxima: 32,
        faixa_texto: null,
        observacoes: null,
        avaliado_em: '2026-12-20T10:00:00Z',
        profissionais: [{ nome: 'Ana' }],
      }),
    ).toMatchObject({ escalaId: 'perme', pontuacaoTotal: 12.5, avaliadorNome: 'Ana', anulacao: { motivo: 'engano', autorNome: 'Eva' } });
    expect(
      pacienteDaLinha({ id: 'p', prontuario: '1', iniciais: null, internacao_id: 'i', leito: null, data_internacao: '2026-12-01', data_alta: null, criado_em: 'x' }),
    ).toMatchObject({ dataInternacao: '2026-12-01', dataAlta: null });
  });
});
