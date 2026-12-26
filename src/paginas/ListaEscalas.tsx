import { useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { escalaCombinaComBusca, resumoResultado } from '../escalas/apresentacao';
import { catalogo, categorias } from '../escalas/categorias';
import { todosOsItens } from '../escalas/pontuacao';
import type { DefinicaoEscala } from '../escalas/tipos';
import { useConferencias } from '../lib/conferencias';
import { Filtro, Selo, Vazio } from '../componentes/ui';

function CartaoEscala({ escala }: { escala: DefinicaoEscala }) {
  const itens = todosOsItens(escala).length;
  const aConferir = useConferencias().pendentes(escala).length;
  return (
    <li>
      <Link to={`/escalas/${escala.id}`} className="cartao-escala">
        <span className="cartao-topo">
          <span className="sigla">{escala.sigla ?? escala.nome.split(' ')[0]}</span>
          {aConferir > 0 && <Selo tom="atencao">{aConferir === 1 ? '1 item a conferir' : `${aConferir} itens a conferir`}</Selo>}
        </span>
        <span className="cartao-nome">{escala.nome}</span>
        {escala.nomeOriginal && <span className="cartao-original">{escala.nomeOriginal}</span>}
        <span className="cartao-meta">
          {itens === 1 ? '1 item' : `${itens} itens`} · {resumoResultado(escala)}
        </span>
      </Link>
    </li>
  );
}

export function ListaEscalas() {
  const [parametros, setParametros] = useSearchParams();
  const [busca, setBusca] = useState('');
  const { edicoes } = useConferencias();
  const filtro = parametros.get('categoria') ?? '';

  const grupos = useMemo(
    () =>
      catalogo()
        .filter((g) => !filtro || g.categoria.id === filtro)
        .map((g) => ({ ...g, escalas: g.escalas.filter((e) => escalaCombinaComBusca(e, busca)) }))
        .filter((g) => g.escalas.length > 0),
    [filtro, busca, edicoes],
  );
  const encontradas = grupos.reduce((n, g) => n + g.escalas.length, 0);

  function escolherCategoria(id: string) {
    setParametros(id ? { categoria: id } : {}, { replace: true });
  }

  return (
    <main id="conteudo" className="catalogo">
      <header className="catalogo-cabecalho">
        <h1>Escalas</h1>
        <p>Escolha a escala para lançar os valores à beira do leito. O escore e a interpretação aparecem enquanto você responde.</p>
      </header>

      <div className="catalogo-filtros">
        <label className="busca">
          <span className="visualmente-oculto">Buscar escala</span>
          <svg viewBox="0 0 20 20" width="18" height="18" aria-hidden="true" focusable="false">
            <circle cx="8.5" cy="8.5" r="5.5" fill="none" stroke="currentColor" strokeWidth="2" />
            <path d="M13 13l4.5 4.5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
          </svg>
          <input
            type="search"
            placeholder="Buscar por nome ou sigla (ex.: RASS, Glasgow, mobilidade)"
            value={busca}
            onChange={(e) => setBusca(e.target.value)}
          />
        </label>
        <div className="chips chips-quebra-largo" role="group" aria-label="Filtrar por categoria">
          <Filtro ligado={!filtro} onLigar={() => escolherCategoria('')}>Todas</Filtro>
          {categorias.map((c) => (
            <Filtro key={c.id} ligado={filtro === c.id} onLigar={() => escolherCategoria(c.id)}>
              {c.nome}
            </Filtro>
          ))}
        </div>
      </div>

      <p className="visualmente-oculto" aria-live="polite">
        {encontradas === 1 ? '1 escala encontrada' : `${encontradas} escalas encontradas`}
      </p>

      {grupos.length === 0 && <Vazio>Nenhuma escala encontrada para “{busca}”.</Vazio>}

      {grupos.map(({ categoria, escalas }) => (
        <section key={categoria.id} className="grupo" aria-labelledby={`grupo-${categoria.id}`}>
          <div className="grupo-cabecalho">
            <h2 id={`grupo-${categoria.id}`}>{categoria.nome}</h2>
            <p>{categoria.descricao}</p>
          </div>
          <ul className="grade-escalas">
            {escalas.map((e) => (
              <CartaoEscala key={e.id} escala={e} />
            ))}
          </ul>
        </section>
      ))}

      {!filtro && !busca && (
        <section className="grupo" aria-labelledby="grupo-formularios">
          <div className="grupo-cabecalho">
            <h2 id="grupo-formularios">Formulários</h2>
            <p>Registros sem pontuação</p>
          </div>
          <ul className="grade-escalas">
            <li>
              <Link to="/formularios/sbar" className="cartao-escala">
                <span className="cartao-topo">
                  <span className="sigla">SBAR</span>
                </span>
                <span className="cartao-nome">Passagem de plantão</span>
                <span className="cartao-meta">Situação, breve histórico, avaliação e recomendação</span>
              </Link>
            </li>
          </ul>
        </section>
      )}
    </main>
  );
}
