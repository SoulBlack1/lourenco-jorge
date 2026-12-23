import { createElement, type ReactNode } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import { PainelPaciente } from '../componentes/PainelPaciente';
import { criarBackendDemo, PROFISSIONAL_DEMO, type ArmazenamentoSimples } from '../lib/backend-demo';
import { gerarDadosExemplo } from '../lib/dados-exemplo';
import { ProvedorSessao } from '../lib/sessao';
import type { EstadoAcesso } from '../lib/tipos-dados';
import { filtrarPacientes, resumirPacientes } from '../lib/resumo';
import { ConteudoListaPacientes } from './ListaPacientes';
import { PaginaEntrar } from './PaginaEntrar';
import { PaginaEscala } from './PaginaEscala';

const HOJE = new Date(2026, 11, 21, 15);
const { pacientes, internacoes, avaliacoes } = gerarDadosExemplo(HOJE);
const acoes = { registrarAlta: async () => {}, desfazerAlta: async () => {}, novaInternacao: async () => {}, anular: async () => {} };

function memoria(): ArmazenamentoSimples {
  const m = new Map<string, string>();
  return { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => void m.set(k, v), removeItem: (k) => void m.delete(k) };
}

function comSessao(estado: EstadoAcesso, caminho: string, rotas: { path: string; element: ReactNode }[]): string {
  const backend = criarBackendDemo({ armazenamento: memoria() });
  return renderToStaticMarkup(
    createElement(
      MemoryRouter,
      { initialEntries: [caminho] },
      createElement(
        ProvedorSessao,
        {
          backend,
          estadoInicial: estado,
          children: createElement(Routes, null, ...rotas.map((r) => createElement(Route, { key: r.path, path: r.path, element: r.element }))),
        },
      ),
    ),
  );
}

function texto(html: string): string {
  return html.replaceAll('&quot;', '"').replaceAll('&#x27;', "'").replaceAll('&amp;', '&');
}

describe('tela de entrada', () => {
  it('sem Supabase, oferece o modo de demonstração com aviso', () => {
    const html = texto(comSessao({ tipo: 'anonimo' }, '/entrar', [{ path: '/entrar', element: createElement(PaginaEntrar) }]));
    expect(html).toContain('Entrar no modo de demonstração');
    expect(html).toContain('Não use dados reais de pacientes');
    expect(html).not.toContain('type="password"');
  });
});

describe('lista de pacientes', () => {
  const resumos = resumirPacientes(pacientes, avaliacoes);

  it('resume última avaliação e escalas por paciente', () => {
    const p1 = resumos.find((r) => r.paciente.prontuario === 'DEMO-0001')!;
    expect(p1.escalas).toBe(5);
    expect(p1.avaliacoes).toBe(30);
  });

  it('filtra internados, alta e busca por leito', () => {
    expect(filtrarPacientes(resumos, 'internados', '').map((r) => r.paciente.prontuario)).toEqual(['DEMO-0002', 'DEMO-0001']);
    expect(filtrarPacientes(resumos, 'alta', '').map((r) => r.paciente.prontuario)).toEqual(['DEMO-0003']);
    expect(filtrarPacientes(resumos, 'todos', 'uti 07').map((r) => r.paciente.prontuario)).toEqual(['DEMO-0002']);
  });

  it('mostra os cartões com link para o paciente', () => {
    const html = renderToStaticMarkup(
      createElement(MemoryRouter, null, createElement(ConteudoListaPacientes, {
          itens: filtrarPacientes(resumos, 'internados', ''), total: 70, contagens: { internados: 70, alta: 1, reavaliar: 0 }, filtro: 'internados',
          onFiltro: () => {}, busca: '', onBusca: () => {}, onMais: () => {}, hoje: HOJE,
        })),
    );
    expect(html).toContain('/pacientes/exemplo-p1"');
    expect(html).toContain('D13 de internação');
    expect(html).not.toContain('/pacientes/exemplo-p3"');
    expect(html).toContain('Mostrando 2 de 70 pacientes.');
    expect(html).toContain('Mostrar mais');
  });
});

