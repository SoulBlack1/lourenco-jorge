import { useEffect, useRef, useState, type FormEvent } from 'react';
import { ErroCarregar } from '../../componentes/ErroCarregar';
import { Aviso, Botao, Selo } from '../../componentes/ui';
import { escalaEditada, mudancasDoItem, textosTrocados, validarEdicao, type Edicao, type MudancaDeTexto } from '../../escalas/edicao';
import { formatarDataHora } from '../../escalas/evolucao';
import { ehOpcoes, todosOsItens } from '../../escalas/pontuacao';
import { escalaOriginal, escalasEmUso } from '../../escalas/registro';
import type { DefinicaoEscala, ItemEscala } from '../../escalas/tipos';
import { useConferencias } from '../../lib/conferencias';
import { mensagemDe } from '../../lib/erros';
import { useBackendAtivo } from '../../lib/sessao';

const itemDe = (escala: DefinicaoEscala, id: string) => todosOsItens(escala).find((i) => i.id === id)!;

/** Texto do formulário a partir do item em uso. */
const paraEditar = (item: ItemEscala) => ({
  enunciado: item.enunciado,
  instrucao: item.instrucao ?? '',
  opcoes: Object.fromEntries(ehOpcoes(item) ? item.opcoes.map((o) => [String(o.pontos), { rotulo: o.rotulo, descricao: o.descricao ?? '' }]) : []),
});

function Mudancas({ lista }: { lista: MudancaDeTexto[] }) {
  return (
    <ul className="mudancas-texto">
      {lista.map((m) => (
        <li key={m.campo}>
          <strong>{m.campo}</strong>
          <del>{m.antes || 'sem texto'}</del>
          <ins>{m.depois || 'sem texto'}</ins>
        </li>
      ))}
    </ul>
  );
}

function Historico({ original, itemId, edicoes }: { original: DefinicaoEscala; itemId: string; edicoes: Edicao[] }) {
  const doItem = edicoes.filter((e) => e.escalaId === original.id && e.itemId === itemId);
  if (doItem.length === 0) return null;
  const como = (ordem: number) => itemDe(escalaEditada(original, doItem, ordem), itemId);
  return (
    <details className="detalhe-tabela">
      <summary>Histórico: {doItem.length === 1 ? '1 edição' : `${doItem.length} edições`}</summary>
      <ol className="historico-textos" reversed>
        {[...doItem].reverse().map((e) => {
          const anterior = doItem.filter((x) => x.ordem < e.ordem).at(-1);
          return (
            <li key={e.ordem}>
              <p>
                {formatarDataHora(Date.parse(e.editadoEm))} · {e.editadoPor} · {e.motivo}
              </p>
              <Mudancas lista={mudancasDoItem(como(anterior?.ordem ?? 0), como(e.ordem))} />
            </li>
          );
        })}
      </ol>
    </details>
  );
}

function EditorItem({ original, item, onFechar }: { original: DefinicaoEscala; item: ItemEscala; onFechar: () => void }) {
  const backend = useBackendAtivo();
  const { atualizarEdicoes } = useConferencias();
  const doApp = itemDe(original, item.id);
  const [texto, setTexto] = useState(() => paraEditar(item));
  const [motivo, setMotivo] = useState('');
  const [erro, setErro] = useState<string | null>(null);
  const [salvando, setSalvando] = useState(false);
  const primeiro = useRef<HTMLTextAreaElement>(null);
  useEffect(() => primeiro.current?.focus(), []);

  const textos = textosTrocados(doApp, texto);
  const mudou = JSON.stringify(textos) !== JSON.stringify(textosTrocados(doApp, paraEditar(item)));
  const diferente = Object.keys(textos).length > 0;
  const originalDe = (agora: string, antes: string | undefined) => agora.trim() !== (antes ?? '') && <small>Original: {antes || 'sem texto'}</small>;
  const mudarOpcao = (p: string, campo: 'rotulo' | 'descricao', v: string) => setTexto((t) => ({ ...t, opcoes: { ...t.opcoes, [p]: { ...t.opcoes[p]!, [campo]: v } } }));

  async function salvar(e: FormEvent) {
    e.preventDefault();
    if (!backend) return;
    setSalvando(true);
    setErro(null);
    try {
      await backend.editarItem(validarEdicao(original, { escalaId: original.id, itemId: item.id, textos, motivo }));
      atualizarEdicoes();
      onFechar();
    } catch (falha) {
      setErro(mensagemDe(falha, 'Não foi possível salvar.'));
    } finally {
      setSalvando(false);
    }
  }

  return (
    <form className="form-anular editor-item" onSubmit={(e) => void salvar(e)} noValidate>
      <label>
        Enunciado
        <textarea ref={primeiro} rows={3} maxLength={600} value={texto.enunciado} onChange={(e) => setTexto({ ...texto, enunciado: e.target.value })} />
        {originalDe(texto.enunciado, doApp.enunciado)}
      </label>
      <label>
        Instrução (opcional)
        <textarea rows={2} maxLength={1000} value={texto.instrucao} onChange={(e) => setTexto({ ...texto, instrucao: e.target.value })} />
        {originalDe(texto.instrucao, doApp.instrucao)}
      </label>
      {ehOpcoes(doApp) ? (
        doApp.opcoes.map((o) => {
          const p = String(o.pontos);
          return (
            <fieldset key={p} className="editor-opcao">
              <legend>Opção que vale {p}</legend>
              <label>
                Texto da opção
                <input value={texto.opcoes[p]!.rotulo} maxLength={200} autoComplete="off" onChange={(e) => mudarOpcao(p, 'rotulo', e.target.value)} />
                {originalDe(texto.opcoes[p]!.rotulo, o.rotulo)}
              </label>
              <label>
                Descrição (opcional)
                <textarea rows={2} maxLength={1000} value={texto.opcoes[p]!.descricao} onChange={(e) => mudarOpcao(p, 'descricao', e.target.value)} />
                {originalDe(texto.opcoes[p]!.descricao, o.descricao)}
              </label>
            </fieldset>
          );
        })
      ) : (
        <p className="dica">
          Item medido, de {doApp.minimo} a {doApp.maximo} {doApp.unidade}. Os limites não mudam aqui.
        </p>
      )}
      <label>
        Motivo da mudança ou fonte do texto
        <input value={motivo} maxLength={300} autoComplete="off" placeholder="Ex.: tradução corrigida pela ficha oficial, p. 2" onChange={(e) => setMotivo(e.target.value)} />
      </label>
      <div className="acoes-linha">
        <Botao tom="primario" type="submit" disabled={salvando || !mudou || !backend}>
          {salvando ? 'Salvando…' : 'Salvar para toda a equipe'}
        </Botao>
        {diferente && <Botao onClick={() => setTexto(paraEditar(doApp))}>Voltar ao texto original</Botao>}
        <Botao onClick={() => (!mudou || window.confirm('Sair sem salvar? O que você escreveu será perdido.')) && onFechar()}>Cancelar</Botao>
      </div>
      {erro && (
        <p className="erro" role="alert">
          {erro}
        </p>
      )}
    </form>
  );
}

