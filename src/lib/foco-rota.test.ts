import { describe, expect, it } from 'vitest';
import { podeLevarFoco, tituloDaAba } from './foco-rota';

describe('título da aba', () => {
  it('diz em que tela a pessoa está', () => {
    expect(tituloDaAba('/')).toBe('Escalas · UTIfast');
    expect(tituloDaAba('/plantao')).toBe('Passagem de plantão · UTIfast');
    expect(tituloDaAba('/plantao/imprimir')).toBe('Imprimir plantão · UTIfast');
    expect(tituloDaAba('/pacientes/novo')).toBe('Cadastrar paciente · UTIfast');
    expect(tituloDaAba('/pacientes/')).toBe('Pacientes · UTIfast');
    expect(tituloDaAba('/endereco-que-nao-existe')).toBe('UTIfast');
  });

  it('usa o nome da escala nas telas de escala', () => {
    expect(tituloDaAba('/escalas/ims', 'Escala de Mobilidade em UTI')).toBe('Escala de Mobilidade em UTI · UTIfast');
    expect(tituloDaAba('/pacientes/p1/avaliar/ims', null)).toBe('Escala · UTIfast');
  });

  it('não leva identificação do paciente para o histórico do navegador', () => {
    for (const rota of ['/plantao/teste-01', '/pacientes/teste-01', '/pacientes/teste-01/sbar', '/pacientes/teste-01/nova']) {
      expect(tituloDaAba(rota, 'Leito UTI 01 · TESTE-01 · JP')).not.toMatch(/teste-01|leito|JP/i);
    }
  });
});

describe('foco ao trocar de tela', () => {
  const topo = { campo: false, janela: false, conteudo: false };
  it('vai para o título quando se perdeu ou ficou no topo', () => {
    expect(podeLevarFoco(null)).toBe(true);
    expect(podeLevarFoco(topo)).toBe(true);
  });
  it('não sai de um campo, de uma janela nem do que a tela já focou', () => {
    expect(podeLevarFoco({ ...topo, campo: true })).toBe(false);
    expect(podeLevarFoco({ ...topo, janela: true })).toBe(false);
    expect(podeLevarFoco({ ...topo, conteudo: true })).toBe(false);
  });
});
