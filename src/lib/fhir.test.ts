import type { Observation } from '@medplum/fhirtypes';
import { describe, expect, it } from 'vitest';
import { EXAMES, GASOMETRIA } from '../formularios/plantao';
import { MEDIDAS_FHIR, montarFhir } from './fhir';
import { gerarPacientesTeste } from './pacientes-teste';

const AGORA = new Date(2026, 11, 22, 16, 50);
const dados = gerarPacientesTeste(AGORA);
function exportar(caso: string) {
  const internacao = dados.internacoes.find((i) => i.id === `teste-${caso}-i2`)!;
  const fichas = dados.fichas.filter((f) => f.internacaoId === internacao.id).map((f) => ({ dia: f.dia, turno: f.turno, valores: f.dados.valores, exames: f.dados.exames }));
  return montarFhir({ internacao, fichas, avaliacoes: dados.avaliacoes.filter((a) => a.pacienteId === `teste-${caso}`) }, AGORA);
}
const observacoes = (r: ReturnType<typeof exportar>) => r.bundle.entry!.map((e) => e.resource).filter((x): x is Observation => x?.resourceType === 'Observation');

describe('exportação FHIR', () => {
  it('não leva prontuário, iniciais, leito, profissional nem texto livre', () => {
    for (const p of dados.pacientes.filter((x) => x.id !== 'teste-t14')) {
      const texto = JSON.stringify(exportar(p.id.slice(6)).bundle);
      const ficha = dados.fichas.find((f) => f.internacaoId === p.internacaoId)!;
      const v = ficha.dados.valores;
      for (const proibido of [p.prontuario, `"${p.iniciais}"`, p.leito!, p.id, ficha.autor!, v.diagnostico, v.evolucao, v.pendencias, v.dripping, v.hpp].filter(Boolean)) expect(texto, p.id).not.toContain(proibido);
    }
  });
  it('toda referência aponta para um recurso do arquivo, e cada endereço é único', () => {
    const { bundle } = exportar('t01');
    const enderecos = bundle.entry!.map((e) => e.fullUrl!);
    expect(new Set(enderecos).size).toBe(enderecos.length);
    for (const o of observacoes(exportar('t01'))) expect(o.subject!.reference).toMatch(/^urn:uuid:/);
    for (const e of bundle.entry!.slice(1)) expect(enderecos).toContain((e.resource as Observation).subject!.reference);
  });
  it('converte unidades: leucócitos em milhares, vírgula decimal, sexo', () => {
    const r = exportar('t01');
    const achar = (code: string) => observacoes(r).filter((o) => o.code.coding?.[0]?.code === code).at(-1)!.valueQuantity;
    expect(achar('6690-2')).toEqual({ value: 17.5, unit: '10*3/uL', system: 'http://unitsofmeasure.org', code: '10*3/uL' });
    expect(achar('2744-1')).toMatchObject({ value: 7.24, code: '[pH]' });
    expect(r.bundle.entry![0]!.resource).toEqual({ resourceType: 'Patient', gender: 'male' });
  });
  it('valor que parece erro de digitação fica de fora e é contado', () => {
    const r = exportar('t12');
    expect(r.omitidos).toBe(1);
    expect(observacoes(r).filter((o) => o.code.text === 'Potássio').map((o) => o.valueQuantity!.value)).not.toContain(45);
  });
  it('avaliação anulada não sai', () => {
    const internacao = dados.internacoes.find((i) => i.id === 'teste-t09-i2')!;
    const [a] = dados.avaliacoes.filter((x) => x.internacaoId === internacao.id);
    const r = montarFhir({ internacao, fichas: [], avaliacoes: [{ ...a!, anulacao: { motivo: 'erro', autorNome: null, anuladaEm: '' } }] });
    expect(r.observacoes).toBe(0);
  });
  it('todo exame da ficha tem mapeamento', () => expect(Object.keys(MEDIDAS_FHIR.coleta).sort()).toEqual([...EXAMES, ...GASOMETRIA].map((e) => e.id).sort()));
});
