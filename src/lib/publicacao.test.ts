import { describe, expect, it } from 'vitest';
import texto from '../../vercel.json?raw';

const vercel = JSON.parse(texto) as {
  rewrites: { source: string; destination: string }[];
  headers: { source: string; headers: { key: string; value: string }[] }[];
};
const casa = (origem: string, caminho: string) => new RegExp(`^${origem}$`).test(caminho);
const valores = (caminho: string, chave: string) =>
  vercel.headers.filter((h) => casa(h.source, caminho)).flatMap((h) => h.headers.filter((x) => x.key === chave).map((x) => x.value));

describe('publicação (vercel.json)', () => {
  it('as telas do app abrem pelo endereço', () => {
    for (const c of ['/', '/plantao', '/pacientes/1/avaliar/ims', '/redefinir-senha']) expect(casa(vercel.rewrites[0]!.source, c)).toBe(true);
  });
  it('arquivo do pacote que não existe mais não vira a página do app, que ficaria guardada por um ano', () => {
    expect(casa(vercel.rewrites[0]!.source, '/assets/index-velho.js')).toBe(false);
  });
  it('só os arquivos com código no nome ficam guardados no aparelho', () => {
    expect(valores('/assets/index-abc.js', 'Cache-Control')).toEqual(['public, max-age=31536000, immutable']);
    for (const c of ['/', '/index.html', '/manifest.webmanifest', '/icone.svg']) expect(valores(c, 'Cache-Control')).toEqual([]);
  });
  it('a proteção de conteúdo vale para tudo e não aceita script de fora nem na página', () => {
    for (const c of ['/', '/assets/index-abc.js']) {
      const [csp] = valores(c, 'Content-Security-Policy');
      expect(csp).toContain("script-src 'self';");
      expect(csp).toContain("default-src 'self';");
    }
  });
});
