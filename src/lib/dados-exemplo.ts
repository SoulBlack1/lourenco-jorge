import { calcularPontuacao, ehNumerico, todosOsItens } from '../escalas/pontuacao';
import { buscarEscala } from '../escalas/registro';
import type { DefinicaoEscala, Respostas } from '../escalas/tipos';
import { PROFISSIONAL_DEMO } from './backend-demo';
import type { Desfecho } from './desfechos';
import type { AvaliacaoSalva, Internacao, Paciente } from './tipos-dados';

/*
 * Pacientes e avaliações FICTÍCIOS para o modo de demonstração.
 * As respostas são geradas item a item e o escore sai de `calcularPontuacao`,
 * então cada avaliação de exemplo é uma avaliação válida da escala.
 */

/**
 * Respostas de nível `t` (0 a 1): em cada item escolhe a opção na posição proporcional a `t`
 * (opções em ordem de pontos). Itens medidos usam uma fração do limite do campo.
 */
export function respostasDeNivel(escala: DefinicaoEscala, t: number): Respostas {
  const nivel = Math.min(Math.max(t, 0), 1);
  const respostas: Respostas = {};
  for (const item of todosOsItens(escala)) {
    if (ehNumerico(item)) {
      const bruto = item.minimo + (item.maximo - item.minimo) * nivel * 0.35;
      const casas = (String(item.passo).split('.')[1] ?? '').length;
      respostas[item.id] = Number((Math.round(bruto / item.passo) * item.passo).toFixed(casas));
    } else {
      const ordenadas = [...item.opcoes].sort((a, b) => a.pontos - b.pontos);
      respostas[item.id] = ordenadas[Math.round(nivel * (ordenadas.length - 1))]!.pontos;
    }
  }
  return respostas;
}

interface Plano {
  paciente: Omit<Paciente, 'criadoEm' | 'internacaoId' | 'dataInternacao' | 'dataAlta' | 'desfecho'> & { internadoHaDias: number; altaHaDias?: number };
  /** Dias antes de hoje em que houve avaliação. */
  dias: number[];
  escalas: { id: string; niveis: number[] }[];
}

const PLANOS: Plano[] = [
  {
    paciente: { id: 'exemplo-p1', prontuario: 'DEMO-0001', iniciais: 'AS', leito: 'UTI 03', internadoHaDias: 12 },
    dias: [11, 9, 7, 5, 3, 1],
    escalas: [
      { id: 'rass', niveis: [0.1, 0.25, 0.4, 0.5, 0.5, 0.5] },
      { id: 'perme', niveis: [0.12, 0.25, 0.4, 0.55, 0.68, 0.8] },
      { id: 'ims', niveis: [0.0, 0.1, 0.2, 0.35, 0.5, 0.6] },
      { id: 'mrc-ss', niveis: [0.3, 0.38, 0.5, 0.6, 0.68, 0.75] },
      { id: 'preensao-palmar', niveis: [0.2, 0.25, 0.32, 0.4, 0.48, 0.55] },
    ],
  },
  {
    paciente: { id: 'exemplo-p2', prontuario: 'DEMO-0002', iniciais: 'MR', leito: 'UTI 07', internadoHaDias: 5 },
    dias: [4, 2, 0],
    escalas: [
      { id: 'rass', niveis: [0.2, 0.35, 0.45] },
      { id: 'cam-icu', niveis: [0.9, 0.9, 0.0] },
      { id: 'perme', niveis: [0.1, 0.2, 0.3] },
      { id: 'cpax', niveis: [0.1, 0.18, 0.3] },
    ],
  },
  {
    paciente: { id: 'exemplo-p3', prontuario: 'DEMO-0003', iniciais: null, leito: null, internadoHaDias: 30, altaHaDias: 10 },
    dias: [28, 24, 20, 16, 12],
    escalas: [
      { id: 'perme', niveis: [0.3, 0.45, 0.6, 0.75, 0.9] },
      { id: 'fss-icu', niveis: [0.2, 0.35, 0.55, 0.7, 0.85] },
      { id: 'barthel', niveis: [0.15, 0.3, 0.45, 0.6, 0.8] },
    ],
  },
];

function dataLocal(dias: number, hoje: Date, hora = 0, minuto = 0): Date {
  const d = new Date(hoje.getFullYear(), hoje.getMonth(), hoje.getDate() - dias, hora, minuto);
  return d;
}

