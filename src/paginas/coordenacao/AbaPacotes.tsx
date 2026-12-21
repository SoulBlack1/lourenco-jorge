import { useState, type FormEvent } from 'react';
import { ErroCarregar } from '../../componentes/ErroCarregar';
import { buscarEscala, escalas } from '../../escalas/registro';
import { mensagemDe } from '../../lib/erros';
import { useBackendAtivo, useCarregar } from '../../lib/sessao';
import type { Pacote } from '../../lib/tipos-dados';

function nomeDe(id: string): string {
  const e = buscarEscala(id);
  return e ? (e.sigla ?? e.nome) : id;
}

function FormularioPacote({ inicial, onPronto, onCancelar }: { inicial: { id?: string; nome: string; escalas: string[] }; onPronto: () => void; onCancelar: () => void }) {
  const backend = useBackendAtivo();
  const [nome, setNome] = useState(inicial.nome);
  const [lista, setLista] = useState(inicial.escalas);
  const [erro, setErro] = useState<string | null>(null);

  async function salvar(e: FormEvent) {
    e.preventDefault();
    setErro(null);
    try {
      await backend?.salvarPacote({ id: inicial.id, nome, escalas: lista });
      onPronto();
    } catch (falha) {
      setErro(mensagemDe(falha, 'Não foi possível salvar.'));
    }
  }

  function subir(i: number) {
    const nova = [...lista];
    [nova[i - 1], nova[i]] = [nova[i]!, nova[i - 1]!];
    setLista(nova);
  }

  return (
    <form className="salvar" onSubmit={salvar} noValidate>
      <label>
        Nome do pacote
        <input value={nome} onChange={(e) => setNome(e.target.value)} maxLength={60} placeholder="Ex.: Admissão" autoFocus />
      </label>
      <label>
        Acrescentar escala
        <select value="" onChange={(e) => e.target.value && setLista([...lista, e.target.value])}>
          <option value="">Escolha a escala</option>
          {escalas
            .filter((e) => !lista.includes(e.id))
            .map((e) => (
              <option key={e.id} value={e.id}>
                {e.sigla ? `${e.sigla} · ${e.nome}` : e.nome}
              </option>
            ))}
        </select>
      </label>
      {lista.length > 0 && (
        <ol className="ordem-pacote" aria-label="Escalas do pacote, na ordem">
          {lista.map((id, i) => (
            <li key={id}>
              <span>{nomeDe(id)}</span>
              <span className="acoes-linha">
                <button type="button" className="botao" disabled={i === 0} onClick={() => subir(i)} aria-label={`Subir ${nomeDe(id)}`}>
                  ↑
                </button>
                <button type="button" className="botao" onClick={() => setLista(lista.filter((x) => x !== id))} aria-label={`Tirar ${nomeDe(id)}`}>
                  Tirar
                </button>
              </span>
            </li>
          ))}
        </ol>
      )}
      <div className="acoes-linha">
        <button type="submit" className="botao botao-primario">
          Salvar pacote
        </button>
        <button type="button" className="botao" onClick={onCancelar}>
          Cancelar
        </button>
      </div>
      {erro && (
        <p className="erro" role="alert">
          {erro}
        </p>
      )}
    </form>
  );
}

export function AbaPacotes() {
  const backend = useBackendAtivo();
  const pacotes = useCarregar((b) => b.listarPacotes(), []);
  const [editando, setEditando] = useState<Pacote | 'novo' | null>(null);
  const [tirando, setTirando] = useState<string | null>(null);
  const [erro, setErro] = useState<string | null>(null);

  async function desativar(id: string) {
    setErro(null);
    try {
      await backend?.desativarPacote(id);
      setTirando(null);
      pacotes.atualizar();
    } catch (e) {
      setErro(mensagemDe(e, 'Não foi possível desativar.'));
    }
  }

  return (
    <>
      <p>
        Um pacote junta escalas aplicadas em sequência, como na admissão ou antes da alta. Ao salvar uma, o app oferece a próxima do mesmo
        paciente. A escolha das escalas é da equipe.
      </p>
      <ErroCarregar erro={pacotes.erro} onTentar={pacotes.atualizar} />
      {editando ? (
        <FormularioPacote
          inicial={editando === 'novo' ? { nome: '', escalas: [] } : editando}
          onCancelar={() => setEditando(null)}
          onPronto={() => {
            setEditando(null);
            pacotes.atualizar();
          }}
        />
      ) : (
        <button type="button" className="botao botao-primario" onClick={() => setEditando('novo')}>
          Novo pacote
        </button>
      )}
      {pacotes.dados?.length === 0 && !editando && <p className="vazio">Nenhum pacote ainda.</p>}
      <ul className="lista-conferir">
        {pacotes.dados
          ?.filter((p) => editando === null || editando === 'novo' || editando.id !== p.id)
          .map((p) => (
            <li key={p.id} className="secao">
              <h2>{p.nome}</h2>
              <p>{p.escalas.map(nomeDe).join(' → ')}</p>
              {tirando === p.id ? (
                <div className="acoes-linha">
                  <span>Tirar “{p.nome}” da lista? As avaliações já feitas ficam.</span>
                  <button type="button" className="botao botao-perigo" onClick={() => void desativar(p.id)}>
                    Tirar
                  </button>
                  <button type="button" className="botao" onClick={() => setTirando(null)}>
                    Manter
                  </button>
                </div>
              ) : (
                <div className="acoes-linha">
                  <button type="button" className="botao" onClick={() => setEditando(p)}>
                    Mudar
                  </button>
                  <button type="button" className="botao" onClick={() => setTirando(p.id)}>
                    Tirar da lista…
                  </button>
                </div>
              )}
            </li>
          ))}
      </ul>
      {erro && (
        <p className="erro" role="alert">
          {erro}
        </p>
      )}
    </>
  );
}
