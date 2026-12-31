import type { Desfecho } from '../lib/desfechos';
import { useId, useMemo, useState, type ReactNode } from 'react';
import { formatarNumero } from '../escalas/apresentacao';
import {
  amplitudeDaEscala,
  bandasDaEscala,
  coresDasEscalas,
  formatarData,
  formatarDataHora,
  normalizar,
  resumoPorEscala,
  type ResumoEscala,
} from '../escalas/evolucao';
import { buscarEscala } from '../escalas/registro';
import type { DefinicaoEscala } from '../escalas/tipos';
import type { AvaliacaoSalva, Internacao, Paciente, Profissional, Reavaliacao } from '../lib/tipos-dados';
import { CabecalhoPaciente, SeletorInternacao } from './InternacaoPaciente';
import { PrazosReavaliacao } from './PrazoReavaliacao';
import { Variacao } from './Variacao';
import { HistoricoAvaliacoes } from './HistoricoAvaliacoes';
import { GraficoEvolucao, Minigrafico, type SerieGrafico } from './GraficoEvolucao';
import { Botao } from './ui';

export interface AcoesPaciente {
  registrarAlta(internacaoId: string, data: string, tipo: Desfecho): Promise<void>;
  desfazerAlta(internacaoId: string): Promise<void>;
  novaInternacao(dados: { leito: string; entrada: string }): Promise<void>;
  anular(avaliacaoId: string, motivo: string): Promise<void>;
}

interface Props {
  paciente: Paciente;
  /** Da mais antiga para a mais recente. */
  internacoes: Internacao[];
  avaliacoes: AvaliacaoSalva[];
  hoje?: Date;
  /** Prazos de reavaliação da internação aberta. */
  prazos?: Reavaliacao[];
  /** Escala aberta no gráfico individual. Padrão: a avaliada mais recentemente. */
  escalaInicial?: string;
  /** Gráficos das fichas de plantão da internação escolhida; quem monta a página carrega os dados. */
  evolucaoPlantao?: (internacaoId: string) => ReactNode;
  profissional?: Profissional;
  acoes?: AcoesPaciente;
}

function nomeCurto(r: ResumoEscala): string {
  return r.escala.sigla ?? r.escala.nome;
}

/** "de N" ao lado do último valor, com a mesma regra da tela da escala: só quando ela começa em 0. */
export function complementoDoCartao(escala: DefinicaoEscala): string {
  const amp = amplitudeDaEscala(escala);
  return escala.pontuacao?.modo === 'regra' || amp.tetoDoCampo || amp.minimo !== 0 ? '' : `de ${formatarNumero(amp.maximo)}`;
}

/** Um cartão por escala aplicada: último valor, faixa, variação e linha de tendência. */
function CartaoResumo({ r, selecionada, onEscolher }: { r: ResumoEscala; selecionada: boolean; onEscolher: () => void }) {
  const amp = amplitudeDaEscala(r.escala);
  const complemento = complementoDoCartao(r.escala);
  const n = r.pontos.length;
  // Só quando todos os valores são iguais e comparáveis: subir e voltar também é mudança.
  const semMudanca = n > 1 && r.ultimaComparavel && r.totalComparavel && r.pontos.every((p) => p.rotulo === r.ultimo.rotulo);
  return (
    <li>
      <button type="button" className="cartao-resumo" aria-pressed={selecionada} onClick={onEscolher}>
        <span className="cartao-topo">
          <strong className="resumo-nome">{nomeCurto(r)}</strong>
          <span className="cartao-data">{formatarData(r.ultimo.x)}</span>
        </span>
        <span className="resumo-linha">
          <span className="resumo-valor">
            <strong>{r.ultimo.rotulo}</strong>
            {complemento && <span className="resumo-de"> {complemento}</span>}
          </span>
          <Minigrafico
            pontos={r.pontos}
            dominioY={[amp.minimo, amp.maximo]}
            rotulo={`Tendência de ${nomeCurto(r)}: ${r.pontos.map((p) => p.rotulo).join(', ')}`}
          />
        </span>
        {r.ultimo.faixa && r.escala.pontuacao?.modo !== 'regra' && <span className="resumo-faixa">{r.ultimo.faixa}</span>}
        {r.escala.sigla && <span className="resumo-completo">{r.escala.nome}</span>}
        <span className="resumo-variacao">
          {r.variacaoUltima === null ? (
            '1 avaliação'
          ) : semMudanca ? (
            `Sem mudança em ${n} avaliações`
          ) : (
            <>
              <span><Variacao escala={r.escala} valor={r.variacaoUltima} comparavel={r.ultimaComparavel} /> desde a anterior</span>{' '}
              <span><Variacao escala={r.escala} valor={r.variacaoTotal ?? 0} comparavel={r.totalComparavel} /> desde a 1ª</span>{' '}
              <span>{n} avaliações</span>
            </>
          )}
        </span>
      </button>
    </li>
  );
}

