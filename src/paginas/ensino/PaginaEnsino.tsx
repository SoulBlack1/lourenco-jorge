import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { Aviso, Botao, Filtro, Progresso, Selo, Trilha as Caminho, Vazio } from '../../componentes/ui';
import { FONTES_ENSINO, type IdFonte } from '../../ensino/fontes';
import { trilhaLiberada } from '../../ensino/liberado';
import { useProgresso, type UsoProgresso } from '../../ensino/progresso';
import { buscarTrilha, PROXIMAS_TRILHAS, TRILHAS } from '../../ensino/trilhas';
import type { Aula, Caso, Ficha, Trilha } from '../../ensino/tipos';
import { useSessao } from '../../lib/sessao';
import { Curvas, ReguaReferencia } from './Curvas';
import { Escolha } from './Escolha';
import { CurvasCena } from './CurvasCena';
import { Leitor } from './Leitor';
import { Dissociacao, MapaAcidoBase } from './Mapas';
import { Simulador } from './Simulador';
import { Treinador } from './Treinador';
import './ensino.css';

const PARTES = [
  { id: 'fichas', nome: 'Fichas' },
  { id: 'aulas', nome: 'Aulas' },
  { id: 'perguntas', nome: 'Perguntas' },
  { id: 'casos', nome: 'Casos' },
] as const;
const partesDe = (t: Trilha) => [...PARTES, { id: t.pratica.id, nome: t.pratica.nome }];

function EmRevisao({ trilha }: { trilha: Trilha }) {
  if (trilhaLiberada(trilha.id)) return null;
  return <Aviso>Em revisão: só a coordenação vê. Para apontar uma correção, use o código do item, como {trilha.fichas[2]!.codigo} ou {trilha.perguntas[11]!.codigo}.</Aviso>;
}

function Fontes({ ids }: { ids: string[] }) {
  return (
    <details className="fontes-ensino">
      <summary>Fontes</summary>
      <ul>
        {ids.map((id) => {
          const f = FONTES_ENSINO[id as IdFonte];
          return <li key={id}>{f.url ? <a href={f.url} target="_blank" rel="noopener noreferrer">{f.nome}</a> : f.nome}</li>;
        })}
      </ul>
    </details>
  );
}

const Lista = ({ titulo, itens, tom }: { titulo: string; itens?: string[]; tom?: string }) =>
  itens && itens.length > 0 ? (
    <section className={`bloco-ensino ${tom ?? ''}`}>
      <h2>{titulo}</h2>
      <ul>{itens.map((i) => <li key={i}>{i}</li>)}</ul>
    </section>
  ) : null;

function Concluir({ uso, codigo, oQue }: { uso: UsoProgresso; codigo: string; oQue: string }) {
  const feito = uso.progresso.feitos.includes(codigo);
  return (
    <Botao tom={feito ? 'normal' : 'primario'} onClick={() => (feito ? uso.desfazer(codigo) : uso.concluir(codigo))}>
      {feito ? '✓ Estudada (desmarcar)' : `Marcar ${oQue} como estudada`}
    </Botao>
  );
}

function Vizinhos({ base, itens, atual }: { base: string; itens: { id: string; nome: string }[]; atual: string }) {
  const i = itens.findIndex((x) => x.id === atual);
  const [antes, depois] = [itens[i - 1], itens[i + 1]];
  return (
    <nav className="vizinhos-ensino" aria-label="Anterior e próxima">
      {antes ? <Link to={`${base}/${antes.id}`}>← {antes.nome}</Link> : <span />}
      {depois && <Link to={`${base}/${depois.id}`}>{depois.nome} →</Link>}
    </nav>
  );
}

