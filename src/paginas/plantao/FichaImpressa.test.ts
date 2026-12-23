import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import type { FichaPlantao } from '../../formularios/plantao';
import { FichaImpressa } from './FichaImpressa';

const ficha: FichaPlantao = { id: 'f', dia: '2026-03-10', turno: 'noite', autor: null, criadoEm: '2026-03-10T22:00:00Z', dados: { valores: {}, exames: [], escalas: {} } };
const html = (impressaEm?: string) => renderToStaticMarkup(createElement(FichaImpressa, { ficha, paciente: { prontuario: 'X-1', iniciais: 'AB', leito: 'UTI 4' }, escalas: {}, impressaEm }));

describe('folha impressa', () => {
  it('leito, prontuário e data ficam no cabeçalho que o navegador repete em cada folha', () => {
    const cabecalho = html().split('</thead>')[0]!;
    for (const t of ['UTI 4', 'X-1', 'AB', '10/03/2026', 'Noturno']) expect(cabecalho).toContain(t);
  });
  it('marca a ficha de outro dia, e só ela', () => {
    expect(html('2026-03-11')).toContain('Ficha de outro dia, impressa em 11/03/2026');
    expect(html('2026-03-10')).not.toContain('outro dia');
    expect(html()).not.toContain('outro dia');
  });
});
