import { AuthSessionMissingError, type SupabaseClient } from '@supabase/supabase-js';
import { describe, expect, it } from 'vitest';
import { resumoPorEscala } from '../escalas/evolucao';
import { buscarEscala } from '../escalas/registro';
import { preencherSbar, textoSbar } from '../formularios/sbar';
import { csvPesquisa } from '../paginas/coordenacao/AbaPesquisa';
import { textoPrazo } from '../componentes/PrazoReavaliacao';
import { duracaoEmSegundos, montarRegistro } from './avaliacoes';
import { criarBackendDemo } from './backend-demo';
import { criarBackendSupabase } from './backend-supabase';
import { montarConferencias } from './conferencias';
import { montarCsv } from './csv';
import { gerarDadosExemplo } from './dados-exemplo';
import type { Conferencia } from './tipos-dados';
import { medianaDe, segundaDe } from './unidade';

const AGORA = new Date('2026-12-21T18:00:00Z');

async function demo() {
  const m = new Map<string, string>();
  let n = 0;
  const backend = criarBackendDemo({
    armazenamento: { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => void m.set(k, v), removeItem: (k) => void m.delete(k) },
    gerarId: () => `id-${++n}`,
    agora: () => AGORA,
  });
  await backend.entrar('', '');
  return backend;
}

describe('conferência dos textos', () => {
  const nihss = buscarEscala('nihss')!;
  const base: Conferencia = { escalaId: 'nihss', escalaVersao: nihss.versao, itemId: nihss.dominios[0]!.itens[0]!.id, situacao: 'confere', fonte: 'ficha', observacao: null, conferidoPor: 'Eva', conferidoEm: AGORA.toISOString() };
  const total = montarConferencias([]).pendentes(nihss).length;

  it('conferido sai da pendência; divergente e versão antiga continuam', () => {
    expect(total).toBe(15);
    expect(montarConferencias([base]).pendentes(nihss)).toHaveLength(14);
    expect(montarConferencias([{ ...base, situacao: 'diverge' }]).pendentes(nihss)).toHaveLength(15);
    expect(montarConferencias([{ ...base, escalaVersao: '0.9' }]).pendentes(nihss)).toHaveLength(15);
  });

  it('exige fonte e, na divergência, explicação', async () => {
    const b = await demo();
    await expect(b.registrarConferencia({ ...base, fonte: ' ' })).rejects.toThrow(/fonte/);
    await expect(b.registrarConferencia({ ...base, fonte: 'ficha oficial', situacao: 'diverge' })).rejects.toThrow(/diferente/);
    await b.registrarConferencia({ ...base, fonte: 'ficha oficial', situacao: 'diverge', observacao: 'falta uma opção' });
    await b.registrarConferencia({ ...base, fonte: 'ficha oficial' });
    expect(await b.listarConferencias()).toMatchObject([{ situacao: 'confere' }]);
  });
});

describe('reavaliação, pacotes e tempo', () => {
  it('atrasa só depois do intervalo definido, e reavaliar tira do atraso', async () => {
    const b = await demo();
    const p = await b.criarPaciente({ prontuario: '1', dataInternacao: '2026-12-10' });
    const rass = buscarEscala('rass')!;
    const salvar = (quando: string, duracaoSegundos: number) =>
      b.salvarAvaliacao(montarRegistro({ escala: rass, respostas: { nivel: 0 }, pacienteId: p.id, avaliadoEm: new Date(quando), agora: AGORA, duracaoSegundos }));
    await salvar('2026-12-20T10:00:00Z', 30);
    expect((await b.contarPacientes()).reavaliar).toBe(0);
    await b.definirIntervalo('rass', 24);
    expect((await b.listarPacientes({ filtro: 'reavaliar' })).itens[0]).toMatchObject({ atrasadas: 1 });
    await salvar('2026-12-21T17:00:00Z', 50);
    expect((await b.listarPacientes({ filtro: 'reavaliar' })).total).toBe(0);
    expect(await b.temposPorEscala()).toEqual([{ escalaId: 'rass', medidas: 2, mediana: 40, p90: 48 }]);
    await expect(b.definirIntervalo('rass', 1.5)).rejects.toThrow(/inteiro/);
  });

  it('pacote exige nome e escala, e não repete nome', async () => {
    const b = await demo();
    await expect(b.salvarPacote({ nome: 'Admissão', escalas: [] })).rejects.toThrow(/escala/);
    await b.salvarPacote({ nome: 'Admissão', escalas: ['rass', 'perme'] });
    await expect(b.salvarPacote({ nome: 'admissão', escalas: ['ims'] })).rejects.toThrow(/Já existe/);
    const [k] = await b.listarPacotes();
    await b.salvarPacote({ ...k!, escalas: ['perme'] });
    expect(await b.listarPacotes()).toMatchObject([{ escalas: ['perme'] }]);
  });

  it('não mede tempo de formulário esquecido aberto', () => {
    expect(duracaoEmSegundos(0, 90_400)).toBe(90);
    expect(duracaoEmSegundos(null, 90_000)).toBeNull();
    expect(duracaoEmSegundos(0, 5 * 36e5)).toBeNull();
  });

  it('descreve o prazo', () => {
    expect(textoPrazo('2026-12-21T10:00:00Z', AGORA)).toBe('atrasada há 8 h');
    expect(textoPrazo('2026-12-24T18:00:00Z', AGORA)).toBe('vence em 3 dias');
  });
});

