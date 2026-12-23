import { describe, expect, it } from 'vitest';
import { buscarEscala } from '../escalas/registro';
import { complementoDoCartao } from './PainelPaciente';

const complemento = (id: string) => complementoDoCartao(buscarEscala(id)!);

describe('"de N" no cartão de resumo', () => {
  it('aparece quando a escala começa em 0', () => {
    expect(complemento('ims')).toBe('de 10');
    expect(complemento('perme')).toBe('de 32');
  });
  it('não aparece quando o mínimo não é 0: "−4 de 4" seria lido ao contrário', () => {
    expect(complemento('rass')).toBe('');
    expect(complemento('bps')).toBe('');
  });
});
