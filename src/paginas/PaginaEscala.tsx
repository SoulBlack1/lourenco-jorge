import { Link, useParams } from 'react-router-dom';
import { Citacao } from '../componentes/Citacao';
import { ErroCarregar } from '../componentes/ErroCarregar';
import { FormularioEscala } from '../componentes/FormularioEscala';
import { itensAConferir } from '../escalas/apresentacao';
import { categoriaDaEscala } from '../escalas/categorias';
import { buscarEscala } from '../escalas/registro';
import { useCarregar } from '../lib/sessao';

export function PaginaEscala() {
  const { id = '', pacienteId } = useParams();
  const escala = buscarEscala(id);
  const paciente = useCarregar(pacienteId ? (b) => b.buscarPaciente(pacienteId) : null, [pacienteId]);
  if (!escala) {
    return (
      <main id="conteudo">
        <p>Escala não encontrada.</p>
        <Link to="/">Voltar ao catálogo</Link>
      </main>
    );
  }
  const categoria = categoriaDaEscala(escala.id);
  const aConferir = itensAConferir(escala).length;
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
      <header className="cabecalho-escala">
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
      <FormularioEscala key={`${escala.id}-${pacienteId ?? ''}`} escala={escala} pacienteFixo={pacienteId ? (paciente.dados ?? { id: pacienteId }) : undefined} />
    </main>
  );
}
