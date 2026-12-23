/** Códigos que o próprio app põe na resposta (ver `buscarComPrazo`), no lugar do código do banco. */
export const SERVIDOR_FORA = 'APP_SERVIDOR_FORA';
export const SEM_SESSAO = 'APP_SEM_SESSAO';

/** O servidor não respondeu: rede fora, servidor fora do ar, tempo esgotado. Não quer dizer que a sessão acabou nem que nada foi gravado. */
export class ErroSemConexao extends Error {
  constructor(mensagem = 'Sem conexão com o servidor. Verifique a rede e tente de novo.') {
    super(mensagem);
    this.name = 'ErroSemConexao';
  }
}

/**
 * Falhas que passam sozinhas, com o texto para a pessoa. Não são recusa do banco: a ficha pode ser guardada no aparelho
 * e a fila tenta de novo sem contar tentativa.
 */
export function falhaPassageira(codigo: string | undefined): ErroSemConexao | null {
  if (codigo === SERVIDOR_FORA) return new ErroSemConexao('O servidor está fora do ar agora. Espere um pouco e tente de novo.');
  // 57014: o banco passou do tempo e desfez o pedido.
  if (codigo === '57014') return new ErroSemConexao('O banco demorou demais para responder. Espere um pouco e tente de novo.');
  // PGRST301 e PGRST303: token vencido ou recusado.
  if (codigo === SEM_SESSAO || codigo === 'PGRST301' || codigo === 'PGRST303') {
    return new ErroSemConexao('Não deu para confirmar o seu acesso agora. Espere alguns segundos e tente de novo. Se continuar, entre de novo no app.');
  }
  return null;
}

/** A primeira tentativa de salvar foi gravada, e as respostas da tela mudaram depois dela. */
export class ErroJaGravada extends Error {
  constructor() {
    super('A tentativa anterior foi gravada, com as respostas daquele momento. O que você mudou depois não foi salvo.');
    this.name = 'ErroJaGravada';
  }
}

/** Há uma versão da ficha de plantão mais nova que a aberta (de outra pessoa ou de uma tentativa anterior). */
export class ErroFichaMudou extends Error {
  constructor() {
    super('Já existe uma versão mais nova desta ficha, salva depois que você a abriu. O que está na sua tela ainda não foi salvo.');
    this.name = 'ErroFichaMudou';
  }
}

/** Reconhece falha de rede nos erros do supabase-js (que nem sempre são `Error`). */
export function ehFalhaDeRede(e: unknown): boolean {
  if (e instanceof ErroSemConexao) return true;
  if (typeof e !== 'object' || e === null) return false;
  const { name = '', message = '', code } = e as { name?: string; message?: string; code?: unknown };
  if (name === 'AuthRetryableFetchError') return true;
  // Erro vindo do banco sempre traz código em texto; falha de rede, não (em DOMException, `code` é número).
  const doBanco = typeof code === 'string' && code !== '';
  return !doBanco && /failed to fetch|fetch failed|load failed|networkerror|network request failed|aborterror|timeouterror|aborted|timed out/i.test(`${name} ${message}`);
}

export function mensagemDe(e: unknown, padrao: string): string {
  return e instanceof Error && e.message ? e.message : padrao;
}
