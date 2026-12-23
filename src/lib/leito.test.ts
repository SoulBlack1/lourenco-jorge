import { describe, expect, it } from 'vitest';
import { criarBackendDemo } from './backend-demo';
import { mudancasDaInternacao, outrosNoLeito } from './leito';

describe('leito ocupado', () => {
  const internados = [
    { pacienteId: 'a', leito: 'Leito 03' },
    { pacienteId: 'b', leito: 'UTI 10' },
    { pacienteId: 'c', leito: null },
  ];
  const quem = (leito: string, paciente = 'x') => outrosNoLeito(leito, internados, paciente).map((p) => p.pacienteId);

  it('reconhece o mesmo leito escrito de outro jeito', () => {
    expect(quem('3')).toEqual(['a']);
    expect(quem(' uti  10 ')).toEqual(['b']);
  });

  it('não confunde leitos parecidos, o próprio paciente nem leito em branco', () => {
    expect(quem('30')).toEqual([]);
    expect(quem('UTI 1')).toEqual([]);
    expect(quem('3', 'a')).toEqual([]);
    expect(quem('  ')).toEqual([]);
  });
});

describe('corrigir a internação', () => {
  it('manda só o que mudou', () => {
    const atual = { leito: '3', entrada: '2026-12-10' };
    expect(mudancasDaInternacao(atual, '3 ', '2026-12-10')).toEqual({});
    expect(mudancasDaInternacao(atual, '4', '2026-12-10')).toEqual({ leito: '4' });
    expect(mudancasDaInternacao(atual, '3', '2026-12-09')).toEqual({ dataInternacao: '2026-12-09' });
    expect(mudancasDaInternacao({ leito: null, entrada: null }, '', '')).toEqual({});
  });

  it('o leito novo chega ao plantão, na mesma internação', async () => {
    const m = new Map<string, string>();
    let n = 0;
    const b = criarBackendDemo({
      armazenamento: { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => void m.set(k, v), removeItem: (k) => void m.delete(k) },
      gerarId: () => `id-${++n}`,
      agora: () => new Date('2026-12-21T18:00:00Z'),
    });
    await b.entrar('', '');
    const p = await b.criarPaciente({ prontuario: 'T-900', leito: '3', dataInternacao: '2026-12-20' });
    await b.atualizarPaciente(p.id, mudancasDaInternacao({ leito: p.leito, entrada: p.dataInternacao }, '7', '2026-12-19'));
    const no = (await b.listarPlantao()).find((x) => x.pacienteId === p.id)!;
    expect(no).toMatchObject({ leito: '7', entrada: '2026-12-19', internacaoId: p.internacaoId });
    expect(await b.listarInternacoes(p.id)).toHaveLength(1);
  });
});
