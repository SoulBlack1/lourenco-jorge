import { describe, expect, it } from 'vitest';
import { resumirAlertas } from '../formularios/alertas';
import { camposPlantao, lerVarias, validarPlantao } from '../formularios/plantao';
import { validarRespostas } from '../escalas/pontuacao';
import { buscarEscala } from '../escalas/registro';
import { criarBackendDemo } from './backend-demo';
import { CASOS_TESTE, gerarPacientesTeste } from './pacientes-teste';

const AGORA = new Date(2026, 11, 22, 16, 50);
const dados = gerarPacientesTeste(AGORA);

describe('pacientes de teste', () => {
  it('são 15, com prontuário que não se confunde com um real', () => {
    expect(CASOS_TESTE).toHaveLength(15);
    expect(new Set(dados.pacientes.map((p) => p.leito)).size).toBe(15);
    for (const p of dados.pacientes) expect(p.prontuario).toMatch(/^TESTE-\d\d$/);
  });

  it.each(CASOS_TESTE.filter((c) => c.fichas > 0))('$leito mostra exatamente o que o roteiro promete', (c) => {
    const f = dados.fichas.find((x) => x.internacaoId === `teste-${c.id}-i2`)!;
    const r = resumirAlertas(f.dados, f.dia);
    expect(r.hipoteses.map((h) => h.titulo)).toEqual(c.esperado.hipoteses);
    expect(r.alertas.filter((a) => a.avaliacao.critico).map((a) => a.id).sort()).toEqual([...c.esperado.criticos].sort());
    expect(r.alertas.filter((a) => a.avaliacao.situacao === 'conferir').map((a) => a.id)).toEqual(c.esperado.conferir ?? []);
    expect(r.menorDeIdade).toBe(c.esperado.desligado ?? false);
  });

  it('o paciente de controle não tem nenhum alerta', () => {
    const f = dados.fichas.find((x) => x.internacaoId === 'teste-t09-i2')!;
    expect(resumirAlertas(f.dados, f.dia).alertas).toEqual([]);
  });

  it('no caso de digitação, corrigir K e pH apaga todos os avisos', () => {
    const f = structuredClone(dados.fichas.find((x) => x.internacaoId === 'teste-t12-i2')!);
    Object.assign(f.dados.exames.at(-1)!.valores, { k: '4,5', ph: '7,40' });
    const r = resumirAlertas(f.dados, f.dia);
    expect([r.alertas, r.hipoteses]).toEqual([[], []]);
  });

  it('toda ficha e toda avaliação são válidas no app', () => {
    const ids = new Set(camposPlantao.map((c) => c.id));
    for (const f of dados.fichas) {
      expect(validarPlantao(f.dados, f.dia), f.id).toEqual({});
      for (const [id, v] of Object.entries(f.dados.valores)) {
        expect(ids, id).toContain(id);
        const c = camposPlantao.find((x) => x.id === id)!;
        if (c.tipo === 'escolha' && v) expect(c.opcoes, `${f.id} ${id}`).toContain(v);
        if (c.tipo === 'varias') for (const o of lerVarias(v)) expect(c.opcoes, f.id).toContain(o);
      }
    }
    for (const a of dados.avaliacoes) validarRespostas(buscarEscala(a.escalaId)!, a.respostas);
  });

  it('em qualquer hora do dia, nada fica no futuro nem fora da internação', () => {
    for (const agora of [new Date(2026, 11, 22, 0, 5), new Date(2026, 11, 22, 8), new Date(2027, 0, 1, 23, 59)]) {
      const d = gerarPacientesTeste(agora);
      for (const x of [...d.avaliacoes.map((a) => a.avaliadoEm), ...d.fichas.map((f) => f.criadoEm)]) expect(Date.parse(x)).toBeLessThanOrEqual(agora.getTime());
      for (const f of d.fichas) {
        const i = d.internacoes.find((x) => x.id === f.internacaoId)!;
        expect(f.dia >= i.entrada!, f.id).toBe(true);
      }
    }
  });

  it('carrega no modo de demonstração, por leito, sem duplicar ao entrar de novo', async () => {
    const m = new Map<string, string>();
    const b = criarBackendDemo({ armazenamento: { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => void m.set(k, v), removeItem: (k) => void m.delete(k) }, agora: () => AGORA });
    await b.entrar('', '');
    b.importarExemplo(dados);
    b.importarExemplo(dados);
    const lista = await b.listarPlantao();
    expect(lista).toHaveLength(15);
    expect(lista.filter((p) => p.ficha?.dia === '2026-12-22')).toHaveLength(10);
    expect(lista.find((p) => p.pacienteId === 'teste-t14')!.ficha).toBeNull();
    expect(await b.listarFichas('teste-t08-i2')).toHaveLength(5);
  });
});
