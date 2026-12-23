import { describe, expect, it } from 'vitest';
import { resumoPorEscala } from '../escalas/evolucao';
import { buscarEscala } from '../escalas/registro';
import { gerarDadosExemplo } from '../lib/dados-exemplo';
import type { Paciente } from '../lib/tipos-dados';
import type { FichaPlantao } from './plantao';
import { alertasNoSbar, preencherSbar, secoesSbar, textoSbar } from './sbar';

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

const ficha: FichaPlantao = {
  id: 'f', dia: '2026-03-10', turno: '24h', autor: null, criadoEm: '',
  dados: {
    escalas: {},
    valores: { fr: '32', suporte: 'Cateter nasal de alto fluxo', mobilidade: 'No leito · Poltrona', secrecao: 'Sim', hd: 'Não', tre: '09/03, falha por fadiga' },
    exames: [{ data: '2026-03-09', valores: { k: '5,5' } }, { data: '2026-03-10', valores: { ph: '7,47', po2: '54', fio2Gaso: '60' } }],
  },
};
const paciente = { prontuario: 'X-1', leito: null, dataInternacao: null, dataAlta: null } as Paciente;

describe('SBAR com a ficha de plantão', () => {
  it('leva os críticos antes dos outros, com faixa e dia da coleta, e sem hipótese diagnóstica', () => {
    const [criticos, outros] = alertasNoSbar(ficha);
    expect(criticos).toMatch(/^Valores críticos \(ficha de 10\/03\): FR 32 irpm, acima \(ref\. 12 a 20\)/);
    expect(criticos).toContain('PO₂ 54 mmHg, abaixo (ref. 80 a 100; coleta de 10/03)');
    expect(criticos).toContain('P/F 90 mmHg');
    expect(outros).toContain('K 5,5 mEq/L, acima (ref. 3,5 a 5; coleta de 09/03)');
    expect(textoSbar(preencherSbar(paciente, [], [], new Date(), ficha))).not.toMatch(/SDRA|insuficiência|alcalose/i);
  });
  it('usa a faixa da unidade e diz isso', () => {
    const faixa = { variavel: 'fr', grupo: 'todos' as const, idadeDe: null, criticoAte: null, de: 12, ate: 30, criticoDesde: 40, fonte: 'protocolo', definidaPor: 'x', definidaEm: '' };
    expect(alertasNoSbar(ficha, [faixa]).join()).toContain('FR 32 irpm, acima (ref. 12 a 30, da unidade)');
  });
  it('menor de 18 anos não recebe alerta com faixa de adulto', () => {
    expect(alertasNoSbar({ ...ficha, dados: { ...ficha.dados, valores: { ...ficha.dados.valores, idade: '12' } } })).toEqual([]);
  });
  it('leva mobilidade, secreção, hemodiálise e TRE; ficha vazia não cria campo', () => {
    const v = preencherSbar(paciente, [], [], new Date(), ficha);
    expect(v.avaliacao).toContain('No plantão (ficha de 10/03): mobilidade: No leito, Poltrona; secreção traqueal: Sim; hemodiálise: Não');
    expect(v.dispositivos).toContain('TRE: 09/03, falha por fadiga');
    const vazia = { ...ficha, dados: { valores: {}, exames: [], escalas: {} } };
    expect(textoSbar(preencherSbar(paciente, [], [], new Date(), vazia))).not.toContain('Avaliação');
  });
  it('não diz melhora nem piora quando os itens respondidos mudaram', () => {
    const agora = new Date('2026-12-21T15:00:00Z');
    const { pacientes, avaliacoes } = gerarDadosExemplo(agora);
    const p = pacientes[0]!;
    const perme = resumoPorEscala(avaliacoes.filter((a) => a.pacienteId === p.id), buscarEscala).filter((r) => r.escala.id === 'perme');
    expect(preencherSbar(p, perme, [], agora).avaliacao).toMatch(/\((melhora|piora)\)/);
    const texto = preencherSbar(p, perme.map((r) => ({ ...r, ultimaComparavel: false })), [], agora).avaliacao;
    expect(texto).not.toMatch(/melhora|piora/);
    expect(texto).toContain('(itens respondidos diferentes)');
  });
});
