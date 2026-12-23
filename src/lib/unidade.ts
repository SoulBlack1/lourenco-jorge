import { checklistDeHoje, pavDaUltima } from '../formularios/pav';
import { camposPlantao, lerVarias } from '../formularios/plantao';
import type { AvaliacaoSalva, Internacao, PacienteNoPlantao, PainelUnidade } from './tipos-dados';
import { diaLocal } from './validacao';

/*
 * Painel da unidade no modo de demonstração. No Supabase, a mesma conta é a função `painel_unidade`;
 * mude os dois juntos.
 */

/** Percentil com interpolação, como `percentile_cont` do Postgres. */
export function medianaDe(valores: number[], fracao = 0.5): number | null {
  if (valores.length === 0) return null;
  const v = [...valores].sort((a, b) => a - b);
  const pos = (v.length - 1) * fracao;
  const base = Math.floor(pos);
  const acima = v[base + 1];
  return acima === undefined ? v[base]! : v[base]! + (acima - v[base]!) * (pos - base);
}

/** Segunda-feira da semana de um dia (AAAA-MM-DD). */
export function segundaDe(dia: string): string {
  const d = new Date(`${dia}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() - ((d.getUTCDay() + 6) % 7));
  return d.toISOString().slice(0, 10);
}

export function resumirUnidade(
  internacoes: Internacao[],
  avaliacoes: AvaliacaoSalva[],
  escalas: string[],
  agora: Date,
  semanas = 12,
): Omit<PainelUnidade, 'comAtraso'> {
  const hoje = diaLocal(agora);
  const comeco = new Date(`${segundaDe(hoje)}T00:00:00Z`);
  comeco.setUTCDate(comeco.getUTCDate() - 7 * (semanas - 1));
  const inicio = comeco.toISOString().slice(0, 10);
  const validas = avaliacoes.filter((a) => !a.anulacao).sort((a, b) => a.avaliadoEm.localeCompare(b.avaliadoEm));
  const abertas = new Set(internacoes.filter((i) => !i.alta).map((i) => i.id));
  const altas = internacoes.filter((i) => i.alta && i.alta >= inicio);

  const porSemana: PainelUnidade['semanas'] = [];
  for (const escala of [...escalas].sort()) {
    const ultimas = new Map<string, Map<string, number>>();
    for (const a of validas) {
      const dia = diaLocal(a.avaliadoEm);
      if (a.escalaId !== escala || dia < inicio || !a.internacaoId) continue;
      const semana = segundaDe(dia);
      ultimas.set(semana, (ultimas.get(semana) ?? new Map<string, number>()).set(a.internacaoId, a.pontuacaoTotal));
    }
    for (const [semana, m] of [...ultimas].sort(([a], [b]) => a.localeCompare(b))) {
      const v = [...m.values()];
      porSemana.push({ escala, semana, media: Math.round((v.reduce((s, n) => s + n, 0) / v.length) * 10) / 10, n: v.length });
    }
  }

  return {
    inicio,
    internados: abertas.size,
    avaliadosHoje: new Set(validas.filter((a) => a.internacaoId && abertas.has(a.internacaoId) && diaLocal(a.avaliadoEm) === hoje).map((a) => a.pacienteId)).size,
    altas: altas.length,
    semanas: porSemana,
    naAlta: [...escalas].sort().map((escala) => {
      const pares = altas
        .map((i) => validas.filter((a) => a.escalaId === escala && a.internacaoId === i.id).map((a) => a.pontuacaoTotal))
        .filter((v) => v.length > 0);
      return {
        escala,
        n: pares.length,
        medianaPrimeira: medianaDe(pares.map((v) => v[0]!)),
        medianaUltima: medianaDe(pares.map((v) => v[v.length - 1]!)),
      };
    }),
  };
}

export interface CargaDaUnidade {
  /** Internados com ficha de hoje: só estes entram nas contagens. */
  comFicha: number;
  suporte: { nome: string; n: number }[];
  mobilidade: { nome: string; n: number }[];
  /** Pacientes com o checklist de PAV fixado e quantos já têm o de hoje. */
  pav: { fixados: number; feitos: number };
}

/**
 * O que as fichas de hoje dizem da unidade, na ordem em que as opções aparecem na ficha.
 * Ficha de outro dia fica de fora: o suporte de ontem pode não ser mais o de agora.
 * Na mobilidade, o paciente conta uma vez, pelo maior nível marcado.
 */
export function cargaDaUnidade(lista: PacienteNoPlantao[], hoje: string): CargaDaUnidade {
  const fichas = lista.flatMap((p) => (p.ficha?.dia === hoje ? [p.ficha.dados.valores] : []));
  const contar = (campo: string, ler: (texto: string) => string[]) => {
    const c = camposPlantao.find((x) => x.id === campo);
    const opcoes = c && 'opcoes' in c ? c.opcoes : [];
    const escolhidas = fichas.map((v) => opcoes.filter((o) => ler(v[campo] ?? '').includes(o)).at(-1));
    return [...opcoes, undefined]
      .map((o) => ({ nome: o ?? 'Não informado na ficha', n: escolhidas.filter((e) => e === o).length }))
      .filter((x) => x.n > 0);
  };
  const fixados = lista.filter((p) => pavDaUltima(p.ficha));
  const pav = { fixados: fixados.length, feitos: fixados.filter((p) => checklistDeHoje(p.escalas, hoje)).length };
  return { pav, comFicha: fichas.length, suporte: contar('suporte', (t) => [t]), mobilidade: contar('mobilidade', lerVarias) };
}
