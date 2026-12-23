import { describe, expect, it } from 'vitest';
import { criarBackendDemo } from './backend-demo';
import { nomeDoMes, resumirMes, somarMeses, validarMes, type InternacaoDoMes } from './desfechos';

const i = (id: string, entrada: string | null, alta: string | null, desfecho: InternacaoDoMes['desfecho'] = null): InternacaoDoMes => ({ id, pacienteId: id, prontuario: id, iniciais: null, entrada, alta, desfecho });

describe('desfechos por mês', () => {
  it('entrada conta no mês da entrada; desfecho, no da saída', () => {
    const lista = [i('a', '2026-11-28', '2026-12-02', 'alta_enfermaria'), i('b', '2026-12-10', null), i('c', '2026-12-31', '2027-01-03', 'obito'), i('d', null, '2026-12-05')];
    const dez = resumirMes(lista, '2026-12');
    expect([dez.entradas, dez.saidas.map((x) => x.id), dez.porTipo.alta_enfermaria, dez.porTipo.obito, dez.semTipo]).toEqual([2, ['d', 'a'], 1, 0, 1]);
    // 28/11 a 02/12, contando os dois dias; quem não tem entrada fica fora da média.
    expect([dez.permanencia, dez.comPermanencia]).toEqual([5, 1]);
    expect(resumirMes(lista, '2026-11')).toMatchObject({ entradas: 1, saidas: [], permanencia: null });
    expect(resumirMes(lista, '2027-01').porTipo.obito).toBe(1);
  });
  it('meses atravessam o ano', () => {
    expect([somarMeses('2026-12', 1), somarMeses('2026-01', -1), nomeDoMes('2026-03')]).toEqual(['2027-01', '2025-12', 'Março de 2026']);
    expect(() => validarMes('2026-13')).toThrow();
  });
  it('tipo, histórico e bloqueio de reinternação depois do óbito', async () => {
    const m = new Map<string, string>();
    let n = 0;
    const b = criarBackendDemo({ armazenamento: { getItem: (c) => m.get(c) ?? null, setItem: (c, v) => void m.set(c, v), removeItem: (c) => void m.delete(c) }, agora: () => new Date('2026-12-23T15:00:00Z'), gerarId: () => `id${++n}` });
    await b.entrar('', '');
    const p = await b.criarPaciente({ prontuario: '1', dataInternacao: '2026-12-01' });
    const id = p.internacaoId!;
    await b.registrarAlta(id, '2026-12-10', 'obito');
    expect((await b.buscarPaciente(p.id))!.desfecho).toBe('obito');
    await expect(b.novaInternacao(p.id, { entrada: '2026-12-12' })).rejects.toThrow(/óbito/);
    await expect(b.informarDesfecho(id, 'transferencia')).rejects.toThrow(/desfaça/);
    await b.desfazerAlta(id);
    expect((await b.listarInternacoes(p.id))[0]).toMatchObject({ alta: null, desfecho: null, altasDesfeitas: [{ desfecho: 'obito' }] });
    await b.registrarAlta(id, '2026-12-10');
    await b.novaInternacao(p.id, { entrada: '2026-12-12' });
    await expect(b.informarDesfecho(id, 'obito')).rejects.toThrow(/depois desta/);
    await b.informarDesfecho(id, 'alta_enfermaria');
    expect((await b.listarInternacoesDoMes('2026-12')).map((x) => [x.prontuario, x.desfecho])).toEqual([['1', 'alta_enfermaria'], ['1', null]]);
    expect(await b.listarInternacoesDoMes('2026-11')).toEqual([]);
  });
});
