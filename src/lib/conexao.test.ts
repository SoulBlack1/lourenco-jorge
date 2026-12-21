import { describe, expect, it } from 'vitest';
import { CONEXAO_PADRAO, escolherConexao } from './conexao';

describe('conexão com o banco', () => {
  it('usa as variáveis quando as duas estão preenchidas', () => {
    expect(escolherConexao(' https://x.supabase.co ', 'k', true)).toEqual({ url: 'https://x.supabase.co', chave: 'k' });
  });
  it('em produção, variável vazia ou ausente não ativa a demonstração', () => {
    expect(escolherConexao('', '', true)).toEqual(CONEXAO_PADRAO);
    expect(escolherConexao(undefined, undefined, true)).toEqual(CONEXAO_PADRAO);
    expect(escolherConexao('https://x.supabase.co', ' ', true)).toEqual(CONEXAO_PADRAO);
  });
  it('em desenvolvimento, sem variáveis, fica em demonstração', () => {
    expect(escolherConexao('', undefined, false)).toBeNull();
  });
});