describe('painel da unidade', () => {
  it('mediana como a do Postgres e semana começando na segunda', () => {
    expect(medianaDe([10, 0])).toBe(5);
    expect(medianaDe([])).toBeNull();
    expect(segundaDe('2026-12-21')).toBe('2026-12-21');
    expect(segundaDe('2026-12-20')).toBe('2026-12-14');
  });

  it('conta internados, avaliados hoje e mobilidade na alta', async () => {
    const b = await demo();
    b.importarExemplo(gerarDadosExemplo(AGORA));
    const painel = await b.painelUnidade(['ims', 'perme']);
    expect(painel).toMatchObject({ internados: 2, avaliadosHoje: 1, altas: 1, comAtraso: 0 });
    const perme = painel.naAlta.find((a) => a.escala === 'perme')!;
    expect(perme.n).toBe(1);
    expect(perme.medianaUltima!).toBeGreaterThan(perme.medianaPrimeira!);
    expect(painel.naAlta.find((a) => a.escala === 'ims')).toMatchObject({ n: 0, medianaUltima: null });
  });
});

describe('passagem de plantão', () => {
  it('leva leito, dia, últimos resultados com sentido e o que está atrasado', async () => {
    const { pacientes, avaliacoes } = gerarDadosExemplo(AGORA);
    const p = pacientes[0]!;
    const resumos = resumoPorEscala(avaliacoes.filter((a) => a.pacienteId === p.id), buscarEscala);
    const v = preencherSbar(p, resumos, [{ escalaId: 'perme', ultima: '', horas: 1, venceEm: '2026-12-20T00:00:00Z' }], AGORA);
    const texto = textoSbar(v);
    expect(texto).toContain('Prontuário DEMO-0001, leito UTI 03, D13 de internação.');
    expect(texto).toMatch(/Perme: \d+ \(escala de 0 a 32\), em 20\/12; \+\d+ desde a anterior \(melhora\)/);
    expect(texto).not.toMatch(/RASS:.*\((melhora|piora)\)/);
    expect(texto).toContain('Reavaliar: Perme (prazo vencido).');
  });
});

describe('exportação', () => {
  it('sai sem identificação, com código fixo e dia da internação', async () => {
    const b = await demo();
    b.importarExemplo(gerarDadosExemplo(AGORA));
    await expect(b.exportarPesquisa({ protocolo: '', finalidade: 'estudo de mobilidade' })).rejects.toThrow(/protocolo/);
    const pedido = { protocolo: 'CAAE 1234', finalidade: 'estudo de mobilidade' };
    const linhas = await b.exportarPesquisa(pedido);
    const csv = csvPesquisa(linhas);
    for (const proibido of ['DEMO-', 'exemplo-p', 'UTI', 'Profissional', '2026']) expect(csv).not.toContain(proibido);
    expect(new Set(linhas.map((l) => l.codigo)).size).toBe(3);
    expect(await b.exportarPesquisa(pedido)).toEqual(linhas);
    expect(await b.listarExportacoes()).toHaveLength(2);
  });

  it('CSV protege contra fórmula sem estragar número negativo', () => {
    expect(montarCsv(['a', 'b'], [['=1+1', -2.5], ['x;"y"', null]])).toBe('\uFEFFa;b\r\n\'=1+1;-2,5\r\n"x;""y""";\r\n');
  });
});

describe('segundo fator', () => {
  const tokens: unknown[] = [];
  function backendCom(nivel: { currentLevel: string; nextLevel: string } | null, erro: unknown = null) {
    const perfil = { id: 'u', nome: 'Eva', email: 'e', papel: 'coordenador', ativo: true };
    const consulta = { select: () => consulta, eq: () => consulta, maybeSingle: async () => ({ data: perfil, error: null }) };
    return criarBackendSupabase({
      auth: { getSession: async () => ({ data: { session: { access_token: 't', user: { id: 'u', email: 'e@x' } } }, error: null }), mfa: { getAuthenticatorAssuranceLevel: async (t?: string) => (tokens.push(t), { data: nivel, error: erro }) } },
      from: () => consulta,
    } as unknown as SupabaseClient);
  }
  it('com autenticador cadastrado, a senha sozinha não basta', async () => {
    expect(await backendCom({ currentLevel: 'aal1', nextLevel: 'aal2' }).estadoAtual()).toEqual({ tipo: 'segundo-fator', email: 'e@x' });
    expect(await backendCom({ currentLevel: 'aal2', nextLevel: 'aal2' }).estadoAtual()).toMatchObject({ tipo: 'ativo', duasEtapas: true });
    expect(await backendCom({ currentLevel: 'aal1', nextLevel: 'aal1' }).estadoAtual()).toMatchObject({ tipo: 'ativo', duasEtapas: false });
    // Sem o token, a resposta sairia da cópia guardada no aparelho, que pode estar velha.
    expect(tokens).toEqual(['t', 't', 't']);
  });
  it('sessão encerrada no servidor pede para entrar de novo', async () => {
    expect(await backendCom(null, new AuthSessionMissingError()).estadoAtual()).toEqual({ tipo: 'anonimo' });
  });
});
