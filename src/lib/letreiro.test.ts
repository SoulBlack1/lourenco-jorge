import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import { Fita } from '../componentes/Letreiro';
import { itensDoLetreiro } from './letreiro';
import type { PacienteNoPlantao } from './tipos-dados';

const HOJE = '2026-12-24';
const paciente = (m: Partial<PacienteNoPlantao> = {}, valores: Record<string, string> = {}, dia = HOJE): PacienteNoPlantao => ({
  pacienteId: 'p1', internacaoId: 'i1', prontuario: '998877', iniciais: 'QZX', leito: 'UTI 03', entrada: '2026-12-22', escalas: {},
  ficha: { id: 'f', dia, turno: '24h', autor: 'Fulana', criadoEm: `${dia}T12:00:00Z`, dados: { valores: { idade: '60', ...valores }, exames: [{ data: dia, valores: { k: '6,8', na: '140' } }], escalas: {} } },
  ...m,
});
const um = (p: PacienteNoPlantao) => itensDoLetreiro([p], [], HOJE)[0]!;

describe('letreiro', () => {
  it('mostra leito, dia, suporte e o valor crítico pelo nome', () => {
    const i = um(paciente({}, { suporte: 'VNI' }));
    expect(i.leito).toBe('UTI 03');
    expect(i.dados).toEqual([expect.stringMatching(/^D\d$/), 'VNI']);
    expect(i.criticos).toEqual([expect.stringMatching(/^K 6,8/)]);
    expect(i.avisos).toEqual([]);
  });
  it('não leva iniciais, prontuário, diagnóstico, texto livre nem nome de profissional', () => {
    const itens = itensDoLetreiro([paciente({}, { diagnostico: 'DIAGSECRETO', pendencias: 'PENDSECRETA', evolucao: 'EVOSECRETA' })], [], HOJE);
    const html = renderToStaticMarkup(createElement(MemoryRouter, null, createElement(Fita, { itens })));
    expect(html).toContain('UTI 03');
    expect(html).not.toMatch(/QZX|998877|SECRET|Fulana/);
  });
  it('sem leito, o prontuário diz quem é', () => expect(um(paciente({ leito: null })).leito).toBe('Sem leito, 998877'));
  it('avisa ficha atrasada, ausente e checklist de PAV pendente', () => {
    expect(um(paciente({}, {}, '2026-12-23')).avisos).toEqual(['Falta a ficha de hoje (última: 23/12)']);
    expect(um(paciente({ ficha: null }))).toMatchObject({ avisos: ['Sem ficha'], criticos: [] });
    expect(um(paciente({}, { suporte: 'VM + TOT', dataTot: '2026-12-23' })).avisos).toEqual(['Falta o checklist de PAV']);
  });
  it('escala de outro dia vai com a data', () => {
    const escala = (em: string) => ({ ims: { valor: 3, em, faixa: null, maximo: 3 } }) as unknown as PacienteNoPlantao['escalas'];
    expect(um(paciente({ escalas: escala('2026-12-24T12:00:00Z') })).dados.at(-1)).not.toContain('(');
    expect(um(paciente({ escalas: escala('2026-12-20T12:00:00Z') })).dados.at(-1)).toContain('(20/12)');
  });
  it('a cópia que emenda a fita fica fora do leitor de tela e do Tab', () => {
    const html = renderToStaticMarkup(createElement(MemoryRouter, null, createElement(Fita, { itens: [um(paciente())], copia: true })));
    expect(html).toMatch(/<ul[^>]*aria-hidden="true"/);
    expect(html).toContain('tabindex="-1"');
  });
});
