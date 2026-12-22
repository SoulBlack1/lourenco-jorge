import { useState, type FormEvent } from 'react';
import { ErroCarregar } from '../../componentes/ErroCarregar';
import { formatarDataHora } from '../../escalas/evolucao';
import { lerEmails, mensagemDoConvite, urlDoConvite, type LinkDeAcesso } from '../../formularios/equipe';
import { mensagemDe } from '../../lib/erros';
import { useBackendAtivo, useCarregar, useSessao } from '../../lib/sessao';
import type { MembroEquipe, PapelProfissional } from '../../lib/tipos-dados';

const PAPEIS: Record<PapelProfissional, string> = { fisioterapeuta: 'Fisioterapeuta', coordenador: 'Coordenação' };
const MAXIMO = 30;

function Link({ email, link }: { email: string; link: LinkDeAcesso }) {
  const [copiado, setCopiado] = useState<boolean | null>(null);
  const mensagem = mensagemDoConvite(email, urlDoConvite(window.location.origin, link));
  return (
    <div className="link-acesso">
      <button
        type="button"
        className="botao botao-primario"
        onClick={() =>
          navigator.clipboard.writeText(mensagem).then(
            () => setCopiado(true),
            () => setCopiado(false),
          )
        }
      >
        {copiado ? 'Mensagem copiada' : 'Copiar mensagem com o link'}
      </button>
      {copiado === false && (
        <label>
          Copie a mensagem
          <textarea readOnly rows={5} value={mensagem} onFocus={(e) => e.target.select()} />
        </label>
      )}
    </div>
  );
}

function Membro({ m, souEu, onMudou }: { m: MembroEquipe; souEu: boolean; onMudou: () => void }) {
  const backend = useBackendAtivo();
  const [modo, setModo] = useState<'ver' | 'editar' | 'desligar'>('ver');
  const [nome, setNome] = useState(m.nome);
  const [papel, setPapel] = useState(m.papel);
  const [link, setLink] = useState<LinkDeAcesso | null>(null);
  const [ocupado, setOcupado] = useState(false);
  const [erro, setErro] = useState<string | null>(null);

  async function fazer(acao: () => Promise<unknown>) {
    setOcupado(true);
    setErro(null);
    try {
      await acao();
    } catch (e) {
      setErro(mensagemDe(e, 'Não foi possível concluir.'));
    } finally {
      setOcupado(false);
    }
  }
  const salvar = (mudanca: Partial<Pick<MembroEquipe, 'nome' | 'papel' | 'ativo'>>) =>
    fazer(async () => {
      await backend?.salvarMembro({ id: m.id, nome: m.nome, papel: m.papel, ativo: m.ativo, ...mudanca });
      setModo('ver');
      onMudou();
    });

  const situacao = !m.ativo ? 'Sem acesso' : m.criouSenha ? 'Com acesso' : 'Falta criar a senha';
  return (
    <li className="secao">
      <div className="cartao-topo">
        <h3>
          {m.nome}
          {souEu && ' (você)'}
        </h3>
        <span className={m.ativo && m.criouSenha ? 'selo selo-alta' : 'selo selo-pendente'}>{situacao}</span>
      </div>
      <p className="email-membro">{m.email}</p>
      <p className="dica">
        {PAPEIS[m.papel]} · {m.ultimoAcesso ? `última entrada em ${formatarDataHora(Date.parse(m.ultimoAcesso))}` : 'ainda não entrou'}
      </p>
      {modo === 'editar' ? (
        <form
          className="salvar"
          noValidate
          onSubmit={(e) => {
            e.preventDefault();
            void salvar({ nome: nome.trim(), papel });
          }}
        >
          <label>
            Nome
            <input value={nome} onChange={(e) => setNome(e.target.value)} maxLength={120} autoFocus />
          </label>
          {!souEu && (
            <label>
              Papel
              <select value={papel} onChange={(e) => setPapel(e.target.value as PapelProfissional)}>
                {(Object.keys(PAPEIS) as PapelProfissional[]).map((p) => (
                  <option key={p} value={p}>
                    {PAPEIS[p]}
                  </option>
                ))}
              </select>
            </label>
          )}
          <div className="acoes-linha">
            <button type="submit" className="botao botao-primario" disabled={ocupado}>
              Salvar
            </button>
            <button type="button" className="botao" onClick={() => setModo('ver')}>
              Cancelar
            </button>
          </div>
        </form>
      ) : modo === 'desligar' ? (
        <div className="acoes-linha">
          <span>Desligar o acesso de {m.nome}? O que a pessoa registrou continua no app.</span>
          <button type="button" className="botao botao-perigo" disabled={ocupado} onClick={() => void salvar({ ativo: false })}>
            Desligar
          </button>
          <button type="button" className="botao" onClick={() => setModo('ver')}>
            Manter
          </button>
        </div>
      ) : (
        <div className="acoes-linha">
          {m.ativo && !m.criouSenha && !souEu && !link && (
            <button type="button" className="botao" disabled={ocupado} onClick={() => void fazer(async () => setLink((await backend?.novoLink(m.id)) ?? null))}>
              {ocupado ? 'Gerando…' : 'Gerar novo link'}
            </button>
          )}
          <button type="button" className="botao" onClick={() => setModo('editar')}>
            Mudar
          </button>
          {!souEu &&
            (m.ativo ? (
              <button type="button" className="botao" onClick={() => setModo('desligar')}>
                Desligar acesso…
              </button>
            ) : (
              <button type="button" className="botao botao-primario" disabled={ocupado} onClick={() => void salvar({ ativo: true })}>
                Liberar acesso
              </button>
            ))}
        </div>
      )}
      {link && <Link email={m.email} link={link} />}
      {erro && (
        <p className="erro" role="alert">
          {erro}
        </p>
      )}
    </li>
  );
}

