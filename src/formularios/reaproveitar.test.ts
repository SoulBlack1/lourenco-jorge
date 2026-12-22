import { describe, expect, it } from 'vitest';
import { buscarEscala } from '../escalas/registro';
import { todosOsItens, validarRespostas } from '../escalas/pontuacao';
import type { EscalaNoPlantao, FichaPlantao } from './plantao';
import { secoesPlantao } from './plantao';
import { aplicarSugestoes, camposParaRepetir, escalasQueFaltam, ESCALAS_COM_REAPROVEITAMENTO, primeiraFicha, proximoSemFicha, sbarDaFicha, sugestoesParaEscala, type FonteEscala } from './reaproveitar';

const QUANDO = new Date('2026-03-10T15:00:00Z');
const rass = (valor: number, em: string): Record<string, EscalaNoPlantao> => ({ rass: { valor, faixa: null, em, maximo: valor } });
const fonte = (valores: Record<string, string>, escalas = {}, dia = '2026-03-10'): FonteEscala => ({ valores, dia, escalas });
const pontos = (id: string, f: FonteEscala, quando = QUANDO) => sugestoesParaEscala(id, f, quando).map((s) => s.pontos);

describe('dados que entram sozinhos nas escalas', () => {
  it('idade cai na faixa certa, inclusive nos limites', () => {
    for (const [idade, apache, curb] of [['44', 0, 0], ['45', 2, 0], ['54', 2, 0], ['55', 3, 0], ['64', 3, 0], ['65', 5, 1], ['74', 5, 1], ['75', 6, 1]] as const) {
      expect(pontos('apache-ii', fonte({ idade })), idade).toEqual([apache]);
      expect(pontos('curb-65', fonte({ idade })), idade).toEqual([curb]);
    }
    for (const idade of ['', 'x', '44,5', '300']) expect(pontos('apache-ii', fonte({ idade }))).toEqual([]);
  });

  it('CAM-ICU usa a RASS só das últimas 2 horas', () => {
    expect(pontos('cam-icu', fonte({}, rass(-2, '2026-03-10T14:00:00Z')))).toEqual([1]);
    expect(pontos('cam-icu', fonte({}, rass(0, '2026-03-10T14:00:00Z')))).toEqual([0]);
    expect(pontos('cam-icu', fonte({}, rass(-2, '2026-03-10T12:59:00Z')))).toEqual([]);
    expect(pontos('cam-icu', fonte({}, rass(-2, '2026-03-10T15:01:00Z')))).toEqual([]);
  });

  it('Perme usa a ventilação só da ficha do mesmo dia e só sem dúvida', () => {
    expect(pontos('perme', fonte({ suporte: 'VM + TOT' }))).toEqual([0]);
    expect(pontos('perme', fonte({ suporte: 'Ar ambiente' }))).toEqual([1]);
    expect(pontos('perme', fonte({ suporte: 'Máscara' }))).toEqual([]);
    expect(pontos('perme', fonte({ suporte: 'VM + TOT' }, {}, '2026-03-09'))).toEqual([]);
  });

  it('toda sugestão é uma resposta válida, e data em branco não sugere nada', () => {
    const f = fonte({ idade: '70', suporte: 'VNI' }, rass(1, '2026-03-10T14:30:00Z'));
    for (const id of ESCALAS_COM_REAPROVEITAMENTO) {
      const s = sugestoesParaEscala(id, f, QUANDO);
      expect(s).toHaveLength(1);
      validarRespostas(buscarEscala(id)!, { [s[0]!.itemId]: s[0]!.pontos });
      expect(sugestoesParaEscala(id, f, new Date(''))).toEqual([]);
    }
    const item = todosOsItens(buscarEscala('perme')!).find((i) => i.id === 'item03_ventilacao')!;
    expect('opcoes' in item && item.opcoes.find((o) => o.pontos === 0)!.rotulo).toBe('Sim');
  });

  it('não troca o que o profissional respondeu e tira o dado do paciente anterior', () => {
    const s = [{ itemId: 'idade', pontos: 1, origem: 'x' }];
    expect(aplicarSugestoes({ idade: 0 }, {}, s)).toEqual({ respostas: { idade: 0 }, automaticos: {} });
    expect(aplicarSugestoes({ idade: 1, fr: 1 }, { idade: 'outro paciente' }, [])).toEqual({ respostas: { fr: 1 }, automaticos: {} });
  });
});

const ficha: FichaPlantao = {
  id: 'f', dia: '2026-03-10', turno: '24h', autor: null, criadoEm: '',
  dados: { exames: [], escalas: {}, valores: { diagnostico: 'Pneumonia', hpp: 'HAS', suporte: 'VM + TOT', peep: '8', fio2: '40', dataTot: '2026-03-08', dripping: 'Noradrenalina', pendencias: 'Repetir RX' } },
};

describe('fluxo entre fichas', () => {
  it('a primeira ficha traz a data do cadastro e a HPP da internação passada', () => {
    expect(primeiraFicha('2026-03-01', ficha).valores).toEqual({ dataHospital: '2026-03-01', hpp: 'HAS' });
    expect(primeiraFicha(null, null).valores).toEqual({});
  });
  it('repetir oferece só o que recomeçou vazio', () => {
    const suporte = secoesPlantao.find((s) => s.id === 'suporte')!;
    expect(camposParaRepetir(suporte, { peep: '10' }, ficha.dados.valores)).toEqual(['suporte', 'fio2']);
  });
  it('o próximo leito é o seguinte sem ficha do dia, e volta ao começo', () => {
    const l = [['a', null], ['b', '2026-03-10'], ['c', '2026-03-09']].map(([id, dia]) => ({ internacaoId: id!, ficha: dia ? { dia } : null }));
    expect(proximoSemFicha(l, 'a', '2026-03-10')?.internacaoId).toBe('c');
    expect(proximoSemFicha(l, 'c', '2026-03-10')?.internacaoId).toBe('a');
    expect(proximoSemFicha([l[1]!], 'b', '2026-03-10')).toBeNull();
  });
  it('a sequência pula as escalas já feitas hoje', () => {
    const e = rass(0, '2026-03-10T12:00:00Z');
    expect(escalasQueFaltam(['rass', 'glasgow', 'ims'], e, '2026-03-10')).toEqual(['glasgow', 'ims']);
    expect(escalasQueFaltam(['rass', 'glasgow', 'ims'], e, '2026-03-11', 'glasgow')).toEqual(['ims']);
  });
  it('o SBAR recebe a ficha, com a data no que muda a cada plantão', () => {
    expect(sbarDaFicha(ficha)).toEqual({
      diagnostico: 'Pneumonia\nHPP: HAS',
      dispositivos: 'VM + TOT: PEEP 8 cmH₂O, FiO₂ 40% (ficha de 10/03)\nTOT em 08/03 (há 2 dias)',
      medicacoes: 'Em infusão (ficha de 10/03): Noradrenalina',
      pendencias: 'Repetir RX',
    });
  });
});
