/*
 * Cria a conta de um profissional e devolve o código do link pessoal de primeiro acesso.
 *
 * A chave secreta do Supabase só existe aqui, no servidor, e serve para uma coisa: gerar o link. Quem decide se a
 * pessoa pode fazer isso é o banco (coordenação ativa, com segundo fator), consultado com o token de quem chamou.
 * Por isso `verify_jwt` fica desligado: a conferência é feita pelo banco, e sem ela nada acontece.
 *
 * Nenhum e-mail é enviado e nada é registrado em log: a resposta traz o código, e a coordenação entrega o link.
 */
declare const Deno: { env: { get(nome: string): string | undefined }; serve(f: (r: Request) => Promise<Response>): void };

const URL_BASE = Deno.env.get('SUPABASE_URL')!;
const CHAVE = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? JSON.parse(Deno.env.get('SUPABASE_SECRET_KEYS') ?? '{}').default;
const MAXIMO = 30;
const CORS = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type', 'Access-Control-Allow-Methods': 'POST, OPTIONS' };

interface Pessoa { nome: string; email: string }

const responder = (status: number, corpo: unknown) => new Response(JSON.stringify(corpo), { status, headers: { ...CORS, 'Content-Type': 'application/json' } });

class Falha extends Error {
  constructor(readonly status: number, mensagem: string) {
    super(mensagem);
  }
}

/** Chama uma função do banco como a própria pessoa: valem as regras dela, não as da chave secreta. */
async function noBanco(token: string, apikey: string, funcao: string, dados: unknown): Promise<unknown> {
  const r = await fetch(`${URL_BASE}/rest/v1/rpc/${funcao}`, { method: 'POST', headers: { apikey, Authorization: token, 'Content-Type': 'application/json' }, body: JSON.stringify(dados) });
  const corpo = await r.json().catch(() => null);
  if (!r.ok) throw new Falha(r.status === 401 ? 401 : 403, r.status === 401 ? 'Entre de novo no app.' : (corpo?.message ?? 'O banco recusou o pedido.'));
  return corpo;
}

async function gerarLink(tipo: 'invite' | 'recovery', email: string, nome?: string): Promise<{ id: string; codigo: string }> {
  const r = await fetch(`${URL_BASE}/auth/v1/admin/generate_link`, {
    method: 'POST',
    headers: { apikey: CHAVE, Authorization: `Bearer ${CHAVE}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ type: tipo, email, ...(nome && { data: { nome } }) }),
  });
  const corpo = await r.json().catch(() => null);
  if (r.ok && corpo?.hashed_token && corpo?.id) return { id: corpo.id, codigo: corpo.hashed_token };
  if (corpo?.error_code === 'email_exists') throw new Falha(409, 'Já tem cadastro. Veja na lista da equipe.');
  if (corpo?.error_code === 'email_address_invalid' || corpo?.error_code === 'validation_failed') throw new Falha(422, 'E-mail inválido.');
  throw new Falha(502, 'Não foi possível criar o acesso agora.');
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: CORS });
  try {
    if (req.method !== 'POST') throw new Falha(405, 'Método não aceito.');
    const token = req.headers.get('Authorization') ?? '';
    const apikey = req.headers.get('apikey') ?? '';
    const pedido = await req.json().catch(() => null);
    if ((await noBanco(token, apikey, 'sou_coordenacao', {})) !== true) throw new Falha(403, 'Só a coordenação, com a verificação em duas etapas, pode fazer isso.');

    if (typeof pedido?.novoLink === 'string') {
      const email = (await noBanco(token, apikey, 'autorizar_link', { p_id: pedido.novoLink })) as string;
      return responder(200, { codigo: (await gerarLink('recovery', email)).codigo, tipo: 'recovery' });
    }

    const pessoas: Pessoa[] = Array.isArray(pedido?.pessoas) ? pedido.pessoas : [];
    if (pessoas.length === 0 || pessoas.length > MAXIMO) throw new Falha(400, `Envie de 1 a ${MAXIMO} e-mails por vez.`);
    const resultado = [];
    for (const p of pessoas) {
      const email = String(p?.email ?? '').trim().toLowerCase();
      const nome = String(p?.nome ?? '').trim().slice(0, 120);
      try {
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new Falha(422, 'E-mail inválido.');
        const { id, codigo } = await gerarLink('invite', email, nome);
        await noBanco(token, apikey, 'salvar_profissional', { p_id: id, p_nome: nome.length >= 2 ? nome : email.split('@')[0]!.padEnd(2, '.'), p_papel: 'fisioterapeuta', p_ativo: true });
        resultado.push({ email, codigo, tipo: 'invite' });
      } catch (e) {
        resultado.push({ email, erro: e instanceof Falha ? e.message : 'Não foi possível criar o acesso agora.' });
      }
    }
    return responder(200, { resultado });
  } catch (e) {
    return e instanceof Falha ? responder(e.status, { erro: e.message }) : responder(500, { erro: 'Falha inesperada.' });
  }
});
