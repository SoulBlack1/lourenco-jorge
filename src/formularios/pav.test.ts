import { describe, expect, it } from 'vitest';
import { bundlePav } from '../escalas/bundle-pav';
import { calcularPontuacao, todosOsItens } from '../escalas/pontuacao';
import { resultadoNaTela } from '../escalas/preenchimento';
import type { FichaPlantao, Turno } from './plantao';
import { checklistDeHoje, pavDaUltima, situacaoPav } from './pav';

let n = 0;
const f = (dia: string, valores: Record<string, string>, turno: Turno = '24h') => ({ id: `${++n}`, dia, turno, autor: null, criadoEm: `2026-12-31T00:00:${String(n).padStart(2, '0')}Z`, dados: { valores, exames: [], escalas: {} } }) as FichaPlantao;

describe('checklist de PAV preso ao paciente', () => {
  it('entra em VM na admissão ou depois, e conta do tubo quando há data', () => {
    expect(situacaoPav([f('2026-12-20', { suporte: 'VM + TOT' })])).toEqual({ via: 'TOT', desde: '2026-12-20', faltaEot: false });
    expect(situacaoPav([f('2026-12-20', { suporte: 'VNI' }), f('2026-12-22', { suporte: 'VM + TOT', dataTot: '2026-12-21' })])).toMatchObject({ desde: '2026-12-21' });
    expect(situacaoPav([f('2026-12-20', { suporte: 'VNI' })])).toBeNull();
    expect(situacaoPav([])).toBeNull();
  });
  it('continua no plantão novo, em que a Ventilação começa vazia', () => {
    const vm = f('2026-12-20', { suporte: 'VM + TOT' });
    expect(situacaoPav([vm], { dia: '2026-12-21', turno: '24h', valores: {} })).toMatchObject({ via: 'TOT', desde: '2026-12-20', faltaEot: false });
  });
  it('trocar a Ventilação não tira: sem Data da EOT continua fixado e pede a data', () => {
    const vm = f('2026-12-20', { suporte: 'VM + TOT', dataTot: '2026-12-20' });
    expect(situacaoPav([vm, f('2026-12-23', { suporte: 'Cateter nasal', dataTot: '2026-12-20' })])).toMatchObject({ faltaEot: true });
    expect(situacaoPav([vm, f('2026-12-23', { suporte: 'Cateter nasal' })])).toMatchObject({ faltaEot: true });
  });
  it('sai com a extubação, e a EOT antiga não tira uma intubação nova', () => {
    const fichas = [f('2026-12-20', { suporte: 'VM + TOT', dataTot: '2026-12-20' }), f('2026-12-23', { suporte: 'Cateter nasal', dataTot: '2026-12-20', dataEot: '2026-12-23' })];
    expect(situacaoPav(fichas)).toBeNull();
    const reintubado = [...fichas, f('2026-12-25', { suporte: 'VM + TOT', dataTot: '2026-12-20', dataEot: '2026-12-23' })];
    expect(situacaoPav(reintubado)).toMatchObject({ desde: '2026-12-25' });
    expect(situacaoPav([...reintubado, f('2026-12-26', { suporte: 'Máscara', dataTot: '2026-12-20', dataEot: '2026-12-23' })])).toMatchObject({ faltaEot: true });
  });
  it('extubado e reintubado no mesmo dia continua, porque a Ventilação diz VM', () => {
    expect(situacaoPav([f('2026-12-23', { suporte: 'VM + TOT', dataTot: '2026-12-20', dataEot: '2026-12-23', dataReiot: '2026-12-23' })])).not.toBeNull();
  });
  it('traqueostomizado sai ao deixar o ventilador', () => {
    const vm = f('2026-12-10', { suporte: 'VM + TOT', dataTot: '2026-12-10' });
    const tqt = f('2026-12-20', { suporte: 'VM + TQT', dataTot: '2026-12-10', dataTqt: '2026-12-20' });
    expect(situacaoPav([vm, tqt])).toMatchObject({ via: 'TQT', desde: '2026-12-10' });
    expect(situacaoPav([vm, tqt, f('2026-12-25', { suporte: 'TQT em macronebulização', dataTot: '2026-12-10', dataTqt: '2026-12-20' })])).toBeNull();
    expect(situacaoPav([vm, tqt], { dia: '2026-12-25', turno: '24h', valores: { dataTot: '2026-12-10', dataTqt: '2026-12-20' } })).not.toBeNull();
  });
  it('VM registrada por engano some ao corrigir a mesma ficha', () => {
    expect(situacaoPav([f('2026-12-20', { suporte: 'VM + TOT' }), f('2026-12-20', { suporte: 'VNI' })])).toBeNull();
  });
  it('a lista usa a situação gravada na ficha', () => {
    const ficha = f('2026-12-21', { suporte: 'Cateter nasal' });
    expect(pavDaUltima({ ...ficha, dados: { ...ficha.dados, pav: { via: 'TOT', desde: '2026-12-20', faltaEot: true } } })).toMatchObject({ faltaEot: true });
    expect(pavDaUltima({ ...ficha, dados: { ...ficha.dados, pav: null } })).toBeNull();
    expect(pavDaUltima(ficha)).toBeNull();
  });
  it('vale um checklist por dia, no fuso do hospital', () => {
    const e = { valor: 10, faixa: null, em: '2026-12-23T02:30:00Z', maximo: 10 };
    expect(checklistDeHoje({ 'bundle-pav': e }, '2026-12-22')).toBe(e);
    expect(checklistDeHoje({ 'bundle-pav': e }, '2026-12-23')).toBeNull();
  });
});

describe('itens do checklist', () => {
  it('tem os 17 cuidados do quadro, com nível, à espera de conferência', () => {
    const itens = todosOsItens(bundlePav);
    expect(itens.map((i) => i.numero)).toEqual(Array.from({ length: 17 }, (_, i) => String(i + 1)));
    const nivel = (t: string) => itens.filter((i) => i.instrucao!.startsWith(t)).map((i) => Number(i.numero));
    expect(nivel('Nível de evidência I.')).toEqual([1, 2, 3, 8, 11, 12, 17]);
    expect(nivel('Nível de evidência II.')).toEqual([4, 6, 7, 13, 14, 15]);
    expect(nivel('PNR')).toEqual([5, 9, 10, 16]);
    expect(itens.some((i) => i.textoConferido)).toBe(false);
  });
  it('item em branco não passa por feito nem por não se aplica', () => {
    const quase = Object.fromEntries(todosOsItens(bundlePav).slice(1).map((i) => [i.id, 1]));
    expect(resultadoNaTela(bundlePav, quase, []).completa).toBe(false);
    expect(resultadoNaTela(bundlePav, quase, ['higiene_maos'])).toMatchObject({ completa: true, total: 16 });
    expect(calcularPontuacao(bundlePav, quase).faixa).toBeUndefined();
  });
});
