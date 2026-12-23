import { describe, expect, it, vi } from 'vitest';
import html from '../../index.html?raw';
import textoManifesto from '../../public/manifest.webmanifest?raw';

const publicos = Object.keys(import.meta.glob('/public/*'));

describe('celular', () => {
  it('o deslizante não aparece em tela de toque: rolar por cima dele trocava o valor', async () => {
    // O Vitest entrega CSS vazio no import; por isso a leitura direta.
    const { readFileSync } = await vi.importActual<{ readFileSync(caminho: string, formato: 'utf8'): string }>('node:fs');
    const css = readFileSync('src/estilos.css', 'utf8');
    const toque = css.slice(css.indexOf('@media (pointer: coarse)'));
    expect(toque.slice(0, toque.indexOf('\n}'))).toMatch(/\.deslizante \{ display: none; \}/);
  });

  it('o app se instala: a página aponta para arquivos que existem', () => {
    const manifesto = JSON.parse(textoManifesto) as { icons: { src: string }[] };
    const caminhos = [...html.matchAll(/<link rel="(?:manifest|icon|apple-touch-icon)" href="([^"]+)"/g)].map((m) => m[1]!);
    expect(caminhos).toHaveLength(3);
    for (const c of [...caminhos, ...manifesto.icons.map((i) => i.src)]) expect(publicos).toContain(`/public${c}`);
  });
});
