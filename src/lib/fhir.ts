import { DESFECHOS } from './desfechos';
import type { Bundle, BundleEntry, CodeableConcept, Encounter, Observation, Patient } from '@medplum/fhirtypes';
import { buscarEscala } from '../escalas/registro';
import { avaliarValor, lerValor, perfilDe } from '../formularios/alertas';
import type { FichaNoTempo } from '../formularios/evolucao-plantao';
import { EXAMES, GASOMETRIA, type ColunaExames } from '../formularios/plantao';
import type { AvaliacaoSalva, Internacao } from './tipos-dados';

/*
 * Uma internação em FHIR R4 (Patient, Encounter e Observation), para outro sistema ler.
 * Os tipos vêm de @medplum/fhirtypes (Apache-2.0), usado só na compilação.
 *
 * Saem só números: nenhum texto livre, prontuário, iniciais, leito nem nome de profissional. As datas saem, então o
 * arquivo continua sendo dado pessoal de saúde. Os identificadores são sorteados a cada exportação.
 *
 * Código LOINC só onde ele foi conferido (docs/fhir.md). O resto vai com o nome por extenso, sem código.
 */

const LOINC = 'http://loinc.org';
const UCUM = 'http://unitsofmeasure.org';

interface Medida {
  nome: string;
  loinc?: string;
  /** Código UCUM. */
  unidade: string;
  fator?: number;
}

const VENTILACAO: Record<string, Medida> = {
  fr: { nome: 'Frequência respiratória', loinc: '9279-1', unidade: '/min' },
  peep: { nome: 'PEEP', loinc: '76248-4', unidade: 'cm[H2O]' },
  ps: { nome: 'Pressão de suporte ou controlada', unidade: 'cm[H2O]' },
  fio2: { nome: 'FiO₂ no ventilador ou dispositivo', loinc: '3150-0', unidade: '%' },
  vt: { nome: 'Volume corrente', loinc: '76222-9', unidade: 'mL' },
  fluxo: { nome: 'Fluxo de O₂', loinc: '3151-8', unidade: 'L/min' },
  vm: { nome: 'Volume-minuto', unidade: 'L/min' },
  pplato: { nome: 'Pressão de platô', unidade: 'cm[H2O]' },
  po1: { nome: 'P0.1', unidade: 'cm[H2O]' },
  pcuff: { nome: 'Pressão do cuff', unidade: 'cm[H2O]' },
};
const COLETA: Record<string, Medida> = {
  htc: { nome: 'Hematócrito', loinc: '4544-3', unidade: '%' },
  hb: { nome: 'Hemoglobina', loinc: '718-7', unidade: 'g/dL' },
  leuc: { nome: 'Leucócitos', loinc: '6690-2', unidade: '10*3/uL', fator: 0.001 },
  bastoes: { nome: 'Bastões', loinc: '764-1', unidade: '%' },
  cr: { nome: 'Creatinina', loinc: '2160-0', unidade: 'mg/dL' },
  ur: { nome: 'Ureia', loinc: '3091-6', unidade: 'mg/dL' },
  na: { nome: 'Sódio', loinc: '2951-2', unidade: 'mmol/L' },
  k: { nome: 'Potássio', loinc: '2823-3', unidade: 'mmol/L' },
  cl: { nome: 'Cloro', loinc: '2075-0', unidade: 'mmol/L' },
  ph: { nome: 'pH arterial', loinc: '2744-1', unidade: '[pH]' },
  pco2: { nome: 'PCO₂ arterial', loinc: '2019-8', unidade: 'mm[Hg]' },
  po2: { nome: 'PO₂ arterial', loinc: '2703-7', unidade: 'mm[Hg]' },
  hco3: { nome: 'HCO₃ arterial', loinc: '1960-4', unidade: 'mmol/L' },
  be: { nome: 'Excesso de base arterial', loinc: '1925-7', unidade: 'mmol/L' },
  sao2: { nome: 'SaO₂ arterial', loinc: '2708-6', unidade: '%' },
  lac: { nome: 'Lactato arterial', loinc: '2518-9', unidade: 'mmol/L' },
  fio2Gaso: { nome: 'FiO₂ no momento da coleta', loinc: '3150-0', unidade: '%' },
};
export const MEDIDAS_FHIR = { ventilacao: VENTILACAO, coleta: COLETA };

export interface PedidoFhir {
  internacao: Internacao;
  /** Da mais nova para a mais antiga. */
  fichas: FichaNoTempo[];
  avaliacoes: AvaliacaoSalva[];
}
export interface ResultadoFhir {
  bundle: Bundle;
  observacoes: number;
  /** Valores digitados que não saíram: não são número, ou estão fora do plausível. */
  omitidos: number;
}

