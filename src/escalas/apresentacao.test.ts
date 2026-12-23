import { describe, expect, it } from 'vitest';
import {
  escalaCombinaComBusca,
  formatarNumero,
  formatarPontosOpcao,
  itensAConferir,
  layoutOpcoes,
  passoNumerico,
  posicaoNaRegua,
  progressoGeral,
  progressoPorDominio,
  reguaDeFaixas,
  resumoResultado,
} from './apresentacao';
import { catalogo, categorias, categoriaDaEscala } from './categorias';
import { buscarEscala, escalas } from './registro';

const escala = (id: string) => {
  const e = buscarEscala(id);
  if (!e) throw new Error(`escala ${id} não registrada`);
  return e;
};

describe('catálogo por categoria', () => {
  it('coloca cada escala registrada em exatamente uma categoria', () => {
    for (const e of escalas) {
      expect(categorias.filter((c) => c.escalas.includes(e.id)), e.id).toHaveLength(1);
    }
  });

  it('não aponta para escala inexistente', () => {
    for (const c of categorias) {
      for (const id of c.escalas) expect(buscarEscala(id), id).toBeDefined();
    }
  });

  it('mostra as 26 escalas no catálogo', () => {
    expect(catalogo().flatMap((g) => g.escalas)).toHaveLength(escalas.length);
    expect(escalas).toHaveLength(27);
  });

  it('acha a categoria de uma escala', () => {
    expect(categoriaDaEscala('rass')?.id).toBe('sedacao-delirium');
    expect(categoriaDaEscala('perme')?.id).toBe('mobilidade-forca');
  });
});

describe('aviso de conferência', () => {
  it('lista os itens marcados como não conferidos', () => {
    expect(itensAConferir(escala('nihss'))).toHaveLength(15);
    expect(itensAConferir(escala('perme'))).toHaveLength(0);
  });
});

describe('progresso', () => {
  it('conta só itens obrigatórios', () => {
    const preensao = escala('preensao-palmar');
    expect(progressoGeral(preensao, {})).toMatchObject({ respondidos: 0, total: 2, obrigatorios: 1, completo: false, fracao: 0 });
    expect(progressoGeral(preensao, { mao_dominante_kg: 20 })).toMatchObject({ completo: true, fracao: 1 });
  });

  it('separa por domínio', () => {
    const perme = escala('perme');
    const p = progressoPorDominio(perme, {});
    expect(p).toHaveLength(perme.dominios.length);
    expect(p.every((d) => !d.completo && d.respondidos === 0)).toBe(true);
  });

  it('item não testável (Cornell) conta quando tem resposta ou marca de não testado', () => {
    const cornell = escala('cornell');
    expect(progressoGeral(cornell, {})).toMatchObject({ obrigatorios: 19, completo: false, fracao: 0 });
    expect(progressoGeral(cornell, { ansiedade: 1 }, ['tristeza']).respondidos).toBe(2);
  });
});

describe('régua de faixas', () => {
  it('não desenha régua para escore por regra nem medida sem teto', () => {
    expect(reguaDeFaixas(escala('cam-icu'))).toBeNull();
    expect(reguaDeFaixas(escala('wifi'))).toBeNull();
    expect(reguaDeFaixas(escala('preensao-palmar'))).toBeNull();
  });

  it('segmentos cabem em 0–100% em todas as escalas com régua', () => {
    for (const e of escalas) {
      const regua = reguaDeFaixas(e);
      if (!regua) continue;
      for (const s of regua) {
        expect(s.inicio, e.id).toBeGreaterThanOrEqual(0);
        expect(s.inicio + s.largura, e.id).toBeLessThanOrEqual(100.0001);
      }
    }
  });

  it('posiciona escores negativos (RASS)', () => {
    const rass = escala('rass');
    const minimo = posicaoNaRegua(rass, -5)!;
    const maximo = posicaoNaRegua(rass, 4)!;
    expect(minimo).toBeGreaterThan(0);
    expect(maximo).toBeLessThan(100);
    expect(posicaoNaRegua(rass, 0)!).toBeGreaterThan(minimo);
  });
});

describe('formatação', () => {
  it('usa vírgula e menos tipográfico', () => {
    expect(formatarNumero(-3)).toBe('−3');
    expect(formatarNumero(12.5)).toBe('12,5');
    expect(formatarPontosOpcao(2, true)).toBe('+2');
    expect(formatarPontosOpcao(2, false)).toBe('2');
  });

  it('resume o tipo de resultado', () => {
    expect(resumoResultado(escala('cam-icu'))).toBe('positivo ou negativo');
    expect(resumoResultado(escala('preensao-palmar'))).toBe('medida em kg');
    expect(resumoResultado(escala('rass'))).toBe('−5 a 4 pontos');
  });
});

describe('controles', () => {
  it('usa cartões quando as opções têm descrição', () => {
    expect(layoutOpcoes(escala('rass').dominios[0]!.itens[0]!)).toBe('cartoes');
  });

  it('usa régua numerada na dor de 0 a 10 e grade compacta no Glasgow do APACHE II', () => {
    expect(layoutOpcoes(escala('dor-numerica').dominios[0]!.itens[0]!)).toBe('regua');
    const glasgowApache = escala('apache-ii').dominios.flatMap((d) => d.itens).find((i) => i.id === 'glasgow');
    expect(glasgowApache && layoutOpcoes(glasgowApache)).toBe('compacto');
  });

  it('passo numérico respeita limites e casas decimais', () => {
    const item = { minimo: 0, maximo: 1, passo: 0.1 };
    expect(passoNumerico(undefined, 1, item)).toBe(0);
    expect(passoNumerico(0.2, 1, item)).toBe(0.3);
    expect(passoNumerico(1, 1, item)).toBe(1);
    expect(passoNumerico(0, -1, item)).toBe(0);
  });

  it('busca ignora acento e caixa', () => {
    expect(escalaCombinaComBusca(escala('cam-icu'), 'confusao')).toBe(true);
    expect(escalaCombinaComBusca(escala('rass'), 'RASS')).toBe(true);
    expect(escalaCombinaComBusca(escala('rass'), 'glasgow')).toBe(false);
  });
});
