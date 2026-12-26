import { expect, it } from 'vitest';
import { filtrarPacientes } from './resumo';
import type { ResumoPaciente } from './tipos-dados';

const r = (prontuario: string, leito: string | null, ultima: string | null, dataAlta: string | null = null) =>
  ({ paciente: { id: prontuario, prontuario, leito, iniciais: null, dataAlta }, ultima, escalas: 0, avaliacoes: 0, atrasadas: 0 }) as unknown as ResumoPaciente;

it('internados na ordem dos leitos; lista completa, do mais recente', () => {
  const lista = [r('a', 'UTI 10', '2026-12-26'), r('b', null, '2026-12-25'), r('c', 'UTI 2', '2026-12-20'), r('d', null, '2026-12-27', '2026-12-27')];
  const nomes = (f: 'internados' | 'todos') => filtrarPacientes(lista, f, '').map((x) => x.paciente.prontuario);
  expect(nomes('internados')).toEqual(['c', 'a', 'b']);
  expect(nomes('todos')).toEqual(['d', 'a', 'b', 'c']);
});
