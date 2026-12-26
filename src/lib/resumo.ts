import { normalizarBusca } from '../escalas/apresentacao';
import type { AvaliacaoSalva, FiltroPacientes, Paciente, ResumoPaciente } from './tipos-dados';
import { inicioDoDia } from './validacao';

/*
 * Resumo da lista de pacientes no modo de demonstração. No Supabase, a mesma conta é feita
 * pela view `resumo_pacientes`; mude os dois juntos.
 */

export function resumirPacientes(pacientes: Paciente[], avaliacoes: AvaliacaoSalva[]): ResumoPaciente[] {
  const porPaciente = new Map<string, AvaliacaoSalva[]>();
  for (const a of avaliacoes) {
    if (a.anulacao) continue;
    const lista = porPaciente.get(a.pacienteId);
    if (lista) lista.push(a);
    else porPaciente.set(a.pacienteId, [a]);
  }
  return pacientes.map((paciente) => {
    const lista = porPaciente.get(paciente.id) ?? [];
    const ultima = lista.reduce<string | null>((m, a) => (m === null || a.avaliadoEm > m ? a.avaliadoEm : m), null);
    return { paciente, ultima, escalas: new Set(lista.map((a) => a.escalaId)).size, avaliacoes: lista.length, atrasadas: 0 };
  });
}

/** Quem está internado aparece na ordem dos leitos, como na passagem de plantão. Desfechos e a lista completa, do mais recente. */
export const listaPorLeito = (filtro: FiltroPacientes): boolean => filtro !== 'todos' && filtro !== 'alta';

/** Ordem natural ("UTI 2" antes de "UTI 10"); sem leito, no fim. */
export function porLeito(a: ResumoPaciente, b: ResumoPaciente): number {
  const [x, y] = [a.paciente.leito, b.paciente.leito];
  if (!x !== !y) return x ? -1 : 1;
  return (x ?? '').localeCompare(y ?? '', 'pt-BR', { numeric: true }) || a.paciente.prontuario.localeCompare(b.paciente.prontuario, 'pt-BR', { numeric: true });
}

export function filtrarPacientes(resumos: ResumoPaciente[], filtro: FiltroPacientes, busca: string, agora = new Date()): ResumoPaciente[] {
  const alvo = normalizarBusca(busca);
  const meiaNoite = inicioDoDia(agora);
  const passa: Record<FiltroPacientes, (r: ResumoPaciente) => boolean> = {
    todos: () => true,
    internados: (r) => r.paciente.dataAlta === null,
    semhoje: (r) => r.paciente.dataAlta === null && (r.ultima === null || r.ultima < meiaNoite),
    nunca: (r) => r.paciente.dataAlta === null && r.ultima === null,
    reavaliar: (r) => r.atrasadas > 0,
    alta: (r) => r.paciente.dataAlta !== null,
  };
  return resumos
    .filter(passa[filtro])
    .filter((r) =>
      !alvo ? true : [r.paciente.prontuario, r.paciente.leito, r.paciente.iniciais].some((t) => t && normalizarBusca(t).includes(alvo)),
    )
    .sort((a, b) => (listaPorLeito(filtro) ? porLeito(a, b) : (b.ultima ?? '').localeCompare(a.ultima ?? '') || a.paciente.prontuario.localeCompare(b.paciente.prontuario)));
}
