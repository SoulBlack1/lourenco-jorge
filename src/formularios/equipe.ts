export interface PessoaNova {
  nome: string;
  email: string;
}

const EMAIL = /[^\s@<>,;:"()]+@[^\s@<>,;:"()]+\.[^\s@<>,;:"()]+/g;
const limpar = (t: string) => t.replace(/[<>,;:"()\t]/g, ' ').replace(/\s+-\s*$|^\s*-\s+/g, ' ').replace(/\s+/g, ' ').trim();

/**
 * Lê e-mails digitados ou colados de qualquer jeito comum: um por linha, separados por vírgula ou ponto e vírgula,
 * com ou sem nome ("Ana Souza, ana@x.org", "Ana <ana@x.org>", "ana@x.org Ana Souza").
 */
export function lerEmails(texto: string): { pessoas: PessoaNova[]; ignoradas: string[] } {
  const pessoas = new Map<string, PessoaNova>();
  const ignoradas: string[] = [];
  for (const linha of texto.split(/\r?\n/)) {
    if (!linha.trim()) continue;
    const achados = [...linha.matchAll(EMAIL)];
    if (achados.length === 0) {
      ignoradas.push(linha.trim());
      continue;
    }
    let fim = 0;
    for (const a of achados) {
      let nome = limpar(linha.slice(fim, a.index));
      fim = a.index + a[0].length;
      if (!nome && achados.length === 1) nome = limpar(linha.slice(fim));
      const email = a[0].replace(/\.+$/, '').toLowerCase();
      if (!pessoas.has(email)) pessoas.set(email, { nome, email });
    }
  }
  return { pessoas: [...pessoas.values()], ignoradas };
}

export interface LinkDeAcesso {
  codigo: string;
  tipo: 'invite' | 'recovery';
}

/** O código vai depois do `#`: não chega ao servidor nem é gasto pela prévia do link no WhatsApp. */
export function urlDoConvite(origem: string, { codigo, tipo }: LinkDeAcesso): string {
  return `${origem}/convite#${new URLSearchParams({ codigo, tipo })}`;
}

export function lerConvite(hash: string): LinkDeAcesso | null {
  const p = new URLSearchParams(hash.replace(/^#/, ''));
  const codigo = p.get('codigo');
  const tipo = p.get('tipo');
  return codigo && (tipo === 'invite' || tipo === 'recovery') ? { codigo, tipo } : null;
}

export function mensagemDoConvite(email: string, url: string): string {
  return `Olá! Este é o seu acesso ao app da fisioterapia do Lourenço Jorge. Abra o link, toque em Começar e crie a sua senha:\n${url}\n\nO link é pessoal, só funciona uma vez e vale por pouco tempo. Depois, entre com o e-mail ${email}.`;
}