/** Cadastro dos profissionais pela coordenação: e-mails, links de primeiro acesso, papel e acesso. */
export function AbaEquipe() {
  const backend = useBackendAtivo();
  const { estado } = useSessao();
  const equipe = useCarregar((b) => b.listarEquipe(), []);
  const [texto, setTexto] = useState('');
  const [enviando, setEnviando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const [resultado, setResultado] = useState<{ email: string; link?: LinkDeAcesso; erro?: string }[]>([]);
  const { pessoas, ignoradas } = lerEmails(texto);

  async function cadastrar(e: FormEvent) {
    e.preventDefault();
    setErro(null);
    if (ignoradas.length > 0) return setErro(`Falta um e-mail válido em: ${ignoradas.join(' · ')}`);
    if (pessoas.length === 0) return setErro('Escreva pelo menos um e-mail.');
    if (pessoas.length > MAXIMO) return setErro(`Envie até ${MAXIMO} e-mails por vez.`);
    if (!backend) return;
    setEnviando(true);
    try {
      const novo = await backend.convidar(pessoas);
      setResultado(novo);
      // Fica no campo só o que não deu certo, para corrigir e enviar de novo.
      const falhas = new Set(novo.filter((r) => r.erro).map((r) => r.email));
      setTexto(pessoas.filter((p) => falhas.has(p.email)).map((p) => (p.nome ? `${p.nome}, ${p.email}` : p.email)).join('\n'));
      equipe.atualizar();
    } catch (falha) {
      setErro(mensagemDe(falha, 'Não foi possível cadastrar.'));
    } finally {
      setEnviando(false);
    }
  }

  const meuId = estado.tipo === 'ativo' ? estado.profissional.id : null;
  return (
    <>
      <form className="secao salvar" onSubmit={cadastrar} noValidate>
        <h2>Adicionar profissionais</h2>
        <label>
          E-mails, um por linha
          <textarea
            rows={4}
            value={texto}
            onChange={(e) => setTexto(e.target.value)}
            placeholder={'Ana Souza, ana@exemplo.com\nbia@exemplo.com'}
            aria-describedby="ajuda-emails"
            autoCapitalize="none"
            spellCheck={false}
          />
          <small id="ajuda-emails">O nome é opcional. O app não envia e-mail: ele cria um link para cada pessoa, e você manda por mensagem.</small>
        </label>
        <button type="submit" className="botao botao-primario" disabled={enviando}>
          {enviando ? 'Criando acessos…' : pessoas.length > 1 ? `Criar ${pessoas.length} acessos` : 'Criar acesso'}
        </button>
        {erro && (
          <p className="erro" role="alert">
            {erro}
          </p>
        )}
      </form>
      {resultado.length > 0 && (
        <section className="secao" aria-labelledby="titulo-links" role="status">
          <h2 id="titulo-links">Resultado</h2>
          {resultado.some((r) => r.link) && <p className="aviso">Mande cada link só para o dono do e-mail: quem abrir cria a senha. Os links somem ao sair desta tela, mas dá para gerar outro.</p>}
          <ul className="lista-links">
            {resultado.map((r) => (
              <li key={r.email}>
                <strong className="email-membro">{r.email}</strong>
                {r.link ? <Link email={r.email} link={r.link} /> : <span className="erro">{r.erro}</span>}
              </li>
            ))}
          </ul>
        </section>
      )}
      <h2>Equipe{equipe.dados && ` (${equipe.dados.length})`}</h2>
      <ErroCarregar erro={equipe.erro} onTentar={equipe.atualizar} />
      {equipe.carregando && !equipe.dados && <p className="dica" role="status">Carregando…</p>}
      <ul className="lista-conferir">
        {equipe.dados?.map((m) => (
          <Membro key={`${m.id}-${m.nome}-${m.papel}-${m.ativo}`} m={m} souEu={m.id === meuId} onMudou={equipe.atualizar} />
        ))}
      </ul>
    </>
  );
}
