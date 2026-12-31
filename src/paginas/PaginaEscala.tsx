import { useEffect } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { Citacao } from '../componentes/Citacao';
import { ErroCarregar } from '../componentes/ErroCarregar';
import { FormularioEscala } from '../componentes/FormularioEscala';
import { categoriaDaEscala } from '../escalas/categorias';
import { buscarEscala } from '../escalas/registro';
import { useConferencias } from '../lib/conferencias';
import { useCarregar } from '../lib/sessao';
import { Aviso, Trilha } from '../componentes/ui';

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
        <Trilha itens={[{ para: '/pacientes', nome: 'Pacientes' }, { para: `/pacientes/${pacienteId}`, nome: paciente.dados?.prontuario ?? 'Paciente' }, { para: `/pacientes/${pacienteId}/nova`, nome: 'Nova avaliação' }]} />
      ) : (
        <Trilha itens={[{ para: '/', nome: 'Escalas' }, categoria && { para: `/?categoria=${categoria.id}`, nome: categoria.nome }]} />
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
        <h1>
          {escala.nome}
          {escala.sigla && escala.sigla !== escala.nome && <span className="sigla-titulo"> ({escala.sigla})</span>}
        </h1>
        {escala.nomeOriginal && <p className="nome-original">{escala.nomeOriginal}</p>}
        <p className="descricao-escala">{escala.descricao}</p>
      </header>
      {/* A autoria fica no topo, sempre visível; a lista completa abre num toque, para o primeiro item não ficar fora da tela. */}
      <Citacao escala={escala} />
      {(escala.avisos?.length || aConferir > 0) && (
        <div className="avisos" role="note" aria-label="Avisos da escala">
          <Aviso className={aConferir > 0 ? 'aviso-conferir' : ''}>
            {aConferir > 0 && (
              <p>
                {aConferir === 1 ? '1 item tem' : `${aConferir} itens têm`} redação em português ainda não conferida na ficha
                oficial. Esses itens estão marcados com “conferir na ficha oficial”.
              </p>
            )}
            {escala.avisos?.map((a) => <p key={a}>{a}</p>)}
          </Aviso>
        </div>
      )}
      <ErroCarregar erro={paciente.erro} onTentar={paciente.atualizar} />
      <FormularioEscala key={`${escala.id}-${pacienteId ?? ''}`} escala={escala} pacote={pacote} pacienteFixo={pacienteId ? (paciente.dados ?? { id: pacienteId }) : undefined} />
    </main>
  );
}
