import { describe, expect, it } from 'vitest';
import script from '../../public/tema.js?raw';
import { CHAVE_TEMA, COR_BARRA, lerEscolha, temaDe } from './aparencia';

/** Roda o script da página com um navegador de mentira e devolve o que ele aplicou. */
function abrirPagina(guardado: string | null | 'bloqueado', aparelhoEscuro: boolean) {
  const aplicado: Record<string, string> = {};
  const janela = {
    localStorage: {
      getItem: (chave: string) => {
        if (guardado === 'bloqueado') throw new Error('armazenamento bloqueado');
        return chave === CHAVE_TEMA ? guardado : null;
      },
    },
    matchMedia: () => ({ matches: aparelhoEscuro }),
  };
  const guardar = { setAttribute: (nome: string, valor: string) => void (aplicado[nome] = valor) };
  new Function('window', 'document', script)(janela, { documentElement: guardar, querySelector: () => guardar });
  return { tema: aplicado['data-tema'], barra: aplicado.content };
}

describe('tema claro, escuro e automático', () => {
  it('automático segue o aparelho; claro e escuro valem sempre', () => {
    expect(temaDe('automatico', true)).toBe('escuro');
    expect(temaDe('automatico', false)).toBe('claro');
    expect(temaDe('claro', true)).toBe('claro');
    expect(temaDe('escuro', false)).toBe('escuro');
  });

  it('valor guardado que não existe vira automático', () => {
    for (const v of [null, '', 'dark', 'automatico']) expect(lerEscolha(v)).toBe('automatico');
  });

  it('o script da primeira pintura chega ao mesmo tema que o app', () => {
    for (const guardado of ['claro', 'escuro', 'outro', null])
      for (const aparelho of [true, false]) {
        const tema = temaDe(lerEscolha(guardado), aparelho);
        expect(abrirPagina(guardado, aparelho), `${guardado} ${aparelho}`).toEqual({ tema, barra: COR_BARRA[tema] });
      }
  });

  it('com o armazenamento bloqueado, segue o aparelho', () => {
    expect(abrirPagina('bloqueado', true).tema).toBe('escuro');
    expect(abrirPagina('bloqueado', false).tema).toBe('claro');
  });
});
