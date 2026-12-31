import type { Plugin } from 'vite';

/**
 * O CSS do Astryx traz as classes dos seus 150 componentes. Aqui sai do pacote final toda regra cuja classe
 * (x + código, gerada pelo StyleX) não aparece em nenhum arquivo JavaScript do app. Só vale no build.
 */
const CLASSE = /\.(x[0-9a-z]{5,8})(?![\w-])/g;

export function podar(css: string, usadas: Set<string>): string {
  let saida = '';
  let i = 0;
  while (i < css.length) {
    const abre = css.indexOf('{', i);
    const ponto = css.indexOf(';', i);
    if (abre === -1) return saida + css.slice(i);
    // Instrução sem bloco, como `@layer a, b;`
    if (ponto !== -1 && ponto < abre) {
      saida += css.slice(i, ponto + 1);
      i = ponto + 1;
      continue;
    }
    let fim = abre + 1;
    let aspas = '';
    for (let nivel = 1; nivel > 0 && fim < css.length; fim++) {
      const c = css[fim];
      if (aspas) {
        if (c === '\\') fim++;
        else if (c === aspas) aspas = '';
      } else if (c === '"' || c === "'") aspas = c;
      else if (c === '{') nivel++;
      else if (c === '}') nivel--;
    }
    const cabeca = css.slice(i, abre);
    const corpo = css.slice(abre + 1, fim - 1);
    if (/^\s*@(media|supports|layer|container|scope|starting-style)/.test(cabeca)) {
      const dentro = podar(corpo, usadas);
      if (dentro.trim() || cabeca.trim().startsWith('@layer')) saida += `${cabeca}{${dentro}}`;
    } else {
      // Fica a regra em que alguma das alternativas (`:root, .x1`) serve: não tem classe do Astryx ou usa uma das que o app usa.
      const serve = cabeca.split(',').some((parte) => {
        const classes = [...parte.replace(/:not\([^()]*\)/g, '').matchAll(CLASSE)].map((m) => m[1]!);
        return classes.length === 0 || classes.some((c) => usadas.has(c));
      });
      if (cabeca.trim().startsWith('@') || serve) saida += css.slice(i, fim);
    }
    i = fim;
  }
  return saida;
}

/** FNV-1a: basta para o nome mudar quando o conteúdo muda. */
const codigo = (t: string) => {
  let h = 0x811c9dc5;
  for (let i = 0; i < t.length; i++) h = Math.imul(h ^ t.charCodeAt(i), 0x01000193);
  return (h >>> 0).toString(16).padStart(8, '0');
};

interface Arquivo {
  type: 'chunk' | 'asset';
  code?: string;
  source?: string | Uint8Array;
}

/** Arquivos de `assets/` citados no pacote que não estão nele. No site, a tela que pede um deles não abre. */
export function arquivosQueFaltam(pacote: Record<string, Arquivo & { fileName: string }>): string[] {
  const existem = new Set(Object.values(pacote).map((a) => a.fileName));
  const faltam = new Set<string>();
  for (const a of Object.values(pacote)) {
    const texto = a.type === 'chunk' ? a.code! : /\.(html|css)$/.test(a.fileName) ? String(a.source) : '';
    for (const m of texto.matchAll(/assets\/[\w.-]+-[\w-]{8}\.(?:js|css|woff2)/g)) if (!existem.has(m[0])) faltam.add(m[0]);
  }
  return [...faltam];
}

export function podarAstryx(): Plugin {
  return {
    name: 'podar-astryx',
    apply: 'build',
    enforce: 'post',
    generateBundle: {
      // Depois do próprio Vite: é ele que escreve, no fim, a lista de estilos que cada tela sob demanda pede.
      order: 'post',
      handler(_, pacote) {
        const usadas = new Set<string>();
        for (const a of Object.values(pacote)) if (a.type === 'chunk') for (const m of a.code.matchAll(/(?<![\w-])x[0-9a-z]{5,8}(?![\w-])/g)) usadas.add(m[0]);
        for (const a of Object.values(pacote)) {
          if (a.type !== 'asset' || !a.fileName.endsWith('.css')) continue;
          const css = podar(String(a.source), usadas);
          // O nome leva o código do conteúdo já podado: assim nenhum aparelho fica com a versão antiga guardada.
          const antigo = a.fileName;
          const novo = antigo.replace(/-[\w-]{8}\.css$/, `-${codigo(css)}.css`);
          a.source = css;
          a.fileName = novo;
          for (const b of Object.values(pacote)) {
            if (b.type === 'chunk') b.code = b.code.replaceAll(antigo, novo);
            else if (b.fileName.endsWith('.html')) b.source = String(b.source).replaceAll(antigo, novo);
          }
        }
        const faltam = arquivosQueFaltam(pacote);
        if (faltam.length) this.error(`O pacote pede arquivos que não existem: ${faltam.join(', ')}`);
      },
    },
  };
}
