/** O servidor não respondeu: rede fora, tempo esgotado. Não quer dizer que a sessão acabou nem que nada foi gravado. */
export class ErroSemConexao extends Error {
  constructor(mensagem = 'Sem conexão com o servidor. Verifique a rede e tente de novo.') {
    super(mensagem);
    this.name = 'ErroSemConexao';
  }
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
