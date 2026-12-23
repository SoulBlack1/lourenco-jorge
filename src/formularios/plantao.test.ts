import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { criarBackendDemo } from '../lib/backend-demo';
import { ErroFichaMudou } from '../lib/erros';
import { ordenarPorLeito } from '../lib/validacao';
import { quandoFoi } from '../paginas/plantao/EscalasDoPlantao';
import { FichaImpressa } from '../paginas/plantao/FichaImpressa';
import {
  calcularMecanica,
  calcularPF,
  camposPlantao,
  colunasDeExames,
  diasDesde,
  examesForaDoPlantao,
  fichaAtual,
  fichaDePartida,
  iniciarFicha,
  LARGURAS,
  secoesPlantao,
  textoDaFicha,
  tresDias,
  validarPlantao,
  versaoDoPlantao,
  type FichaPlantao,
} from './plantao';

const ficha: FichaPlantao = {
  id: 'f1',
  dia: '2026-03-10',
  turno: '24h',
  autor: 'Ana',
  criadoEm: '2026-03-10T20:00:00Z',
  dados: {
    valores: { diagnostico: 'Pneumonia', dataTot: '2026-03-01', peep: '8', evolucao: 'conduta de ontem', pendencias: 'repetir RX', mobilidade: 'Poltrona · Ortostatismo' },
    exames: [{ data: '2026-03-10', valores: { hb: '9,1', po2: '90', fio2Gaso: '30' } }],
    escalas: {},
  },
};

describe('ficha nova a partir da anterior', () => {
  it('no plantão seguinte, história e pendências seguem; ventilador e condutas recomeçam vazios', () => {
    const { valores, exames } = iniciarFicha(ficha, '2026-03-11', '24h');
    expect(valores).toEqual({ diagnostico: 'Pneumonia', dataTot: '2026-03-01', pendencias: 'repetir RX' });
    expect(exames.map((e) => e.data)).toEqual(['2026-03-09', '2026-03-10', '2026-03-11']);
    expect(exames[1]!.valores.hb).toBe('9,1');
    expect(exames[2]!.valores).toEqual({});
  });

  it('no mesmo dia e turno, continua tudo; em outro turno, renova', () => {
    expect(iniciarFicha(ficha, '2026-03-10', '24h').valores).toEqual(ficha.dados.valores);
    expect(iniciarFicha(ficha, '2026-03-10', 'noite').valores.peep).toBeUndefined();
  });

  it('atravessa a virada do mês', () => expect(tresDias('2026-03-01')).toEqual(['2026-02-27', '2026-02-28', '2026-03-01']));
  it('os ids dos campos não se repetem', () => expect(new Set(camposPlantao.map((c) => c.id)).size).toBe(camposPlantao.length));
});

describe('várias versões, da última salva para a primeira', () => {
  const versao = (id: string, dia: string, turno: FichaPlantao['turno'], exames: FichaPlantao['dados']['exames'] = []): FichaPlantao => ({ ...ficha, id, dia, turno, dados: { valores: { peep: id }, exames, escalas: {} } });
  // Ontem foi completada depois de hoje ser salva.
  const fichas = [versao('ontem2', '2026-03-10', '24h', [{ data: '2026-03-10', valores: { hb: '9' } }]), versao('hoje', '2026-03-11', '24h', [{ data: '2026-03-11', valores: { hb: '8,2' } }]), versao('ontem1', '2026-03-10', '24h')];

  it('a atual é a do dia mais recente, e não a última salva', () => {
    expect(fichaAtual(fichas)!.id).toBe('hoje');
    expect(fichaAtual([])).toBeNull();
  });

  it('o plantão escolhido abre a versão dele; plantão novo parte do anterior, nunca de um posterior', () => {
    expect(versaoDoPlantao(fichas, '2026-03-10', '24h')!.id).toBe('ontem2');
    expect(iniciarFicha(fichaDePartida(fichas, '2026-03-10', '24h'), '2026-03-10', '24h').valores.peep).toBe('ontem2');
    expect(fichaDePartida(fichas, '2026-03-12', '24h')!.id).toBe('hoje');
    expect(fichaDePartida(fichas, '2026-03-09', '24h')).toBeNull();
    expect(fichaDePartida([versao('n', '2026-03-11', 'noite')], '2026-03-11', 'dia')).toBeNull();
  });

  it('exame digitado sobrevive a trocar o dia e voltar, e avisa quando fica fora', () => {
    const digitados = { '2026-03-11': { hb: '7,9' } };
    expect(colunasDeExames(fichas, digitados, '2026-03-10').map((c) => c.data)).toEqual(['2026-03-08', '2026-03-09', '2026-03-10']);
    expect(examesForaDoPlantao(digitados, '2026-03-10')).toEqual(['2026-03-11']);
    expect(colunasDeExames(fichas, digitados, '2026-03-11').at(-1)!.valores.hb).toBe('7,9');
    expect(examesForaDoPlantao(digitados, '2026-03-11')).toEqual([]);
  });

  it('apagar um exame digitando por cima vale; sem digitar, vem a última versão com aquela data', () => {
    expect(colunasDeExames(fichas, {}, '2026-03-11').map((c) => c.valores.hb)).toEqual([undefined, '9', '8,2']);
    expect(colunasDeExames(fichas, { '2026-03-11': { hb: '' } }, '2026-03-11').at(-1)!.valores.hb).toBe('');
  });

  it('a ficha em texto só traz o que foi preenchido', () => {
    expect(textoDaFicha(ficha)).toContain('Plantão de 10/03/2026, 24 horas');
    expect(textoDaFicha(ficha)).toContain('Exames de 10/03/2026: Hb 9,1, PO₂ 90');
    expect(textoDaFicha({ dia: '2026-03-10', turno: '24h', dados: { valores: { peep: ' ' }, exames: [] } })).toBe('');
  });
});

