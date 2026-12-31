import { describe, expect, it } from 'vitest';
import { ehSimulacao } from '../lib/simulacao';
import { criarSimulacao } from '../lib/carregar-backend';
import { TRILHAS_LIBERADAS } from '../ensino/liberado';
import { filhoAtual, secoesDoMenu } from './menu';

const secaoDe = (caminho: string) => secoesDoMenu(true).filter((s) => s.de.test(caminho)).map((s) => s.nome);

describe('menu lateral', () => {
  it('cada tela pertence a uma seção só', () => {
    const telas = { '/pacientes/x/avaliar/ims': 'Pacientes', '/plantao/x': 'Plantão', '/': 'Escalas', '/escalas/ims': 'Escalas', '/formularios/sbar': 'Escalas', '/coordenacao': 'Coordenação', '/ensino/parametros/fichas/vc': 'Ensino', '/conta': 'Minha conta' };
    for (const [caminho, nome] of Object.entries(telas)) expect(secaoDe(caminho)).toEqual([nome]);
  });
  it('coordenação só para quem coordena', () => expect(secoesDoMenu(false).some((s) => s.nome === 'Coordenação')).toBe(false));
  it('ensino em revisão só aparece para quem coordena', () => {
    expect(secoesDoMenu(true).some((s) => s.nome === 'Ensino')).toBe(true);
    expect(secoesDoMenu(false).some((s) => s.nome === 'Ensino')).toBe(TRILHAS_LIBERADAS.length > 0);
  });
  it('marca a área aberta', () => {
    const c = secoesDoMenu(true).find((s) => s.icone === 'coordenacao')!;
    expect(filhoAtual(c, '/coordenacao', '?aba=faixas')).toBe('/coordenacao?aba=faixas');
    expect(filhoAtual(c, '/coordenacao', '')).toBe('/coordenacao?aba=equipe');
  });
});

describe('demonstração no site', () => {
  it('só vale no endereço dela', () => {
    expect(ehSimulacao('/demonstracao/plantao')).toBe(true);
    expect(ehSimulacao('/demonstracao')).toBe(true);
    expect(ehSimulacao('/demonstracoes')).toBe(false);
    expect(ehSimulacao('/plantao')).toBe(false);
  });
  it('abre dentro, só com prontuários inventados, e não repete ao recarregar', async () => {
    const m = new Map<string, string>();
    const onde = { getItem: (c: string) => m.get(c) ?? null, setItem: (c: string, v: string) => void m.set(c, v), removeItem: (c: string) => void m.delete(c) };
    const b = await criarSimulacao(onde);
    expect((await b.estadoAtual()).tipo).toBe('ativo');
    const { itens, total } = await b.listarPacientes({ limite: 100 });
    expect(total).toBeGreaterThan(15);
    const leitos = itens.filter((r) => !r.paciente.dataAlta).map((r) => r.paciente.leito);
    expect(new Set(leitos).size).toBe(leitos.length);
    expect(itens.every((r) => /^(TESTE|DEMO)-/.test(r.paciente.prontuario))).toBe(true);
    expect((await (await criarSimulacao(onde)).listarPacientes({ limite: 100 })).total).toBe(total);
  });
});
