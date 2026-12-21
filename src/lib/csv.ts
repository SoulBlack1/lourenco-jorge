export type CelulaCsv = string | number | null | undefined;

/** Texto que o Excel leria como fórmula ganha um apóstrofo na frente. Números passam como estão. */
function celula(v: CelulaCsv): string {
  if (v === null || v === undefined) return '';
  if (typeof v === 'number') return String(v).replace('.', ',');
  const seguro = /^[=+\-@\t\r]/.test(v) ? `'${v}` : v;
  return /[";\n\r]/.test(seguro) ? `"${seguro.replaceAll('"', '""')}"` : seguro;
}

/** CSV para o Excel em português: `;`, vírgula decimal e UTF-8 com BOM. */
export function montarCsv(cabecalho: string[], linhas: CelulaCsv[][]): string {
  return `\uFEFF${[cabecalho, ...linhas].map((l) => l.map(celula).join(';')).join('\r\n')}\r\n`;
}

export function baixarTexto(nome: string, conteudo: string, tipo = 'text/csv;charset=utf-8'): void {
  const url = URL.createObjectURL(new Blob([conteudo], { type: tipo }));
  const a = document.createElement('a');
  a.href = url;
  a.download = nome;
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
