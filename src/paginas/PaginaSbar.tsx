import { useMemo, useState } from 'react';
import { useParams } from 'react-router-dom';
import { ErroCarregar } from '../componentes/ErroCarregar';
import { formatarReferencia } from '../escalas/citacao';
import { resumoPorEscala } from '../escalas/evolucao';
import { buscarEscala } from '../escalas/registro';
import { fichaAtual } from '../formularios/plantao';
import { preencherSbar, referenciaSbar, secoesSbar, textoSbar } from '../formularios/sbar';
import { AVISO_FAIXAS, carregarFaixas } from '../lib/faixas';
import { useCarregar } from '../lib/sessao';
import type { Paciente } from '../lib/tipos-dados';
import { Aviso, Trilha } from '../componentes/ui';

/** SBAR em branco, pelo catálogo. */
export function PaginaSbar() {
  return <FormularioSbar inicial={{}} />;
}

/** SBAR de um paciente, já com leito, dia de internação e últimos resultados. */
export function PaginaSbarPaciente() {
  const { pacienteId = '' } = useParams();
  const dados = useCarregar(
    async (b) => {
      const [paciente, avaliacoes, prazos, unidade] = await Promise.all([b.buscarPaciente(pacienteId), b.listarAvaliacoes({ pacienteId }), b.listarReavaliacoes(pacienteId), carregarFaixas(b)]);
      const ficha = paciente?.internacaoId ? fichaAtual(await b.listarFichas(paciente.internacaoId)) : null;
      return { paciente, avaliacoes, prazos, ficha, unidade };
    },
    [pacienteId],
  );
  const inicial = useMemo(() => {
    const p = dados.dados?.paciente;
    if (!p) return null;
    const daInternacao = dados.dados!.avaliacoes.filter((a) => a.internacaoId === p.internacaoId);
    return preencherSbar(p, resumoPorEscala(daInternacao, buscarEscala), dados.dados!.prazos, new Date(), dados.dados!.ficha, dados.dados!.unidade.faixas);
  }, [dados.dados]);
  if (inicial && dados.dados?.paciente) return <FormularioSbar key={pacienteId} inicial={inicial} paciente={dados.dados.paciente} avisoFaixas={dados.dados.unidade.falhou} />;
  return (
    <main id="conteudo">
      <ErroCarregar erro={dados.erro} onTentar={dados.atualizar} />
      {dados.carregando ? <p className="dica" role="status">Carregando…</p> : !dados.erro && <p>Paciente não encontrado.</p>}
    </main>
  );
}

/** Formulário SBAR de passagem de plantão. Não salva no banco; gera um texto para copiar. */
function FormularioSbar({ inicial, paciente, avisoFaixas = false }: { inicial: Record<string, string>; paciente?: Paciente; avisoFaixas?: boolean }) {
  const [valores, setValores] = useState<Record<string, string>>(inicial);
  const [erroCopiar, setErroCopiar] = useState(false);
  const [copiado, setCopiado] = useState(false);
  const texto = textoSbar(valores);

  async function copiar() {
    try {
      await navigator.clipboard.writeText(texto);
      setCopiado(true);
      setErroCopiar(false);
    } catch {
      setErroCopiar(true);
    }
  }

  return (
    <main id="conteudo">
      <Trilha itens={paciente ? [{ para: '/pacientes', nome: 'Pacientes' }, { para: `/pacientes/${paciente.id}`, nome: paciente.prontuario }] : [{ para: '/', nome: 'Escalas' }]} />
      <h1>SBAR: passagem de plantão</h1>
      <p>Situação, breve histórico, avaliação e recomendação. Não é escala e não gera pontuação.</p>
      <p className="citacao">{formatarReferencia(referenciaSbar)}</p>
      <Aviso>Não escreva o nome do paciente. O texto não é salvo no app.</Aviso>
      {avisoFaixas && <Aviso>{AVISO_FAIXAS}</Aviso>}
      {paciente && (
        <p>
          Leito, dia de internação, últimos resultados e a ficha de plantão, com os valores fora da faixa, já foram preenchidos. Revise e complete o resto. O texto leva o prontuário: cole só em
          sistema autorizado pelo hospital.
        </p>
      )}
      {secoesSbar.map((secao) => (
        <fieldset key={secao.letra}>
          <legend>
            {secao.letra} · {secao.titulo}
          </legend>
          {secao.campos.map((campo) => (
            <label key={campo.id} className="campo-sbar">
              {campo.rotulo}
              {campo.ajuda && <small> {campo.ajuda}</small>}
              <textarea
                rows={Math.max(2, (valores[campo.id] ?? '').split('\n').length + 1)}
                value={valores[campo.id] ?? ''}
                onChange={(e) => {
                  setCopiado(false);
                  setValores({ ...valores, [campo.id]: e.target.value });
                }}
              />
            </label>
          ))}
        </fieldset>
      ))}
      <div className="resultado">
        <pre className="texto-sbar">{texto || 'Preencha ao menos um campo.'}</pre>
        <button type="button" onClick={copiar} disabled={!texto}>
          {copiado ? 'Copiado' : 'Copiar texto'}
        </button>
        {erroCopiar && (
          <p className="erro" role="alert">
            O navegador não deixou copiar. Selecione o texto acima e copie.
          </p>
        )}
      </div>
    </main>
  );
}
