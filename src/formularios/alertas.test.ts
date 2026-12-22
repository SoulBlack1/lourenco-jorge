import { describe, expect, it } from 'vitest';
import { avaliarValor, FONTES, lerValor, REFERENCIAS, resumirAlertas, sugerirDisturbios } from './alertas';
import { camposPlantao, EXAMES, GASOMETRIA } from './plantao';

const coluna = (valores: Record<string, string>, data = '2026-03-10') => ({ data, valores });
const titulos = (valores: Record<string, string>) => sugerirDisturbios(coluna(valores)).map((h) => h.titulo);
const gaso = (ph: string, pco2: string, hco3: string, mais = {}) => titulos({ ph, pco2, hco3, ...mais });

describe('valores de referência', () => {
  it('toda referência tem fonte, faixa coerente e existe na ficha', () => {
    const ids = [...camposPlantao, ...EXAMES, ...GASOMETRIA].map((c) => c.id).concat('dp', 'pf');
    for (const r of REFERENCIAS) {
      expect(ids, r.id).toContain(r.id);
      expect(r.fontes.length, r.id).toBeGreaterThan(0);
      for (const f of r.fontes) expect(FONTES[f].url).toMatch(/^https:/);
      const [min, max] = r.faixa;
      if (min !== null && max !== null) expect(min, r.id).toBeLessThan(max);
      if (r.critico?.ate !== undefined) expect(r.critico.ate, r.id).toBeLessThan(min!);
      if (r.critico?.desde !== undefined) expect(r.critico.desde, r.id).toBeGreaterThan(max!);
    }
    for (const e of [...EXAMES, ...GASOMETRIA].filter((x) => x.id !== 'fio2Gaso')) expect(REFERENCIAS.some((r) => r.id === e.id), e.id).toBe(true);
  });

  it('o limite pertence à faixa, e o crítico começa no valor da fonte', () => {
    const s = (id: string, t: string) => { const a = avaliarValor(id, t)!; return a.situacao + (a.critico ? '!' : ''); };
    expect([s('k', '3,5'), s('k', '5'), s('k', '3,4'), s('k', '5,1'), s('k', '6'), s('k', '2,7')]).toEqual(['normal', 'normal', 'baixo', 'alto', 'alto!', 'baixo!']);
    expect([s('ph', '7,35'), s('ph', '7,45'), s('ph', '7,20'), s('ph', '7,19')]).toEqual(['normal', 'normal', 'baixo', 'baixo!']);
    expect([s('pplato', '30'), s('pplato', '31'), s('dp', '15'), s('dp', '16'), s('pcuff', '19'), s('pcuff', '31')]).toEqual(['normal', 'alto', 'normal', 'alto', 'baixo', 'alto']);
    expect([s('po2', '60'), s('po2', '59'), s('sao2', '88'), s('sao2', '87')]).toEqual(['baixo', 'baixo!', 'baixo', 'baixo!']);
  });

  it('lê leucócitos nos três jeitos de escrever e P0.1 sem o sinal', () => {
    expect(['12500', '12.500', '12,5', '800'].map((t) => lerValor('leuc', t))).toEqual([12500, 12500, 12500, 800]);
    expect(avaliarValor('po1', '-4')!.situacao).toBe('alto');
    expect(avaliarValor('po1', '-2')!.situacao).toBe('normal');
  });

  it('erro provável de digitação pede conferência, e texto não numérico não é julgado', () => {
    expect(avaliarValor('ph', '735')).toEqual({ situacao: 'conferir', critico: false });
    expect(avaliarValor('k', '45')!.situacao).toBe('conferir');
    for (const t of ['', '  ', '<0,5', '7,3/7,4', undefined]) expect(avaliarValor('ph', t)).toBeNull();
  });

  it('FR alta só é crítica fora da ventilação invasiva; FR baixa é sempre', () => {
    expect(avaliarValor('fr', '28', false)!.critico).toBe(true);
    expect(avaliarValor('fr', '28', true)).toEqual({ situacao: 'alto', critico: false });
    expect(avaliarValor('fr', '8', true)!.critico).toBe(true);
  });
});

