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
