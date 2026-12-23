import { describe, expect, it } from 'vitest';
import { DATA_MINIMA, validarData, validarMudancas, validarNovoPaciente } from './validacao';
import type { Paciente } from './tipos-dados';

describe('ano digitado errado', () => {
  it('é recusado no cadastro, na correção e na alta', () => {
    expect(() => validarNovoPaciente({ prontuario: '1', dataInternacao: '0226-02-01' })).toThrow('Data de internação: confira o ano.');
    expect(() => validarMudancas({ dataAlta: null } as Paciente, { dataInternacao: '1926-12-01' })).toThrow(/confira o ano/);
    expect(() => validarData('0202-12-22', 'Data de alta')).toThrow(/confira o ano/);
  });
  it('não impede data antiga plausível, nem mudar só o leito de quem já tem a data errada', () => {
    expect(validarData(DATA_MINIMA, 'Data')).toBe(DATA_MINIMA);
    expect(validarMudancas({ dataInternacao: '0226-02-01', dataAlta: null } as Paciente, { leito: '7' })).toEqual({ leito: '7' });
  });
});
