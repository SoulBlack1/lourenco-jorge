import { describe, expect, it } from 'vitest';
import { lerConvite, lerEmails, urlDoConvite } from './equipe';

describe('e-mails da equipe', () => {
  it('lê os jeitos comuns de escrever e de colar', () => {
    expect(lerEmails('Ana Souza, Ana@X.org\nBia <bia@x.org>\ncaio@x.org\ndora@x.org Dora Lima\n\n').pessoas).toEqual([
      { nome: 'Ana Souza', email: 'ana@x.org' },
      { nome: 'Bia', email: 'bia@x.org' },
      { nome: '', email: 'caio@x.org' },
      { nome: 'Dora Lima', email: 'dora@x.org' },
    ]);
    expect(lerEmails('a@x.org; b@x.org, "Cris Reis" <c@x.org>.').pessoas).toEqual([
      { nome: '', email: 'a@x.org' },
      { nome: '', email: 'b@x.org' },
      { nome: 'Cris Reis', email: 'c@x.org' },
    ]);
    expect(lerEmails('Ana - ana@x.org\tana@x.org').pessoas).toEqual([{ nome: 'Ana', email: 'ana@x.org' }]);
  });
  it('mostra a linha sem e-mail em vez de sumir com ela', () => {
    expect(lerEmails('Ana Souza\nbia@hospital')).toEqual({ pessoas: [], ignoradas: ['Ana Souza', 'bia@hospital'] });
  });
  it('o código do link fica só depois do #', () => {
    const url = urlDoConvite('https://app.test', { codigo: 'a+b/c=', tipo: 'invite' });
    expect(new URL(url).pathname + new URL(url).search).toBe('/convite');
    expect(lerConvite(new URL(url).hash)).toEqual({ codigo: 'a+b/c=', tipo: 'invite' });
    expect(lerConvite('#codigo=x&tipo=magiclink')).toBeNull();
    expect(lerConvite('')).toBeNull();
  });
});
