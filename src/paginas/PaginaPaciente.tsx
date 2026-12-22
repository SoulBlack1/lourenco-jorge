import { Link, useParams, useSearchParams } from 'react-router-dom';
import { ErroCarregar } from '../componentes/ErroCarregar';
import { EvolucaoPlantao } from '../componentes/EvolucaoPlantao';
import { ExportarFhir } from '../componentes/ExportarFhir';
import { PainelPaciente } from '../componentes/PainelPaciente';
import { useBackendAtivo, useCarregar, useSessao } from '../lib/sessao';

export function PaginaPaciente() {
  const { pacienteId = '' } = useParams();
  const [parametros] = useSearchParams();
  const backend = useBackendAtivo();
  const { estado } = useSessao();
  const paciente = useCarregar((b) => b.buscarPaciente(pacienteId), [pacienteId]);
  const internacoes = useCarregar((b) => b.listarInternacoes(pacienteId), [pacienteId]);
  const avaliacoes = useCarregar((b) => b.listarAvaliacoes({ pacienteId }), [pacienteId]);
  const prazos = useCarregar((b) => b.listarReavaliacoes(pacienteId), [pacienteId]);
  const erro = paciente.erro ?? internacoes.erro ?? avaliacoes.erro;

  function recarregarTudo() {
    paciente.atualizar();
    internacoes.atualizar();
    avaliacoes.atualizar();
    prazos.atualizar();
  }

  /** Executa a mudança e atualiza a tela; o erro volta para quem pediu mostrar. */
  function acao<A extends unknown[]>(fazer: (...args: A) => Promise<void> | undefined) {
    return async (...args: A) => {
      await fazer(...args);
      recarregarTudo();
    };
  }

  return (
    <main id="conteudo" className="pagina-paciente">
      <nav className="trilha" aria-label="Trilha">
        <Link to="/pacientes">Pacientes</Link>
      </nav>
      <ErroCarregar erro={erro} onTentar={recarregarTudo} />
      {paciente.carregando || internacoes.carregando || avaliacoes.carregando ? (
        !erro && <p className="dica" role="status">Carregando paciente…</p>
      ) : paciente.dados === null ? (
        !erro && <p>Paciente não encontrado.</p>
      ) : (
        internacoes.dados &&
        avaliacoes.dados && (
          <>
          <PainelPaciente
            key={pacienteId}
            paciente={paciente.dados}
            internacoes={internacoes.dados}
            avaliacoes={avaliacoes.dados}
            prazos={prazos.dados ?? []}
            escalaInicial={parametros.get('escala') ?? undefined}
            profissional={estado.tipo === 'ativo' ? estado.profissional : undefined}
            evolucaoPlantao={(internacaoId) => <EvolucaoPlantao key={internacaoId} pacienteId={pacienteId} internacaoId={internacaoId} />}
            acoes={
              backend
                ? {
                    registrarAlta: acao((id: string, data: string) => backend.registrarAlta(id, data)),
                    desfazerAlta: acao((id: string) => backend.desfazerAlta(id)),
                    novaInternacao: acao((dados: { leito: string; entrada: string }) => backend.novaInternacao(pacienteId, dados)),
                    anular: acao((id: string, motivo: string) => backend.anularAvaliacao(id, motivo)),
                  }
                : undefined
            }
          />
          {estado.tipo === 'ativo' && estado.profissional.papel === 'coordenador' && estado.duasEtapas !== false && <ExportarFhir key={`fhir-${pacienteId}`} internacoes={internacoes.dados} avaliacoes={avaliacoes.dados} />}
          </>
        )
      )}
    </main>
  );
}
