import { useParams, useSearchParams } from 'react-router-dom';
import { AvisoPav } from '../componentes/AvisoPav';
import { Carregando } from '../componentes/Carregando';
import { ErroCarregar } from '../componentes/ErroCarregar';
import { EvolucaoPlantao } from '../componentes/EvolucaoPlantao';
import { ExportarFhir } from '../componentes/ExportarFhir';
import type { AcoesCabecalho } from '../componentes/InternacaoPaciente';
import { PainelPaciente } from '../componentes/PainelPaciente';
import { BUNDLE_PAV } from '../escalas/bundle-pav';
import { situacaoPav } from '../formularios/pav';
import { useHoje } from '../lib/hoje';
import { useBackendAtivo, useCarregar, useSessao } from '../lib/sessao';
import type { Desfecho } from '../lib/desfechos';
import type { MudancasPaciente } from '../lib/tipos-dados';
import { Trilha } from '../componentes/ui';

export function PaginaPaciente() {
  const { pacienteId = '' } = useParams();
  const [parametros] = useSearchParams();
  const backend = useBackendAtivo();
  const { estado } = useSessao();
  const paciente = useCarregar((b) => b.buscarPaciente(pacienteId), [pacienteId]);
  const internacoes = useCarregar((b) => b.listarInternacoes(pacienteId), [pacienteId]);
  const avaliacoes = useCarregar((b) => b.listarAvaliacoes({ pacienteId }), [pacienteId]);
  const prazos = useCarregar((b) => b.listarReavaliacoes(pacienteId), [pacienteId]);
  const hoje = useHoje();
  // À parte: se as fichas não carregarem, a página do paciente continua.
  const pav = useCarregar(async (b) => {
    const p = (await b.listarPlantao()).find((x) => x.pacienteId === pacienteId);
    return p ? { situacao: situacaoPav(await b.listarFichas(p.internacaoId)), escalas: p.escalas } : null;
  }, [pacienteId]);
  const erro = paciente.erro ?? internacoes.erro ?? avaliacoes.erro;

  function recarregarTudo() {
    paciente.atualizar();
    internacoes.atualizar();
    avaliacoes.atualizar();
    prazos.atualizar();
    pav.atualizar();
  }

  /** Executa a mudança e atualiza a tela; o erro volta para quem pediu mostrar. */
  function acao<A extends unknown[]>(fazer: (...args: A) => Promise<void> | undefined) {
    return async (...args: A) => {
      await fazer(...args);
      recarregarTudo();
    };
  }

  const acoes: AcoesCabecalho | undefined = backend
    ? {
        registrarAlta: acao((id: string, data: string, tipo: Desfecho) => backend.registrarAlta(id, data, tipo)),
        informarDesfecho: acao((id: string, tipo: Desfecho) => backend.informarDesfecho(id, tipo)),
        desfazerAlta: acao((id: string) => backend.desfazerAlta(id)),
        novaInternacao: acao((dados: { leito: string; entrada: string }) => backend.novaInternacao(pacienteId, dados)),
        anular: acao((id: string, motivo: string) => backend.anularAvaliacao(id, motivo)),
        corrigir: acao(async (mudancas: MudancasPaciente) => void (await backend.atualizarPaciente(pacienteId, mudancas))),
        listarInternados: () => backend.listarPlantao(),
        altaAnterior: internacoes.dados?.at(-2)?.alta,
      }
    : undefined;

  return (
    <main id="conteudo" className="pagina-paciente">
      <Trilha itens={[{ para: '/pacientes', nome: 'Pacientes' }]} />
      <ErroCarregar erro={erro} onTentar={recarregarTudo} />
      {paciente.carregando || internacoes.carregando || avaliacoes.carregando ? (
        !erro && <Carregando texto="Carregando paciente…" linhas={5} />
      ) : paciente.dados === null ? (
        !erro && <p>Paciente não encontrado.</p>
      ) : (
        internacoes.dados &&
        avaliacoes.dados && (
          <>
          {pav.dados?.situacao && <AvisoPav situacao={pav.dados.situacao} escalas={pav.dados.escalas} hoje={hoje} para={`/pacientes/${pacienteId}/avaliar/${BUNDLE_PAV}`} />}
          <PainelPaciente
            key={pacienteId}
            paciente={paciente.dados}
            internacoes={internacoes.dados}
            avaliacoes={avaliacoes.dados}
            prazos={prazos.dados ?? []}
            escalaInicial={parametros.get('escala') ?? undefined}
            profissional={estado.tipo === 'ativo' ? estado.profissional : undefined}
            evolucaoPlantao={(internacaoId) => <EvolucaoPlantao key={internacaoId} pacienteId={pacienteId} internacaoId={internacaoId} />}
            acoes={acoes}
          />
          {estado.tipo === 'ativo' && estado.profissional.papel === 'coordenador' && estado.duasEtapas !== false && <ExportarFhir key={`fhir-${pacienteId}`} internacoes={internacoes.dados} avaliacoes={avaliacoes.dados} />}
          </>
        )
      )}
    </main>
  );
}
