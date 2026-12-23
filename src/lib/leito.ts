import type { Internacao, MudancasPaciente, PacienteNoPlantao } from './tipos-dados';

/** "Leito 03", "03" e "3" são o mesmo leito; "UTI 1" e "UTI 01" também. */
function chaveDoLeito(leito: string | null): string {
  return (leito ?? '')
    .trim()
    .toLowerCase()
    .replace(/^leito\s+/, '')
    .replace(/\s+/g, ' ')
    .replace(/(^|\D)0+(?=\d)/g, '$1');
}

/** Outros internados que já estão no leito digitado. */
export function outrosNoLeito<T extends Pick<PacienteNoPlantao, 'pacienteId' | 'leito'>>(leito: string, internados: T[], pacienteId: string): T[] {
  const chave = chaveDoLeito(leito);
  return chave === '' ? [] : internados.filter((p) => p.pacienteId !== pacienteId && chaveDoLeito(p.leito) === chave);
}

/** Só o que a pessoa mudou: o que outro profissional tenha corrigido enquanto isso não é desfeito. */
export function mudancasDaInternacao(atual: Pick<Internacao, 'leito' | 'entrada'>, leito: string, entrada: string): MudancasPaciente {
  const mudancas: MudancasPaciente = {};
  if (leito.trim() !== (atual.leito ?? '')) mudancas.leito = leito.trim();
  if (entrada !== (atual.entrada ?? '')) mudancas.dataInternacao = entrada;
  return mudancas;
}
