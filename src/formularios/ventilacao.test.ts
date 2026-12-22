import { describe, expect, it } from 'vitest';
import { apache2 } from '../escalas/apache2';
import { todosOsItens } from '../escalas/pontuacao';
import type { FichaNoTempo } from './evolucao-plantao';
import type { Turno } from './plantao';
import { secoesPlantao } from './plantao';
import { diasInvasiva, episodiosDeSuporte, pontosApache, pontosOxigenacao, primeiroDiaDeCti } from './ventilacao';

const f = (dia: string, suporte: string, turno: Turno = '24h', mais: Partial<FichaNoTempo> = {}): FichaNoTempo => ({ dia: `2026-03-${dia}`, turno, valores: { suporte }, exames: [], ...mais });
/** Da mais nova para a mais antiga, como o banco devolve. */
const resumo = (...fichas: FichaNoTempo[]) => episodiosDeSuporte(fichas.reverse()).map((e) => `${e.tipo} ${e.de.slice(8)}-${e.ate.slice(8)} ${e.dias}${e.semRegistroAntes ? ' falha' : ''}`);

describe('episódios de suporte', () => {
  it('trocar TOT por TQT continua o mesmo; mudar o suporte abre outro', () => {
    expect(resumo(f('10', 'VM + TOT'), f('11', 'VM + TOT'), f('12', 'VM + TQT'), f('13', 'TQT em macronebulização'), f('14', 'VM + TQT'))).toEqual(['invasiva 10-12 3', 'traqueostomia 13-13 1', 'invasiva 14-14 1']);
  });
  it('só fichas diurnas (12 h de intervalo) continuam; um dia sem ficha separa', () => {
    expect(resumo(f('10', 'VM + TOT', 'dia'), f('11', 'VM + TOT', 'dia'))).toEqual(['invasiva 10-11 2']);
    expect(resumo(f('10', 'VM + TOT'), f('12', 'VM + TOT'))).toEqual(['invasiva 10-10 1', 'invasiva 12-12 1 falha']);
  });
  it('vale a versão mais nova do plantão, e ficha sem suporte não conta', () => {
    expect(resumo(f('10', 'VNI'), f('10', 'VM + TOT'), f('11', ''))).toEqual(['invasiva 10-10 1']);
    expect(episodiosDeSuporte([])).toEqual([]);
  });
  it('dia com extubação à noite conta uma vez como invasivo', () => {
    expect(diasInvasiva([f('11', 'VNI', 'noite'), f('11', 'VM + TOT', 'dia'), f('10', 'VM + TOT')])).toBe(2);
  });
  it('conhece todas as opções da ficha', () => {
    const c = secoesPlantao.flatMap((s) => s.campos).find((x) => x.id === 'suporte')!;
    if (c.tipo !== 'escolha') throw new Error();
    for (const o of c.opcoes) expect(episodiosDeSuporte([f('10', o)]), o).toHaveLength(1);
  });
});

describe('primeiro dia de CTI', () => {
  const itens = new Map(todosOsItens(apache2).map((i) => [i.id, i]));
  const n = (t: string) => Number(t.replace(',', '.'));
  it('os pontos são os do texto das opções do APACHE II, nas duas pontas de cada faixa', () => {
    const ids = { fr: ['fr', 1], sodio: ['na', 1], potassio: ['k', 1], creatinina: ['cr', 1], hematocrito: ['htc', 1], leucocitos: ['leuc', 1000], ph: ['ph', 1] } as const;
    let conferidos = 0;
    for (const [itemId, [id, fator]] of Object.entries(ids)) {
      const item = itens.get(itemId)!;
      if (item.tipo === 'numero') throw new Error();
      for (const o of item.opcoes) {
        const textoOpcao = o.rotulo.replace(/\(HCO₃.*\)/, '').replace(/^pH /, '');
        for (const parte of textoOpcao.split(' ou ').map((x) => x.trim())) {
          const casos = /^≥ /.test(parte) ? [n(parte.slice(2))] : /^≤ /.test(parte) ? [n(parte.slice(2))] : /^< /.test(parte) ? [n(parte.slice(2)) - 0.001] : parte.split('–').map(n);
          for (const v of casos) {
            expect(pontosApache(id, v * fator), `${itemId} ${parte} ${v}`).toBe(o.pontos);
            conferidos++;
          }
        }
      }
    }
    expect(conferidos).toBeGreaterThan(60);
  });
  it('oxigenação: gradiente com FiO₂ de 50% ou mais, PaO₂ abaixo disso', () => {
    // 0,7 × 713 − 60 ÷ 0,8 − 74 = 350,1
    expect(pontosOxigenacao(74, 60, 70)).toMatchObject({ pontos: 3, texto: 'gradiente A-a 350 mmHg, com FiO₂ 70%' });
    expect([71, 70, 61, 60, 55, 54].map((p) => pontosOxigenacao(p, 40, 30).pontos)).toEqual([0, 1, 1, 3, 3, 4]);
  });
  const col = (dia: string, valores: Record<string, string>) => ({ data: `2026-03-${dia}`, valores });
  it('pega o pior dos dois primeiros dias, ignora os outros e a digitação improvável', () => {
    const v = { dataCti: '2026-03-10' };
    const r = primeiroDiaDeCti([
      f('12', 'VNI', '24h', { valores: { ...v, fr: '60' }, exames: [col('12', { na: '190' }), col('11', { na: '156', k: '45', leuc: '21.000' }), col('10', { na: '140', cr: '3,6' })] }),
      f('10', 'VNI', '24h', { valores: { ...v, fr: '36' }, exames: [col('10', { na: '185' })] }),
    ]);
    expect(Object.fromEntries(r.sugestoes.map((s) => [s.itemId, s.pontos]))).toEqual({ fr: 3, sodio: 2, creatinina: 4, leucocitos: 2 });
    expect(r.sugestoes.find((s) => s.itemId === 'sodio')!.origem).toBe('Na 156 mEq/L em 11/03');
    for (const s of r.sugestoes) expect(itens.has(s.itemId)).toBe(true);
  });
  it('sem data de entrada no CTI, não adivinha', () => expect(primeiroDiaDeCti([f('10', 'VNI', '24h', { exames: [col('10', { na: '140' })] })])).toEqual({ entrada: null, sugestoes: [] }));
});
