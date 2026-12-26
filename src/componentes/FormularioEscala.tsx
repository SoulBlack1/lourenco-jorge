import { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { progressoGeral, progressoPorDominio } from '../escalas/apresentacao';
import { aceitaNaoTestado, resultadoNaTela, textoDoCampoNumerico } from '../escalas/preenchimento';
import { ehNumerico, pontuacaoMinima, todosOsItens } from '../escalas/pontuacao';
import type { DefinicaoEscala, Respostas } from '../escalas/tipos';
import { buscarEscala } from '../escalas/registro';
import { PrimeiroDiaCti } from './PrimeiroDiaCti';
import { aplicarSugestoes, ESCALAS_COM_REAPROVEITAMENTO, sugestoesParaEscala, type FonteEscala, type Sugestao } from '../formularios/reaproveitar';
import { duracaoEmSegundos, montarRegistro } from '../lib/avaliacoes';
import { useConferencias } from '../lib/conferencias';
import { ErroJaGravada, ErroSemConexao, mensagemDe } from '../lib/erros';
import { apagarRascunho, chaveRascunho, gravarRascunho, lerRascunho } from '../lib/rascunho';
import { useBackendAtivo, useCarregar, useSessao } from '../lib/sessao';
import type { Paciente, Pacote } from '../lib/tipos-dados';
import { CampoNumerico, CampoOpcoes, legendaDaRegua } from './CampoItem';
import { SeletorPaciente } from './SeletorPaciente';
import { PainelResultado, resultadoEmTexto, rotuloDoResultado, textoNaoTestados, valorResultado } from './PainelResultado';
import { Aviso, Botao } from './ui';
import './formulario-escala.css';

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
  /** Pacote em andamento: ao salvar, oferece a próxima escala. */
  pacote?: Pacote;
  /** Aberto dentro de outra tela: avisa quem abriu e não mostra links que sairiam dela. */
  onSalvo?: (escalaId: string) => void;
  /** O que a ficha de plantão aberta já sabe do paciente. Sem isto, o formulário busca a última salva. */
  fonte?: FonteEscala;
}