function TelaFicha({ trilha, ficha: f, uso }: { trilha: Trilha; ficha: Ficha; uso: UsoProgresso }) {
  const perguntas = trilha.perguntas.filter((p) => p.ficha === f.id).length;
  return (
    <article className="leitura">
      <header>
        <span className="codigo-ensino">{f.codigo}</span>
        <h1>
          {f.sigla} <span className="h1-secundario">{f.nome}</span>
        </h1>
        <p className="lead">{f.oQueE}</p>
      </header>
      <section className="bloco-ensino referencia">
        <h2>{f.titulos?.referencia ?? 'Referência'}</h2>
        <ul>{f.referencia.map((r) => <li key={r}>{r}</li>)}</ul>
        {f.regua && <ReguaReferencia regua={f.regua} />}
      </section>
      {f.curva && <Curvas curva={f.curva} />}
      {f.cena && <CurvasCena cena={f.cena} />}
      {f.mapa && <MapaAcidoBase mapa={f.mapa} />}
      {f.dissociacao && <Dissociacao />}
      <div className="dupla-ensino">
        <Lista titulo={f.titulos?.alto ?? 'Quando está alto'} itens={f.alto} />
        <Lista titulo={f.titulos?.baixo ?? 'Quando está baixo'} itens={f.baixo} />
      </div>
      <Lista titulo="No leito" itens={f.noLeito} />
      {f.exemplo && (
        <section className="bloco-ensino">
          <h2>Exemplo</h2>
          <p>{f.exemplo}</p>
        </section>
      )}
      <section className="bloco-ensino armadilha">
        <h2>Erro comum</h2>
        <p>{f.armadilha}</p>
      </section>
      <details className="saiba-mais">
        <summary>Saiba mais</summary>
        {f.saibaMais.map((p) => <p key={p}>{p}</p>)}
        {f.tabela && (
          <table>
            <caption>{f.tabela.titulo}</caption>
            <thead><tr>{f.tabela.cabeca.map((c) => <th key={c} scope="col">{c}</th>)}</tr></thead>
            <tbody>{f.tabela.linhas.map((l) => <tr key={l[0]}>{l.map((c, i) => (i === 0 ? <th key={i} scope="row">{c}</th> : <td key={i}>{c}</td>))}</tr>)}</tbody>
          </table>
        )}
      </details>
      <Fontes ids={f.fontes} />
      <div className="acoes-linha">
        <Concluir uso={uso} codigo={f.codigo} oQue="ficha" />
        {perguntas > 0 && <Botao para={`/ensino/${trilha.id}/perguntas?ficha=${f.id}`}>Praticar: {perguntas === 1 ? '1 pergunta' : `${perguntas} perguntas`}</Botao>}
      </div>
      <Vizinhos base={`/ensino/${trilha.id}/fichas`} atual={f.id} itens={trilha.fichas.map((x) => ({ id: x.id, nome: x.sigla }))} />
    </article>
  );
}

function TelaAula({ trilha, aula, uso }: { trilha: Trilha; aula: Aula; uso: UsoProgresso }) {
  return (
    <article className="leitura">
      <header>
        <span className="codigo-ensino">{aula.codigo}</span>
        <h1>{aula.titulo}</h1>
        <p className="lead">{aula.resumo}</p>
      </header>
      {aula.partes.map((p) => (
        <section key={p.titulo} className="parte-aula">
          <h2>{p.titulo}</h2>
          {p.texto.map((t) => <p key={t}>{t}</p>)}
          {p.destaque && <p className="formula">{p.destaque}</p>}
          {p.lista && <ul>{p.lista.map((l) => <li key={l}>{l}</li>)}</ul>}
          {p.curva && <Curvas curva={p.curva} />}
          {p.cena && <CurvasCena cena={p.cena} />}
          {p.mapa && <MapaAcidoBase mapa={p.mapa} />}
        </section>
      ))}
      <Lista titulo="Para levar" itens={aula.paraLevar} tom="referencia" />
      <Fontes ids={aula.fontes} />
      <div className="acoes-linha"><Concluir uso={uso} codigo={aula.codigo} oQue="aula" /></div>
      <Vizinhos base={`/ensino/${trilha.id}/aulas`} atual={aula.id} itens={trilha.aulas.map((x) => ({ id: x.id, nome: x.titulo }))} />
    </article>
  );
}

