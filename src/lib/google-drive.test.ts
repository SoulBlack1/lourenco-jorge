import { afterEach, describe, expect, it, vi } from 'vitest';
import { conferirPasta, corpoDoEnvio, enderecoDeEntrada, enviarParaDrive, lerRetorno } from './google-drive';

const ok = { state: 's', access_token: 't', picked_file_ids: 'p1', expires_in: '3600' };
const pasta = { id: 'p1', nome: 'UTI', token: 't', valeAte: Date.now() + 60_000 };
const responder = (status: number, corpo: unknown = {}) => vi.stubGlobal('fetch', vi.fn(async () => new Response(JSON.stringify(corpo), { status })));
afterEach(() => vi.unstubAllGlobals());

describe('entrada pelo Google', () => {
  it('pede só o escopo da pasta escolhida e volta para a página fora do app', () => {
    const p = new URL(enderecoDeEntrada('c', 'https://utifast.vercel.app', 's')).searchParams;
    expect(p.get('scope')).toBe('https://www.googleapis.com/auth/drive.file');
    expect(p.get('redirect_uri')).toBe('https://utifast.vercel.app/google-drive.html');
    expect(p.get('allow_folder_selection')).toBe('true');
  });
  it('ignora resposta de outro pedido', () => expect(lerRetorno({ ...ok, state: 'outro' }, 's')).toBeNull());
  it('lê a pasta e a validade', () => expect(lerRetorno(ok, 's', 0)).toEqual({ token: 't', pastaId: 'p1', valeAte: 3_540_000 }));
  it('explica recusa e falta de pasta', () => {
    expect(() => lerRetorno({ state: 's', error: 'access_denied' }, 's')).toThrow('Nada foi enviado');
    expect(() => lerRetorno({ ...ok, picked_file_ids: '' }, 's')).toThrow('Nenhuma pasta');
  });
});

describe('envio', () => {
  it('recusa o que não é pasta', async () => {
    responder(200, { name: 'x', mimeType: 'text/csv' });
    await expect(conferirPasta('t', 'p1')).rejects.toThrow('não é uma pasta');
  });
  it('põe o arquivo dentro da pasta', () => {
    const c = corpoDoEnvio({ nome: 'a.csv', conteudo: 'x;y', tipo: 'text/csv' }, 'p1', 'L');
    expect(c).toContain('{"name":"a.csv","parents":["p1"]}');
    expect(c.endsWith('x;y\r\n--L--\r\n')).toBe(true);
  });
  it('permissão vencida nem chega ao Google', async () => {
    responder(200);
    await expect(enviarParaDrive({ nome: 'a', conteudo: '', tipo: 'text/csv' }, { ...pasta, valeAte: 0 })).rejects.toThrow('venceu');
    expect(fetch).not.toHaveBeenCalled();
  });
  it('traduz a falta de permissão na pasta', async () => {
    responder(403);
    await expect(enviarParaDrive({ nome: 'a', conteudo: '', tipo: 'text/csv' }, pasta)).rejects.toThrow('não deixou gravar');
  });
});