export function FormularioEscala({ escala, pacienteFixo, pacote, onSalvo, fonte }: PropsFormulario) {
  const { backend: backendSessao, estado } = useSessao();
  const backend = useBackendAtivo();
  const [pacienteEscolhido, setPacienteEscolhido] = useState('');
  /** Nulo enquanto o profissional não mexe no campo: vale a hora em que o formulário foi aberto. */
  const [dataDigitada, setDataDigitada] = useState<string | null>(null);
  const [abertoEm, setAbertoEm] = useState(() => paraDataHoraLocal(new Date()));
  /** Um id por avaliação, repetido em toda tentativa de salvar: reenviar não duplica. */
  const [idAvaliacao, setIdAvaliacao] = useState<string>(() => crypto.randomUUID());
  /** A tentativa anterior foi gravada com outras respostas; o profissional decide o que fazer. */
  const [jaGravada, setJaGravada] = useState(false);
  const [salvoPara, setSalvoPara] = useState<string | null>(null);
  const [respostas, setRespostas] = useState<Respostas>({});
  /** Itens respondidos pelo app, com a origem do dado. */
  const [automaticos, setAutomaticos] = useState<Record<string, string>>({});
  /** Itens opcionais que a pessoa marcou como "não foi possível testar". */
  const [naoTestados, setNaoTestados] = useState<string[]>([]);
  /** Texto digitado nos campos numéricos, para aceitar valores parciais como "12,". */
  const [rascunhos, setRascunhos] = useState<Record<string, string>>({});
  const [observacoes, setObservacoes] = useState('');
  const [status, setStatus] = useState<{ tipo: 'ok' | 'erro'; texto: string } | null>(null);
  const [salvando, setSalvando] = useState(false);
  /** Depois de pedir o próximo pendente ou tentar salvar, os itens sem resposta ficam destacados. */
  const [mostrarPendentes, setMostrarPendentes] = useState(false);
  const [confirmandoLimpar, setConfirmandoLimpar] = useState(false);
  /** Hora da primeira resposta, para medir o tempo de preenchimento. `false`: não dá para medir (rascunho). */
  const inicio = useRef<number | null | false>(null);
  const formulario = useRef<HTMLFormElement>(null);

  // Paciente com alta: a data padrão "agora" cairia fora da internação, então o campo começa vazio.
  const avaliadoEm = dataDigitada ?? (pacienteFixo?.dataAlta ? '' : abertoEm);

  const usuarioId = estado.tipo === 'ativo' ? estado.profissional.id : null;
  const chave = usuarioId ? chaveRascunho(usuarioId, pacienteFixo?.id ?? null, escala.id) : null;
  /** Rascunho de antes, esperando a decisão de recuperar ou descartar. */
  const [antigo, setAntigo] = useState(() => (chave ? lerRascunho(chave, escala) : null));

  const resultado = useMemo(() => resultadoNaTela(escala, respostas, naoTestados), [escala, respostas, naoTestados]);
  const progresso = useMemo(() => progressoGeral(escala, respostas, naoTestados), [escala, respostas, naoTestados]);
  const porDominio = useMemo(() => new Map(progressoPorDominio(escala, respostas, naoTestados).map((p) => [p.id, p])), [escala, respostas, naoTestados]);
  const { conferenciaDe, pendentes: textosPendentes, erroEdicoes } = useConferencias();
  const aConferir = textosPendentes(escala).length;
  const pendentes = useMemo(() => new Set(resultado.itensPendentes), [resultado.itensPendentes]);
  const comSinal = pontuacaoMinima(escala) < 0;
  const temRespostas = Object.keys(respostas).length > 0 || naoTestados.length > 0;
  /** O que o app preencheu sozinho não vira rascunho. */
  const respondeuAlgo = Object.keys(respostas).some((id) => !(id in automaticos)) || naoTestados.length > 0;
  /** Acabou de gravar e ainda não começou outra: a tela mostra só a confirmação. */
  const recemSalva = status?.tipo === 'ok' && !respondeuAlgo;

  const pacienteId = pacienteFixo?.id ?? pacienteEscolhido;
  const buscarFonte = !fonte && pacienteId !== '' && ESCALAS_COM_REAPROVEITAMENTO.includes(escala.id);
  const guardada = useCarregar(
    buscarFonte
      ? async (b): Promise<FonteEscala | null> => {
          const p = (await b.listarPlantao()).find((x) => x.pacienteId === pacienteId);
          return p ? { valores: p.ficha?.dados.valores ?? {}, dia: p.ficha?.dia ?? null, escalas: p.escalas } : null;
        }
      : null,
    [pacienteId, escala.id],
  );
  const dadosDoPaciente = fonte ?? (buscarFonte ? guardada.dados : null);
  const sugestoes = useMemo(
    () => (dadosDoPaciente && !antigo ? sugestoesParaEscala(escala.id, dadosDoPaciente, new Date(avaliadoEm)) : []),
    [dadosDoPaciente, antigo, escala.id, avaliadoEm],
  );
  // Mudou o paciente, a data ou o dado de origem: sai o que o app tinha posto e entra o novo.
  const chaveSugestoes = JSON.stringify([pacienteId, sugestoes]);
  useEffect(() => {
    if (sugestoes.length === 0 && Object.keys(automaticos).length === 0) return;
    const novo = aplicarSugestoes(respostas, automaticos, sugestoes);
    setRespostas(novo.respostas);
    setAutomaticos(novo.automaticos);
  }, [chaveSugestoes]);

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

  // A hora da avaliação é a de quando se começa a responder, não a de quando a tela foi aberta.
  useEffect(() => {
    if (respondeuAlgo) return;
    const atualizar = () => {
      if (!document.hidden) setAbertoEm(paraDataHoraLocal(new Date()));
    };
    document.addEventListener('visibilitychange', atualizar);
    return () => document.removeEventListener('visibilitychange', atualizar);
  }, [respondeuAlgo]);

  useEffect(() => {
    if (!chave) return;
    // Enquanto há um rascunho antigo sem decisão, fica guardado o que tiver mais respostas: nem um toque apaga o antigo, nem o antigo impede de guardar o novo.
    if (antigo && Object.keys(respostas).length < Object.keys(antigo.respostas).length) {
      gravarRascunho(chave, antigo);
      return;
    }
    if (!respondeuAlgo) {
      apagarRascunho(chave);
      return;
    }
    gravarRascunho(chave, {
      versaoEscala: escala.versao,
      respostas,
      naoTestados,
      avaliadoEm: dataDigitada ?? abertoEm,
      idAvaliacao,
      pacienteId: pacienteFixo ? null : pacienteEscolhido || null,
      salvoEm: new Date().toISOString(),
    });
  }, [chave, antigo, respondeuAlgo, respostas, naoTestados, dataDigitada, abertoEm, idAvaliacao, pacienteEscolhido, pacienteFixo?.id, escala]);

  function recuperar() {
    if (!antigo) return;
    inicio.current = false;
    setRespostas(antigo.respostas);
    setAutomaticos({});
    setNaoTestados(antigo.naoTestados ?? []);
    setStatus(null);
    setRascunhos(
      Object.fromEntries(
        Object.entries(antigo.respostas)
          .filter(([id]) => itensNumericos.has(id))
          .map(([id, v]) => [id, textoDoCampoNumerico(v)]),
      ),
    );
    setDataDigitada(antigo.avaliadoEm);
    setIdAvaliacao(antigo.idAvaliacao);
    if (antigo.pacienteId) setPacienteEscolhido(antigo.pacienteId);
    setAntigo(null);
  }

  function descartar() {
    if (chave) apagarRascunho(chave);
    setAntigo(null);
  }

  /** Primeira resposta: começa a contar o tempo e fixa a hora da avaliação. */
  function comecar() {
    inicio.current ??= Date.now();
    if (!respondeuAlgo) setAbertoEm(paraDataHoraLocal(new Date()));
  }

  /** Marca ou desmarca "não foi possível testar". Marcar tira a resposta dada. */
  function alternarNaoTestado(itemId: string) {
    comecar();
    setNaoTestados((n) => (n.includes(itemId) ? n.filter((id) => id !== itemId) : [...n, itemId]));
    setRespostas(({ [itemId]: _tirada, ...resto }) => resto);
    setStatus(null);
    setConfirmandoLimpar(false);
  }

  function responder(itemId: string, pontos: number) {
    comecar();
    setNaoTestados((n) => n.filter((id) => id !== itemId));
    setRespostas((atual) => ({ ...atual, [itemId]: pontos }));
    setAutomaticos(({ [itemId]: _trocado, ...resto }) => resto);
    setStatus(null);
    setConfirmandoLimpar(false);
  }

  function digitar(itemId: string, texto: string) {
    comecar();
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
    if (id) irParaItem(id);
  }

  function irParaItem(id: string) {
    const alvo = formulario.current?.querySelector<HTMLElement>(`#item-${CSS.escape(id)}`);
    if (!alvo) return;
    alvo.scrollIntoView({ behavior: rolarSuave(), block: alvo.offsetHeight > window.innerHeight * 0.6 ? 'start' : 'center' });
    const campo = alvo.querySelector<HTMLInputElement>('input:not([type="range"])');
    campo?.focus({ preventScroll: true });
  }

  /** Só leva à parte de gravar, para conferir data, resultado e observações. */
  function irParaSalvar() {
    const titulo = formulario.current?.querySelector<HTMLElement>('#titulo-salvar');
    titulo?.scrollIntoView({ behavior: rolarSuave(), block: 'start' });
    titulo?.focus({ preventScroll: true });
  }

  function limpar() {
    if (!confirmandoLimpar) {
      setConfirmandoLimpar(true);
      return;
    }
    inicio.current = null;
    setRespostas({});
    setAutomaticos({});
    setNaoTestados([]);
    setRascunhos({});
    setMostrarPendentes(false);
    setConfirmandoLimpar(false);
    setStatus(null);
  }

  async function salvar() {
    if (salvando) return;
    // Um valor recusado não pode sumir em silêncio, mesmo num campo opcional.
    const comErro = todosOsItens(escala).find((i) => erroCampo[i.id]);
    if (comErro) {
      irParaItem(comErro.id);
      setStatus({ tipo: 'erro', texto: `Não salvou: corrija ou apague o valor de “${comErro.enunciado}”.` });
      return;
    }
    if (!resultado.completa) {
      if (resultado.itensPendentes.length > 0) irParaProximoPendente();
      else setStatus({ tipo: 'erro', texto: 'Nenhum item foi testado: não há resultado para gravar.' });
      return;
    }
    if (!backend) return;
    if (!avaliadoEm) {
      setStatus({ tipo: 'erro', texto: 'Informe a data e a hora em que a avaliação foi feita.' });
      return;
    }
    setSalvando(true);
    setStatus(null);
    setSalvoPara(null);
    setJaGravada(false);
    // Fixa a hora antes de enviar: a nova tentativa manda exatamente a mesma avaliação.
    setDataDigitada(avaliadoEm);
    try {
      const registro = montarRegistro({ id: idAvaliacao, escala, respostas, pacienteId, observacoes, avaliadoEm: new Date(avaliadoEm), duracaoSegundos: duracaoEmSegundos(inicio.current || null, Date.now()) });
      await backend.salvarAvaliacao(registro);
      setStatus({ tipo: 'ok', texto: `Avaliação salva. ${escala.sigla ?? escala.nome}: ${resultadoEmTexto(escala, resultado, naoTestados.length)}` });
      setSalvoPara(pacienteId);
      inicio.current = null;
      setRespostas({});
      setAutomaticos({});
      setNaoTestados([]);
      setRascunhos({});
      setObservacoes('');
      setMostrarPendentes(false);
      setDataDigitada(null);
      setAbertoEm(paraDataHoraLocal(new Date()));
      setIdAvaliacao(crypto.randomUUID());
      // Um rascunho antigo ainda sem decisão continua oferecido.
      if (chave) {
        if (antigo) gravarRascunho(chave, antigo);
        else apagarRascunho(chave);
      }
      onSalvo?.(escala.id);
    } catch (e) {
      setJaGravada(e instanceof ErroJaGravada);
      setStatus({
        tipo: 'erro',
        texto:
          e instanceof ErroSemConexao
            ? 'Sem conexão: não deu para confirmar se a avaliação foi salva. Suas respostas continuam aqui. Toque em salvar de novo quando a rede voltar; ela não será duplicada.'
            : mensagemDe(e, 'Não foi possível salvar.'),
      });
    } finally {
      setSalvando(false);
    }
  }

  const quantasAntigas = antigo ? Object.keys(antigo.respostas).length + (antigo.naoTestados?.length ?? 0) : 0;
  const resumo = valorResultado(escala, resultado);
  const proxima = pacote?.escalas.slice(pacote.escalas.indexOf(escala.id) + 1).map(buscarEscala).find((e) => e !== undefined);

  /** Entra como resposta automática: mostra de onde veio e pode ser trocada. */
  function usarDasFichas(sugeridas: Sugestao[]) {
    setRespostas((r) => ({ ...Object.fromEntries(sugeridas.map((s) => [s.itemId, s.pontos])), ...r }));
    setAutomaticos((a) => ({ ...a, ...Object.fromEntries(sugeridas.map((s) => [s.itemId, `Das fichas: ${s.origem}`])) }));
    setStatus(null);
  }

  return (
    <div className="lancamento">
      <form ref={formulario} className="formulario" onSubmit={(e) => e.preventDefault()} noValidate>
        {erroEdicoes && <Aviso>Não deu para ler os textos editados pela coordenação. Aparecem os textos originais do app.</Aviso>}
        {antigo && (
          <Aviso className="aviso-acao aviso-rascunho" role="status">
            <span>
              Há {quantasAntigas === 1 ? '1 resposta não salva' : `${quantasAntigas} respostas não salvas`} de{' '}
              {new Date(antigo.salvoEm).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' })}
              {pacienteFixo ? ' para este paciente' : ''}.{respondeuAlgo && ' Recuperar troca as respostas marcadas agora.'}
            </span>
            <span className="acoes-linha">
              <Botao tom="primario" onClick={recuperar}>
                Recuperar
              </Botao>
              <Botao onClick={descartar}>
                Descartar
              </Botao>
            </span>
          </Aviso>
        )}
        {escala.id === 'apache-ii' && pacienteId !== '' && !antigo && <PrimeiroDiaCti key={pacienteId} pacienteId={pacienteId} respondidos={Object.keys(respostas)} onUsar={usarDasFichas} />}
        {escala.dominios.map((dominio) => {
          const p = porDominio.get(dominio.id);
          return (
            <fieldset key={dominio.id} className="dominio" inert={salvando}>
              <legend>
                <span>{dominio.nome}</span>
                {p && (
                  <span className={(p.obrigatorios > 0 ? p.completo : p.respondidos === p.total) ? 'contador completo' : 'contador'}>
                    {p.respondidos}/{p.total}
                  </span>
                )}
              </legend>
              {dominio.itens.map((item, i) => {
                const acima = dominio.itens[i - 1];
                const destacar = mostrarPendentes && pendentes.has(item.id);
                return ehNumerico(item) ? (
                  <CampoNumerico
                    key={item.id}
                    item={item}
                    conferencia={conferenciaDe(escala, item.id)}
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
                    conferencia={conferenciaDe(escala, item.id)}
                    valor={respostas[item.id]}
                    origem={automaticos[item.id]}
                    onEscolher={(pontos) => responder(item.id, pontos)}
                    comSinal={comSinal}
                    textosSemResposta={escala.rotuloSemResposta}
                      onNaoTestado={aceitaNaoTestado(item) ? () => alternarNaoTestado(item.id) : undefined}
                    naoTestado={naoTestados.includes(item.id)}
                    destacarPendente={destacar}
                    legendaRepetida={acima !== undefined && !ehNumerico(acima) && legendaDaRegua(acima) === legendaDaRegua(item)}
                  />
                );
              })}
            </fieldset>
          );
        })}

        <section className="salvar" aria-labelledby="titulo-salvar">
          <h2 id="titulo-salvar" tabIndex={-1}>Registrar avaliação</h2>
          {pacienteFixo ? (
            <p className="paciente-fixo">
              Paciente: <strong>{pacienteFixo.prontuario ?? '…'}</strong>
              {pacienteFixo.leito && !pacienteFixo.dataAlta && <span> · leito {pacienteFixo.leito}</span>}
              {pacienteFixo.dataAlta && <span> · com alta; a data precisa estar dentro da internação</span>}
            </p>
          ) : (
            backend && (
              <div inert={salvando}>
                <SeletorPaciente valor={pacienteEscolhido} onEscolher={setPacienteEscolhido} />
              </div>
            )
          )}
          <label>
            Data e hora da avaliação
            <input type="datetime-local" readOnly={salvando} value={avaliadoEm} max={paraDataHoraLocal(new Date())} onChange={(e) => setDataDigitada(e.target.value)} />
          </label>
          <label>
            Observações
            <textarea readOnly={salvando} value={observacoes} onChange={(e) => setObservacoes(e.target.value)} rows={2} />
            <small>Não escreva o nome do paciente.</small>
          </label>
          {resultado.completa && (
            <p className="previa-resultado">
              <strong>
                {escala.sigla ?? escala.nome}: {resumo.principal} {resumo.complemento}
              </strong>
              {resultado.faixa && !resumo.texto && <span>{resultado.faixa.texto}</span>}
              {naoTestados.length > 0 && <span>{textoNaoTestados(naoTestados.length, escala)}</span>}
            </p>
          )}
          <Botao tom="primario"
            onClick={salvar}
            disabled={!backend || salvando || !pacienteId}
            aria-describedby={!resultado.completa ? 'motivo-salvar' : undefined}
          >
            {salvando ? 'Salvando…' : 'Salvar avaliação'}
          </Botao>
          {resultado.itensPendentes.length > 0 && backend && !recemSalva && (
            <p id="motivo-salvar" className="dica">
              {resultado.itensPendentes.length === 1 ? 'Falta 1 item obrigatório' : `Faltam ${resultado.itensPendentes.length} itens obrigatórios`}. Ao tocar em salvar, o app leva você ao primeiro.
            </p>
          )}
          {backend && !pacienteId && <p className="dica">Escolha o paciente para salvar.</p>}
          {!backend && (
            <Aviso>
              {estado.tipo === 'carregando' || !backendSessao
                ? 'Entre no app para salvar a avaliação. O cálculo funciona sem entrar.'
                : 'Entre no app para salvar a avaliação.'}
            </Aviso>
          )}
          {/* Sempre na tela: região viva que nasce já com o texto pode não ser lida. */}
          <div role="status">{status && <p className={status.tipo === 'ok' ? 'sucesso' : 'erro'}>{status.texto}</p>}</div>
          {status?.tipo === 'ok' && salvoPara && !onSalvo && (
            <p>
              <Link to={`/pacientes/${salvoPara}?escala=${escala.id}`}>Ver a evolução do paciente</Link>
            </p>
          )}
          {status?.tipo === 'ok' && salvoPara && !onSalvo && !pacote && !pacienteFixo?.dataAlta && (
            <div className="acoes-linha">
              <Botao para={`/pacientes/${salvoPara}/nova`}>
                Lançar outra escala
              </Botao>
              <Botao para={`/plantao/${salvoPara}`}>
                Ir para a ficha de plantão
              </Botao>
            </div>
          )}
          {salvoPara && pacote && (
            <div className="acoes-linha">
              {proxima ? (
                <Botao tom="primario" para={`/pacientes/${salvoPara}/avaliar/${proxima.id}?pacote=${pacote.id}`}>
                  Próxima: {proxima.sigla ?? proxima.nome} ({pacote.escalas.indexOf(proxima.id) + 1} de {pacote.escalas.length})
                </Botao>
              ) : (
                <p className="sucesso">Pacote “{pacote.nome}” concluído.</p>
              )}
            </div>
          )}
          {jaGravada && (
            <div className="acoes-linha">
              {!onSalvo && (
                <Botao para={`/pacientes/${pacienteId}?escala=${escala.id}`}>
                  Ver a que foi gravada
                </Botao>
              )}
              <Botao
               
               
                onClick={() => {
                  setIdAvaliacao(crypto.randomUUID());
                  setJaGravada(false);
                  setStatus({ tipo: 'erro', texto: 'Agora, salvar cria outra avaliação. Se a anterior estiver errada, anule-a no histórico do paciente.' });
                }}
              >
                Salvar a tela como outra avaliação
              </Botao>
            </div>
          )}
        </section>
      </form>

      <aside className="painel" aria-label="Resultado da avaliação" hidden={recemSalva} inert={salvando}>
        <PainelResultado
          escala={escala}
          resultado={resultado}
          progresso={progresso}
          itensAConferir={aConferir}
          temRespostas={temRespostas}
          naoTestados={naoTestados.length}
          onProximoPendente={irParaProximoPendente}
          onLimpar={limpar}
          confirmandoLimpar={confirmandoLimpar}
          onCancelarLimpar={() => setConfirmandoLimpar(false)}
        />
      </aside>

      {/* Em telas estreitas, o resultado fica fixo no rodapé enquanto o avaliador rola os itens. */}
      {!recemSalva && <div className="resumo-fixo" aria-hidden="true">
        <div className="resumo-fixo-valor">
          <span className="resumo-fixo-rotulo">{rotuloDoResultado(escala)}</span>
          <strong className={/^[−+-]?\d+([.,]\d+)?$/.test(resumo.principal) ? 'so-numero' : undefined}>{resumo.principal}</strong>
          {resumo.complemento && <span> {resumo.complemento}</span>}
        </div>
        <div className="barra-progresso">
          <span style={{ width: `${progresso.fracao * 100}%` }} />
        </div>
        {resultado.itensPendentes.length > 0 ? (
          <Botao tom="primario" tabIndex={-1} onClick={irParaProximoPendente}>
            Próximo ({resultado.itensPendentes.length})
          </Botao>
        ) : (
          <Botao tom="primario" tabIndex={-1} onClick={irParaSalvar} disabled={salvando}>
            Conferir e salvar
          </Botao>
        )}
      </div>}
    </div>
  );
}