describe('contas e conferência', () => {
  it('DP, complacência e P/F só com todos os valores', () => {
    expect(calcularMecanica({ pplato: '22', peep: '10', vt: '420' }).map((c) => c.valor)).toEqual(['12 cmH₂O', '35 mL/cmH₂O']);
    expect(calcularMecanica({ peep: '10', vt: '420' })).toEqual([]);
    expect(calcularMecanica({ pplato: '10', peep: '10', vt: '420' })).toEqual([]);
    expect(calcularPF({ data: '', valores: { po2: '90', fio2Gaso: '30' } })).toBe('300');
    expect(calcularPF({ data: '', valores: { po2: '90' } })).toBeNull();
    expect(calcularPF({ data: '', valores: { po2: '90', fio2Gaso: '0,3' } })).toBeNull();
  });
  it('conta os dias corridos do tubo', () => {
    expect(diasDesde('2026-03-01', '2026-03-11')).toBe(10);
    expect(diasDesde('2026-03-12', '2026-03-11')).toBeNull();
  });
  it('recusa número impossível e data depois do plantão', () => {
    const e = validarPlantao({ valores: { fio2: '3', peep: 'x', po1: '-1,5', dataTot: '2026-03-12' }, exames: [] }, '2026-03-11');
    expect(Object.keys(e).sort()).toEqual(['dataTot', 'fio2', 'peep']);
  });
  it('ordena leito 4 antes do 10', () => {
    const l = ['UTI 10', null, 'UTI 4'].map((leito, i) => ({ leito, prontuario: String(i) }));
    expect(ordenarPorLeito(l).map((x) => x.leito)).toEqual(['UTI 4', 'UTI 10', null]);
  });
});

describe('layout e datas das escalas', () => {
  it('toda célula tem largura, e nenhum id sobra', () => expect(Object.keys(LARGURAS).sort()).toEqual(camposPlantao.map((c) => c.id).sort()));
  it('as linhas fecham sem buraco no celular e na tela larga', () => {
    for (const [i, colunas] of [6, 12].entries())
      for (const s of secoesPlantao) {
        let x = 0;
        for (const c of s.campos) {
          if (c.grupo) x = 0;
          x += LARGURAS[c.id]![i]!;
          expect(x, `${c.id} em ${colunas} colunas`).toBeLessThanOrEqual(colunas);
          if (x === colunas) x = 0;
        }
      }
  });
  it('escala antiga é marcada; o dia vale no fuso do hospital', () => {
    expect(quandoFoi('2026-03-11T02:30:00Z', '2026-03-10')).toMatchObject({ antiga: false });
    expect(quandoFoi('2026-03-11T02:30:00Z', '2026-03-11').texto).toMatch(/^Ontem/);
    expect(quandoFoi('2026-03-05T12:00:00Z', '2026-03-10')).toEqual({ texto: 'Há 5 dias', antiga: true });
  });
});

describe('impressão', () => {
  it('traz os dados, os dias de tubo e o P/F, com o nome em branco', () => {
    const html = renderToStaticMarkup(createElement(FichaImpressa, { ficha, paciente: { prontuario: 'X-1', iniciais: null, leito: 'UTI 4' }, escalas: { ims: { valor: 1, faixa: null, em: '2026-03-10T10:00:00Z', maximo: 3 } } }));
    for (const t of ['01/03/2026 (há 9 dias)', '>300 ↓<', '(X) Poltrona', '( ) No leito', 'imp-linha', 'IMS máximo na internação:</b> 3']) expect(html).toContain(t);
  });
});

describe('gravação', () => {
  it('guarda versões, não duplica no reenvio e avisa quando há versão mais nova', async () => {
    const m = new Map<string, string>();
    const b = criarBackendDemo({ armazenamento: { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => void m.set(k, v), removeItem: (k) => void m.delete(k) }, agora: () => new Date('2026-03-11T15:00:00Z') });
    await b.entrar('', '');
    const p = await b.criarPaciente({ prontuario: '1', dataInternacao: '2026-03-01' });
    const nova = { id: 'a', pacienteId: p.id, internacaoId: p.internacaoId!, anteriorId: null, dia: '2026-03-11', turno: '24h' as const, dados: ficha.dados };
    await b.salvarFicha(nova);
    await b.salvarFicha(nova);
    await expect(b.salvarFicha({ ...nova, id: 'b' })).rejects.toBeInstanceOf(ErroFichaMudou);
    await b.salvarFicha({ ...nova, id: 'b', anteriorId: 'a' });
    await expect(b.salvarFicha({ ...nova, id: 'c', anteriorId: 'b', dia: '2026-02-20' })).rejects.toThrow(/fora da internação/);
    expect((await b.listarFichas(p.internacaoId!)).map((f) => f.id)).toEqual(['b', 'a']);
    expect((await b.listarPlantao())[0]!.ficha!.id).toBe('b');
    await b.salvarFicha({ ...nova, id: 'ontem', anteriorId: 'b', dia: '2026-03-10' });
    expect((await b.listarPlantao())[0]!.ficha!.id).toBe('b');
    await b.salvarFicha({ ...nova, id: 'd', anteriorId: 'ontem' });
    expect((await b.listarPlantao())[0]!.ficha!.id).toBe('d');
    await b.registrarAlta(p.internacaoId!, '2026-03-11');
    expect(await b.listarPlantao()).toEqual([]);
  });
});
