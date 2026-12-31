import { describe, expect, it } from 'vitest';
import { arquivosQueFaltam, podar } from '../../vite.podar-css';

const so = (css: string, ...usadas: string[]) => podar(css, new Set(usadas));

describe('poda do CSS do Astryx', () => {
  it('tira a regra de classe que o app não usa e mantém a usada', () => {
    expect(so('.xaaaaaa{color:red}.xbbbbbb:not(#\\#){color:blue}', 'xbbbbbb')).toBe('.xbbbbbb:not(#\\#){color:blue}');
  });
  it('mantém as medidas gerais, mesmo ao lado de uma classe não usada', () => {
    const css = ':root, .xaaaaaa{--text-body-leading:1.4286}';
    expect(so(css)).toBe(css);
  });
  it('não mexe nas classes do app, na fonte nem na ordem das camadas', () => {
    const css = '@layer reset,astryx-base;@font-face{font-family:Inter;src:url("a;b{.woff2")}.botao{color:red}';
    expect(so(css)).toBe(css);
  });
  it('poda dentro de camada e de tela', () => {
    expect(so('@layer astryx-base{@media (hover:hover){.xaaaaaa{color:red}.xbbbbbb{color:blue}}}', 'xbbbbbb')).toBe(
      '@layer astryx-base{@media (hover:hover){.xbbbbbb{color:blue}}}',
    );
  });
});

describe('arquivos do pacote', () => {
  const tela = {
    type: 'chunk' as const,
    fileName: 'assets/index-AAAAAAAA.js',
    code: 'const m=["assets/escala-9c541a1a.css","assets/Ficha-DK0P_t-p.js"]',
  };
  const estilo = {
    type: 'asset' as const,
    fileName: 'assets/escala-9c541a1a.css',
    source: '',
  };
  const ficha = {
    type: 'chunk' as const,
    fileName: 'assets/Ficha-DK0P_t-p.js',
    code: '',
  };

  it('aceita quando tudo o que as telas pedem existe', () => {
    expect(arquivosQueFaltam({ tela, estilo, ficha })).toEqual([]);
  });
  it('acusa o estilo que mudou de nome: sem ele a tela não abre no site', () => {
    expect(
      arquivosQueFaltam({
        tela,
        estilo: { ...estilo, fileName: 'assets/escala-ffffffff.css' },
        ficha,
      }),
    ).toEqual(['assets/escala-9c541a1a.css']);
  });
});
