import { createClient } from '@supabase/supabase-js';
import { beforeAll, describe, expect, it } from 'vitest';
import { buscarEscala } from '../escalas/registro';
import { montarRegistro } from './avaliacoes';
import { criarBackendSupabase } from './backend-supabase';
import { ErroJaGravada, ErroSemConexao } from './erros';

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
});
