import { useId, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { formatarNumero } from '../escalas/apresentacao';
import {
  amplitudeDaEscala,
  bandasDaEscala,
  coresDasEscalas,
  diaDeInternacao,
  formatarData,
  formatarDataHora,
  formatarVariacao,
  normalizar,
  resumoPorEscala,
  rotuloDoValor,
  type ResumoEscala,
} from '../escalas/evolucao';
import { buscarEscala } from '../escalas/registro';
import type { AvaliacaoSalva, Paciente } from '../lib/tipos-dados';
import { GraficoEvolucao, Minigrafico, type SerieGrafico } from './GraficoEvolucao';

interface Props {
  paciente: Paciente;
  avaliacoes: AvaliacaoSalva[];
  hoje?: Date;
  /** Escala aberta no gráfico individual. Padrão: a avaliada mais recentemente. */
  escalaInicial?: string;
  onAlta?: (data: string | null) => Promise<void>;
}

function nomeCurto(r: ResumoEscala): string {
  return r.escala.sigla ?? r.escala.nome;
}

function hojeISO(hoje: Date): string {
  const p = (n: number) => String(n).padStart(2, '0');
  return `${hoje.getFullYear()}-${p(hoje.getMonth() + 1)}-${p(hoje.getDate())}`;
}

function dataCurta(iso: string): string {
  return formatarData(new Date(`${iso}T12:00`).getTime(), true);
}

/** Cabeçalho com dados do paciente e as ações de alta e nova avaliação. */
function CabecalhoPaciente({ paciente, hoje, onAlta }: { paciente: Paciente; hoje: Date; onAlta?: Props['onAlta'] }) {
  const [registrandoAlta, setRegistrandoAlta] = useState(false);
  const [dataAlta, setDataAlta] = useState(hojeISO(hoje));
  const [erro, setErro] = useState<string | null>(null);
  const dia = diaDeInternacao(paciente.dataInternacao, hoje, paciente.dataAlta);

  async function salvarAlta(data: string | null) {
    if (!onAlta) return;
    setErro(null);
    try {
      await onAlta(data);
      setRegistrandoAlta(false);
    } catch (e) {
      setErro(e instanceof Error ? e.message : 'Não foi possível salvar.');
    }
  }

  return (
    <header className="cabecalho-paciente">
      <div>
        <p className="rotulo-secao">Paciente</p>
        <h1>
          {paciente.prontuario}
          {paciente.iniciais && <span className="iniciais"> · {paciente.iniciais}</span>}
        </h1>
        <ul className="dados-paciente">
          {paciente.leito && !paciente.dataAlta && <li>Leito {paciente.leito}</li>}
          {paciente.dataInternacao && <li>Internação em {dataCurta(paciente.dataInternacao)}</li>}
          {dia !== null && <li>{paciente.dataAlta ? `${dia} dias de internação` : `D${dia} de internação`}</li>}
          {paciente.dataAlta && <li className="selo selo-alta">Alta em {dataCurta(paciente.dataAlta)}</li>}
        </ul>
      </div>
      <div className="acoes-paciente">
        {!paciente.dataAlta && (
          <Link to={`/pacientes/${paciente.id}/nova`} className="botao botao-primario">
            Nova avaliação
          </Link>
        )}
        {onAlta &&
          (paciente.dataAlta ? (
            <button type="button" className="botao" onClick={() => salvarAlta(null)}>
              Reabrir internação
            </button>
          ) : registrandoAlta ? (
            <div className="confirmar-alta" role="group" aria-label="Registrar alta">
              <label>
                Data da alta
                <input type="date" value={dataAlta} max={hojeISO(hoje)} onChange={(e) => setDataAlta(e.target.value)} />
              </label>
              <button type="button" className="botao botao-primario" onClick={() => salvarAlta(dataAlta)}>
                Confirmar alta
              </button>
              <button type="button" className="botao" onClick={() => setRegistrandoAlta(false)}>
                Cancelar
              </button>
            </div>
          ) : (
            <button type="button" className="botao" onClick={() => setRegistrandoAlta(true)}>
              Registrar alta
            </button>
          ))}
        {erro && (
          <p className="erro" role="alert">
            {erro}
          </p>
        )}
      </div>
    </header>
  );
}

/** Um cartão por escala aplicada: último valor, faixa, variação e linha de tendência. */
function CartaoResumo({ r, selecionada, onEscolher }: { r: ResumoEscala; selecionada: boolean; onEscolher: () => void }) {
  const amp = amplitudeDaEscala(r.escala);
  const n = r.pontos.length;
  return (
    <li>
      <button type="button" className="cartao-resumo" aria-pressed={selecionada} onClick={onEscolher}>
        <span className="cartao-topo">
          <span className="sigla">{nomeCurto(r)}</span>
          <span className="cartao-data">{formatarData(r.ultimo.x)}</span>
        </span>
        <span className="cartao-nome">{r.escala.nome}</span>
        <span className="resumo-valor">
          <strong>{r.ultimo.rotulo}</strong>
          {r.escala.pontuacao?.modo !== 'regra' && !amp.tetoDoCampo && <span className="resumo-de"> de {formatarNumero(amp.maximo)}</span>}
        </span>
        {r.ultimo.faixa && r.escala.pontuacao?.modo !== 'regra' && <span className="resumo-faixa">{r.ultimo.faixa}</span>}
        <span className="resumo-rodape">
          <span className="resumo-variacao">
            {r.variacaoUltima === null
              ? '1 avaliação'
              : `${formatarVariacao(r.variacaoUltima)} desde a anterior · ${formatarVariacao(r.variacaoTotal ?? 0)} desde a 1ª · ${n} avaliações`}
          </span>
          <Minigrafico
            pontos={r.pontos}
            dominioY={[amp.minimo, amp.maximo]}
            rotulo={`Tendência de ${nomeCurto(r)}: ${r.pontos.map((p) => p.rotulo).join(', ')}`}
          />
        </span>
      </button>
    </li>
  );
}

/** Tabela com os mesmos valores do gráfico (acessível e sem depender do hover). */
function TabelaEscala({ r, id }: { r: ResumoEscala; id: string }) {
  return (
    <div className="tabela-rolagem">
      <table id={id} className="tabela">
        <caption className="visualmente-oculto">Avaliações de {r.escala.nome}</caption>
        <thead>
          <tr>
            <th scope="col">Data</th>
            <th scope="col">Resultado</th>
            {r.escala.pontuacao?.modo !== 'regra' && r.escala.interpretacao.faixas.length > 0 && <th scope="col">Faixa</th>}
            <th scope="col">Variação</th>
            <th scope="col">Profissional</th>
            <th scope="col">Observações</th>
          </tr>
        </thead>
        <tbody>
          {[...r.pontos].reverse().map((p, i, lista) => {
            const anterior = lista[i + 1];
            return (
              <tr key={p.avaliacaoId}>
                <td>{formatarDataHora(p.x)}</td>
                <td className="numero">{p.rotulo}</td>
                {r.escala.pontuacao?.modo !== 'regra' && r.escala.interpretacao.faixas.length > 0 && <td>{p.faixa ?? '—'}</td>}
                <td className="numero">{anterior ? formatarVariacao(Math.round((p.y - anterior.y) * 10) / 10) : '—'}</td>
                <td>{p.avaliadorNome ?? '—'}</td>
                <td>{p.observacoes ?? ''}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

function GraficoEscala({ r }: { r: ResumoEscala }) {
  const idTabela = useId();
  const amp = amplitudeDaEscala(r.escala);
  const regra = r.escala.pontuacao?.modo === 'regra';
  const bandas = bandasDaEscala(r.escala, amp);
  // Escala medida sem teto (kg): eixo até um pouco acima do maior valor, não até o limite do campo.
  const maiorValor = Math.max(...r.pontos.map((p) => p.y));
  const topo = amp.tetoDoCampo ? Math.max(Math.ceil((maiorValor * 1.25) / 5) * 5, amp.minimo + 5) : amp.maximo;
  const serie: SerieGrafico = {
    id: r.escala.id,
    nome: r.escala.nome,
    cor: 1,
    degraus: regra,
    pontos: r.pontos.map((p) => ({
      x: p.x,
      y: p.y,
      rotulo: p.rotulo,
      detalhe: [regra ? null : p.faixa, p.avaliadorNome].filter(Boolean).join(' · ') || null,
    })),
  };
  // Resultado por regra (ex.: CAM-ICU): o significado está nas faixas do fundo, não no número do eixo.
  const formatarY = (v: number) => (regra ? '' : formatarNumero(v));
  return (
    <div className="grafico-escala">
      <GraficoEvolucao
        titulo={`Evolução de ${r.escala.nome}: ${r.pontos.length} avaliações, última ${r.ultimo.rotulo}`}
        series={[serie]}
        dominioY={[amp.minimo, topo]}
        bandas={bandas}
        formatarY={formatarY}
        idTabela={idTabela}
      />
      {bandas.length > 0 && (
        <ul className="legenda-faixas" aria-label="Faixas de interpretação">
          {bandas.map((b) => {
            const f = r.escala.interpretacao.faixas.find((x) => x.texto === b.texto);
            return (
              <li key={b.texto}>
                <span className={`amostra tom-${b.ordem % 4}`} aria-hidden="true" />
                {f && !regra && (
                  <span className="faixa-intervalo">
                    {f.minimo === f.maximo ? formatarNumero(f.minimo) : `${formatarNumero(f.minimo)} a ${formatarNumero(f.maximo)}`}
                  </span>
                )}
                <span>{b.texto}</span>
              </li>
            );
          })}
        </ul>
      )}
      {r.escala.interpretacao.faixas.length === 0 && !regra && (
        <p className="dica">Esta escala não tem faixas de interpretação com corte publicado no app; o gráfico mostra só os valores.</p>
      )}
      {r.escala.interpretacao.notas.length > 0 && (
        <details className="painel-interpretacao">
          <summary>Notas de interpretação</summary>
          <ul className="notas">
            {r.escala.interpretacao.notas.map((n) => (
              <li key={n}>{n}</li>
            ))}
          </ul>
        </details>
      )}
      <details className="detalhe-tabela" open>
        <summary>Tabela de valores</summary>
        <TabelaEscala r={r} id={idTabela} />
      </details>
    </div>
  );
}

/** Todas as escalas num eixo só, em % da amplitude de cada uma. */
function VisaoCombinada({ resumos }: { resumos: ResumoEscala[] }) {
  // Medidas sem pontuação máxima (ex.: preensão em kg) não viram %; ficam só no gráfico individual.
  const comparaveis = useMemo(() => resumos.filter((r) => !amplitudeDaEscala(r.escala).tetoDoCampo), [resumos]);
  const medidas = resumos.filter((r) => amplitudeDaEscala(r.escala).tetoDoCampo);
  const cores = useMemo(() => coresDasEscalas(comparaveis), [comparaveis]);
  const comCor = comparaveis.filter((r) => cores.has(r.escala.id));
  const semCor = comparaveis.length - comCor.length;
  const [ocultas, setOcultas] = useState<Set<string>>(new Set());
  const idTabela = useId();

  const series: SerieGrafico[] = comCor
    .filter((r) => !ocultas.has(r.escala.id))
    .map((r) => {
      const amp = amplitudeDaEscala(r.escala);
      return {
        id: r.escala.id,
        nome: nomeCurto(r),
        cor: cores.get(r.escala.id)!,
        degraus: r.escala.pontuacao?.modo === 'regra',
        pontos: r.pontos.map((p) => ({
          x: p.x,
          y: normalizar(p.y, amp),
          rotulo: p.rotulo,
          detalhe: `${Math.round(normalizar(p.y, amp))}% da escala`,
        })),
      };
    });

  function alternar(id: string) {
    setOcultas((atual) => {
      const nova = new Set(atual);
      if (nova.has(id)) nova.delete(id);
      else nova.add(id);
      return nova;
    });
  }

  // Uma linha por dia, em ordem cronológica.
  const datas = [...new Map(
    comCor
      .flatMap((r) => r.pontos.map((p) => p.x))
      .sort((a, b) => a - b)
      .map((x) => [formatarData(x, true), x] as const),
  ).keys()];

  return (
    <section className="secao" aria-labelledby="titulo-combinada">
      <h2 id="titulo-combinada">Visão combinada</h2>
      <p className="dica">
        Cada linha é uma escala, em % da sua própria faixa de pontuação (0% = mínimo, 100% = máximo). Serve para ver as escalas
        lado a lado no tempo. Em algumas escalas subir é melhora, em outras é piora (ex.: dor, risco), então leia cada linha pelo
        seu sentido.
      </p>
      <div className="legenda" role="group" aria-label="Mostrar ou esconder escalas">
        {comCor.map((r) => (
          <button
            key={r.escala.id}
            type="button"
            className="legenda-item"
            aria-pressed={!ocultas.has(r.escala.id)}
            onClick={() => alternar(r.escala.id)}
            title={r.escala.nome}
          >
            <span className={`chave serie-${cores.get(r.escala.id)}`} aria-hidden="true" />
            {nomeCurto(r)}
          </button>
        ))}
      </div>
      <GraficoEvolucao
        titulo={`Visão combinada de ${series.length} escalas, em % da faixa de cada uma`}
        series={series}
        dominioY={[0, 100]}
        formatarY={(v) => `${formatarNumero(v)}%`}
        altura={300}
        idTabela={idTabela}
      />
      {medidas.length > 0 && (
        <p className="dica">
          {medidas.map((r) => r.escala.nome).join(', ')} {medidas.length === 1 ? 'fica' : 'ficam'} só no gráfico individual, porque{' '}
          {medidas.length === 1 ? 'é uma medida' : 'são medidas'} sem pontuação máxima para converter em %.
        </p>
      )}
      {semCor > 0 && (
        <p className="dica">
          {semCor === 1 ? '1 escala ficou' : `${semCor} escalas ficaram`} fora deste gráfico para não repetir cores; veja nos
          gráficos individuais.
        </p>
      )}
      <details className="detalhe-tabela">
        <summary>Tabela da visão combinada</summary>
        <div className="tabela-rolagem">
          <table id={idTabela} className="tabela">
            <caption className="visualmente-oculto">Resultados por data e escala</caption>
            <thead>
              <tr>
                <th scope="col">Data</th>
                {comCor.map((r) => (
                  <th key={r.escala.id} scope="col">
                    {nomeCurto(r)}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {datas.map((d) => (
                <tr key={d}>
                  <th scope="row">{d}</th>
                  {comCor.map((r) => {
                    const p = r.pontos.filter((q) => formatarData(q.x, true) === d).pop();
                    return (
                      <td key={r.escala.id} className="numero">
                        {p ? `${p.rotulo} (${Math.round(normalizar(p.y, amplitudeDaEscala(r.escala)))}%)` : '—'}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
    </section>
  );
}

function Historico({ avaliacoes }: { avaliacoes: AvaliacaoSalva[] }) {
  const linhas = [...avaliacoes].sort((a, b) => b.avaliadoEm.localeCompare(a.avaliadoEm));
  return (
    <section className="secao" aria-labelledby="titulo-historico">
      <h2 id="titulo-historico">Histórico de avaliações</h2>
      <div className="tabela-rolagem">
        <table className="tabela">
          <thead>
            <tr>
              <th scope="col">Data</th>
              <th scope="col">Escala</th>
              <th scope="col">Resultado</th>
              <th scope="col">Faixa</th>
              <th scope="col">Profissional</th>
            </tr>
          </thead>
          <tbody>
            {linhas.map((a) => {
              const escala = buscarEscala(a.escalaId);
              return (
                <tr key={a.id}>
                  <td>{formatarDataHora(new Date(a.avaliadoEm).getTime())}</td>
                  <td>{escala?.sigla ?? escala?.nome ?? a.escalaId}</td>
                  <td className="numero">{escala ? rotuloDoValor(escala, a.pontuacaoTotal, a.faixaTexto) : formatarNumero(a.pontuacaoTotal)}</td>
                  <td>{escala?.pontuacao?.modo === 'regra' ? '—' : (a.faixaTexto ?? '—')}</td>
                  <td>{a.avaliadorNome ?? '—'}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </section>
  );
}

/** Painel de evolução do paciente. Só exibe: recebe os dados já carregados. */
export function PainelPaciente({ paciente, avaliacoes, hoje = new Date(), escalaInicial, onAlta }: Props) {
  const resumos = useMemo(() => resumoPorEscala(avaliacoes, buscarEscala), [avaliacoes]);
  const maisRecente = useMemo(
    () => [...resumos].sort((a, b) => b.ultimo.x - a.ultimo.x)[0]?.escala.id,
    [resumos],
  );
  const [escolhida, setEscolhida] = useState<string | undefined>(escalaInicial);
  const atual = resumos.find((r) => r.escala.id === (escolhida ?? maisRecente)) ?? resumos[0];

  return (
    <>
      <CabecalhoPaciente paciente={paciente} hoje={hoje} onAlta={onAlta} />

      {resumos.length === 0 ? (
        <section className="secao vazio-paciente">
          <h2>Nenhuma avaliação registrada</h2>
          <p>Lance a primeira avaliação para começar a acompanhar a evolução deste paciente.</p>
          {!paciente.dataAlta && (
            <Link to={`/pacientes/${paciente.id}/nova`} className="botao botao-primario">
              Lançar primeira avaliação
            </Link>
          )}
        </section>
      ) : (
        <>
          <section className="secao" aria-labelledby="titulo-resumo">
            <h2 id="titulo-resumo">Resumo por escala</h2>
            <p className="dica">Último resultado de cada escala aplicada. Toque num cartão para ver o gráfico da escala.</p>
            <ul className="grade-resumo">
              {resumos.map((r) => (
                <CartaoResumo
                  key={r.escala.id}
                  r={r}
                  selecionada={r.escala.id === atual?.escala.id}
                  onEscolher={() => {
                    setEscolhida(r.escala.id);
                    document.getElementById('titulo-evolucao')?.scrollIntoView({ block: 'start' });
                  }}
                />
              ))}
            </ul>
          </section>

          {atual && (
            <section className="secao" aria-labelledby="titulo-evolucao">
              <div className="secao-cabecalho">
                <h2 id="titulo-evolucao">Evolução por escala</h2>
                <label className="seletor-escala">
                  <span className="visualmente-oculto">Escala</span>
                  <select value={atual.escala.id} onChange={(e) => setEscolhida(e.target.value)}>
                    {resumos.map((r) => (
                      <option key={r.escala.id} value={r.escala.id}>
                        {r.escala.sigla ? `${r.escala.sigla} · ${r.escala.nome}` : r.escala.nome}
                      </option>
                    ))}
                  </select>
                </label>
              </div>
              <GraficoEscala key={atual.escala.id} r={atual} />
            </section>
          )}

          {resumos.filter((r) => !amplitudeDaEscala(r.escala).tetoDoCampo).length > 1 && <VisaoCombinada resumos={resumos} />}

          <Historico avaliacoes={avaliacoes} />
        </>
      )}
    </>
  );
}