/** Tabela com os mesmos valores do gráfico (acessível e sem depender do hover). */
function TabelaEscala({ r, id }: { r: ResumoEscala; id: string }) {
  return (
    <div className="tabela-rolagem">
      <table id={id} className="tabela tabela-empilhada" role="table">
        <caption className="visualmente-oculto">Avaliações de {r.escala.nome}</caption>
        <thead role="rowgroup">
          <tr role="row">
            <th role="columnheader" scope="col">Data</th>
            <th role="columnheader" scope="col">Resultado</th>
            {r.escala.pontuacao?.modo !== 'regra' && r.escala.interpretacao.faixas.length > 0 && <th role="columnheader" scope="col">Faixa</th>}
            <th role="columnheader" scope="col">Variação</th>
            <th role="columnheader" scope="col">Profissional</th>
            <th role="columnheader" scope="col">Observações</th>
          </tr>
        </thead>
        <tbody role="rowgroup">
          {[...r.pontos].reverse().map((p, i, lista) => {
            const anterior = lista[i + 1];
            return (
              <tr role="row" key={p.avaliacaoId}>
                <td role="cell" className="c-data">{formatarDataHora(p.x)}</td>
                <td role="cell" className="numero c-resultado">{p.rotulo}</td>
                {r.escala.pontuacao?.modo !== 'regra' && r.escala.interpretacao.faixas.length > 0 && <td role="cell" className="c-faixa">{p.faixa ?? '—'}</td>}
                <td role="cell" className="numero c-variacao">{anterior ? <Variacao escala={r.escala} valor={Math.round((p.y - anterior.y) * 10) / 10} comparavel={!r.naoComparaveis.has(p.avaliacaoId)} /> : '—'}</td>
                <td role="cell" className="c-autor">{p.avaliadorNome ?? '—'}</td>
                <td role="cell" className="c-obs">{p.observacoes ?? ''}</td>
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
    cor: 0,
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
      {r.variacaoTotal !== null && r.variacaoTotal !== 0 && (
        <p>
          Desde a primeira avaliação da internação: <Variacao escala={r.escala} valor={r.variacaoTotal} comparavel={r.totalComparavel} comDetalhe />
        </p>
      )}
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

/** Painel de evolução do paciente. Só exibe: recebe os dados já carregados. */
export function PainelPaciente({ paciente, internacoes, avaliacoes, prazos = [], hoje = new Date(), escalaInicial, profissional, acoes, evolucaoPlantao }: Props) {
  const ultima = internacoes[internacoes.length - 1];
  // Guarda a escolha só quando é uma internação anterior; sem escolha, vale sempre a última (mesmo depois de reinternar).
  const [anterior, setAnterior] = useState<string | null>(null);
  const internacao = internacoes.find((i) => i.id === anterior) ?? ultima;
  const daInternacao = useMemo(
    () => (internacoes.length > 1 ? avaliacoes.filter((a) => a.internacaoId === internacao?.id) : avaliacoes),
    [avaliacoes, internacoes, internacao?.id],
  );
  const validas = useMemo(() => daInternacao.filter((a) => !a.anulacao), [daInternacao]);
  const resumos = useMemo(() => resumoPorEscala(validas, buscarEscala), [validas]);
  const maisRecente = useMemo(
    () => [...resumos].sort((a, b) => b.ultimo.x - a.ultimo.x)[0]?.escala.id,
    [resumos],
  );
  const [escolhida, setEscolhida] = useState<string | undefined>(escalaInicial);
  const atual = resumos.find((r) => r.escala.id === (escolhida ?? maisRecente)) ?? resumos[0];

  return (
    <>
      <CabecalhoPaciente paciente={paciente} internacao={internacao} ehUltima={internacao?.id === ultima?.id} hoje={hoje} acoes={acoes} />
      {internacoes.length > 1 && internacao && (
        <SeletorInternacao
          internacoes={internacoes}
          selecionada={internacao.id}
          onEscolher={(id) => setAnterior(id === ultima?.id ? null : id)}
        />
      )}

      {internacao?.id === ultima?.id && <PrazosReavaliacao pacienteId={paciente.id} prazos={prazos} />}

      {resumos.length === 0 ? (
        <section className="secao vazio-paciente">
          <h2>{daInternacao.length > 0 ? 'Nenhuma avaliação válida' : 'Nenhuma avaliação registrada'}</h2>
          <p>
            {daInternacao.length > 0
              ? 'Todas as avaliações desta internação foram anuladas. Elas continuam no histórico abaixo.'
              : internacao?.alta
                ? 'Não há avaliações nesta internação.'
                : 'Lance a primeira avaliação para começar a acompanhar a evolução deste paciente.'}
          </p>
          {internacao && !internacao.alta && (
            <Botao tom="primario" para={`/pacientes/${paciente.id}/nova`}>
              {daInternacao.length > 0 ? 'Lançar avaliação' : 'Lançar primeira avaliação'}
            </Botao>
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
        </>
      )}
      {evolucaoPlantao && internacao && (
        <section className="secao" aria-labelledby="titulo-evolucao-plantao">
          <h2 id="titulo-evolucao-plantao">Evolução nas fichas de plantão</h2>
          {evolucaoPlantao(internacao.id)}
        </section>
      )}
      {daInternacao.length > 0 && (
        <HistoricoAvaliacoes key={internacao?.id} avaliacoes={daInternacao} profissional={profissional} onAnular={acoes?.anular} />
      )}
    </>
  );
}
