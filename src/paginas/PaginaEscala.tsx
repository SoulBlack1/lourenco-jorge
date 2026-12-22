import { useEffect } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { Citacao } from '../componentes/Citacao';
import { ErroCarregar } from '../componentes/ErroCarregar';
import { FormularioEscala } from '../componentes/FormularioEscala';
import { categoriaDaEscala } from '../escalas/categorias';
import { buscarEscala } from '../escalas/registro';
import { useConferencias } from '../lib/conferencias';
import { useCarregar } from '../lib/sessao';

export function PaginaEscala() {
  const { id = '', pacienteId } = useParams();
  const escala = buscarEscala(id);
  const paciente = useCarregar(pacienteId ? (b) => b.buscarPaciente(pacienteId) : null, [pacienteId]);
  const { pendentes } = useConferencias();
  const pacoteId = useSearchParams()[0].get('pacote');
  const pacotes = useCarregar(pacienteId && pacoteId ? (b) => b.listarPacotes() : null, [pacoteId ?? undefined]);
  const pacote = pacotes.dados?.find((p) => p.id === pacoteId);
  // A próxima escala do pacote abre na mesma tela; sem isto ela apareceria rolada até o fim.
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [id]);
  if (!escala) {
    return (
      <main id="conteudo">
        <p>Escala não encontrada.</p>
        <Link to="/">Voltar ao catálogo</Link>
      </main>
    );
  }
  const categoria = categoriaDaEscala(escala.id);
  const aConferir = pendentes(escala).length;
  return (
    <main id="conteudo" className="pagina-escala">
      {pacienteId ? (
        <nav className="trilha" aria-label="Trilha">
          <Link to="/pacientes">Pacientes</Link>
          <span aria-hidden="true">/</span>
          <Link to={`/pacientes/${pacienteId}`}>{paciente.dados?.prontuario ?? 'Paciente'}</Link>
          <span aria-hidden="true">/</span>
          <Link to={`/pacientes/${pacienteId}/nova`}>Nova avaliação</Link>
        </nav>
      ) : (
        <nav className="trilha" aria-label="Trilha">
          <Link to="/">Escalas</Link>
          {categoria && (
            <>
              <span aria-hidden="true">/</span>
              <Link to={`/?categoria=${categoria.id}`}>{categoria.nome}</Link>
            </>
          )}
        </nav>
      )}
      {pacienteId && paciente.dados && (
        <p className="faixa-paciente">
          <strong>{paciente.dados.leito ?? paciente.dados.prontuario}</strong>
          {paciente.dados.leito && ` · ${paciente.dados.prontuario}`}
          {paciente.dados.iniciais && ` · ${paciente.dados.iniciais}`}
        </p>
      )}
      <header className="cabecalho-escala">
        {pacote && (
          <p className="rotulo-secao">
            {pacote.nome}: {pacote.escalas.indexOf(escala.id) + 1} de {pacote.escalas.length}
          </p>
        )}
        {escala.sigla && <span className="sigla">{escala.sigla}</span>}
        <h1>{escala.nome}</h1>
        {escala.nomeOriginal && <p className="nome-original">{escala.nomeOriginal}</p>}
        <p className="descricao-escala">{escala.descricao}</p>
      </header>
      {/* A citação fica no topo para estar sempre visível na tela da escala. */}
      <Citacao escala={escala} />
      {(escala.avisos?.length || aConferir > 0) && (
        <div className="avisos" role="note" aria-label="Avisos da escala">
          {aConferir > 0 && (
            <p className="aviso aviso-conferir">
              {aConferir === 1 ? '1 item tem' : `${aConferir} itens têm`} redação em português ainda não conferida na ficha
              oficial. Esses itens estão marcados com “conferir na ficha oficial”.
            </p>
          )}
          {escala.avisos?.map((a) => (
            <p key={a} className="aviso">
              {a}
            </p>
          ))}
        </div>
      )}
      <ErroCarregar erro={paciente.erro} onTentar={paciente.atualizar} />
      <FormularioEscala key={`${escala.id}-${pacienteId ?? ''}`} escala={escala} pacote={pacote} pacienteFixo={pacienteId ? (paciente.dados ?? { id: pacienteId }) : undefined} />
    </main>
  );
}
