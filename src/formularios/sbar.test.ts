import { describe, expect, it } from 'vitest';
import { secoesSbar, textoSbar } from './sbar';

describe('SBAR', () => {
  it('tem as quatro seções na ordem S, B, A, R', () => {
    expect(secoesSbar.map((s) => s.letra)).toEqual(['S', 'B', 'A', 'R']);
  });

  it('monta o texto só com os campos preenchidos', () => {
    const texto = textoSbar({ motivo: 'Dispneia', alergias: '  ', recomendacao: 'Reavaliar gasometria às 14h' });
    expect(texto).toBe(
      'S · Situação\n- O que está acontecendo agora: Dispneia\n\nR · Recomendação\n- O que precisa ser feito e por quem: Reavaliar gasometria às 14h',
    );
  });

  it('não repete ids de campo', () => {
    const ids = secoesSbar.flatMap((s) => s.campos.map((c) => c.id));
    expect(new Set(ids).size).toBe(ids.length);
  });
});
