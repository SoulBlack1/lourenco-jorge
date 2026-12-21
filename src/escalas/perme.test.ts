import { describe, expect, it } from 'vitest';
import { montarRegistro } from '../lib/avaliacoes';
import { perme } from './perme';
import {
  calcularPontuacao,
  pontuacaoMaxima,
  pontuacaoMaximaItem,
  pontuacaoMinima,
  todosOsItens,
  verificarDefinicao,
} from './pontuacao';
import type { ItemOpcoes, Respostas } from './tipos';

function respostasCom(fn: (pontosMax: number) => number): Respostas {
  return Object.fromEntries(todosOsItens(perme).map((i) => [i.id, fn(pontuacaoMaximaItem(i))]));
}

describe('Perme Escore', () => {
  it('tem definição coerente', () => {
    expect(verificarDefinicao(perme)).toEqual([]);
  });

  it('vai de 0 a 32 pontos (Perme 2014; Kawaguchi 2016)', () => {
    expect(pontuacaoMinima(perme)).toBe(0);
    expect(pontuacaoMaxima(perme)).toBe(32);
  });

  it('tem 15 itens numerados em 7 categorias, com 7 e 8 pontuados por lado', () => {
    expect(perme.dominios).toHaveLength(7);
    const numerosBase = new Set(todosOsItens(perme).map((i) => i.numero.replace(/[DE]$/, '')));
    expect([...numerosBase].map(Number).sort((a, b) => a - b)).toEqual(
      Array.from({ length: 15 }, (_, k) => k + 1),
    );
    expect(todosOsItens(perme).filter((i) => /^[78][DE]$/.test(i.numero))).toHaveLength(4);
  });

  it('segue as faixas por item da Tabela 2 de Kawaguchi 2016', () => {
    const maximoPorNumero = Object.fromEntries(todosOsItens(perme).map((i) => [i.numero, pontuacaoMaximaItem(i)]));
    expect(maximoPorNumero).toEqual({
      '1': 2, '2': 1, '3': 1, '4': 1, '5': 1, '6': 1,
      '7D': 1, '7E': 1, '8D': 1, '8E': 1,
      '9': 3, '10': 3, '11': 3, '12': 3, '13': 3, '14': 3, '15': 3,
    });
  });

  it('soma por categoria: mental 3, barreiras 4, força 4, leito 6, transferências 9, marcha 3, resistência 3', () => {
    const porDominio = Object.fromEntries(
      perme.dominios.map((d) => [d.id, d.itens.reduce((s, i) => s + pontuacaoMaximaItem(i), 0)]),
    );
    expect(porDominio).toEqual({
      'estado-mental': 3,
      barreiras: 4,
      'forca-funcional': 4,
      'mobilidade-leito': 6,
      transferencias: 9,
      marcha: 3,
      resistencia: 3,
    });
  });

  it('calcula total mínimo, máximo e um caso intermediário', () => {
    expect(calcularPontuacao(perme, respostasCom(() => 0)).total).toBe(0);
    const maximo = calcularPontuacao(perme, respostasCom((m) => m));
    expect(maximo.total).toBe(32);
    expect(maximo.completa).toBe(true);

    // Paciente acordado, segue comandos, sem VM e sem dor, com dispositivos e infusão,
    // força nas quatro extremidades, assistência nível 2 no leito e nível 1 nas transferências, sem marcha.
    const caso: Respostas = {
      item01_alerta: 2,
      item02_comandos: 1,
      item03_ventilacao: 1,
      item04_dor: 1,
      item05_dispositivos: 0,
      item06_infusao: 0,
      item07_perna_direita: 1,
      item07_perna_esquerda: 1,
      item08_braco_direito: 1,
      item08_braco_esquerdo: 1,
      item09_supino_sentado: 2,
      item10_equilibrio_sentado: 2,
      item11_sentado_em_pe: 1,
      item12_equilibrio_em_pe: 1,
      item13_cama_cadeira: 1,
      item14_marcha: 0,
      item15_distancia_2min: 0,
    };
    expect(calcularPontuacao(perme, caso).total).toBe(2 + 1 + 1 + 1 + 4 + 2 + 2 + 3);
  });

  it('tem todos os textos conferidos com a ficha do anexo de Kawaguchi 2016', () => {
    expect(todosOsItens(perme).filter((i) => !i.textoConferido).map((i) => i.id)).toEqual([]);
    expect(perme.avisos ?? []).toEqual([]);
  });

  it('pontua o item 15 pelas faixas de distância da ficha', () => {
    const item15 = todosOsItens(perme).find((i) => i.id === 'item15_distancia_2min') as ItemOpcoes;
    expect(item15.opcoes.map((o) => [o.pontos, o.rotulo])).toEqual([
      [0, 'Incapaz de deambular ou não avaliado'],
      [1, 'Entre 1 e 15 metros'],
      [2, 'Entre 15 e 30 metros'],
      [3, '30 metros ou mais'],
    ]);
  });

  it('não aceita 2 pontos em item de sim/não', () => {
    expect(() => calcularPontuacao(perme, { item02_comandos: 2 })).toThrow();
  });

  it('cita a escala original e a validação brasileira com PMID e DOI', () => {
    const original = perme.referencias.find((r) => r.papel === 'original');
    const brasileira = perme.referencias.find((r) => r.papel === 'validacao-brasileira');
    expect(original).toMatchObject({ pmid: '24932363', doi: '10.14797/mdcj-10-1-41' });
    expect(brasileira).toMatchObject({ pmid: '28117473', doi: '10.1590/S1806-37562015000000301' });
  });

  it('monta o registro do banco só com avaliação completa e paciente identificado', () => {
    const completas = respostasCom((m) => m);
    expect(() => montarRegistro({ escala: perme, respostas: { item01_alerta: 2 }, pacienteRef: '123' })).toThrow(/incompleta/);
    expect(() => montarRegistro({ escala: perme, respostas: completas, pacienteRef: '  ' })).toThrow(/paciente/);
    expect(montarRegistro({ escala: perme, respostas: completas, pacienteRef: ' 123 ' })).toMatchObject({
      escala_id: 'perme',
      escala_versao: perme.versao,
      paciente_ref: '123',
      pontuacao_total: 32,
      pontuacao_maxima: 32,
      observacoes: null,
    });
  });
});