function TelaCaso({ trilha, caso, uso }: { trilha: Trilha; caso: Caso; uso: UsoProgresso }) {
  const [respostas, setRespostas] = useState<number[]>([]);
  const [etapa, setEtapa] = useState(0);
  const { concluir } = uso;
  const fim = respostas.length === caso.etapas.length;
  useEffect(() => {
    if (fim) concluir(caso.codigo);
  }, [fim, caso.codigo, concluir]);
  const acertos = respostas.filter((r, i) => r === caso.etapas[i]!.certa).length;
  return (
    <article className="leitura">
      <header>
        <span className="codigo-ensino">{caso.codigo}</span>
        <h1>{caso.titulo}</h1>
        <p className="lead">{caso.resumo} Paciente inventado.</p>
      </header>
      {caso.etapas.slice(0, etapa + 1).map((e, i) => (
        <section key={e.pergunta} className="cartao-ensino" aria-label={`Etapa ${i + 1} de ${caso.etapas.length}`}>
          <p className="etapa">Etapa {i + 1} de {caso.etapas.length}</p>
          <p>{e.texto}</p>
          {e.dados && (
            <dl className="simulador-numeros">
              {e.dados.map(([n, v]) => <div key={n}><dt>{n}</dt><dd>{v}</dd></div>)}
            </dl>
          )}
          {e.curva && <Curvas curva={e.curva} />}
          {e.cena && <CurvasCena cena={e.cena} />}
          {e.mapa && <MapaAcidoBase mapa={e.mapa} />}
          <h2>{e.pergunta}</h2>
          <Escolha nome={e.pergunta} opcoes={e.opcoes.map((o) => ({ texto: o.texto, porque: o.comentario }))} certa={e.certa} escolhida={respostas[i] ?? null} onEscolher={(n) => setRespostas((r) => [...r, n])} />
          {i === etapa && respostas[i] !== undefined && !fim && (
            <Botao tom="primario" onClick={() => setEtapa(i + 1)}>Continuar o caso</Botao>
          )}
        </section>
      ))}
      {fim && (
        <section className="bloco-ensino referencia">
          <h2>Fechando o caso: {acertos} de {caso.etapas.length}</h2>
          <ul>{caso.fecho.map((x) => <li key={x}>{x}</li>)}</ul>
          <Botao onClick={() => { setRespostas([]); setEtapa(0); }}>Refazer</Botao>
        </section>
      )}
      <Fontes ids={caso.fontes} />
      <Vizinhos base={`/ensino/${trilha.id}/casos`} atual={caso.id} itens={trilha.casos.map((x) => ({ id: x.id, nome: x.titulo }))} />
    </article>
  );
}

function TelaPerguntas({ trilha, uso }: { trilha: Trilha; uso: UsoProgresso }) {
  const [parametros, setParametros] = useSearchParams();
  const ficha = trilha.fichas.find((f) => f.id === parametros.get('ficha'));
  const { respostas } = uso.progresso;
  const [modo, setModo] = useState<'todas' | 'erradas'>('todas');
  const [rodada, setRodada] = useState(0);
  // A lista fica parada durante a rodada: acertar uma errada não pode fazê-la sumir da tela.
  const lista = useMemo(
    () => trilha.perguntas.filter((p) => (!ficha || p.ficha === ficha.id) && (modo === 'todas' || respostas[p.codigo] === false)),
    [trilha, ficha, modo, rodada],
  );
  const [i, setI] = useState(0);
  const [escolhas, setEscolhas] = useState<Record<string, number>>({});
  const recomecar = (m: typeof modo = modo) => { setModo(m); setI(0); setEscolhas({}); setRodada((n) => n + 1); };
  useEffect(() => { setI(0); setEscolhas({}); }, [ficha]);

  const erradas = trilha.perguntas.filter((p) => respostas[p.codigo] === false).length;
  const p = lista[i];
  const acertos = lista.filter((x) => escolhas[x.codigo] === x.certa).length;
  return (
    <section className="leitura">
      <div className="chips chips-quebra">
        <Filtro ligado={modo === 'todas' && !ficha} contagem={trilha.perguntas.length} onLigar={() => { setParametros({}, { replace: true }); recomecar('todas'); }}>Todas</Filtro>
        <Filtro ligado={modo === 'erradas'} contagem={erradas} onLigar={() => { setParametros({}, { replace: true }); recomecar('erradas'); }}>As que errei</Filtro>
        {ficha && <Filtro ligado onLigar={() => setParametros({}, { replace: true })}>Só {ficha.sigla}</Filtro>}
      </div>
      {lista.length === 0 && <Vazio>Nenhuma pergunta errada para rever.</Vazio>}
      {p && (
        <div className="cartao-ensino">
          <Progresso nome={`Pergunta ${i + 1} de ${lista.length}`} valor={Object.keys(escolhas).length} total={lista.length} />
          <p className="etapa">{p.codigo}</p>
          <h2>{p.enunciado}</h2>
          <Escolha
            key={p.codigo}
            nome={p.enunciado}
            opcoes={p.opcoes}
            certa={p.certa}
            escolhida={escolhas[p.codigo] ?? null}
            onEscolher={(n) => { setEscolhas((e) => ({ ...e, [p.codigo]: n })); uso.responder(p.codigo, n === p.certa); }}
          />
          {escolhas[p.codigo] !== undefined && (
            <>
              <p><Link to={`/ensino/${trilha.id}/fichas/${p.ficha}`}>Rever a ficha {trilha.fichas.find((f) => f.id === p.ficha)?.sigla}</Link></p>
              <Fontes ids={p.fontes} />
            </>
          )}
          <div className="acoes-linha">
            {i > 0 && <Botao onClick={() => setI(i - 1)}>Anterior</Botao>}
            <Botao tom={escolhas[p.codigo] !== undefined ? 'primario' : 'normal'} onClick={() => setI(i + 1)}>
              {i + 1 === lista.length ? 'Ver o resultado' : escolhas[p.codigo] !== undefined ? 'Próxima' : 'Pular'}
            </Botao>
          </div>
        </div>
      )}
      {lista.length > 0 && !p && (
        <div className="cartao-ensino">
          <h2>{acertos} de {lista.length}</h2>
          <p>{acertos === lista.length ? 'Todas certas nesta rodada.' : 'As que você errou ficam guardadas para rever.'}</p>
          <div className="acoes-linha">
            {erradas > 0 && <Botao tom="primario" onClick={() => recomecar('erradas')}>Rever as que errei</Botao>}
            <Botao onClick={() => recomecar()}>Refazer</Botao>
          </div>
        </div>
      )}
    </section>
  );
}

