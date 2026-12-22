import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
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
  lerVarias,
  secoesPlantao,
  TURNOS,
  validarPlantao,
  type CampoPlantao,
  type Turno,
} from '../../formularios/plantao';
import { ErroFichaMudou, ErroSemConexao, mensagemDe } from '../../lib/erros';
import { useBackendAtivo, useCarregar } from '../../lib/sessao';
import type { PacienteNoPlantao } from '../../lib/tipos-dados';
import { diaLocal } from '../../lib/validacao';
import { EscalasDoPlantao } from './EscalasDoPlantao';

interface PropsCampo {
  campo: CampoPlantao;
  valor: string;
  /** Valor do plantão anterior, mostrado quando o campo recomeça vazio. */
  anterior?: string;
  erro?: string;
  dia: string;
  onMudar: (v: string) => void;
}

function Campo({ campo: c, valor, anterior, erro, dia, onMudar }: PropsCampo) {
  const id = `plantao-${c.id}`;
  const descricao = [c.ajuda && `${id}-ajuda`, anterior && `${id}-anterior`, erro && `${id}-erro`].filter(Boolean).join(' ') || undefined;
  const comum = { id, value: valor, 'aria-describedby': descricao, 'aria-invalid': erro ? true : undefined };
  const dias = c.tipo === 'data' && ['dataTot', 'dataReiot', 'dataTqt'].includes(c.id) ? diasDesde(valor, dia) : null;
  const notas = (
    <>
      {c.ajuda && <small id={`${id}-ajuda`}>{c.ajuda}</small>}
      {dias !== null && <small>Há {dias === 1 ? '1 dia' : `${dias} dias`}</small>}
      {anterior && !valor && (
        <small id={`${id}-anterior`} className="valor-anterior">
          Anterior: {anterior}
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
      <fieldset className="campo-plantao campo-largo grupo-marcar" aria-describedby={descricao}>
        <legend>{c.rotulo}</legend>
        {c.opcoes.map((o) => (
          <label key={o} className="caixa-marcar">
            <input
              type="checkbox"
              checked={marcadas.includes(o)}
              onChange={(e) => onMudar(juntarVarias(c.opcoes.filter((x) => (x === o ? e.target.checked : marcadas.includes(x)))))}
            />
            {o}
          </label>
        ))}
        {notas}
      </fieldset>
    );
  }
  return (
    <div className={c.tipo === 'texto' && c.linhas ? 'campo-plantao campo-largo' : 'campo-plantao'}>
      <label htmlFor={id}>
        {c.rotulo}
        {c.tipo === 'numero' && c.unidade && <span className="unidade-rotulo"> ({c.unidade})</span>}
      </label>
      {c.tipo === 'escolha' ? (
        <select {...comum} onChange={(e) => onMudar(e.target.value)}>
          <option value="">—</option>
          {c.opcoes.map((o) => (
            <option key={o}>{o}</option>
          ))}
        </select>
      ) : c.tipo === 'texto' && c.linhas ? (
        <textarea {...comum} rows={c.linhas} maxLength={4000} onChange={(e) => onMudar(e.target.value)} />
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

function Formulario({ paciente, onSalvo, onRecarregar }: { paciente: PacienteNoPlantao; onSalvo: () => void; onRecarregar: () => void }) {
  const backend = useBackendAtivo();
  const hoje = diaLocal(new Date());
  const anterior = paciente.ficha;
  const [dia, setDia] = useState(hoje);
  const [turno, setTurno] = useState<Turno>(anterior?.turno ?? '24h');
  const [dados, setDados] = useState(() => iniciarFicha(anterior, hoje, anterior?.turno ?? '24h'));
  const [mudou, setMudou] = useState(false);
  const [erros, setErros] = useState<Record<string, string>>({});
  const [mensagem, setMensagem] = useState<{ tipo: 'erro' | 'conflito'; texto: string } | null>(null);
  const [salvando, setSalvando] = useState(false);
  /** Id da próxima versão: o mesmo ao tentar de novo, outro a cada mudança. */
  const id = useRef<string>(crypto.randomUUID());
  /** Versão sobre a qual a próxima é salva. */
  const base = useRef(anterior?.id ?? null);
  const continua = anterior?.dia === dia && anterior.turno === turno;
  const calculos = useMemo(() => calcularMecanica(dados.valores), [dados.valores]);

  // Fechar a aba ou tocar num link com texto não salvo pede confirmação.
  useEffect(() => {
    if (!mudou) return;
    const avisar = (e: BeforeUnloadEvent) => e.preventDefault();
    const aoClicar = (e: MouseEvent) => {
      const link = e.target instanceof Element ? e.target.closest('a[href]') : null;
      if (!link || link.getAttribute('href')?.startsWith('#') || e.ctrlKey || e.metaKey) return;
      if (window.confirm('Sair sem salvar a ficha? O que você escreveu será perdido.')) return;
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

  function tocar() {
    setMudou(true);
    setMensagem(null);
    id.current = crypto.randomUUID();
  }

  function mudar(campo: string, v: string) {
    tocar();
    setErros(({ [campo]: _tirado, ...resto }) => resto);
    setDados((d) => ({ ...d, valores: { ...d.valores, [campo]: v } }));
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
    if (!mudou) setDados(iniciarFicha(anterior, novoDia, novoTurno));
    else {
      const exames = new Map(dados.exames.map((e) => [e.data, e]));
      setDados((d) => ({ ...d, exames: iniciarFicha(anterior, novoDia, novoTurno).exames.map((e) => exames.get(e.data) ?? e) }));
    }
  }

  /** `porCima`: depois de um conflito, salva a tela como versão mais nova; a outra continua no histórico. */
  async function salvar(porCima = false) {
    const achados = validarPlantao(dados, dia);
    setErros(achados);
    const primeiro = camposPlantao.find((c) => achados[c.id]);
    if (primeiro) {
      setMensagem({ tipo: 'erro', texto: `Confira o campo ${primeiro.rotulo}.` });
      document.getElementById(`plantao-${primeiro.id}`)?.focus();
      return;
    }
    if (!backend) return;
    setSalvando(true);
    setMensagem(null);
    try {
      const limpos = Object.fromEntries(Object.entries(dados.valores).map(([k, v]) => [k, v.trim()]).filter(([, v]) => v));
      // As escalas são relidas na hora: alguém pode ter lançado uma depois que a ficha foi aberta.
      const agora = (await backend.listarPlantao()).find((p) => p.internacaoId === paciente.internacaoId);
      if (porCima) base.current = agora?.ficha?.id ?? null;
      await backend.salvarFicha({
        id: id.current,
        pacienteId: paciente.pacienteId,
        internacaoId: paciente.internacaoId,
        anteriorId: base.current,
        dia,
        turno,
        dados: { valores: limpos, exames: dados.exames, escalas: agora?.escalas ?? paciente.escalas },
      });
      setMudou(false);
      onSalvo();
    } catch (e) {
      setMensagem(
        e instanceof ErroFichaMudou
          ? { tipo: 'conflito', texto: e.message }
          : {
              tipo: 'erro',
              texto:
                e instanceof ErroSemConexao
                  ? 'Sem conexão: não deu para confirmar se salvou. O texto continua na tela. Tente de novo quando a rede voltar; não duplica.'
                  : mensagemDe(e, 'Não foi possível salvar.'),
            },
      );
    } finally {
      setSalvando(false);
    }
  }

  const tabela = (titulo: string, linhas: typeof EXAMES, comPF: boolean) => (
    <div className="tabela-rolagem">
      <table className="tabela tabela-exames">
        <caption>{titulo}</caption>
        <thead>
          <tr>
            <th scope="col">Exame</th>
            {dados.exames.map((e) => (
              <th key={e.data} scope="col">
                {formatarData(new Date(`${e.data}T12:00`).getTime())}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {linhas.map((l) => (
            <tr key={l.id}>
              <th scope="row">{l.rotulo}</th>
              {dados.exames.map((e) => (
                <td key={e.data}>
                  <input
                    value={e.valores[l.id] ?? ''}
                    onChange={(ev) => mudarExame(e.data, l.id, ev.target.value)}
                    aria-label={`${l.rotulo} em ${formatarData(new Date(`${e.data}T12:00`).getTime())}`}
                    maxLength={12}
                    autoComplete="off"
                  />
                </td>
              ))}
            </tr>
          ))}
          {comPF && (
            <tr>
              <th scope="row">P/F (calculada)</th>
              {dados.exames.map((e) => (
                <td key={e.data} className="numero">
                  {calcularPF(e) ?? '—'}
                </td>
              ))}
            </tr>
          )}
        </tbody>
      </table>
    </div>
  );

  return (
    <form
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        void salvar();
      }}
    >
      <div className="secao campos-plantao">
        <div className="campo-plantao">
          <label htmlFor="plantao-dia">Dia do plantão</label>
          <input id="plantao-dia" type="date" value={dia} max={hoje} min={paciente.entrada ?? undefined} onChange={(e) => trocarPlantao(e.target.value, turno)} />
        </div>
        <div className="campo-plantao">
          <label htmlFor="plantao-turno">Turno</label>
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
              : 'Ficha nova. História, datas e pendências vieram da anterior: confira se ainda valem. Ventilação, exame do dia e condutas começam vazios.'}
        </p>
        <p className="campo-largo aviso">Não escreva o nome do paciente em nenhum campo.</p>
      </div>
      {secoesPlantao.map((s) => (
        <section key={s.id} className="secao" aria-labelledby={`secao-${s.id}`}>
          <h2 id={`secao-${s.id}`}>{s.titulo}</h2>
          {s.id === 'ultimas24h' && <EscalasDoPlantao escalas={paciente.escalas} pacienteId={paciente.pacienteId} />}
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
                erro={erros[c.id]}
                dia={dia}
                onMudar={(v) => mudar(c.id, v)}
              />,
              ...(c.id === 'pcuff'
                ? calculos.map((k) => (
                    <p key={k.rotulo} className="calculo-plantao">
                      <strong>
                        {k.rotulo}: {k.valor}
                      </strong>
                      <small>{k.conta}</small>
                    </p>
                  ))
                : []),
            ])}
          </div>
          {s.id === 'proposta' && (
            <div className="exames-plantao">
              <h2>Exames</h2>
              {tabela('Laboratório', EXAMES, false)}
              {tabela('Gasometria', GASOMETRIA, true)}
            </div>
          )}
        </section>
      ))}
      <div className="barra-salvar">
        <button type="submit" className="botao botao-primario" disabled={salvando || !backend}>
          {salvando ? 'Salvando…' : 'Salvar ficha'}
        </button>
        {mensagem ? (
          <span className="erro" role="alert">
            {mensagem.texto}{' '}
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
  );
}

export function PaginaFichaPlantao() {
  const { pacienteId = '' } = useParams();
  const [abertura, setAbertura] = useState(0);
  const [salva, setSalva] = useState(false);
  const plantao = useCarregar(async (b) => (await b.listarPlantao()).find((p) => p.pacienteId === pacienteId) ?? null, [pacienteId, abertura]);
  const p = plantao.dados;
  const fichas = useCarregar(p ? (b) => b.listarFichas(p.internacaoId) : null, [p?.internacaoId, abertura]);
  const dia = p ? diaDeInternacao(p.entrada) : null;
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
      {plantao.dados === null && !plantao.carregando && !plantao.erro && <p>Paciente não encontrado entre os internados.</p>}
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
          {salva && (
            <p className="sucesso" role="status">
              Ficha salva.
            </p>
          )}
          <Formulario key={`${p.internacaoId}-${abertura}`} paciente={p} onSalvo={() => reabrir(true)} onRecarregar={() => reabrir(false)} />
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
