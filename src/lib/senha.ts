import { createClient } from '@supabase/supabase-js';
import { buscarComPrazo, escolherConexao } from './conexao';
import { ehFalhaDeRede, ErroSemConexao } from './erros';

/* Regras e mensagens da troca de senha, usadas pelo link do e-mail e por Minha conta. */

export const MINIMO_SENHA = 8;

/** O que está errado com a senha nova, ou nulo. */
export function problemaDaSenha(senha: string, confirmacao: string): string | null {
  if (senha.length < MINIMO_SENHA) return `Use pelo menos ${MINIMO_SENHA} caracteres.`;
  if (senha !== confirmacao) return 'As duas senhas não são iguais.';
  return null;
}

/** Motivos que só aparecem ao trocar a senha; nulo quando o erro é outro. */
export function erroDeSenha(e: { message: string; code?: string }): Error | null {
  if (e.code === 'insufficient_aal' || /AAL2 session/i.test(e.message)) return new Error('Confirme antes o código do aplicativo autenticador. Recarregue a página para digitá-lo.');
  if (e.code === 'same_password') return new Error('A senha nova é igual à atual. Escolha outra.');
  if (e.code === 'weak_password') return new Error('Senha fácil de descobrir. Use uma mais longa ou diferente.');
  if (e.code === 'reauthentication_needed') return new Error('Por segurança, saia, entre de novo e troque a senha em seguida.');
  return null;
}

export type ConferirSenha = (email: string, senha: string) => Promise<void>;

/**
 * Confere a senha atual numa sessão à parte, que não fica no aparelho e é encerrada em seguida.
 * Entrar de novo na sessão em uso perderia a confirmação em duas etapas.
 */
export const conferirSenhaAtual: ConferirSenha = async (email, senha) => {
  const conexao = escolherConexao(import.meta.env.VITE_SUPABASE_URL, import.meta.env.VITE_SUPABASE_ANON_KEY, import.meta.env.PROD);
  if (!conexao) throw new Error('O banco do app não está configurado.');
  const avulso = createClient(conexao.url, conexao.chave, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false, storageKey: 'conferir-senha' },
    global: { fetch: buscarComPrazo },
  });
  const { error } = await avulso.auth.signInWithPassword({ email, password: senha });
  if (!error) return void (await avulso.auth.signOut({ scope: 'local' }).catch(() => undefined));
  if (ehFalhaDeRede(error)) throw new ErroSemConexao();
  if (error.code === 'invalid_credentials') throw new Error('A senha atual não confere.');
  if (error.code === 'over_request_rate_limit') throw new Error('Muitas tentativas seguidas. Espere alguns minutos.');
  throw new Error('Não foi possível conferir a senha atual. Tente de novo.');
};