function ListaDeItens({ trilha, parte, uso }: { trilha: Trilha; parte: 'fichas' | 'aulas' | 'casos'; uso: UsoProgresso }) {
  const itens =
    parte === 'fichas'
      ? trilha.fichas.map((f) => ({ id: f.id, codigo: f.codigo, lado: f.sigla, nome: f.nome, meta: f.oQueE.split('. ')[0]!.replace(/\.$/, '') }))
      : parte === 'aulas'
        ? trilha.aulas.map((a, i) => ({ id: a.id, codigo: a.codigo, lado: `Aula ${i + 1}`, nome: a.titulo, meta: a.resumo }))
        : trilha.casos.map((c, i) => ({ id: c.id, codigo: c.codigo, lado: `Caso ${i + 1}`, nome: c.titulo, meta: c.resumo }));
  return (
    <ul className="lista-escalas lista-ensino">
      {itens.map((x) => (
        <li key={x.id}>
          <Link to={`/ensino/${trilha.id}/${parte}/${x.id}`} className="linha-escala">
            <span className="apelido">{x.lado}</span>
            <span className="linha-escala-texto">
              <span className="cartao-nome">{x.nome}</span>
              <span className="cartao-meta">{x.meta}</span>
              {uso.progresso.feitos.includes(x.codigo) && <span className="feito-ensino">✓ {parte === 'casos' ? 'Concluído' : 'Estudada'}</span>}
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}

const total = (t: Trilha) => t.fichas.length + t.aulas.length + t.casos.length + t.perguntas.length + t.pratica.itens.length;
const feitos = (t: Trilha, { progresso: p }: UsoProgresso) =>
  [...t.fichas, ...t.aulas, ...t.casos].filter((x) => p.feitos.includes(x.codigo)).length + t.perguntas.filter((x) => p.respostas[x.codigo]).length + t.pratica.itens.filter((c) => p.desafios.includes(c)).length;

function Inicio({ trilhas, coordena, uso }: { trilhas: Trilha[]; coordena: boolean; uso: UsoProgresso }) {
  const [apagando, setApagando] = useState(false);
  const temProgresso = trilhas.some((t) => feitos(t, uso) > 0);
  return (
    <>
      <header className="catalogo-cabecalho">
        <h1>Ensino</h1>
        <p>Para estudar com calma, praticar com casos e se preparar para provas. O progresso fica só neste aparelho, e só você vê.</p>
      </header>
      {trilhas.length === 0 && <Vazio>Nenhuma trilha liberada ainda.</Vazio>}
      <ul className="trilhas-ensino">
        {trilhas.map((t) => (
          <li key={t.id} className="cartao-ensino">
            <h2><Link to={`/ensino/${t.id}`}>{t.nome}</Link> {!trilhaLiberada(t.id) && <Selo tom="atencao">Em revisão</Selo>}</h2>
            <p>{t.resumo}</p>
            <p className="dica">{t.fichas.length} fichas · {t.aulas.length} aulas · {t.perguntas.length} perguntas · {t.casos.length} casos · {t.pratica.nome.toLowerCase()}</p>
            <Progresso nome="Seu progresso" valor={feitos(t, uso)} total={total(t)} />
          </li>
        ))}
      </ul>
      {coordena && <p className="dica">Próximas trilhas, ainda não escritas: {PROXIMAS_TRILHAS.join(', ')}.</p>}
      {temProgresso && (
        <div className="acoes-linha">
          {apagando ? (
            <>
              <Botao tom="perigo" onClick={() => { uso.apagar(); setApagando(false); }}>Apagar mesmo</Botao>
              <Botao onClick={() => setApagando(false)}>Manter</Botao>
            </>
          ) : (
            <Botao tom="discreto" onClick={() => setApagando(true)}>Apagar meu progresso</Botao>
          )}
        </div>
      )}
      <p className="dica">Conteúdo de estudo, para adultos. A conduta de cada paciente é decidida pela equipe, com o protocolo da unidade.</p>
    </>
  );
}

function Tela({ pessoa, coordena }: { pessoa: string; coordena: boolean }) {
  const { trilha: idTrilha, parte: idParte, id } = useParams();
  const uso = useProgresso(pessoa);
  const visiveis = TRILHAS.filter((t) => coordena || trilhaLiberada(t.id));
  const trilha = buscarTrilha(idTrilha);
  const parte = trilha && partesDe(trilha).find((p) => p.id === (idParte ?? 'fichas'));
  const casca = (filho: ReactNode, largo = false) => <main id="conteudo" className={`ensino catalogo${largo ? '' : ' estreito'}`}>{filho}</main>;

  if (!idTrilha) return casca(<Inicio trilhas={visiveis} coordena={coordena} uso={uso} />);
  if (!trilha || !visiveis.includes(trilha) || !parte) return casca(<><Caminho itens={[{ para: '/ensino', nome: 'Ensino' }]} /><h1>Conteúdo não encontrado</h1><p>Ele mudou de endereço ou ainda não foi liberado.</p></>);

  if (id) {
    const ficha = parte.id === 'fichas' ? trilha.fichas.find((x) => x.id === id) : undefined;
    const aula = parte.id === 'aulas' ? trilha.aulas.find((x) => x.id === id) : undefined;
    const caso = parte.id === 'casos' ? trilha.casos.find((x) => x.id === id) : undefined;
    return casca(
      <>
        <Caminho itens={[{ para: '/ensino', nome: 'Ensino' }, { para: `/ensino/${trilha.id}/${parte.id}`, nome: `${trilha.nome}: ${parte.nome.toLowerCase()}` }]} />
        <EmRevisao trilha={trilha} />
        {ficha ? <TelaFicha key={id} trilha={trilha} ficha={ficha} uso={uso} /> : aula ? <TelaAula key={id} trilha={trilha} aula={aula} uso={uso} /> : caso ? <TelaCaso key={id} trilha={trilha} caso={caso} uso={uso} /> : <h1>Conteúdo não encontrado</h1>}
      </>,
    );
  }
  return casca(
    <>
      <Caminho itens={[{ para: '/ensino', nome: 'Ensino' }]} />
      <header className="catalogo-cabecalho">
        <h1>{trilha.nome}</h1>
        <p>{trilha.resumo}</p>
      </header>
      <EmRevisao trilha={trilha} />
      <nav className="partes-ensino" aria-label="Partes da trilha">
        {partesDe(trilha).map((p) => <Link key={p.id} to={`/ensino/${trilha.id}/${p.id}`} aria-current={p.id === parte.id ? 'page' : undefined}>{p.nome}</Link>)}
      </nav>
      {parte.id === 'simulador' ? <Simulador uso={uso} /> : parte.id === 'treinador' ? <Treinador uso={uso} /> : parte.id === 'leitor' ? <Leitor uso={uso} /> : parte.id === 'perguntas' ? <TelaPerguntas trilha={trilha} uso={uso} /> : <ListaDeItens trilha={trilha} parte={parte.id} uso={uso} />}
    </>,
    parte.id === 'simulador',
  );
}

export function PaginaEnsino() {
  const { estado } = useSessao();
  if (estado.tipo !== 'ativo') return null;
  return <Tela key={estado.profissional.id} pessoa={estado.profissional.id} coordena={estado.profissional.papel === 'coordenador'} />;
}
