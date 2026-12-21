import { useMemo, useRef, useState } from 'react';
import { itensAConferir, progressoGeral, progressoPorDominio } from '../escalas/apresentacao';
import { calcularPontuacao, ehNumerico, pontuacaoMinima, todosOsItens } from '../escalas/pontuacao';
import type { DefinicaoEscala, Respostas } from '../escalas/tipos';
import { salvarAvaliacao } from '../lib/avaliacoes';
import { supabaseConfigurado } from '../lib/supabase';
import { CampoNumerico, CampoOpcoes } from './CampoItem';
import { PainelResultado, valorResultado } from './PainelResultado';

function rolarSuave(): ScrollBehavior {
  return window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth';
}

export function FormularioEscala({ escala }: { escala: DefinicaoEscala }) {
  const [respostas, setRespostas] = useState<Respostas>({});
  /** Texto digitado nos campos numéricos, para aceitar valores parciais como "12,". */
  const [rascunhos, setRascunhos] = useState<Record<string, string>>({});
  const [pacienteRef, setPacienteRef] = useState('');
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

  async function salvar() {
    if (!resultado.completa) {
      irParaProximoPendente();
      return;
    }
    setSalvando(true);
    setStatus(null);
    try {
      await salvarAvaliacao({ escala, respostas, pacienteRef, observacoes });
      setStatus({ tipo: 'ok', texto: 'Avaliação salva.' });
      setRespostas({});
      setRascunhos({});
      setObservacoes('');
      setMostrarPendentes(false);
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
          <label>
            Identificador do paciente (prontuário)
            <input value={pacienteRef} onChange={(e) => setPacienteRef(e.target.value)} autoComplete="off" />
            <small>Não escreva o nome do paciente.</small>
          </label>
          <label>
            Observações
            <textarea value={observacoes} onChange={(e) => setObservacoes(e.target.value)} rows={2} />
          </label>
          <button
            type="button"
            className="botao botao-primario"
            onClick={salvar}
            disabled={!supabaseConfigurado || salvando}
            aria-describedby={!resultado.completa ? 'motivo-salvar' : undefined}
          >
            {salvando ? 'Salvando…' : 'Salvar avaliação'}
          </button>
          {!resultado.completa && supabaseConfigurado && (
            <p id="motivo-salvar" className="dica">
              Faltam {resultado.itensPendentes.length} itens obrigatórios. Ao tocar em salvar, o app leva você ao primeiro.
            </p>
          )}
          {!supabaseConfigurado && (
            <p className="aviso">O banco ainda não está configurado. O cálculo funciona, mas a avaliação não é salva.</p>
          )}
          {status && (
            <p className={status.tipo === 'ok' ? 'sucesso' : 'erro'} role="status">
              {status.texto}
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