describe('painel de evolução do paciente', () => {
  const p1 = pacientes[0]!;
  const doP1 = avaliacoes.filter((a) => a.pacienteId === p1.id);

  function painel(escalaInicial?: string) {
    return texto(
      renderToStaticMarkup(
        createElement(MemoryRouter, null, createElement(PainelPaciente, { paciente: p1, internacoes: internacoes.filter((i) => i.pacienteId === p1.id), avaliacoes: doP1, hoje: HOJE, escalaInicial, profissional: PROFISSIONAL_DEMO, acoes })),
      ),
    );
  }

  it('tem resumo por escala, gráfico individual, visão combinada e histórico', () => {
    const html = painel();
    for (const t of ['Resumo por escala', 'Evolução por escala', 'Visão combinada', 'Histórico de avaliações']) expect(html).toContain(t);
    expect(html.match(/class="cartao-resumo"/g)).toHaveLength(5);
    // A preensão (kg, sem pontuação máxima) fica fora da visão combinada, com aviso.
    expect(html.match(/class="legenda-item"/g)).toHaveLength(4);
    expect(html).toContain('Dinamometria de preensão palmar fica só no gráfico individual');
    expect(html.match(/<svg[^>]*class="grafico-svg"/g)).toHaveLength(2);
    expect(html).toContain('Nova avaliação');
    expect(html).toContain('Registrar desfecho');
  });

  it('gráfico da escala com faixas desenha as bandas e a tabela de valores', () => {
    const html = painel('rass');
    expect(html).toContain('class="banda tom-');
    expect(html).toContain('Evolução de Escala de Agitação e Sedação de Richmond');
    expect(html.match(/<tr>/g)!.length).toBeGreaterThan(6);
  });

  it('escala sem faixas avisa que o gráfico mostra só os valores', () => {
    expect(painel('preensao-palmar')).toContain('não tem faixas de interpretação');
  });

  it('paciente sem avaliações mostra o convite para a primeira', () => {
    const html = renderToStaticMarkup(
      createElement(MemoryRouter, null, createElement(PainelPaciente, { paciente: p1, internacoes: internacoes.filter((i) => i.pacienteId === p1.id), avaliacoes: [], hoje: HOJE })),
    );
    expect(html).toContain('Nenhuma avaliação registrada');
    expect(html).not.toContain('grafico-svg');
  });

  it('paciente com alta oferece reinternação e só lançamento atrasado', () => {
    const p3 = pacientes[2]!;
    const html = renderToStaticMarkup(
      createElement(
        MemoryRouter,
        null,
        createElement(PainelPaciente, {
          paciente: p3, internacoes: internacoes.filter((i) => i.pacienteId === p3.id),
          avaliacoes: avaliacoes.filter((a) => a.pacienteId === p3.id), hoje: HOJE, acoes,
        }),
      ),
    );
    expect(html).toContain('Alta para a enfermaria em');
    expect(html).toContain('Nova internação');
    expect(html).toContain('Desfazer desfecho');
    expect(html).toContain('Lançar avaliação atrasada');
    expect(html).not.toContain('Nova avaliação');
  });
});

describe('internações e anulação no painel', () => {
  const p1 = pacientes[0]!;
  const i1 = internacoes.find((i) => i.pacienteId === p1.id)!;
  const antiga = { ...i1, id: 'antiga', entrada: '2026-10-01', alta: '2026-10-10', criadoEm: '2026-10-01T12:00:00Z' };
  const modelo = avaliacoes.find((a) => a.pacienteId === p1.id && a.escalaId === 'rass')!;
  const pagina = (lista: typeof avaliacoes, profissional = PROFISSIONAL_DEMO) =>
    texto(
      renderToStaticMarkup(
        createElement(MemoryRouter, null, createElement(PainelPaciente, { paciente: p1, internacoes: [antiga, i1], avaliacoes: lista, hoje: HOJE, profissional, acoes })),
      ),
    );

  it('abre na internação atual, com o dia certo, sem misturar as avaliações da anterior', () => {
    const html = pagina([
      { ...modelo, id: 'x', escalaId: 'perme', internacaoId: 'antiga', pontuacaoTotal: 31, avaliadoEm: '2026-10-05T12:00:00Z' },
      modelo,
    ]);
    expect(html).toContain('2 internações');
    expect(html).toContain('1ª · 01/10/2026 a 10/10/2026');
    expect(html).toContain('D13 de internação');
    expect(html.match(/class="cartao-resumo"/g)).toHaveLength(1);
    expect(html).not.toContain('Perme Escore');
  });

  it('anulada fica só no histórico, com motivo e autor, e não entra na variação', () => {
    const anulada = { ...modelo, id: 'y', pontuacaoTotal: 4, avaliadoEm: new Date(new Date(modelo.avaliadoEm).getTime() + 36e5).toISOString(), anulacao: { motivo: 'paciente errado', autorNome: 'Eva', anuladaEm: HOJE.toISOString() } };
    const html = pagina([modelo, anulada]);
    expect(html).toContain('1 avaliação');
    expect(html).not.toContain('desde a anterior');
    expect(html).toContain('Anulada por Eva');
    expect(html).toContain('Motivo: paciente errado');
    expect(html.match(/aria-label="Anular /g)).toHaveLength(1);
  });

  it('quem não avaliou nem coordena não vê o botão de anular', () => {
    expect(pagina([modelo], { ...PROFISSIONAL_DEMO, id: 'outra', papel: 'fisioterapeuta' })).not.toContain('aria-label="Anular ');
    expect(pagina([modelo], { ...PROFISSIONAL_DEMO, id: 'outra', papel: 'coordenador' })).toContain('aria-label="Anular ');
  });
});

describe('lançamento a partir do paciente', () => {
  it('fixa o paciente e permite escolher a data da avaliação', () => {
    const html = comSessao({ tipo: 'ativo', profissional: PROFISSIONAL_DEMO }, '/pacientes/exemplo-p1/avaliar/perme', [
      { path: '/pacientes/:pacienteId/avaliar/:id', element: createElement(PaginaEscala) },
    ]);
    expect(html).toContain('Data e hora da avaliação');
    expect(html).toContain('type="datetime-local"');
    expect(html).toContain('/pacientes/exemplo-p1/nova"');
    expect(html).not.toContain('Escolha o paciente</option>');
  });

  it('sem paciente na URL, pede para escolher o paciente', () => {
    const html = comSessao({ tipo: 'ativo', profissional: PROFISSIONAL_DEMO }, '/escalas/perme', [
      { path: '/escalas/:id', element: createElement(PaginaEscala) },
    ]);
    expect(html).toContain('Escolha o paciente</option>');
  });
});