const arredondar = (n: number) => Number(n.toPrecision(12));

export function montarFhir({ internacao, fichas, avaliacoes }: PedidoFhir, agora = new Date(), gerarId: () => string = () => crypto.randomUUID()): ResultadoFhir {
  const url = { paciente: `urn:uuid:${gerarId()}`, internacao: `urn:uuid:${gerarId()}` };
  const observacoes: BundleEntry[] = [];
  let omitidos = 0;

  const observar = (codigo: CodeableConcept, categoria: string, quando: string, valor: Pick<Observation, 'valueQuantity' | 'valueInteger' | 'valueCodeableConcept' | 'interpretation'>) => {
    const resource: Observation = {
      resourceType: 'Observation',
      status: 'final',
      category: [{ coding: [{ system: 'http://terminology.hl7.org/CodeSystem/observation-category', code: categoria }] }],
      code: codigo,
      subject: { type: 'Patient', reference: url.paciente },
      encounter: { type: 'Encounter', reference: url.internacao },
      effectiveDateTime: quando,
      ...valor,
    };
    observacoes.push({ fullUrl: `urn:uuid:${gerarId()}`, resource });
  };
  const medir = (id: string, m: Medida, texto: string | undefined, categoria: string, dia: string) => {
    if (!texto?.trim()) return;
    const n = lerValor(id, texto);
    if (n === null || avaliarValor(id, texto)?.situacao === 'conferir') {
      omitidos++;
      return;
    }
    observar({ ...(m.loinc && { coding: [{ system: LOINC, code: m.loinc }] }), text: m.nome }, categoria, dia, {
      valueQuantity: { value: arredondar(n * (m.fator ?? 1)), unit: m.unidade, system: UCUM, code: m.unidade },
    });
  };

  const plantoes = new Map<string, FichaNoTempo>();
  const coletas = new Map<string, ColunaExames>();
  for (const f of fichas) {
    const chave = `${f.dia} ${f.turno}`;
    if (!plantoes.has(chave)) plantoes.set(chave, f);
    for (const c of f.exames) if (!coletas.has(c.data) && Object.values(c.valores).some((v) => v.trim())) coletas.set(c.data, c);
  }
  for (const f of [...plantoes.values()].sort((a, b) => a.dia.localeCompare(b.dia))) {
    if (f.valores.suporte) observar({ text: 'Suporte ventilatório' }, 'procedure', f.dia, { valueCodeableConcept: { text: f.valores.suporte } });
    for (const [id, m] of Object.entries(VENTILACAO)) medir(id, m, f.valores[id], id === 'fr' ? 'vital-signs' : 'procedure', f.dia);
  }
  for (const c of [...coletas.values()].sort((a, b) => a.data.localeCompare(b.data))) {
    for (const { id } of [...EXAMES, ...GASOMETRIA]) medir(id, COLETA[id]!, c.valores[id], id === 'fio2Gaso' ? 'procedure' : 'laboratory', c.data);
  }
  for (const a of avaliacoes) {
    if (a.anulacao || a.internacaoId !== internacao.id) continue;
    const nome = buscarEscala(a.escalaId)?.nome ?? a.escalaId;
    observar({ text: nome }, 'survey', a.avaliadoEm, {
      ...(Number.isInteger(a.pontuacaoTotal) ? { valueInteger: a.pontuacaoTotal } : { valueQuantity: { value: a.pontuacaoTotal } }),
      ...(a.faixaTexto && { interpretation: [{ text: a.faixaTexto }] }),
    });
  }

  const grupo = perfilDe(fichas[0]?.valores ?? {}).grupo;
  const paciente: Patient = { resourceType: 'Patient', ...(grupo && { gender: grupo === 'homem' ? 'male' : 'female' }) };
  const encontro: Encounter = {
    resourceType: 'Encounter',
    status: internacao.alta ? 'finished' : 'in-progress',
    class: { system: 'http://terminology.hl7.org/CodeSystem/v3-ActCode', code: 'IMP', display: 'inpatient encounter' },
    subject: { type: 'Patient', reference: url.paciente },
    ...(internacao.entrada && { period: { start: internacao.entrada, ...(internacao.alta && { end: internacao.alta }) } }),
    ...(internacao.desfecho && { hospitalization: { dischargeDisposition: { text: DESFECHOS[internacao.desfecho].nome } } }),
  };
  return {
    bundle: {
      resourceType: 'Bundle',
      type: 'collection',
      timestamp: agora.toISOString(),
      entry: [{ fullUrl: url.paciente, resource: paciente }, { fullUrl: url.internacao, resource: encontro }, ...observacoes],
    },
    observacoes: observacoes.length,
    omitidos,
  };
}
