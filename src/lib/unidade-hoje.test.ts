import { describe, expect, it } from 'vitest';
import type { PacienteNoPlantao, ResumoPaciente } from './tipos-dados';
import { filtrarPacientes } from './resumo';
import { cargaDaUnidade } from './unidade';

const leito = (dia: string | null, valores: Record<string, string> = {}) =>
  ({ ficha: dia ? { dia, dados: { valores } } : null }) as unknown as PacienteNoPlantao;

describe('cargaDaUnidade', () => {
  it('conta só fichas de hoje, na ordem da ficha, e cada paciente uma vez na mobilidade', () => {
    const c = cargaDaUnidade(
      [
        leito('2026-12-23', { suporte: 'VNI', mobilidade: 'No leito\nPoltrona' }),
        leito('2026-12-23', { suporte: 'Ar ambiente' }),
        leito('2026-12-22', { suporte: 'VNI' }),
        leito(null),
      ],
      '2026-12-23',
    );
    expect(c.comFicha).toBe(2);
    expect(c.suporte).toEqual([{ nome: 'Ar ambiente', n: 1 }, { nome: 'VNI', n: 1 }]);
    expect(c.mobilidade.reduce((s, x) => s + x.n, 0)).toBe(2);
  });
});

describe('filtros de quem falta avaliar', () => {
  const r = (prontuario: string, ultima: string | null, dataAlta: string | null = null) =>
    ({ paciente: { id: prontuario, prontuario, dataAlta, leito: null, iniciais: null }, ultima, atrasadas: 0 }) as unknown as ResumoPaciente;
  const lista = [r('hoje', '2026-12-23T04:00:00.000Z'), r('ontem', '2026-12-23T02:59:00.000Z'), r('nunca', null), r('alta', null, '2026-12-20')];
  const nomes = (f: 'semhoje' | 'nunca') => filtrarPacientes(lista, f, '', new Date('2026-12-23T15:00:00Z')).map((x) => x.paciente.prontuario);
  it('vale a meia-noite de Brasília, e alta não entra', () => {
    expect(nomes('semhoje')).toEqual(['ontem', 'nunca']);
    expect(nomes('nunca')).toEqual(['nunca']);
  });
});
