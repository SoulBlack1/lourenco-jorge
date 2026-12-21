import { describe, expect, it } from 'vitest';
import { buscarEscala, escalas } from './registro';
import { lerVariacao, sentidos } from './sentido';

const perme = buscarEscala('perme')!;

describe('sentido da variação', () => {
  it('toda escala tem sentido definido, e nenhum id sobra', () => {
    expect(Object.keys(sentidos).sort()).toEqual(escalas.map((e) => e.id).sort());
  });

  it('a diferença mínima só existe onde a própria escala cita a mesma fonte', () => {
    for (const [id, s] of Object.entries(sentidos)) {
      if (!s.diferencaMinima) continue;
      const notas = buscarEscala(id)!.interpretacao.notas.join(' ');
      expect(notas, id).toContain(s.diferencaMinima.fonte);
      expect(notas, id).toMatch(/[Dd]iferença mínima/);
    }
  });

  it('subir é melhora no Perme e piora na dor', () => {
    expect(lerVariacao(perme, 3)).toMatchObject({ rotulo: 'Melhora' });
    expect(lerVariacao(perme, -3)).toMatchObject({ rotulo: 'Piora' });
    expect(lerVariacao(buscarEscala('dor-numerica')!, 3)).toMatchObject({ rotulo: 'Piora', detalhe: null });
  });

  it('compara com a diferença mínima: abaixo, dentro da faixa e atingida', () => {
    expect(lerVariacao(perme, 6)!.detalhe).toMatch(/^abaixo da .*7 pontos; Nawa/);
    expect(lerVariacao(perme, -7)!.detalhe).toMatch(/^atinge a/);
    const fss = buscarEscala('fss-icu')!;
    expect(lerVariacao(fss, 1)!.detalhe).toMatch(/^abaixo/);
    expect(lerVariacao(fss, 3)!.detalhe).toMatch(/^dentro da faixa/);
    expect(lerVariacao(fss, 5)!.detalhe).toMatch(/^atinge/);
  });

  it('sedação e WIfI ficam neutros; sem mudança não há leitura', () => {
    for (const id of ['rass', 'ramsay', 'wifi']) expect(lerVariacao(buscarEscala(id)!, 2)).toBeNull();
    expect(lerVariacao(perme, 0)).toBeNull();
    expect(lerVariacao(perme, null)).toBeNull();
  });
});