function isoData(d: Date): string {
  const p = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

/** Internações já encerradas, sem avaliações: só para a lista por mês da simulação. [entrada, saída] em dias atrás. */
export function gerarSaidasExemplo(hoje = new Date()): { pacientes: Paciente[]; internacoes: Internacao[]; avaliacoes: AvaliacaoSalva[] } {
  const casos: [string, number, number, Desfecho | null][] = [
    ['RA', 14, 3, 'alta_enfermaria'], ['LS', 21, 6, 'obito'], ['TB', 9, 8, 'transferencia'], ['CN', 33, 15, 'alta_hospitalar'],
    ['VG', 44, 36, 'alta_enfermaria'], ['EP', 52, 38, 'alta_enfermaria'], ['HM', 60, 41, 'obito'], ['DF', 47, 45, null],
    ['JC', 80, 68, 'alta_enfermaria'], ['NO', 95, 72, 'transferencia'],
  ];
  const pacientes: Paciente[] = [];
  const internacoes: Internacao[] = [];
  casos.forEach(([iniciais, entrou, saiu, desfecho], n) => {
    const id = `exemplo-s${n + 1}`;
    const base = { leito: null, criadoEm: dataLocal(entrou, hoje, 8).toISOString() };
    const entrada = isoData(dataLocal(entrou, hoje));
    const alta = isoData(dataLocal(saiu, hoje));
    pacientes.push({ id, prontuario: `DEMO-01${String(n + 1).padStart(2, '0')}`, iniciais, internacaoId: `${id}-i1`, dataInternacao: entrada, dataAlta: alta, desfecho, ...base });
    internacoes.push({ id: `${id}-i1`, pacienteId: id, entrada, alta, desfecho, altasDesfeitas: [], ...base });
  });
  return { pacientes, internacoes, avaliacoes: [] };
}

export function gerarDadosExemplo(hoje = new Date()): { pacientes: Paciente[]; internacoes: Internacao[]; avaliacoes: AvaliacaoSalva[] } {
  const pacientes: Paciente[] = [];
  const internacoes: Internacao[] = [];
  const avaliacoes: AvaliacaoSalva[] = [];
  let contador = 0;
  for (const plano of PLANOS) {
    const { internadoHaDias, altaHaDias, ...dados } = plano.paciente;
    const paciente: Paciente = {
      ...dados,
      internacaoId: `${dados.id}-i1`,
      dataInternacao: isoData(dataLocal(internadoHaDias, hoje)),
      dataAlta: altaHaDias === undefined ? null : isoData(dataLocal(altaHaDias, hoje)),
      desfecho: altaHaDias === undefined ? null : 'alta_enfermaria',
      criadoEm: dataLocal(internadoHaDias, hoje, 8).toISOString(),
    };
    pacientes.push(paciente);
    internacoes.push({
      id: `${dados.id}-i1`,
      pacienteId: dados.id,
      leito: paciente.leito,
      entrada: paciente.dataInternacao,
      alta: paciente.dataAlta,
      desfecho: paciente.desfecho,
      criadoEm: paciente.criadoEm,
      altasDesfeitas: [],
    });
    plano.dias.forEach((dia, i) => {
      plano.escalas.forEach(({ id, niveis }, j) => {
        const escala = buscarEscala(id);
        const nivel = niveis[i];
        if (!escala || nivel === undefined) return;
        const respostas = respostasDeNivel(escala, nivel);
        const resultado = calcularPontuacao(escala, respostas);
        // Hoje, a avaliação de exemplo fica de madrugada para não cair no futuro.
        const quando = dia === 0 ? dataLocal(0, hoje, 0, 10 + j) : dataLocal(dia, hoje, 9, 30 + j * 5);
        contador += 1;
        avaliacoes.push({
          id: `exemplo-a${contador}`,
          escalaId: escala.id,
          escalaVersao: escala.versao,
          pacienteId: dados.id,
          internacaoId: paciente.internacaoId,
          respostas,
          pontuacaoTotal: resultado.total,
          pontuacaoMaxima: resultado.maximo,
          faixaTexto: resultado.faixa?.texto ?? null,
          observacoes: i === 0 && j === 0 ? 'Exemplo fictício do modo de demonstração.' : null,
          avaliadoEm: quando.toISOString(),
          avaliadorId: PROFISSIONAL_DEMO.id,
          avaliadorNome: PROFISSIONAL_DEMO.nome,
          anulacao: null,
        });
      });
    });
  }
  return { pacientes, internacoes, avaliacoes };
}
