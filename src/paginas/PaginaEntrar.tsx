import { useState, type FormEvent } from 'react';
import { Navigate, useLocation, useNavigate } from 'react-router-dom';
import { gerarDadosExemplo } from '../lib/dados-exemplo';
import { gerarPacientesTeste } from '../lib/pacientes-teste';
import { ehBackendDemo } from '../lib/backend-demo';
import { useSessao } from '../lib/sessao';

/** Para onde voltar depois de entrar (a página que pediu login), sem sair do app. */
function destino(estado: unknown): string {
  const de = (estado as { de?: string } | null)?.de;
  return de && de.startsWith('/') && !de.startsWith('//') && de !== '/entrar' ? de : '/pacientes';
}

export function PaginaEntrar() {
  const { backend, estado, erro: erroSessao, recarregar } = useSessao();
  const local = useLocation();
  const [email, setEmail] = useState('');
  const [senha, setSenha] = useState('');
  const [exemplo, setExemplo] = useState<'teste' | 'simples' | 'nenhum'>('teste');
  const [enviando, setEnviando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const [aviso, setAviso] = useState<string | null>(null);
  const [esqueci, setEsqueci] = useState(false);

  if (estado.tipo === 'ativo' || estado.tipo === 'segundo-fator') return <Navigate to={destino(local.state)} replace />;

  async function entrar(e: FormEvent) {
    e.preventDefault();
    if (!backend) return;
    setEnviando(true);
    setErro(null);
    try {
      if (ehBackendDemo(backend)) {
        await backend.entrar('', '');
        if (exemplo === 'teste') backend.importarExemplo(gerarPacientesTeste());
        if (exemplo === 'simples') backend.importarExemplo(gerarDadosExemplo());
      } else {
        if (!email.trim() || !senha) throw new Error('Preencha e-mail e senha.');
        await backend.entrar(email, senha);
      }
      // A sessão nova faz esta página redirecionar (ver o Navigate acima).
      recarregar();
    } catch (e) {
      setErro(e instanceof Error ? e.message : 'Não foi possível entrar.');
    } finally {
      setEnviando(false);
    }
  }

  async function enviarRedefinicao(e: FormEvent) {
    e.preventDefault();
    if (!backend?.enviarRedefinicaoSenha) return;
    setEnviando(true);
    setErro(null);
    try {
      if (!email.trim()) throw new Error('Informe o e-mail.');
      await backend.enviarRedefinicaoSenha(email, `${window.location.origin}/redefinir-senha`);
      setAviso('Se este e-mail tiver acesso, você vai receber um link para criar uma nova senha.');
      setEsqueci(false);
    } catch (e) {
      setErro(e instanceof Error ? e.message : 'Não foi possível enviar o e-mail.');
    } finally {
      setEnviando(false);
    }
  }

  const demo = backend?.modo === 'demonstracao';

  return (
    <main id="conteudo" className="pagina-entrar">
      <section className="cartao-entrar" aria-labelledby="titulo-entrar">
        <span className="topo-logo grande" aria-hidden="true">LJ</span>
        <h1 id="titulo-entrar">Entrar</h1>
        <p className="entrar-sub">Fisioterapia · avaliação e evolução dos pacientes</p>

        {estado.tipo === 'carregando' && <p className="dica">Verificando a sessão…</p>}
        {erroSessao && (
          <div className="aviso" role="alert">
            <p>{erroSessao}</p>
            <button type="button" className="botao" onClick={recarregar}>
              Tentar de novo
            </button>
          </div>
        )}

        {demo ? (
          <form onSubmit={entrar} className="form-entrar">
            <div className="aviso aviso-demo">
              <strong>Modo de demonstração.</strong> O banco do app ainda não foi configurado. Você pode testar o login, os
              pacientes e os gráficos, mas tudo fica guardado só neste navegador. Não use dados reais de pacientes.
            </div>
            <fieldset className="escolha-exemplo">
              <legend>Pacientes inventados</legend>
              {(
                [
                  ['teste', '15 pacientes com fichas de plantão, para testar os alertas'],
                  ['simples', '3 pacientes só com avaliações'],
                  ['nenhum', 'Começar vazio'],
                ] as const
              ).map(([valor, rotulo]) => (
                <label key={valor} className="caixa-marcar">
                  <input type="radio" name="exemplo" checked={exemplo === valor} onChange={() => setExemplo(valor)} />
                  {rotulo}
                </label>
              ))}
            </fieldset>
            <button type="submit" className="botao botao-primario largo" disabled={enviando}>
              {enviando ? 'Entrando…' : 'Entrar no modo de demonstração'}
            </button>
          </form>
        ) : esqueci ? (
          <form onSubmit={enviarRedefinicao} className="form-entrar" noValidate>
            <p className="dica">Informe o seu e-mail. Vamos enviar um link para você criar uma nova senha.</p>
            <label>
              E-mail
              <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="username" required />
            </label>
            <button type="submit" className="botao botao-primario largo" disabled={enviando}>
              {enviando ? 'Enviando…' : 'Enviar link'}
            </button>
            <button type="button" className="botao botao-discreto largo" onClick={() => setEsqueci(false)}>
              Voltar
            </button>
          </form>
        ) : (
          <form onSubmit={entrar} className="form-entrar" noValidate>
            <label>
              E-mail
              <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="username" required />
            </label>
            <label>
              Senha
              <input type="password" value={senha} onChange={(e) => setSenha(e.target.value)} autoComplete="current-password" required />
            </label>
            <button type="submit" className="botao botao-primario largo" disabled={enviando || !backend}>
              {enviando ? 'Entrando…' : 'Entrar'}
            </button>
            {backend?.enviarRedefinicaoSenha && (
              <button type="button" className="botao botao-discreto largo" onClick={() => setEsqueci(true)}>
                Esqueci minha senha
              </button>
            )}
            <p className="dica centro">O acesso de cada profissional é criado pela coordenação da fisioterapia.</p>
          </form>
        )}

        {erro && (
          <p className="erro" role="alert">
            {erro}
          </p>
        )}
        {aviso && (
          <p className="sucesso" role="status">
            {aviso}
          </p>
        )}
      </section>
    </main>
  );
}

/** Entrou, mas o cadastro de profissional ainda não foi liberado pela coordenação. */
export function PaginaAcessoPendente({ email }: { email: string }) {
  const { sair, recarregar } = useSessao();
  return (
    <main id="conteudo" className="pagina-entrar">
      <section className="cartao-entrar" aria-labelledby="titulo-pendente">
        <h1 id="titulo-pendente">Acesso aguardando liberação</h1>
        <p>
          Você entrou como <strong>{email}</strong>, mas o seu cadastro de profissional ainda não foi liberado. Peça à coordenação
          da fisioterapia para ativar o seu acesso e depois toque em “Verificar de novo”.
        </p>
        <div className="acoes-linha">
          <button type="button" className="botao botao-primario" onClick={recarregar}>
            Verificar de novo
          </button>
          <button type="button" className="botao" onClick={() => void sair().catch(() => recarregar())}>
            Sair
          </button>
        </div>
      </section>
    </main>
  );
}

/** Página aberta pelo link de redefinição de senha enviado por e-mail (Supabase). */
export function PaginaRedefinirSenha() {
  const { backend, estado } = useSessao();
  const navegar = useNavigate();
  const [senha, setSenha] = useState('');
  const [confirmacao, setConfirmacao] = useState('');
  const [erro, setErro] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);

  async function salvar(e: FormEvent) {
    e.preventDefault();
    setErro(null);
    if (senha.length < 8) return setErro('Use pelo menos 8 caracteres.');
    if (senha !== confirmacao) return setErro('As duas senhas não são iguais.');
    if (!backend?.definirNovaSenha) return setErro('Redefinição de senha indisponível no modo de demonstração.');
    setEnviando(true);
    try {
      await backend.definirNovaSenha(senha);
      navegar('/pacientes', { replace: true });
    } catch (e) {
      setErro(e instanceof Error ? e.message : 'Não foi possível salvar a senha.');
    } finally {
      setEnviando(false);
    }
  }

  const temSessao = estado.tipo === 'ativo' || estado.tipo === 'pendente' || estado.tipo === 'segundo-fator';
  return (
    <main id="conteudo" className="pagina-entrar">
      <section className="cartao-entrar" aria-labelledby="titulo-redefinir">
        <h1 id="titulo-redefinir">Nova senha</h1>
        {estado.tipo === 'carregando' ? (
          <p className="dica">Verificando o link…</p>
        ) : !temSessao ? (
          <p>Abra esta página pelo link que chegou no seu e-mail. Se o link expirou, peça outro na tela de entrada.</p>
        ) : (
          <form onSubmit={salvar} className="form-entrar" noValidate>
            <label>
              Nova senha
              <input type="password" value={senha} onChange={(e) => setSenha(e.target.value)} autoComplete="new-password" />
            </label>
            <label>
              Repita a nova senha
              <input type="password" value={confirmacao} onChange={(e) => setConfirmacao(e.target.value)} autoComplete="new-password" />
            </label>
            <button type="submit" className="botao botao-primario largo" disabled={enviando}>
              {enviando ? 'Salvando…' : 'Salvar nova senha'}
            </button>
          </form>
        )}
        {erro && (
          <p className="erro" role="alert">
            {erro}
          </p>
        )}
      </section>
    </main>
  );
}
