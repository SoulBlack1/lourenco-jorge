import { SEM_SESSAO, SERVIDOR_FORA } from './erros';

export interface Conexao {
  url: string;
  chave: string;
}

/** Projeto Supabase do app. A chave é a publicável; quem protege os dados é o RLS do banco. */
export const CONEXAO_PADRAO: Conexao = {
  url: 'https://yvvlxazvbkjhazkuagxg.supabase.co',
  chave: 'sb_publishable_kZerRxe-Kk1JO7iZqtei-w_fus5cNiY',
};

/**
 * Variável em branco na hospedagem conta como ausente e tem prioridade sobre o `.env.production`.
 * Em produção, sem as duas variáveis, usa o projeto padrão: o site publicado nunca cai no modo
 * de demonstração, que guardaria os dados só no navegador.
 */
export function escolherConexao(url: string | undefined, chave: string | undefined, producao: boolean): Conexao | null {
  const u = url?.trim();
  const c = chave?.trim();
  if (u && c) return { url: u, chave: c };
  return producao ? CONEXAO_PADRAO : null;
}

/** Wi-Fi ruim pode deixar um pedido pendurado por minutos; depois deste prazo ele vira falha de conexão. */
export const PRAZO_REDE_MS = 20_000;

/** Servidor ou caminho até ele fora do ar: o corpo costuma ser uma página HTML, e o supabase-js não repassa o código HTTP. */
const FORA_DO_AR = (codigo: number) => [502, 503, 504].includes(codigo) || (codigo >= 520 && codigo <= 530);

/** Erro no formato do banco, para `traduzirErro` reconhecer pelo código. */
function respostaDeErro(status: number, code: string, esperar: string | null = null): Response {
  return new Response(JSON.stringify({ code, message: code, details: null, hint: null }), {
    status,
    headers: { 'Content-Type': 'application/json', ...(esperar && { 'Retry-After': esperar }) },
  });
}

/**
 * Quando o token venceu e a renovação falhou, o supabase-js manda o pedido só com a chave pública. O banco responderia
 * "sem permissão", como se o cadastro não estivesse liberado. O app nunca consulta o banco sem alguém dentro.
 */
function semSessao(cabecalhos: Headers): boolean {
  const chave = cabecalhos.get('apikey');
  return chave !== null && cabecalhos.get('Authorization') === `Bearer ${chave}`;
}

export async function buscarComPrazo(entrada: RequestInfo | URL, opcoes: RequestInit = {}): Promise<Response> {
  const controle = new AbortController();
  const relogio = setTimeout(() => controle.abort(new DOMException('timed out', 'TimeoutError')), PRAZO_REDE_MS);
  const cancelar = () => controle.abort(opcoes.signal?.reason);
  if (opcoes.signal?.aborted) cancelar();
  opcoes.signal?.addEventListener('abort', cancelar);
  try {
    const doBanco = String(entrada instanceof Request ? entrada.url : entrada).includes('/rest/v1/');
    if (doBanco && semSessao(new Headers(opcoes.headers))) return respostaDeErro(401, SEM_SESSAO);
    const resposta = await fetch(entrada, { ...opcoes, signal: controle.signal });
    return doBanco && FORA_DO_AR(resposta.status) ? respostaDeErro(resposta.status, SERVIDOR_FORA, resposta.headers.get('Retry-After')) : resposta;
  } finally {
    clearTimeout(relogio);
    opcoes.signal?.removeEventListener('abort', cancelar);
  }
}