describe('distúrbios ácido-base', () => {
  it('casos clássicos', () => {
    expect(gaso('7,40', '40', '24')).toEqual([]);
    expect(gaso('7,20', '70', '26,5')[0]).toBe('Acidose respiratória, perfil agudo');
    expect(gaso('7,32', '65', '33')[0]).toBe('Acidose respiratória, perfil crônico ou crônico agudizado');
    expect(gaso('7,25', '26', '11')[0]).toBe('Acidose metabólica com compensação respiratória esperada');
    expect(gaso('7,14', '36', '12')[0]).toBe('Acidose metabólica com acidose respiratória associada');
    expect(gaso('7,34', '23', '12')[0]).toBe('Acidose metabólica com alcalose respiratória associada');
    expect(gaso('7,10', '55', '16,5')[0]).toBe('Acidose mista: respiratória e metabólica');
    expect(gaso('7,55', '25', '21,5')[0]).toBe('Alcalose respiratória, perfil agudo');
    expect(gaso('7,47', '25', '17,8')[0]).toBe('Alcalose respiratória, perfil crônico');
    expect(gaso('7,50', '47', '36')[0]).toBe('Alcalose metabólica com compensação respiratória esperada');
    expect(gaso('7,60', '30', '29')[0]).toBe('Alcalose mista: respiratória e metabólica');
    expect(gaso('7,37', '60', '34')[0]).toBe('Acidose respiratória crônica compensada ou distúrbio misto');
    expect(gaso('7,40', '25', '15')[0]).toBe('Alcalose respiratória crônica ou distúrbio misto');
  });

  it('acidose respiratória com componente metabólico', () => {
    expect(gaso('7,14', '70', '23')[0]).toBe('Acidose respiratória com acidose metabólica associada');
    expect(gaso('7,34', '70', '38,5')[0]).toBe('Acidose respiratória com alcalose metabólica associada');
  });

  it('valores que não fecham pedem conferência em vez de sugerir', () => {
    expect(gaso('7,20', '40', '24')).toEqual(['pH, PCO₂ e HCO₃ não combinam entre si']);
  });

  it('sem um dos três valores, ou com um deles absurdo, não sugere ácido-base', () => {
    expect(titulos({ ph: '7,20', pco2: '70' })).toEqual(['Critério de insuficiência respiratória hipercápnica aguda']);
    expect(gaso('720', '70', '26')).toEqual([]);
  });

  it('ânion gap separa o tipo de acidose metabólica', () => {
    expect(gaso('7,25', '26', '11', { na: '140', cl: '118' })[1]).toBe('Tipo: ânion gap normal (hiperclorêmica)');
    const alto = sugerirDisturbios(coluna({ ph: '7,25', pco2: '26', hco3: '11', na: '140', cl: '104', lac: '6' }));
    expect(alto[1]!.titulo).toBe('Tipo: ânion gap alto');
    expect(alto[1]!.considerar).toContain('lactato alto nesta coleta');
    // Exemplo do Manual MSD: gasometria quase normal com ânion gap 25.
    expect(gaso('7,40', '41', '22', { na: '137', cl: '90' })).toEqual(['Possível acidose metabólica escondida, com ânion gap alto']);
    expect(gaso('7,25', '26', '11')).toHaveLength(1);
  });

  it('varredura: pH alterado sempre tem sugestão, do lado certo', () => {
    for (let pco2 = 12; pco2 <= 110; pco2 += 2) {
      for (let hco3 = 4; hco3 <= 50; hco3 += 1) {
        const ph = 6.1 + Math.log10(hco3 / (0.0307 * pco2));
        if (ph < 6.8 || ph > 7.8) continue;
        const [t] = gaso(ph.toFixed(2), String(pco2), String(hco3));
        const arredondado = Number(ph.toFixed(2));
        if (arredondado < 7.35) expect(t, `${ph} ${pco2} ${hco3}`).toMatch(/^Acid(ose|emia)/);
        if (arredondado > 7.45) expect(t, `${ph} ${pco2} ${hco3}`).toMatch(/^Alcal(ose|emia)/);
      }
    }
  });
});

describe('oxigenação e resumo', () => {
  it('hipoxemia e P/F, com a faixa certa nos limites', () => {
    expect(titulos({ po2: '55' })).toEqual(['Critério de insuficiência respiratória hipoxêmica']);
    const faixa = (po2: string) => sugerirDisturbios(coluna({ po2, fio2Gaso: '50' }))[0]?.porque.match(/faixa (\w+)/)?.[1];
    expect([faixa('151'), faixa('150'), faixa('100'), faixa('101')]).toEqual([undefined, 'leve', 'moderada', 'leve']);
    expect(titulos({ po2: '80', fio2Gaso: '80' })).toEqual(['Troca gasosa reduzida: P/F 100']);
  });

  it('críticos primeiro, último valor de cada exame com a data, e nada depois do dia da ficha', () => {
    const r = resumirAlertas(
      {
        valores: { suporte: 'VM + TOT', pplato: '34', peep: '10', pcuff: '25' },
        exames: [coluna({ na: '150', k: '4' }, '2026-03-09'), coluna({ k: '6,5' }), coluna({ k: '2,0' }, '2026-03-11')],
      },
      '2026-03-10',
    );
    expect(r.alertas.map((a) => [a.id, a.texto, a.data])).toEqual([['k', '6,5', '2026-03-10'], ['pplato', '34', null], ['dp', '24', null], ['na', '150', '2026-03-09']]);
    expect(r.criticos).toBe(1);
  });

  it('menor de idade não recebe alerta de adulto', () => {
    const r = resumirAlertas({ valores: { idade: '12', fr: '30' }, exames: [coluna({ k: '6,5' })] }, '2026-03-10');
    expect([r.menorDeIdade, r.alertas.length, r.hipoteses.length]).toEqual([true, 0, 0]);
  });
});
