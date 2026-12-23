import type { EscalaNoPlantao, FichaPlantao, Turno } from './plantao';
import { BUNDLE_PAV } from '../escalas/bundle-pav';
import { diaLocal } from '../lib/validacao';

/*
 * Checklist de prevenção de PAV preso ao paciente em ventilação mecânica invasiva.
 *
 * Regra da equipe: entrou em VM, o checklist fica fixado e só sai quando o paciente é extubado.
 * Ninguém liga nem desliga à mão: a situação sai das fichas de plantão, da mais antiga para a mais nova.
 *  - Entra: Ventilação "VM + TOT" ou "VM + TQT", ou tubo com data e sem extubação depois dele.
 *  - Sai, com tubo: Data da EOT igual ou posterior ao tubo, e a Ventilação já fora da VM.
 *  - Sai, com traqueostomia: não há extubação; sai quando a ficha registra a Ventilação fora da VM.
 * VM registrada por engano se corrige na própria ficha: vale a última versão de cada dia e turno.
 */

export interface SituacaoPav {
  via: 'TOT' | 'TQT';
  /** Dia do tubo, ou da primeira ficha em VM. */
  desde: string;
  /** Saiu da VM na ficha, mas falta a data da extubação. */
  faltaEot: boolean;
}

type FichaLida = Pick<FichaPlantao, 'dia' | 'turno' | 'criadoEm'> & { dados: { valores: Record<string, string> } };

const maior = (...datas: (string | undefined)[]) => datas.filter((d): d is string => !!d).sort().at(-1);

/** `fichas` em qualquer ordem; `naTela` é a ficha ainda não salva, que vale no lugar da versão do mesmo plantão. */
export function situacaoPav(fichas: FichaLida[], naTela?: { dia: string; turno: Turno; valores: Record<string, string> }): SituacaoPav | null {
  const porPlantao = new Map<string, FichaLida>();
  const todas = naTela ? [...fichas, { dia: naTela.dia, turno: naTela.turno, criadoEm: '9999', dados: { valores: naTela.valores } }] : fichas;
  for (const f of [...todas].sort((a, b) => a.criadoEm.localeCompare(b.criadoEm))) porPlantao.set(`${f.dia} ${f.turno}`, f);
  const emOrdem = [...porPlantao.values()].sort((a, b) => a.dia.localeCompare(b.dia) || a.criadoEm.localeCompare(b.criadoEm));

  let atual = null as SituacaoPav | null;
  for (const { dia, dados } of emOrdem) {
    const v = dados.valores;
    const suporte = v.suporte?.trim() ?? '';
    const emVm = suporte.startsWith('VM +');
    const tubo = maior(v.dataTot, v.dataReiot);
    const extubadoDepoisDe = (data: string) => !!v.dataEot && v.dataEot >= data;
    const traqueo = !!v.dataTqt && v.dataTqt >= (tubo ?? v.dataTqt);
    if (emVm) {
      const inicio = tubo && !extubadoDepoisDe(tubo) ? tubo : dia;
      atual = { via: suporte === 'VM + TQT' ? 'TQT' : 'TOT', desde: atual?.desde ?? inicio, faltaEot: false };
      continue;
    }
    if (!atual) {
      if (!tubo || traqueo || extubadoDepoisDe(tubo)) continue;
      atual = { via: 'TOT', desde: tubo, faltaEot: false };
    }
    const via: SituacaoPav['via'] = atual.via === 'TQT' || (v.dataTqt && v.dataTqt >= atual.desde) ? 'TQT' : 'TOT';
    const saiu: boolean = via === 'TQT' ? suporte !== '' : extubadoDepoisDe(maior(tubo, atual.desde)!);
    atual = saiu ? null : { ...atual, via, faltaEot: via === 'TOT' && suporte !== '' };
  }
  return atual;
}

/** Na lista do plantão só vem a última ficha: ela já traz a situação calculada ao salvar; a de antes desta versão é calculada aqui. */
export function pavDaUltima(ficha: FichaPlantao | null): SituacaoPav | null {
  if (!ficha) return null;
  return ficha.dados.pav === undefined ? situacaoPav([ficha]) : ficha.dados.pav;
}

/** Checklist de hoje, se já foi feito. */
export function checklistDeHoje(escalas: Record<string, EscalaNoPlantao>, hoje: string): EscalaNoPlantao | null {
  const e = escalas[BUNDLE_PAV];
  return e && diaLocal(e.em) === hoje ? e : null;
}
