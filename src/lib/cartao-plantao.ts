import { normalizarBusca } from '../escalas/apresentacao';
import { resumirAlertas, type FaixaUnidade, type Situacao } from '../formularios/alertas';
import { calcularPF, type ColunaExames } from '../formularios/plantao';
import { textoEscala } from '../paginas/plantao/EscalasDoPlantao';
import type { PacienteNoPlantao } from './tipos-dados';
import { diaLocal } from './validacao';

export interface NumeroDoCartao {
  id: string;
  rotulo: string;
  unidade: string;
  /** Como foi digitado; nulo quando a ficha não tem. */
  texto: string | null;
  situacao: Situacao | null;
  critico: boolean;
  /** Dia do valor, quando não é o da ficha: exame ou escala mais antigos não passam por atuais. */
  dia: string | null;
}

/** Sempre os mesmos, na mesma posição: o olho acha o número sem ler o rótulo. */
const DA_FICHA = [
  ['fr', 'FR', 'irpm'],
  ['fio2', 'FiO₂', '%'],
  ['peep', 'PEEP', 'cmH₂O'],
] as const;
const DOS_EXAMES = [
  ['pf', 'P/F', 'mmHg'],
  ['ph', 'pH', ''],
  ['lac', 'LAC', 'mmol/L'],
] as const;
const DAS_ESCALAS = [
  ['rass', 'RASS'],
  ['ims', 'IMS'],
] as const;

export interface ResumoDoCartao {
  numeros: NumeroDoCartao[];
  /** Críticos que não têm lugar na grade. */
  outrosCriticos: string[];
  criticos: number;
}

export function resumoDoCartao(p: PacienteNoPlantao, faixas: FaixaUnidade[], hoje: string): ResumoDoCartao {
  const f = p.ficha;
  // A cor vem da mesma conta da ficha: o cartão nunca diz uma coisa e a ficha outra.
  const resumo = f ? resumirAlertas(f.dados, f.dia, faixas) : null;
  const montar = (id: string, rotulo: string, unidade: string, texto: string | null | undefined, dia: string | null): NumeroDoCartao => {
    const a = resumo?.alertas.find((x) => x.id === id)?.avaliacao;
    return { id, rotulo, unidade, texto: texto?.trim() || null, situacao: a?.situacao ?? null, critico: a?.critico ?? false, dia };
  };
  const colunas = f ? f.dados.exames.filter((e) => e.data <= f.dia).sort((a, b) => b.data.localeCompare(a.data)) : [];
  const numeros = [
    ...DA_FICHA.map(([id, rotulo, unidade]) => montar(id, rotulo, unidade, f?.dados.valores[id], null)),
    ...DOS_EXAMES.map(([id, rotulo, unidade]) => {
      const ler = (e: ColunaExames) => (id === 'pf' ? calcularPF(e) : e.valores[id]?.trim());
      const coluna = colunas.find(ler);
      return montar(id, rotulo, unidade, coluna && ler(coluna), coluna && coluna.data !== f!.dia ? coluna.data : null);
    }),
    ...DAS_ESCALAS.map(([id, rotulo]): NumeroDoCartao => {
      const e = p.escalas[id];
      const dia = e ? diaLocal(new Date(e.em)) : null;
      return { id, rotulo, unidade: '', texto: e ? textoEscala(id, e) : null, situacao: null, critico: false, dia: dia === hoje ? null : dia };
    }),
  ];
  const naGrade = new Set(numeros.map((n) => n.id));
  return {
    numeros,
    outrosCriticos: (resumo?.alertas ?? []).filter((a) => a.avaliacao.critico && !naGrade.has(a.id)).map((a) => `${a.rotulo} ${a.texto} ${a.avaliacao.situacao === 'alto' ? '↑' : '↓'}`.replaceAll(' ', '\u00a0')),
    criticos: resumo?.criticos ?? 0,
  };
}

/** Busca por leito, prontuário ou iniciais. "UTI 3" acha "UTI 03". */
export function passaNaBusca(p: Pick<PacienteNoPlantao, 'leito' | 'prontuario' | 'iniciais'>, busca: string): boolean {
  const limpar = (t: string) => normalizarBusca(t).replace(/(^|\D)0+(?=\d)/g, '$1');
  const alvo = limpar(busca);
  return alvo === '' || [p.leito, p.prontuario, p.iniciais].some((t) => t && (limpar(t).includes(alvo) || normalizarBusca(t).includes(normalizarBusca(busca))));
}
