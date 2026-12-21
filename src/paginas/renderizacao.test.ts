import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import { itensAConferir } from '../escalas/apresentacao';
import { todosOsItens } from '../escalas/pontuacao';
import { escalas } from '../escalas/registro';
import { ListaEscalas } from './ListaEscalas';
import { PaginaEscala } from './PaginaEscala';

/** Renderiza uma rota no servidor (sem navegador) para conferir o HTML gerado. */
function renderizar(caminho: string): string {
  return renderToStaticMarkup(
    createElement(
      MemoryRouter,
      { initialEntries: [caminho] },
      createElement(
        Routes,
        null,
        createElement(Route, { path: '/', element: createElement(ListaEscalas) }),
        createElement(Route, { path: '/escalas/:id', element: createElement(PaginaEscala) }),
      ),
    ),
  );
}

describe('catálogo', () => {
  it('lista todas as escalas', () => {
    const html = renderizar('/');
    for (const e of escalas) expect(html, e.id).toContain(`/escalas/${e.id}"`);
  });

  it('filtra por categoria pela URL', () => {
    const html = renderizar('/?categoria=dor');
    expect(html).toContain('/escalas/bps"');
    expect(html).not.toContain('/escalas/perme"');
  });
});

describe('tela de lançamento de cada escala', () => {
  for (const escala of escalas) {
    it(`${escala.id}: itens, citação e avisos visíveis`, () => {
      const html = renderizar(`/escalas/${escala.id}`);
      for (const item of todosOsItens(escala)) expect(html, item.id).toContain(`id="item-${item.id}"`);
      expect(html).toContain('Autores e referências');
      const marcados = itensAConferir(escala).length;
      expect(html.split('conferir na ficha oficial').length - 1).toBeGreaterThanOrEqual(marcados);
      const texto = html.replaceAll('&quot;', '"').replaceAll('&#x27;', "'").replaceAll('&amp;', '&');
      for (const aviso of escala.avisos ?? []) expect(texto).toContain(aviso);
      expect(html).toContain('painel-resultado');
    });
  }
});