/** Editar a redação de cada item e de cada opção. Pontos, faixas e estrutura são do app. */
export function AbaTextos() {
  const { edicoes, erroEdicoes, atualizarEdicoes } = useConferencias();
  const escalas = escalasEmUso();
  const [id, setId] = useState(escalas[0]!.id);
  const [aberto, setAberto] = useState<string | null>(null);
  const [salvo, setSalvo] = useState(0);
  const escala = escalas.find((e) => e.id === id)!;
  const original = escalaOriginal(id)!;
  const editados = (e: DefinicaoEscala) => todosOsItens(e).filter((i) => i.edicao).length;
  // Outra edição chegou do banco: diz que salvou, numa região que já estava na tela.
  const antes = useRef(edicoes.length);
  useEffect(() => {
    if (edicoes.length > antes.current) setSalvo(edicoes.length);
    antes.current = edicoes.length;
  }, [edicoes.length]);

  return (
    <>
      <p>
        Mude o enunciado, a instrução e o texto de cada opção de resposta. Vale para toda a equipe a partir da próxima abertura da escala. As avaliações já feitas continuam mostrando o texto da época.
      </p>
      <Aviso>
        Escala validada perde a validade se o sentido do item mudar. Use para corrigir tradução ou deixar igual à ficha oficial. Pontos, número de itens e faixas de interpretação não mudam aqui, porque o escore depende deles.
      </Aviso>
      <ErroCarregar erro={erroEdicoes} onTentar={atualizarEdicoes} />
      <div className="salvar editor-escala">
        <label>
          Escala
          <select
            value={id}
            onChange={(e) => {
              if (aberto && !window.confirm('Trocar de escala sem salvar o item aberto?')) return;
              setAberto(null);
              setSalvo(0);
              setId(e.target.value);
            }}
          >
            {escalas.map((e) => (
              <option key={e.id} value={e.id}>
                {e.nome}
                {editados(e) > 0 && ` (${editados(e) === 1 ? '1 item editado' : `${editados(e)} itens editados`})`}
              </option>
            ))}
          </select>
        </label>
        <p className="dica">{escala.direitos}</p>
        {original.edicaoRestrita && <Aviso>{original.edicaoRestrita}</Aviso>}
      </div>
      <div role="status">{salvo > 0 && <p className="sucesso">Texto salvo.</p>}</div>
      {escala.dominios.map((d) => (
        <section key={d.id} aria-labelledby={`textos-${d.id}`}>
          <h2 id={`textos-${d.id}`}>{d.nome}</h2>
          <ul className="lista-conferir">
            {d.itens.map((i) => (
              <li key={i.id} className="secao">
                <h3>
                  {i.numero}. {i.enunciado} {i.edicao && <Selo tom="leito">editado</Selo>}
                </h3>
                {aberto === i.id ? (
                  <EditorItem key={`${id}-${i.id}-${i.edicao ?? 0}`} original={original} item={i} onFechar={() => setAberto(null)} />
                ) : (
                  <>
                    {i.instrucao && <p className="dica">{i.instrucao}</p>}
                    {ehOpcoes(i) && (
                      <ul className="opcoes-conferir">
                        {i.opcoes.map((o) => (
                          <li key={o.pontos}>
                            <strong>{o.pontos}</strong> {o.rotulo}
                            {o.descricao && <span className="dica"> {o.descricao}</span>}
                          </li>
                        ))}
                      </ul>
                    )}
                    <Botao
                      aria-label={`Editar o item ${i.numero}`}
                      onClick={() => {
                        if (aberto && !window.confirm('Há outro item aberto. Abrir este sem salvar aquele?')) return;
                        setSalvo(0);
                        setAberto(i.id);
                      }}
                    >
                      Editar
                    </Botao>
                  </>
                )}
                <Historico original={original} itemId={i.id} edicoes={edicoes} />
              </li>
            ))}
          </ul>
        </section>
      ))}
    </>
  );
}
