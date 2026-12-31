import { useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ErroCarregar } from '../componentes/ErroCarregar';
import { apelidoDaEscala, escalaCombinaComBusca } from '../escalas/apresentacao';
import { catalogo } from '../escalas/categorias';
import { buscarEscala } from '../escalas/registro';
import { formatarData } from '../escalas/evolucao';
import { useCarregar } from '../lib/sessao';
import { Trilha } from '../componentes/ui';

/** Escolha da escala para lançar uma avaliação do paciente. */
export function PaginaNovaAvaliacao() {
  const { pacienteId = '' } = useParams();
  const paciente = useCarregar((b) => b.buscarPaciente(pacienteId), [pacienteId]);
  const avaliacoes = useCarregar((b) => b.listarAvaliacoes({ pacienteId }), [pacienteId]);
  const pacotes = useCarregar((b) => b.listarPacotes(), []);
  const [busca, setBusca] = useState('');

  const ultimaPorEscala = useMemo(() => {
    const m = new Map<string, string>();
    for (const a of avaliacoes.dados ?? []) if (!a.anulacao && (m.get(a.escalaId) ?? '') < a.avaliadoEm) m.set(a.escalaId, a.avaliadoEm);
    return m;
  }, [avaliacoes.dados]);

  const grupos = catalogo()
    .map((g) => ({ ...g, escalas: g.escalas.filter((e) => escalaCombinaComBusca(e, busca)) }))
    .filter((g) => g.escalas.length > 0);

  const p = paciente.dados;
  return (
    <main id="conteudo" className="catalogo">
      <Trilha itens={[{ para: '/pacientes', nome: 'Pacientes' }, p && { para: `/pacientes/${p.id}`, nome: p.prontuario }]} />
      <header className="catalogo-cabecalho">
        <h1>Nova avaliação{p ? ` · ${p.prontuario}` : ''}</h1>
        <p>Escolha a escala. As que já foram aplicadas mostram a data da última avaliação.</p>
      </header>
      <ErroCarregar
        erro={paciente.erro ?? avaliacoes.erro}
        onTentar={() => {
          paciente.atualizar();
          avaliacoes.atualizar();
        }}
      />
      <div className="catalogo-filtros">
        <label className="busca">
          <span className="visualmente-oculto">Buscar escala</span>
          <input type="search" placeholder="Buscar por nome ou sigla" value={busca} onChange={(e) => setBusca(e.target.value)} />
        </label>
      </div>
      {!busca && pacotes.dados && pacotes.dados.length > 0 && (
        <section className="grupo" aria-labelledby="titulo-pacotes">
          <div className="grupo-cabecalho">
            <h2 id="titulo-pacotes">Pacotes</h2>
            <p>Várias escalas em sequência</p>
          </div>
          <ul className="grade-escalas">
            {pacotes.dados.map((k) => (
              <li key={k.id}>
                <Link to={`/pacientes/${pacienteId}/avaliar/${k.escalas[0]}?pacote=${k.id}`} className="cartao-escala">
                  <span className="cartao-nome">{k.nome}</span>
                  <span className="cartao-meta">{k.escalas.map((id) => buscarEscala(id)?.sigla ?? buscarEscala(id)?.nome ?? id).join(' → ')}</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
      {grupos.map((g) => (
        <section key={g.categoria.id} className="grupo">
          <div className="grupo-cabecalho">
            <h2>{g.categoria.nome}</h2>
          </div>
          <ul className="lista-escalas">
            {g.escalas.map((e) => {
              const ultima = ultimaPorEscala.get(e.id);
              return (
                <li key={e.id}>
                  <Link to={`/pacientes/${pacienteId}/avaliar/${e.id}`} className="linha-escala">
                    <span className="apelido">{apelidoDaEscala(e)}</span>
                    <span className="linha-escala-texto">
                      <span className="cartao-nome">{e.nome}</span>
                      {ultima && <span className="cartao-meta">Última em {formatarData(new Date(ultima).getTime())}</span>}
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </section>
      ))}
    </main>
  );
}
