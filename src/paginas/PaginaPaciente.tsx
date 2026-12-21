import { Link, useParams, useSearchParams } from 'react-router-dom';
import { PainelPaciente } from '../componentes/PainelPaciente';
import { useBackendAtivo, useCarregar } from '../lib/sessao';

export function PaginaPaciente() {
  const { pacienteId = '' } = useParams();
  const [parametros] = useSearchParams();
  const backend = useBackendAtivo();
  const paciente = useCarregar((b) => b.buscarPaciente(pacienteId), [pacienteId]);
  const avaliacoes = useCarregar((b) => b.listarAvaliacoes({ pacienteId }), [pacienteId]);
  const erro = paciente.erro ?? avaliacoes.erro;

  return (
    <main id="conteudo" className="pagina-paciente">
      <nav className="trilha" aria-label="Trilha">
        <Link to="/pacientes">Pacientes</Link>
      </nav>
      {erro && <p className="erro" role="alert">{erro}</p>}
      {paciente.carregando || avaliacoes.carregando ? (
        !erro && <p className="dica" role="status">Carregando paciente…</p>
      ) : paciente.dados === null ? (
        <p>Paciente não encontrado.</p>
      ) : (
        avaliacoes.dados && (
          <PainelPaciente
            paciente={paciente.dados}
            avaliacoes={avaliacoes.dados}
            escalaInicial={parametros.get('escala') ?? undefined}
            onAlta={async (data) => {
              if (!backend) return;
              await backend.atualizarPaciente(pacienteId, { dataAlta: data });
              paciente.atualizar();
            }}
          />
        )
      )}
    </main>
  );
}
