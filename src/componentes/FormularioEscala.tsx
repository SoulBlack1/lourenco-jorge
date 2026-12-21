import { useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { itensAConferir, progressoGeral, progressoPorDominio } from '../escalas/apresentacao';
import { calcularPontuacao, ehNumerico, pontuacaoMinima, todosOsItens } from '../escalas/pontuacao';
import type { DefinicaoEscala, Respostas } from '../escalas/tipos';
import { montarRegistro } from '../lib/avaliacoes';
import { useBackendAtivo, useCarregar, useSessao } from '../lib/sessao';
import type { Paciente } from '../lib/tipos-dados';
import { CampoNumerico, CampoOpcoes } from './CampoItem';
import { PainelResultado, valorResultado } from './PainelResultado';

function rolarSuave(): ScrollBehavior {
  return window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth';
}

/** Valor de `<input type="datetime-local">` na hora local. */
export function paraDataHoraLocal(d: Date): string {
  const p = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}`;
}

interface PropsFormulario {
  escala: DefinicaoEscala;
  /** Paciente já escolhido (lançamento a partir da página do paciente). Só o id é obrigatório. */
  pacienteFixo?: Pick<Paciente, 'id'> & Partial<Paciente>;
}

export function FormularioEscala({ escala, pacienteFixo }: PropsFormulario) {
  const { backend: backendSessao, estado } = useSessao();
  const backend = useBackendAtivo();
  const pacientes = useCarregar(pacienteFixo ? null : (b) => b.listarPacientes(), [pacienteFixo?.id]);
  const [pacienteEscolhido, setPacienteEscolhido] = useState('');
  const [avaliadoEm, setAvaliadoEm] = useState(() => paraDataHoraLocal(new Date()));
  const [salvoPara, setSalvoPara] = useState<string | null>(null);
  const [respostas, setRespostas] = useState<Respostas>({});
  /** Texto digitado nos campos numéricos, para aceitar valores parciais como "12,". */
  const [rascunhos, setRascunhos] = useState<Record<string, string>>({});
  const [observacoes, setObservacoes] = useState('');
  const [status, setStatus] = useState<{ tipo: 'ok' | 'erro'; texto: string } | null>(null);
  const [salvando, setSalvando] = useState(false);
  /** Depois de pedir o próximo pendente ou tentar salvar, os itens sem resposta ficam destacados. */
  const [mostrarPendentes, setMostrarPendentes] = useState(false);
  const [confirmandoLimpar, setConfirmandoLimpar] = useState(false);
  const formulario = useRef<HTMLFormElement>(null);

  const resultado = useMemo(() => calcularPontuacao(escala, respostas), [escala, respostas]);
  const progresso = useMemo(() => progressoGeral(escala, respostas), [escala, respostas]);
  const porDominio = useMemo(() => new Map(progressoPorDominio(escala, respostas).map((p) => [p.id, p])), [escala, respostas]);
  const aConferir = useMemo(() => itensAConferir(escala).length, [escala]);
  const pendentes = useMemo(() => new Set(resultado.itensPendentes), [resultado.itensPendentes]);
  const comSinal = pontuacaoMinima(escala) < 0;
  const temRespostas = Object.keys(respostas).length > 0;

  const itensNumericos = useMemo(
    () => new Map(todosOsItens(escala).filter(ehNumerico).map((i) => [i.id, i])),
    [escala],
  );

  const erroCampo = useMemo(() => {
    const erros: Record<string, string> = {};
    for (const [id, texto] of Object.entries(rascunhos)) {
      const item = itensNumericos.get(id);
      if (!item || texto.trim() === '') continue;
      const valor = Number(texto.replace(',', '.'));
      if (!Number.isFinite(valor) || valor < item.minimo || valor > item.maximo) {
        erros[id] = `Use um valor entre ${item.minimo} e ${item.maximo}.`;
      }
    }
    return erros;
  }, [rascunhos, itensNumericos]);

  function responder(itemId: string, pontos: number) {
    setRespostas((atual) => ({ ...atual, [itemId]: pontos }));
    setStatus(null);
    setConfirmandoLimpar(false);
  }

  function digitar(itemId: string, texto: string) {
    setRascunhos((atual) => ({ ...atual, [itemId]: texto }));
    setStatus(null);
    setConfirmandoLimpar(false);
    const item = itensNumericos.get(itemId);
    const valor = Number(texto.replace(',', '.'));
    setRespostas((atual) => {
      const proximo = { ...atual };
      if (item && texto.trim() !== '' && Number.isFinite(valor) && valor >= item.minimo && valor <= item.maximo) {
        proximo[itemId] = valor;
      } else {
        delete proximo[itemId];
      }
      return proximo;
    });
  }

  /** Rola até o primeiro item obrigatório sem resposta e põe o foco nele. */
  function irParaProximoPendente() {
    setMostrarPendentes(true);
    const id = resultado.itensPendentes[0];
    if (!id) return;
    const alvo = formulario.current?.querySelector<HTMLElement>(`#item-${CSS.escape(id)}`);
    if (!alvo) return;
    alvo.scrollIntoView({ behavior: rolarSuave(), block: 'center' });
    const campo = alvo.querySelector<HTMLInputElement>('input:not([type="range"])');
    campo?.focus({ preventScroll: true });
  }

  function limpar() {
    if (!confirmandoLimpar) {
      setConfirmandoLimpar(true);
      return;
    }
    setRespostas({});
    setRascunhos({});
    setMostrarPendentes(false);
    setConfirmandoLimpar(false);
    setStatus(null);
  }

  const pacienteId = pacienteFixo?.id ?? pacienteEscolhido;

  async function salvar() {
    if (!resultado.completa) {
      irParaProximoPendente();
      return;
    }
    if (!backend) return;
    setSalvando(true);
    setStatus(null);
    setSalvoPara(null);
    try {
      const registro = montarRegistro({ escala, respostas, pacienteId, observacoes, avaliadoEm: new Date(avaliadoEm) });
      await backend.salvarAvaliacao(registro);
      setStatus({ tipo: 'ok', texto: 'Avaliação salva.' });
      setSalvoPara(pacienteId);
      setRespostas({});
      setRascunhos({});
      setObservacoes('');
      setMostrarPendentes(false);
      setAvaliadoEm(paraDataHoraLocal(new Date()));
    } catch (e) {
      setStatus({ tipo: 'erro', texto: e instanceof Error ? e.message : 'Não foi possível salvar.' });
    } finally {
      setSalvando(false);
    }
  }

  const resumo = valorResultado(escala, resultado);

  return (
    <div className="lancamento">
      <form ref={formulario} className="formulario" onSubmit={(e) => e.preventDefault()} noValidate>
        {escala.dominios.map((dominio) => {
          const p = porDominio.get(dominio.id);
          return (
            <fieldset key={dominio.id} className="dominio">
              <legend>
                <span>{dominio.nome}</span>
                {p && (
                  <span className={(p.obrigatorios > 0 ? p.completo : p.respondidos === p.total) ? 'contador completo' : 'contador'}>
                    {p.respondidos}/{p.total}
                  </span>
                )}
              </legend>
              {dominio.itens.map((item) => {
                const destacar = mostrarPendentes && pendentes.has(item.id);
                return ehNumerico(item) ? (
                  <CampoNumerico
                    key={item.id}
                    item={item}
                    rascunho={rascunhos[item.id] ?? ''}
                    valor={respostas[item.id]}
                    erro={erroCampo[item.id]}
                    onDigitar={(texto) => digitar(item.id, texto)}
                    destacarPendente={destacar}
                  />
                ) : (
                  <CampoOpcoes
                    key={item.id}
                    item={item}
                    valor={respostas[item.id]}
                    onEscolher={(pontos) => responder(item.id, pontos)}
                    comSinal={comSinal}
                    destacarPendente={destacar}
                  />
                );
              })}
            </fieldset>
          );
        })}

        <section className="salvar" aria-labelledby="titulo-salvar">
          <h2 id="titulo-salvar">Registrar avaliação</h2>
          {pacienteFixo ? (
            <p className="paciente-fixo">
              Paciente: <strong>{pacienteFixo.prontuario ?? '…'}</strong>
              {pacienteFixo.leito && !pacienteFixo.dataAlta && <span> · leito {pacienteFixo.leito}</span>}
            </p>
          ) : (
            backend && (
              <label>
                Paciente
                <select value={pacienteEscolhido} onChange={(e) => setPacienteEscolhido(e.target.value)}>
                  <option value="">Escolha o paciente</option>
                  {(pacientes.dados ?? [])
                    .filter((p) => !p.dataAlta)
                    .map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.prontuario}
                        {p.leito ? ` · leito ${p.leito}` : ''}
                      </option>
                    ))}
                </select>
                <small>
                  Não está na lista? <Link to="/pacientes/novo">Cadastre o paciente</Link>.
                </small>
              </label>
            )
          )}
          <label>
            Data e hora da avaliação
            <input type="datetime-local" value={avaliadoEm} max={paraDataHoraLocal(new Date())} onChange={(e) => setAvaliadoEm(e.target.value)} />
          </label>
          <label>
            Observações
            <textarea value={observacoes} onChange={(e) => setObservacoes(e.target.value)} rows={2} />
            <small>Não escreva o nome do paciente.</small>
          </label>
          <button
            type="button"
            className="botao botao-primario"
            onClick={salvar}
            disabled={!backend || salvando || !pacienteId}
            aria-describedby={!resultado.completa ? 'motivo-salvar' : undefined}
          >
            {salvando ? 'Salvando…' : 'Salvar avaliação'}
          </button>
          {!resultado.completa && backend && (
            <p id="motivo-salvar" className="dica">
              Faltam {resultado.itensPendentes.length} itens obrigatórios. Ao tocar em salvar, o app leva você ao primeiro.
            </p>
          )}
          {backend && !pacienteId && <p className="dica">Escolha o paciente para salvar.</p>}
          {!backend && (
            <p className="aviso">
              {estado.tipo === 'carregando' || !backendSessao
                ? 'Entre no app para salvar a avaliação. O cálculo funciona sem entrar.'
                : 'Entre no app para salvar a avaliação.'}
            </p>
          )}
          {status && (
            <p className={status.tipo === 'ok' ? 'sucesso' : 'erro'} role="status">
              {status.texto}
              {status.tipo === 'ok' && salvoPara && (
                <>
                  {' '}
                  <Link to={`/pacientes/${salvoPara}?escala=${escala.id}`}>Ver a evolução do paciente</Link>
                </>
              )}
            </p>
          )}
        </section>
      </form>

      <aside className="painel" aria-label="Resultado da avaliação">
        <PainelResultado
          escala={escala}
          resultado={resultado}
          progresso={progresso}
          itensAConferir={aConferir}
          temRespostas={temRespostas}
          onProximoPendente={irParaProximoPendente}
          onLimpar={limpar}
          confirmandoLimpar={confirmandoLimpar}
          onCancelarLimpar={() => setConfirmandoLimpar(false)}
        />
      </aside>

      {/* Em telas estreitas, o resultado fica fixo no rodapé enquanto o avaliador rola os itens. */}
      <div className="resumo-fixo" aria-hidden="true">
        <div className="resumo-fixo-valor">
          <span className="resumo-fixo-rotulo">{escala.pontuacao?.modo === 'soma' || !escala.pontuacao ? 'Escore' : 'Resultado'}</span>
          <strong>{resumo.principal}</strong>
          {resumo.complemento && <span> {resumo.complemento}</span>}
        </div>
        <div className="barra-progresso">
          <span style={{ width: `${progresso.fracao * 100}%` }} />
        </div>
        {resultado.itensPendentes.length > 0 ? (
          <button type="button" className="botao botao-primario" tabIndex={-1} onClick={irParaProximoPendente}>
            Próximo ({resultado.itensPendentes.length})
          </button>
        ) : (
          <span className="resumo-fixo-ok">Completo</span>
        )}
      </div>
    </div>
  );
}
