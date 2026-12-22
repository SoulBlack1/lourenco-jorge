import { createClient } from '@supabase/supabase-js';
import { beforeAll, describe, expect, it } from 'vitest';
import { buscarEscala } from '../escalas/registro';
import { montarRegistro } from './avaliacoes';
import { criarBackendSupabase } from './backend-supabase';
import { ErroFichaMudou, ErroJaGravada, ErroSemConexao } from './erros';
import { criarFila, novaChave, type RegistroCifrado } from './fila-fichas';

/*
 * O código real do app contra um PostgREST + Postgres locais, com as migrations aplicadas.
 * Só roda por `supabase/testes/integracao.sh`, que prepara tudo e define as variáveis.
 */
const env = (globalThis as { process?: { env: Record<string, string | undefined> } }).process?.env ?? {};
const api = env.LJ_API_TESTE;

let perderResposta = false;
function backendDe(token: string) {
  return criarBackendSupabase(
    createClient('http://local.test', 'chave', {
      accessToken: async () => token,
      global: {
        fetch: async (entrada, opcoes) => {
          const url = String(entrada).replace('http://local.test/rest/v1', api!);
          const resposta = await fetch(url, opcoes);
          // Simula o Wi-Fi caindo depois de o servidor gravar.
          if (perderResposta) throw new TypeError('Failed to fetch');
          return resposta;
        },
      },
    }),
  );
}

