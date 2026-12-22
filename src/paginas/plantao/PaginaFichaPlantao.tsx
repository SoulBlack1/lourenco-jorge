import { useEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import { Link, useBlocker, useLocation, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { PainelAlertas } from '../../componentes/PainelAlertas';
import { avaliarValor, emVmInvasiva, menorDeIdade, PALAVRA, resumirAlertas, textoFaixa, type Avaliacao, type FaixaUnidade, type Referencia } from '../../formularios/alertas';
import { EvolucaoPlantao } from '../../componentes/EvolucaoPlantao';
import { ErroCarregar } from '../../componentes/ErroCarregar';
import { diaDeInternacao, formatarData, formatarDataHora } from '../../escalas/evolucao';
import {
  calcularMecanica,
  calcularPF,
  camposPlantao,
  diasDesde,
  EXAMES,
  GASOMETRIA,
  iniciarFicha,
  juntarVarias,
  LARGURAS,
  lerVarias,
  secoesPlantao,
  TURNOS,
  validarPlantao,
  type CampoPlantao,
  type FichaPlantao,
  type Turno,
} from '../../formularios/plantao';
import {
  camposParaRepetir,
  escalasQueFaltam,
  primeiraFicha,
  proximoSemFicha,
} from '../../formularios/reaproveitar';
import { AVISO_FAIXAS, carregarFaixas } from '../../lib/faixas';
import { useFila } from '../../lib/fila';
import type { FichaNaFila } from '../../lib/fila-fichas';
import { ErroFichaMudou, ErroSemConexao, mensagemDe } from '../../lib/erros';
import { useBackendAtivo, useCarregar } from '../../lib/sessao';
import type { NovaFicha, PacienteNoPlantao } from '../../lib/tipos-dados';
import { useHoje } from '../../lib/hoje';
import { buscarEscala } from '../../escalas/registro';
import { ESCALAS_DA_FICHA, EscalasDoPlantao, textoEscala } from './EscalasDoPlantao';
import { JanelaEscala } from './JanelaEscala';
import { JanelaSair } from './JanelaSair';

/** Faixa de referência embaixo do campo, com o aviso escrito quando o valor sai dela. */
function NotaReferencia({ id, referencia: ref, avaliacao }: { id?: string; referencia: Referencia; avaliacao: Avaliacao | null }) {
  const fora = avaliacao && avaliacao.situacao !== 'normal' ? avaliacao : null;
  return (
    <small id={id} className={fora ? (fora.critico ? 'nota-ref fora critico' : 'nota-ref fora') : 'nota-ref'}>
      {fora && <strong>{fora.critico ? `Crítico, ${PALAVRA[fora.situacao as 'baixo']}` : PALAVRA[fora.situacao as 'baixo']}.</strong>}{' '}
      Ref. {textoFaixa(ref)}
    </small>
  );
}

interface PropsCampo {
  campo: CampoPlantao;
  valor: string;
  /** Valor do plantão anterior, mostrado quando o campo recomeça vazio. */
  anterior?: string;
  /** De onde veio o valor, quando não foi digitado nesta ficha. */
  origem?: string;
  erro?: string;
  dia: string;
  /** undefined: variável sem referência ou alertas desligados. */
  avaliacao?: Avaliacao | null;
  referencia?: Referencia;
  onRepetir: () => void;
  onMudar: (v: string) => void;
}

function Campo({ campo: c, valor, anterior, origem, erro, dia, avaliacao, referencia, onRepetir, onMudar }: PropsCampo) {
  const id = `plantao-${c.id}`;
  const descricao = [c.ajuda && `${id}-ajuda`, avaliacao !== undefined && `${id}-ref`, anterior && !valor && `${id}-anterior`, origem && valor && `${id}-origem`, erro && `${id}-erro`].filter(Boolean).join(' ') || undefined;
  const [noCelular, naTelaLarga] = LARGURAS[c.id] ?? [6, 6];
  const largura = { '--c': noCelular, '--l': naTelaLarga } as CSSProperties;
  const comum = { id, value: valor, 'aria-describedby': descricao, 'aria-invalid': erro ? true : undefined };
  const dias = c.tipo === 'data' && ['dataTot', 'dataReiot', 'dataTqt'].includes(c.id) ? diasDesde(valor, dia) : null;
  const notas = (
    <>
      {c.ajuda && <small id={`${id}-ajuda`}>{c.ajuda}</small>}
      {avaliacao !== undefined && referencia && <NotaReferencia id={`${id}-ref`} referencia={referencia} avaliacao={avaliacao} />}
      {dias !== null && <small>Há {dias === 1 ? '1 dia' : `${dias} dias`}</small>}
      {anterior && !valor && (
        <small id={`${id}-anterior`} className="valor-anterior">
          Anterior: {anterior}
        </small>
      )}
      {anterior && !valor && (
        <button type="button" className="botao-repetir" onClick={onRepetir} aria-label={`Repetir ${c.rotulo} do plantão anterior`}>
          Repetir
        </button>
      )}
      {origem && valor && (
        <small id={`${id}-origem`} className="origem-campo">
          {origem}
        </small>
      )}
      {erro && (
        <small id={`${id}-erro`} className="erro">
          {erro}
        </small>
      )}
    </>
  );
  if (c.tipo === 'varias') {
    const marcadas = lerVarias(valor);
    return (
      <div className="campo-plantao" style={largura} role="group" aria-labelledby={`${id}-rotulo`} aria-describedby={descricao}>
        <span id={`${id}-rotulo`} className="rotulo-campo">
          {c.rotulo}
        </span>
        <div className="fichas-marcar">
          {c.opcoes.map((o) => (
            <button
              key={o}
              type="button"
              aria-pressed={marcadas.includes(o)}
              onClick={() => onMudar(juntarVarias(c.opcoes.filter((x) => (x === o) !== marcadas.includes(x))))}
            >
              {o}
            </button>
          ))}
        </div>
        {notas}
      </div>
    );
  }
  // Poucas opções: um toque resolve. Tocar de novo na marcada limpa.
  if (c.tipo === 'escolha' && c.opcoes.length <= 3) {
    return (
      <div className="campo-plantao" style={largura} role="group" aria-labelledby={`${id}-rotulo`} aria-describedby={descricao}>
        <span id={`${id}-rotulo`} className="rotulo-campo">
          {c.rotulo}
        </span>
        <div className="escolha-rapida">
          {c.opcoes.map((o) => (
            <button key={o} type="button" aria-pressed={valor === o} onClick={() => onMudar(valor === o ? '' : o)}>
              {o}
            </button>
          ))}
        </div>
        {notas}
      </div>
    );
  }
  return (
    <div className={c.tipo === 'numero' ? 'campo-plantao campo-medida' : 'campo-plantao'} style={largura}>
      <label htmlFor={id} className="rotulo-campo">
        {c.rotulo}
        {c.tipo === 'numero' && c.unidade && <span className="unidade-rotulo">{c.unidade}</span>}
      </label>
      {c.tipo === 'escolha' ? (
        <select {...comum} onChange={(e) => onMudar(e.target.value)}>
          <option value="">—</option>
          {c.opcoes.map((o) => (
            <option key={o}>{o}</option>
          ))}
        </select>
      ) : c.tipo === 'texto' && c.linhas ? (
        <textarea {...comum} rows={c.linhas} style={{ '--linhas': c.linhas } as CSSProperties} maxLength={4000} onChange={(e) => onMudar(e.target.value)} />
      ) : (
        <input
          {...comum}
          type={c.tipo === 'data' ? 'date' : 'text'}
          max={c.tipo === 'data' ? dia : undefined}
          // Teclado de texto só onde cabe sinal negativo: o decimal do iPhone não tem o "−".
          inputMode={c.tipo === 'numero' && c.minimo >= 0 ? 'decimal' : undefined}
          maxLength={c.tipo === 'texto' ? 200 : 10}
          autoComplete="off"
          onChange={(e) => onMudar(e.target.value)}
        />
      )}
      {notas}
    </div>
  );
}

const ATALHOS = [
  { id: 'alertas', titulo: 'Alertas' },
  ...secoesPlantao.slice(0, 3).map((s) => ({ id: s.id, titulo: s.id === 'suporte' ? 'Ventilação' : s.id === 'proposta' ? 'Proposta' : s.titulo })),
  { id: 'exames', titulo: 'Exames' },
  { id: 'ultimas24h', titulo: 'Últimas 24 h' },
];

function dataCurta(iso: string): string {
  return formatarData(new Date(`${iso}T12:00`).getTime());
}

interface PropsFormulario {
  paciente: PacienteNoPlantao;
  /** Última ficha da internação passada, só quando esta ainda não tem nenhuma. */
  internacaoAnterior: FichaPlantao | null;
  faixas: FaixaUnidade[];
  /** Próximo leito sem ficha do dia. */
  proximoDe: (dia: string) => PacienteNoPlantao | null;
  onSalvo: () => void;
  onRecarregar: () => void;
}

const nomeDoLeito = (leito: string | null, prontuario: string) => (leito ? `leito ${leito.replace(/^leito\s+/i, '')}` : prontuario);

function Formulario({ paciente, internacaoAnterior, faixas, proximoDe, onSalvo, onRecarregar }: PropsFormulario) {
  const backend = useBackendAtivo();
  const hoje = useHoje();
  /** "Hoje" que a tela já considerou; difere de `hoje` logo depois da meia-noite. */
  const [hojeVisto, setHojeVisto] = useState(hoje);
  const [anterior] = useState(paciente.ficha);
  const [escalas, setEscalas] = useState(paciente.escalas);
  const [avisoEscala, setAvisoEscala] = useState<string | null>(null);
  const [dia, setDia] = useState(hoje);
  const [turno, setTurno] = useState<Turno>(anterior?.turno ?? '24h');
  const [inicial] = useState(() => (anterior ? { valores: {}, origens: {} } : primeiraFicha(paciente.entrada, internacaoAnterior)));
  /** Ficha do plantão escolhido. Na primeira da internação, com o que o cadastro já diz. */
  const comecar = (d: string, t: Turno) => {
    const f = iniciarFicha(anterior, d, t);
    return { ...f, valores: { ...inicial.valores, ...f.valores } };
  };
  const [dados, setDados] = useState(() => comecar(hoje, anterior?.turno ?? '24h'));
  const [origens, setOrigens] = useState<Record<string, string>>(inicial.origens);
  const [mudou, setMudou] = useState(false);
  const [erros, setErros] = useState<Record<string, string>>({});
  const [mensagem, setMensagem] = useState<{ tipo: 'erro' | 'conflito' | 'sem-rede' | 'guardada'; texto: string } | null>(null);
  const [salvando, setSalvando] = useState(false);
  /** Id da próxima versão: o mesmo ao tentar de novo, outro a cada mudança. */
  const id = useRef<string>(crypto.randomUUID());
  /** Versão sobre a qual a próxima é salva. */
  const base = useRef(anterior?.id ?? null);
  const continua = anterior?.dia === dia && anterior.turno === turno;
  const calculos = useMemo(() => calcularMecanica(dados.valores), [dados.valores]);

  const fila = useFila();
  /** Ficha desta internação parada no aparelho, desta ou de outra visita. */
  const guardada = fila.itens.find((i) => i.internacaoId === paciente.internacaoId);
  /** O que a última tentativa mandou, para guardar exatamente aquilo. */
  const tentada = useRef<NovaFicha | null>(null);
  const nome = nomeDoLeito(paciente.leito, paciente.prontuario);
  const enviada = fila.enviadas[paciente.internacaoId];
  // A guardada chegou ao banco com a tela aberta: a próxima versão parte dela.
  const vista = useRef(enviada);
  useEffect(() => {
    if (!enviada || enviada === vista.current) return;
    vista.current = enviada;
    base.current = enviada;
    if (!mudou) onSalvo();
  }, [enviada]);

  async function guardarNoAparelho() {
    if (!tentada.current) return;
    try {
      await fila.guardar(tentada.current, nome.replace(/^l/, 'L'));
      setMudou(false);
      setMensagem({ tipo: 'guardada', texto: 'Guardada neste aparelho. Será enviada quando a rede voltar, com o app aberto, em até 48 horas.' });
    } catch {
      setMensagem({ tipo: 'erro', texto: 'Este navegador não deixou guardar a ficha. O texto continua na tela: não feche esta página.' });
    }
  }

  /** Traz a guardada para a tela, para conferir com a atual. Só vira versão nova quando a pessoa salvar. */
  function abrirGuardada(f: FichaNaFila) {
    tocar();
    setDia(f.ficha.dia);
    setTurno(f.ficha.turno);
    setDados({ valores: f.ficha.dados.valores, exames: f.ficha.dados.exames });
    setOrigens({});
    setErros({});
  }

  /** Já salvou e está indo para o próximo leito: não há o que perder. */
  const podeSair = useRef(false);
  // Link, menu ou "voltar" do celular com texto não salvo: a saída espera a decisão. Abrir escala não sai da ficha.
  const saida = useBlocker(({ currentLocation, nextLocation }) => mudou && !podeSair.current && currentLocation.pathname !== nextLocation.pathname);
  // Fechar ou recarregar a aba, e o botão Sair, que não passam pelo roteador.
  useEffect(() => {
    if (!mudou) return;
    const avisar = (e: BeforeUnloadEvent) => e.preventDefault();
    const aoClicar = (e: MouseEvent) => {
      if (!(e.target instanceof Element) || !e.target.closest('[data-sair]')) return;
      if (window.confirm('Sair do app sem salvar a ficha? O que você escreveu será perdido.')) return;
      e.preventDefault();
      e.stopPropagation();
    };
    window.addEventListener('beforeunload', avisar);
    document.addEventListener('click', aoClicar, true);
    return () => {
      window.removeEventListener('beforeunload', avisar);
      document.removeEventListener('click', aoClicar, true);
    };
  }, [mudou]);
  // A janela de saída devolve o foco ao fechar; só depois dela dá para levar ao campo com erro.
  const campoComErro = useRef<string | null>(null);
  useEffect(() => {
    if (saida.state !== 'unblocked' || !campoComErro.current) return;
    document.getElementById(campoComErro.current)?.focus();
    campoComErro.current = null;
  }, [saida.state]);
  async function salvarESair() {
    if (await salvar(false, true)) saida.proceed?.();
    else saida.reset?.();
  }

  function tocar() {
    tentada.current = null;
    setMudou(true);
    setMensagem(null);
    id.current = crypto.randomUUID();
  }

  function mudar(campo: string, v: string) {
    tocar();
    setErros(({ [campo]: _tirado, ...resto }) => resto);
    setOrigens(({ [campo]: _digitado, ...resto }) => resto);
    setDados((d) => ({ ...d, valores: { ...d.valores, [campo]: v } }));
  }

  /** Traz do plantão anterior os campos pedidos, marcados com o dia de onde vieram. */
  function repetir(campos: string[]) {
    if (!anterior || campos.length === 0) return;
    tocar();
    const de = anterior.dados.valores;
    const origem = `Repetido de ${dataCurta(anterior.dia)}. Confira.`;
    setDados((d) => ({ ...d, valores: { ...d.valores, ...Object.fromEntries(campos.map((c) => [c, de[c] ?? ''])) } }));
    setOrigens((o) => ({ ...o, ...Object.fromEntries(campos.map((c) => [c, origem])) }));
  }

  function mudarExame(data: string, exame: string, v: string) {
    tocar();
    setDados((d) => ({ ...d, exames: d.exames.map((e) => (e.data === data ? { ...e, valores: { ...e.valores, [exame]: v } } : e)) }));
  }

  /** Troca o plantão. Sem nada digitado, recomeça a partir da ficha anterior; senão, mantém o que está na tela. */
  function trocarPlantao(novoDia: string, novoTurno: Turno) {
    if (!novoDia) return;
    setDia(novoDia);
    setTurno(novoTurno);
    id.current = crypto.randomUUID();
    if (!mudou) {
      setDados(comecar(novoDia, novoTurno));
      setOrigens(inicial.origens);
    }
    else {
      const exames = new Map(dados.exames.map((e) => [e.data, e]));
      setDados((d) => ({ ...d, exames: iniciarFicha(anterior, novoDia, novoTurno).exames.map((e) => exames.get(e.data) ?? e) }));
    }
  }

  // Virou o dia com a ficha aberta: sem nada digitado, passa sozinha para hoje; senão, quem escreve decide.
  useEffect(() => {
    if (hoje === hojeVisto || (dia === hojeVisto && mudou)) return;
    if (dia === hojeVisto) trocarPlantao(hoje, turno);
    setHojeVisto(hoje);
  }, [hoje, hojeVisto, dia, mudou]);

  // A escala aberta fica no endereço: o "voltar" do celular fecha a janela, e não a ficha.
  const [parametros, setParametros] = useSearchParams();
  const local = useLocation();
  const navegar = useNavigate();
  const janela = parametros.get('escala');
  const emSequencia = parametros.get('sequencia') === '1';
  const abrirEscala = (escala: string, trocar = false, sequencia = false) => {
    setAvisoEscala(null);
    setParametros(sequencia ? { escala, sequencia: '1' } : { escala }, { replace: trocar, state: { daFicha: true }, preventScrollReset: true });
  };
  const fecharEscala = () => {
    if ((local.state as { daFicha?: boolean } | null)?.daFicha) navegar(-1);
    else setParametros({}, { replace: true, preventScrollReset: true });
  };
  const faltamHoje = escalasQueFaltam(ESCALAS_DA_FICHA, escalas, hoje);
  /** Abre a próxima da sequência, ou volta à ficha quando acabou. Diz se abriu. */
  function avancar(depoisDe: string): void {
    const proxima = escalasQueFaltam(ESCALAS_DA_FICHA, escalas, hoje, depoisDe)[0];
    if (proxima) abrirEscala(proxima, true, true);
    else fecharEscala();
  }
  async function escalaSalva(escalaId: string) {
    if (emSequencia) avancar(escalaId);
    else fecharEscala();
    const nome = buscarEscala(escalaId)?.sigla ?? buscarEscala(escalaId)?.nome ?? 'Escala';
    try {
      const atual = (await backend?.listarPlantao())?.find((p) => p.internacaoId === paciente.internacaoId);
      if (atual) setEscalas(atual.escalas);
      setAvisoEscala(`${nome} salva: ${textoEscala(escalaId, atual?.escalas[escalaId])}.`);
    } catch {
      setAvisoEscala(`${nome} salva. Sem conexão para mostrar o resultado aqui; ele entra ao salvar a ficha.`);
    }
  }

  /** `porCima`: depois de um conflito, salva a tela como versão mais nova; a outra continua no histórico. */
  async function salvar(porCima = false, saindo = false, indoAoProximo = false): Promise<boolean> {
    const achados = validarPlantao(dados, dia);
    setErros(achados);
    const primeiro = camposPlantao.find((c) => achados[c.id]);
    if (primeiro) {
      setMensagem({ tipo: 'erro', texto: `Confira o campo ${primeiro.rotulo}.` });
      campoComErro.current = `plantao-${primeiro.id}`;
      if (!saindo) document.getElementById(campoComErro.current)?.focus();
      return false;
    }
    if (!backend) return false;
    const limpos = Object.fromEntries(Object.entries(dados.valores).map(([k, v]) => [k, v.trim()]).filter(([, v]) => v));
    const montar = (e: typeof escalas): NovaFicha => ({
      id: id.current,
      pacienteId: paciente.pacienteId,
      internacaoId: paciente.internacaoId,
      anteriorId: base.current,
      dia,
      turno,
      dados: { valores: limpos, exames: dados.exames, escalas: e },
    });
    // A rede pode cair antes mesmo de reler as escalas: aí vão as que estão na tela.
    tentada.current = montar(escalas);
    setSalvando(true);
    setMensagem(null);
    try {
      // As escalas são relidas na hora: alguém pode ter lançado uma depois que a ficha foi aberta.
      const agora = (await backend.listarPlantao()).find((p) => p.internacaoId === paciente.internacaoId);
      if (porCima) base.current = agora?.ficha?.id ?? null;
      tentada.current = montar(agora?.escalas ?? escalas);
      await backend.salvarFicha(tentada.current);
      if (guardada) await fila.tirarDaInternacao(paciente.internacaoId).catch(() => undefined);
      setMudou(false);
      if (!saindo && !indoAoProximo) onSalvo();
      return true;
    } catch (e) {
      setMensagem(
        e instanceof ErroFichaMudou
          ? { tipo: 'conflito', texto: e.message }
          : e instanceof ErroSemConexao
            ? { tipo: 'sem-rede', texto: 'Sem conexão: não deu para confirmar se salvou. O texto continua na tela. Tente de novo quando a rede voltar; não duplica.' }
            : { tipo: 'erro', texto: mensagemDe(e, 'Não foi possível salvar.') },
      );
      return false;
    } finally {
      setSalvando(false);
    }
  }

  const proximo = proximoDe(dia);
  async function salvarEProximo() {
    if (!proximo || !(await salvar(false, false, true))) return;
    podeSair.current = true;
    navegar(`/plantao/${proximo.pacienteId}`, { state: { salva: nomeDoLeito(paciente.leito, paciente.prontuario) } });
  }

  const resumo = useMemo(() => resumirAlertas(dados, dia, faixas), [dados, dia, faixas]);
  const referencia = (variavel: string) => resumo.referencias.get(variavel);
  const adulto = !menorDeIdade(dados.valores);
  const avaliar = (variavel: string, texto: string | undefined) =>
    adulto && referencia(variavel) ? avaliarValor(variavel, texto, emVmInvasiva(dados.valores), referencia(variavel)) : undefined;

  /** Quantos campos da parte já têm valor, para ver de longe o que falta. */
  const preenchidos = (parte: string): string => {
    if (parte === 'alertas') return String(resumo.alertas.length);
    const secao = secoesPlantao.find((s) => s.id === parte);
    if (secao) return `${secao.campos.filter((c) => dados.valores[c.id]?.trim()).length}/${secao.campos.length}`;
    const linhas = [...EXAMES, ...GASOMETRIA];
    const doDia = dados.exames.find((e) => e.data === dia)?.valores ?? {};
    return `${linhas.filter((l) => doDia[l.id]?.trim()).length}/${linhas.length}`;
  };
  const aRepetir = (s: (typeof secoesPlantao)[number]) => (anterior && !continua ? camposParaRepetir(s, dados.valores, anterior.dados.valores) : []);
  // FiO₂ já digitada na ventilação serve para o P/F do dia, se a coleta foi feita com ela.
  const exameDoDia = dados.exames.find((e) => e.data === dia)?.valores ?? {};
  const fio2DaVentilacao = exameDoDia.po2?.trim() && !exameDoDia.fio2Gaso?.trim() ? dados.valores.fio2?.trim() : undefined;

  const tabela = (titulo: string, linhas: typeof EXAMES, comPF: boolean) => (
      <table className="tabela-exames">
        <caption>{titulo}</caption>
        <thead>
          <tr>
            <th scope="col">Exame</th>
            {dados.exames.map((e) => (
              <th key={e.data} scope="col" className={e.data === dia ? 'do-dia' : undefined}>
                {dataCurta(e.data)}
                <small>{e.data === hoje ? 'hoje' : e.data === dia ? 'plantão' : ' '}</small>
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {linhas.map((l) => (
            <tr key={l.id}>
              <th scope="row">
                {l.rotulo}
                {adulto && referencia(l.id) && (
                  <small className="ref-exame">
                    {textoFaixa(referencia(l.id)!)} {referencia(l.id)!.unidade}
                  </small>
                )}
              </th>
              {dados.exames.map((e) => {
                const a = avaliar(l.id, e.valores[l.id]);
                const fora = a && a.situacao !== 'normal' ? a : null;
                return (
                <td key={e.data} className={e.data === dia ? 'do-dia' : undefined}>
                  <input
                    className={fora ? (fora.critico ? 'fora critico' : 'fora') : undefined}
                    value={e.valores[l.id] ?? ''}
                    onChange={(ev) => mudarExame(e.data, l.id, ev.target.value)}
                    aria-label={`${l.rotulo} em ${dataCurta(e.data)}${fora ? `, ${fora.critico ? 'crítico, ' : ''}${PALAVRA[fora.situacao as 'baixo']}` : ''}`}
                    inputMode={l.id === 'be' ? undefined : 'decimal'}
                    maxLength={12}
                    autoComplete="off"
                  />
                  {fora && (
                    <span className={fora.critico ? 'seta critico' : 'seta'} aria-hidden="true">
                      {fora.situacao === 'alto' ? '↑' : fora.situacao === 'baixo' ? '↓' : 'confira'}
                      {fora.critico && ' crítico'}
                    </span>
                  )}
                </td>
                );
              })}
            </tr>
          ))}
          {comPF && (
            <tr>
              <th scope="row">
                P/F (calculada)
                {adulto && <small className="ref-exame">{textoFaixa(referencia('pf')!)}</small>}
              </th>
              {dados.exames.map((e) => (
                <td key={e.data} className="numero">
                  {calcularPF(e) ?? '—'}
                  {avaliar('pf', calcularPF(e) ?? undefined)?.situacao === 'baixo' && (
                    <span className={avaliar('pf', calcularPF(e)!)!.critico ? 'seta critico' : 'seta'}>
                      <span aria-hidden="true">↓</span>
                      <span className="visualmente-oculto"> abaixo da referência</span>
                      {avaliar('pf', calcularPF(e)!)!.critico && ' crítico'}
                    </span>
                  )}
                </td>
              ))}
            </tr>
          )}
        </tbody>
      </table>
  );

  return (
    <>
    <form
      className="ficha-plantao"
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        void salvar();
      }}
    >
      <div className="secao campos-plantao">
        <div className="campo-plantao" style={{ '--c': 3, '--l': 3 } as CSSProperties}>
          <label htmlFor="plantao-dia" className="rotulo-campo">Dia do plantão</label>
          <input id="plantao-dia" type="date" value={dia} max={hoje} min={paciente.entrada ?? undefined} onChange={(e) => trocarPlantao(e.target.value, turno)} />
        </div>
        <div className="campo-plantao" style={{ '--c': 3, '--l': 3 } as CSSProperties}>
          <label htmlFor="plantao-turno" className="rotulo-campo">Turno</label>
          <select id="plantao-turno" value={turno} onChange={(e) => trocarPlantao(dia, e.target.value as Turno)}>
            {(Object.keys(TURNOS) as Turno[]).map((t) => (
              <option key={t} value={t}>
                {TURNOS[t]}
              </option>
            ))}
          </select>
        </div>
        <p className="campo-largo dica">
          {!anterior
            ? 'Primeira ficha desta internação.'
            : continua
              ? `Continuando a ficha salva por ${anterior.autor ?? 'profissional'} em ${formatarDataHora(Date.parse(anterior.criadoEm))}.`
              : 'Ficha nova. História, datas e pendências vieram da anterior: confira se ainda valem. Ventilação, exame do dia e condutas começam vazios: toque em “Repetir” no que não mudou.'}
        </p>
        {anterior && !continua && !mudou && diasDesde(anterior.dia, dia) !== null && diasDesde(anterior.dia, dia)! <= 1 && (
          <p className="campo-largo">
            <button type="button" className="botao" onClick={() => trocarPlantao(anterior.dia, anterior.turno)}>
              Continuar a ficha de {dataCurta(anterior.dia)}, {TURNOS[anterior.turno].toLowerCase()}
            </button>
          </p>
        )}
        {hoje !== hojeVisto && (
          <div className="campo-largo aviso aviso-acao" role="alert">
            <span>
              Já é {dataCurta(hoje)}, e esta ficha é do dia {dataCurta(dia)}.
            </span>
            <span className="acoes-linha">
              <button type="button" className="botao" onClick={() => setHojeVisto(hoje)}>
                Manter {dataCurta(dia)}
              </button>
              <button
                type="button"
                className="botao"
                onClick={() => {
                  trocarPlantao(hoje, turno);
                  setHojeVisto(hoje);
                }}
              >
                Mudar para {dataCurta(hoje)}
              </button>
            </span>
          </div>
        )}
        {guardada && !mudou && mensagem?.tipo !== 'guardada' && (
          <div className="campo-largo aviso aviso-acao" role="status">
            <span>
              {guardada.situacao === 'conflito'
                ? 'Uma ficha sua ficou guardada neste aparelho, e outra pessoa salvou antes. Abra a sua, confira com a atual e salve: a sua vira a mais nova, e a outra continua no histórico.'
                : guardada.situacao === 'recusada'
                  ? `Uma ficha sua ficou guardada neste aparelho, e o banco recusou. ${guardada.motivo ?? ''}`
                  : 'Uma ficha sua está guardada neste aparelho, esperando a rede. O que aparece abaixo é a última versão salva no banco.'}
            </span>
            <span className="acoes-linha">
              <button type="button" className="botao" onClick={() => abrirGuardada(guardada)}>
                Abrir a guardada
              </button>
              <button type="button" className="botao" onClick={() => window.confirm('Apagar a ficha guardada neste aparelho? Ela não foi salva no banco.') && void fila.tirarDaInternacao(paciente.internacaoId)}>
                Descartar
              </button>
            </span>
          </div>
        )}
        <p className="campo-largo aviso">Não escreva o nome do paciente em nenhum campo.</p>
      </div>
      <nav className="atalhos-ficha" aria-label="Partes da ficha">
        <span className="quem">
          {paciente.leito?.replace(/^leito\s+/i, '') ?? paciente.prontuario}
          {paciente.iniciais && <small>{paciente.iniciais}</small>}
        </span>
        {ATALHOS.map((a) => (
          <button
            key={a.id}
            type="button"
            onClick={() => {
              const alvo = document.getElementById(`secao-${a.id}`);
              alvo?.scrollIntoView({ block: 'start' });
              alvo?.focus({ preventScroll: true });
            }}
          >
            {a.titulo} <span className="contagem-parte">{preenchidos(a.id)}</span>
          </button>
        ))}
      </nav>
      <PainelAlertas resumo={resumo} dia={dia} />
      {secoesPlantao.map((s) => (
        <section key={s.id} className="secao" aria-labelledby={`secao-${s.id}`}>
          <h2 id={`secao-${s.id}`} tabIndex={-1}>
            {s.titulo}
          </h2>
          {(s.id === 'suporte' || s.id === 'proposta') && aRepetir(s).length > 0 && (
            <p>
              <button type="button" className="botao" onClick={() => repetir(aRepetir(s))}>
                Repetir tudo de {dataCurta(anterior!.dia)} ({aRepetir(s).length === 1 ? '1 campo' : `${aRepetir(s).length} campos`})
              </button>
            </p>
          )}
          {s.id === 'ultimas24h' && (
            <>
              <h3>Escalas</h3>
              <p className="dica">Toque para lançar. A ficha continua aberta por baixo.</p>
              {faltamHoje.length > 1 && (
                <p>
                  <button type="button" className="botao" onClick={() => abrirEscala(faltamHoje[0]!, false, true)}>
                    Lançar em sequência as {faltamHoje.length} que faltam hoje
                  </button>
                </p>
              )}
              <EscalasDoPlantao escalas={escalas} hoje={hoje} onAbrir={abrirEscala} />
              {avisoEscala && (
                <p className="sucesso" role="status">
                  {avisoEscala}
                </p>
              )}
            </>
          )}
          <div className="campos-plantao">
            {s.campos.flatMap((c) => [
              c.grupo && (
                <h3 key={`g-${c.id}`} className="campo-largo">
                  {c.grupo}
                </h3>
              ),
              <Campo
                key={c.id}
                campo={c}
                valor={dados.valores[c.id] ?? ''}
                anterior={c.renova && !continua ? anterior?.dados.valores[c.id] : undefined}
                origem={origens[c.id]}
                erro={erros[c.id]}
                dia={dia}
                avaliacao={avaliar(c.id, dados.valores[c.id])}
                referencia={referencia(c.id)}
                onRepetir={() => repetir([c.id])}
                onMudar={(v) => mudar(c.id, v)}
              />,
              ...(c.id === 'pcuff'
                ? ['DP', 'Cest'].map((nome) => {
                    const k = calculos.find((x) => x.rotulo === nome);
                    return (
                      <div key={nome} className="campo-plantao campo-calculado" style={{ '--c': 3, '--l': 3 } as CSSProperties}>
                        <span className="rotulo-campo">
                          {nome} <span className="unidade-rotulo">calculada</span>
                        </span>
                        <output>{k?.valor ?? '—'}</output>
                        <small>{nome === 'DP' ? 'P platô − PEEP' : 'VT ÷ (P platô − PEEP)'}</small>
                        {nome === 'DP' && adulto && <NotaReferencia referencia={referencia('dp')!} avaliacao={avaliar('dp', k?.valor.replace(' cmH₂O', '')) ?? null} />}
                      </div>
                    );
                  })
                : []),
            ])}
          </div>
          {s.id === 'proposta' && (
            <div className="exames-plantao">
              <h2 id="secao-exames" tabIndex={-1}>
                Exames
              </h2>
              <div className="tabelas-lado">
                {tabela('Laboratório', EXAMES, false)}
                {tabela('Gasometria', GASOMETRIA, true)}
              </div>
              {fio2DaVentilacao && (
                <p className="aviso aviso-acao">
                  <span>Falta a FiO₂ da coleta para calcular o P/F.</span>
                  <button type="button" className="botao" onClick={() => mudarExame(dia, 'fio2Gaso', fio2DaVentilacao)}>
                    Usar {fio2DaVentilacao}%, a da ventilação
                  </button>
                </p>
              )}
            </div>
          )}
        </section>
      ))}
      <div className="barra-salvar">
        <button type="submit" className="botao botao-primario" disabled={salvando || !backend}>
          {salvando ? 'Salvando…' : 'Salvar ficha'}
        </button>
        {proximo && (
          <button type="button" className="botao" disabled={salvando || !backend} onClick={() => void salvarEProximo()}>
            Salvar e abrir {proximo.leito?.replace(/^leito\s+/i, '') ?? proximo.prontuario}
          </button>
        )}
        {mensagem ? (
          <span className={mensagem.tipo === 'guardada' ? 'sucesso' : 'erro'} role="alert">
            {mensagem.texto}{' '}
            {mensagem.tipo === 'sem-rede' && fila.disponivel && (
              <span className="acoes-linha guardar-aparelho">
                <button type="button" className="botao" onClick={() => void guardarNoAparelho()}>
                  Guardar neste aparelho e enviar depois
                </button>
                <small>Fica cifrada neste navegador até ser enviada, por no máximo 48 horas. Evite em aparelho compartilhado.</small>
              </span>
            )}
            {mensagem.tipo === 'conflito' && (
              <span className="acoes-linha">
                <button type="button" className="botao" onClick={() => void salvar(true)}>
                  Salvar o meu como versão mais nova
                </button>
                <button type="button" className="botao" onClick={onRecarregar}>
                  Descartar o meu e abrir a outra
                </button>
              </span>
            )}
          </span>
        ) : (
          <span className="dica">{mudou ? 'Há mudanças não salvas.' : continua ? 'Tudo salvo.' : 'Ficha ainda não salva.'}</span>
        )}
      </div>
    </form>
    {saida.state === 'blocked' && (
      <JanelaSair salvando={salvando} onFicar={() => saida.reset()} onDescartar={() => saida.proceed()} onSalvar={() => void salvarESair()} />
    )}
    {janela && (
      <JanelaEscala
        aberta={janela}
        paciente={{ id: paciente.pacienteId, prontuario: paciente.prontuario, leito: paciente.leito }}
        escalas={escalas}
        hoje={hoje}
        onEscolher={(escala) => abrirEscala(escala, true)}
        onFechar={fecharEscala}
        onSalvo={(escala) => void escalaSalva(escala)}
        fonte={{ valores: dados.valores, dia, escalas }}
        sequencia={
          emSequencia
            ? { faltam: escalasQueFaltam(ESCALAS_DA_FICHA, escalas, hoje, janela).length, aviso: avisoEscala, onPular: () => avancar(janela) }
            : undefined
        }
      />
    )}
    </>
  );
}

/** Cada paciente começa uma tela nova: nada de um leito passa para o outro. */
export function PaginaFichaPlantao() {
  const { pacienteId = '' } = useParams();
  return <FichaDoPaciente key={pacienteId} pacienteId={pacienteId} />;
}

function FichaDoPaciente({ pacienteId }: { pacienteId: string }) {
  const salvaAntes = (useLocation().state as { salva?: string } | null)?.salva;
  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);
  const [abertura, setAbertura] = useState(0);
  const [salva, setSalva] = useState(false);
  /** Os gráficos só são carregados quando alguém abre a seção. */
  const [verEvolucao, setVerEvolucao] = useState(false);
  const plantao = useCarregar(
    async (b) => {
      const [lista, unidade] = await Promise.all([b.listarPlantao(), carregarFaixas(b)]);
      const p = lista.find((x) => x.pacienteId === pacienteId) ?? null;
      // Reinternação sem ficha ainda: a história pregressa vem da internação passada.
      let internacaoAnterior: FichaPlantao | null = null;
      if (p && !p.ficha) {
        const passada = (await b.listarInternacoes(pacienteId)).filter((i) => i.id !== p.internacaoId).at(-1);
        if (passada) internacaoAnterior = (await b.listarFichas(passada.id))[0] ?? null;
      }
      return { lista, p, internacaoAnterior, unidade };
    },
    [pacienteId, abertura],
  );
  const p = plantao.dados?.p ?? null;
  const lista = plantao.dados?.lista ?? [];
  const posicao = lista.findIndex((x) => x.pacienteId === pacienteId);
  const vizinhos = [lista[posicao - 1], posicao >= 0 ? lista[posicao + 1] : undefined];
  const fichas = useCarregar(p ? (b) => b.listarFichas(p.internacaoId) : null, [p?.internacaoId, abertura]);
  const hoje = useHoje();
  const dia = p ? diaDeInternacao(p.entrada, new Date(`${hoje}T12:00`)) : null;
  // Os links das escalas saem da ficha; sem isto, voltar pelo histórico mostraria a versão velha.
  const reabrir = (foiSalva: boolean) => {
    setSalva(foiSalva);
    setAbertura((n) => n + 1);
    window.scrollTo(0, 0);
  };
  return (
    <main id="conteudo" className="pagina-plantao">
      <nav className="trilha" aria-label="Trilha">
        <Link to="/plantao">Plantão</Link>
        {p && (
          <>
            <span aria-hidden="true">/</span>
            <Link to={`/pacientes/${pacienteId}`}>{p.prontuario}</Link>
          </>
        )}
      </nav>
      <ErroCarregar erro={plantao.erro} onTentar={plantao.atualizar} />
      {plantao.carregando && <p className="dica" role="status">Carregando…</p>}
      {plantao.dados && !p && <p>Paciente não encontrado entre os internados.</p>}
      {p && (
        <>
          <header className="cabecalho-paciente">
            <div>
              <p className="rotulo-secao">Passagem de plantão</p>
              <h1>
                {p.leito ? `Leito ${p.leito.replace(/^leito\s+/i, '')}` : 'Sem leito'}
                <span className="iniciais">
                  {' '}
                  · {p.prontuario}
                  {p.iniciais && ` · ${p.iniciais}`}
                </span>
              </h1>
              {dia !== null && <p className="dica">D{dia} de internação</p>}
            </div>
            {p.ficha && (
              <Link to={`/plantao/imprimir?paciente=${pacienteId}`} className="botao">
                Imprimir a última salva
              </Link>
            )}
          </header>
          {vizinhos.some(Boolean) && (
            <nav className="acoes-linha outros-leitos" aria-label="Outros leitos">
              {vizinhos[0] && <Link to={`/plantao/${vizinhos[0].pacienteId}`}>← {nomeDoLeito(vizinhos[0].leito, vizinhos[0].prontuario)}</Link>}
              {vizinhos[1] && <Link to={`/plantao/${vizinhos[1].pacienteId}`}>{nomeDoLeito(vizinhos[1].leito, vizinhos[1].prontuario)} →</Link>}
            </nav>
          )}
          {salvaAntes && !salva && (
            <p className="sucesso" role="status">
              Ficha salva: {salvaAntes}. Agora: {nomeDoLeito(p.leito, p.prontuario)}.
            </p>
          )}
          {salva && (
            <p className="sucesso" role="status">
              Ficha salva.
            </p>
          )}
          <details className="secao evolucao-na-ficha" onToggle={(e) => e.currentTarget.open && setVerEvolucao(true)}>
            <summary>Gráficos de evolução desta internação</summary>
            {verEvolucao && <EvolucaoPlantao key={abertura} pacienteId={pacienteId} internacaoId={p.internacaoId} />}
          </details>
          {plantao.dados!.unidade.falhou && <p className="aviso">{AVISO_FAIXAS}</p>}
          <Formulario key={`${p.internacaoId}-${abertura}`} faixas={plantao.dados!.unidade.faixas} paciente={p} internacaoAnterior={plantao.dados!.internacaoAnterior} proximoDe={(d) => proximoSemFicha(lista, p.internacaoId, d)} onSalvo={() => reabrir(true)} onRecarregar={() => reabrir(false)} />
          {fichas.dados && fichas.dados.length > 0 && (
            <section className="secao" aria-labelledby="titulo-fichas">
              <h2 id="titulo-fichas">Versões salvas</h2>
              <ul className="lista-versoes">
                {fichas.dados.map((f) => (
                  <li key={f.id}>
                    <Link to={`/plantao/imprimir?paciente=${pacienteId}&versao=${f.id}`}>
                      {formatarData(new Date(`${f.dia}T12:00`).getTime(), true)}, {TURNOS[f.turno]}
                    </Link>{' '}
                    <span className="dica">
                      {f.autor ?? 'profissional'}, {formatarDataHora(Date.parse(f.criadoEm))}
                    </span>
                  </li>
                ))}
              </ul>
            </section>
          )}
          <ErroCarregar erro={fichas.erro} onTentar={fichas.atualizar} />
        </>
      )}
    </main>
  );
}
