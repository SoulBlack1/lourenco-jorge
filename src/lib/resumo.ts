import { normalizarBusca } from '../escalas/apresentacao';
import type { AvaliacaoSalva, FiltroPacientes, Paciente, ResumoPaciente } from './tipos-dados';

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

export function filtrarPacientes(resumos: ResumoPaciente[], filtro: FiltroPacientes, busca: string): ResumoPaciente[] {
  const alvo = normalizarBusca(busca);
  return resumos
    .filter((r) => (filtro === 'todos' ? true : filtro === 'reavaliar' ? r.atrasadas > 0 : filtro === 'alta' ? r.paciente.dataAlta !== null : r.paciente.dataAlta === null))
    .filter((r) =>
      !alvo ? true : [r.paciente.prontuario, r.paciente.leito, r.paciente.iniciais].some((t) => t && normalizarBusca(t).includes(alvo)),
    )
    .sort((a, b) => (b.ultima ?? '').localeCompare(a.ultima ?? '') || a.paciente.prontuario.localeCompare(b.paciente.prontuario));
}