describe.skipIf(!api)('app contra o banco', () => {
  const caio = backendDe(env.LJ_TOKEN_CAIO ?? '');
  const dora = backendDe(env.LJ_TOKEN_DORA ?? '');
  const eva = backendDe(env.LJ_TOKEN_EVA ?? '');
  const rass = buscarEscala('rass')!;
  const dia = (n: number) => new Date(Date.now() - n * 864e5);
  const iso = (n: number) => new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Sao_Paulo' }).format(dia(n));
  let pid = '';

  beforeAll(async () => {
    pid = (await caio.criarPaciente({ prontuario: `INT-${Date.now()}`, iniciais: 'ab', leito: 'Isolação 100%', dataInternacao: iso(30) })).id;
  });
  const registro = (n: number, nivel = 0) => montarRegistro({ escala: rass, respostas: { nivel }, pacienteId: pid, avaliadoEm: dia(n) });

  it('busca sem acento e trata % como letra', async () => {
    expect((await caio.listarPacientes({ busca: 'isolacao 100%' })).total).toBe(1);
    expect((await caio.listarPacientes({ busca: 'isolacao_100' })).total).toBe(0);
  });

  it('resposta perdida depois de gravar: tentar de novo confirma sem duplicar', async () => {
    const r = registro(25);
    perderResposta = true;
    await expect(caio.salvarAvaliacao(r)).rejects.toBeInstanceOf(ErroSemConexao);
    perderResposta = false;
    await expect(caio.salvarAvaliacao(r)).resolves.toEqual({ id: r.id });
    await expect(caio.salvarAvaliacao({ ...r, respostas: { nivel: 1 } })).rejects.toBeInstanceOf(ErroJaGravada);
    expect(await caio.listarAvaliacoes({ pacienteId: pid })).toHaveLength(1);
  });

  it('alta, alta desfeita, reinternação e avaliação no período certo', async () => {
    const p = (await caio.buscarPaciente(pid))!;
    await caio.registrarAlta(p.internacaoId!, iso(20));
    await caio.desfazerAlta(p.internacaoId!);
    await caio.registrarAlta(p.internacaoId!, iso(20));
    await expect(caio.salvarAvaliacao(registro(15))).rejects.toThrow(/fora do período/);
    await expect(caio.novaInternacao(pid, { entrada: iso(25) })).rejects.toThrow(/sobrepõem/);
    await caio.novaInternacao(pid, { entrada: iso(10), leito: 'UTI 5' });
    await caio.salvarAvaliacao(registro(5, -1));
    const internacoes = await caio.listarInternacoes(pid);
    expect(internacoes.map((i) => i.altasDesfeitas.map((d) => [d.altaAnterior, d.desfeitaPor]))).toEqual([[[iso(20), 'caio']], []]);
    expect((await caio.listarAvaliacoes({ pacienteId: pid })).map((a) => a.internacaoId)).toEqual(internacoes.map((i) => i.id));
    const mudado = await caio.atualizarPaciente(pid, { leito: 'UTI 6', iniciais: 'xy' });
    expect(mudado).toMatchObject({ leito: 'UTI 6', iniciais: 'XY', dataInternacao: iso(10), dataAlta: null });
  });

  it('anulação: colega não, autor e coordenação sim, com nomes no histórico', async () => {
    const [a, b] = await dora.listarAvaliacoes({ pacienteId: pid });
    expect(a!.avaliadorNome).toBe('caio');
    await expect(dora.anularAvaliacao(a!.id, 'não é minha')).rejects.toThrow(/coordenação/);
    await caio.anularAvaliacao(a!.id, 'paciente errado');
    await eva.anularAvaliacao(b!.id, 'resposta trocada');
    await expect(caio.anularAvaliacao(a!.id, 'de novo sim')).rejects.toThrow(/já foi anulada/);
    expect((await caio.listarAvaliacoes({ pacienteId: pid })).map((x) => x.anulacao?.autorNome)).toEqual(['caio', 'eva']);
    expect((await caio.listarPacientes({ busca: 'uti 6' })).itens[0]).toMatchObject({ avaliacoes: 0, ultima: null });
  });

  it('com o corte de 1.000 linhas da API, lista e histórico vêm completos', async () => {
    const vistos = new Map<string, number>();
    for (let d = 0; ; d += 50) {
      const { itens, total } = await caio.listarPacientes({ busca: 'v-', filtro: 'internados', deslocamento: d });
      for (const r of itens) vistos.set(r.paciente.prontuario, r.avaliacoes);
      if (d + 50 >= total) break;
    }
    expect(vistos.size).toBe(120);
    expect([...vistos.values()].every((n) => n === 30)).toBe(true);
    const cheio = (await caio.listarPacientes({ busca: 'cheio-1' })).itens[0]!;
    expect(cheio.avaliacoes).toBe(2500);
    const lista = await caio.listarAvaliacoes({ pacienteId: cheio.paciente.id });
    expect(new Set(lista.map((a) => a.id)).size).toBe(2500);
    expect(new Date(lista[2499]!.avaliadoEm).getTime()).toBe(new Date(cheio.ultima!).getTime());
    const { internados, alta } = await caio.contarPacientes();
    expect(internados + alta).toBe((await caio.listarPacientes()).total);
  });

  it('sugestões: pacote, intervalo, conferência, painel, tempo e exportação', async () => {
    await expect(caio.salvarPacote({ nome: 'Pré-alta', escalas: ['ims'] })).rejects.toThrow(/coordenação/);
    await eva.salvarPacote({ nome: 'Pré-alta', escalas: ['ims'] });
    const [k] = await caio.listarPacotes();
    await expect(caio.desativarPacote(k!.id)).rejects.toThrow(/coordenação/);
    await eva.salvarPacote({ ...k!, escalas: ['ims', 'perme'] });
    expect((await caio.listarPacotes())[0]!.escalas).toEqual(['ims', 'perme']);

    await expect(caio.definirIntervalo('rass', 24)).rejects.toThrow(/coordenação/);
    await eva.definirIntervalo('rass', 24);
    const r = montarRegistro({ escala: rass, respostas: { nivel: 0 }, pacienteId: pid, avaliadoEm: dia(3), duracaoSegundos: 42 });
    await caio.salvarAvaliacao(r);
    expect((await caio.listarReavaliacoes(pid)).map((x) => x.escalaId)).toEqual(['rass']);
    expect((await caio.listarPacientes({ busca: 'uti 6', filtro: 'reavaliar' })).itens[0]).toMatchObject({ atrasadas: 1 });
    expect((await caio.contarPacientes()).reavaliar).toBeGreaterThan(0);
    expect(await caio.temposPorEscala()).toEqual([{ escalaId: 'rass', medidas: 1, mediana: 42, p90: 42 }]);

    const nova = { escalaId: 'nihss', escalaVersao: '1.0.0', itemId: 'x', situacao: 'confere' as const, fonte: 'ficha oficial', observacao: null };
    await expect(caio.registrarConferencia(nova)).rejects.toThrow(/coordenação/);
    await eva.registrarConferencia(nova);
    expect(await caio.listarConferencias()).toMatchObject([{ itemId: 'x', conferidoPor: 'eva' }]);

    const painel = await caio.painelUnidade(['ims', 'perme']);
    expect(painel.internados).toBe((await caio.contarPacientes()).internados);
    expect(painel.semanas.length).toBeGreaterThan(0);

    await expect(caio.exportarPesquisa({ protocolo: 'CAAE 123', finalidade: 'estudo de teste' })).rejects.toThrow(/coordenação/);
    const linhas = await eva.exportarPesquisa({ protocolo: 'CAAE 123', finalidade: 'estudo de teste' });
    expect(linhas.length).toBeGreaterThan(6000); // passa do corte de 1.000 linhas da API
    expect((await eva.listarExportacoes())[0]).toMatchObject({ linhas: linhas.length });
    expect(await caio.listarExportacoes()).toEqual([]);
  });

  it('plantão: salva, reenvia sem duplicar, detecta versão mais nova e traz as escalas', async () => {
    const p = (await caio.listarPlantao()).find((x) => x.pacienteId === pid)!;
    expect(p.ficha).toBeNull();
    expect(p.escalas.rass).toMatchObject({ valor: 0 });
    const f = {
      id: crypto.randomUUID(), pacienteId: pid, internacaoId: p.internacaoId, anteriorId: null, dia: iso(0), turno: '24h' as const,
      dados: { valores: { peep: '8' }, exames: [], escalas: p.escalas },
    };
    perderResposta = true;
    await expect(caio.salvarFicha(f)).rejects.toBeInstanceOf(ErroSemConexao);
    perderResposta = false;
    await caio.salvarFicha(f);
    await expect(dora.salvarFicha({ ...f, id: crypto.randomUUID() })).rejects.toBeInstanceOf(ErroFichaMudou);
    await dora.salvarFicha({ ...f, id: crypto.randomUUID(), anteriorId: f.id });
    expect((await caio.listarFichas(p.internacaoId)).map((x) => x.autor)).toEqual(['dora', 'caio']);
    expect(await caio.listarFichasNoTempo(p.internacaoId)).toEqual([1, 2].map(() => ({ dia: iso(0), turno: '24h', valores: { peep: '8' }, exames: [] })));
    expect((await caio.listarPlantao()).find((x) => x.pacienteId === pid)!.ficha).toMatchObject({ autor: 'dora', dados: { valores: { peep: '8' } } });
  });

  it('faixas da unidade: a coordenação define, todos leem, e tirar volta à do app', async () => {
    const nova = { variavel: 'hb', grupo: 'homem' as const, idadeDe: 65, criticoAte: 6.5, de: 12.5, ate: 17, criticoDesde: null, fonte: 'Laboratório do hospital' };
    await expect(caio.definirFaixa(nova)).rejects.toThrow(/coordenação/);
    await eva.definirFaixa(nova);
    await eva.definirFaixa({ ...nova, de: 13 });
    const lidas = (await caio.listarFaixas()).filter((f) => f.variavel === 'hb');
    expect(lidas).toEqual([expect.objectContaining({ ...nova, de: 13, definidaPor: 'eva' })]);
    await eva.removerFaixa(lidas[0]!);
    expect((await caio.listarFaixas()).filter((f) => f.variavel === 'hb')).toEqual([]);
  });

  it('exportação de paciente fica registrada, e só a coordenação consegue', async () => {
    const { internacaoId } = (await caio.buscarPaciente(pid))!;
    const pedido = { internacaoId: internacaoId!, finalidade: 'teste de integração' };
    await expect(caio.registrarExportacaoPaciente(pedido)).rejects.toThrow(/coordenação/);
    await expect(eva.registrarExportacaoPaciente(pedido)).resolves.toBeUndefined();
  });

  it('fila: a rede cai depois de gravar, a fila confirma sem duplicar; quem chegou depois vira conflito', async () => {
    const p = await caio.criarPaciente({ prontuario: `FILA-${Date.now()}`, leito: 'UTI 9', dataInternacao: iso(3) });
    const registros = new Map<string, RegistroCifrado>();
    const chave = novaChave();
    const fila = criarFila({ chave: () => chave, todos: async () => [...registros.values()], por: async (r) => void registros.set(r.id, r), tirar: async (id) => void registros.delete(id) });
    const ficha = (anteriorId: string | null, evolucao: string) => ({
      id: crypto.randomUUID(), pacienteId: p.id, internacaoId: p.internacaoId!, anteriorId, dia: iso(0), turno: '24h' as const, dados: { valores: { evolucao }, exames: [], escalas: {} },
    });
    const primeira = ficha(null, 'primeira');
    await fila.guardar('caio', primeira, 'UTI 9');
    perderResposta = true;
    expect(await fila.enviar(caio, 'caio')).toEqual([]);
    perderResposta = false;
    expect(await fila.enviar(caio, 'caio')).toEqual([primeira.id]);
    expect(await caio.listarFichas(p.internacaoId!)).toHaveLength(1);

    await fila.guardar('caio', ficha(primeira.id, 'a do caio, sem rede'), 'UTI 9');
    await dora.salvarFicha(ficha(primeira.id, 'a da dora, salva antes'));
    expect(await fila.enviar(caio, 'caio')).toEqual([]);
    expect((await fila.listar('caio'))[0]!.situacao).toBe('conflito');
    expect((await caio.listarFichas(p.internacaoId!)).map((f) => f.dados.valores.evolucao)).toEqual(['a da dora, salva antes', 'primeira']);
  });
});
