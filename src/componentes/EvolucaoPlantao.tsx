import { useId, useMemo, useState } from 'react';
import { montarEvolucao, type SerieNoTempo } from '../formularios/evolucao-plantao';
import { useCarregar } from '../lib/sessao';
import { ErroCarregar } from './ErroCarregar';
import { dataCurta, PaineisNoTempo } from './PaineisNoTempo';

const ABAS = { ventilacao: 'Ventilação e mobilidade', exames: 'Exames' } as const;
type Aba = keyof typeof ABAS;
const ABERTOS_NO_INICIO = 4;

function Tabela({ id, dias, series }: { id: string; dias: string[]; series: SerieNoTempo[] }) {
  const usados = dias.filter((d) => series.some((s) => s.pontos.some((p) => p.dia === d)));
  return (
    <details className="tabela-evolucao">
      <summary>Ver todos os valores em tabela</summary>
      <div className="tabela-rolagem" tabIndex={0} role="region" aria-label="Valores por dia">
        <table className="tabela" id={id}>
          <thead>
            <tr>
              <th scope="col">Medida</th>
              {usados.map((d) => (
                <th key={d} scope="col">
                  {dataCurta(d)}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {series.map((s) => (
              <tr key={s.id}>
                <th scope="row">
                  {s.nome} {s.unidade && <small>{s.unidade}</small>}
                </th>
                {usados.map((d) => (
                  <td key={d} className="numero">
                    {s.pontos
                      .filter((p) => p.dia === d)
                      .map((p) => p.texto)
                      .join(' → ')}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </details>
  );
}

/** Evolução do que foi registrado nas fichas de plantão de uma internação. */
export function EvolucaoPlantao({ pacienteId, internacaoId }: { pacienteId: string; internacaoId: string }) {
  const fichas = useCarregar((b) => b.listarFichasNoTempo(internacaoId), [internacaoId]);
  const avaliacoes = useCarregar((b) => b.listarAvaliacoes({ pacienteId }), [pacienteId]);
  const [aba, setAba] = useState<Aba>('ventilacao');
  /** Medidas ligadas ou desligadas à mão; as outras seguem o padrão. */
  const [escolhas, setEscolhas] = useState<Record<string, boolean>>({});
  const idTabela = useId();
  const evolucao = useMemo(
    () =>
      fichas.dados && avaliacoes.dados
        ? montarEvolucao(
            fichas.dados,
            avaliacoes.dados.filter((a) => a.escalaId === 'ims' && a.internacaoId === internacaoId && !a.anulacao).map((a) => ({ em: a.avaliadoEm, valor: a.pontuacaoTotal })),
          )
        : null,
    [fichas.dados, avaliacoes.dados, internacaoId],
  );
  const erro = fichas.erro ?? avaliacoes.erro;
  if (erro)
    return (
      <ErroCarregar
        erro={erro}
        onTentar={() => {
          fichas.atualizar();
          avaliacoes.atualizar();
        }}
      />
    );
  if (!evolucao) return <p className="dica" role="status">Carregando gráficos…</p>;
  if (!fichas.dados?.length) return <p className="dica">Os gráficos aparecem depois da primeira ficha de plantão salva.</p>;

  const series = evolucao[aba];
  // Só entra no gráfico o que tem número; texto como "não coletado" fica na tabela.
  const desenhaveis = series.filter((s) => s.pontos.some((p) => p.y !== null));
  const visiveis = desenhaveis.filter((s, i) => escolhas[s.id] ?? i < ABERTOS_NO_INICIO);
  const textos = series.reduce((n, s) => n + s.pontos.filter((p) => p.y === null).length, 0);

  return (
    <div className="evolucao-plantao">
      <div className="escolha-rapida" role="group" aria-label="O que mostrar">
        {(Object.keys(ABAS) as Aba[]).map((a) => (
          <button key={a} type="button" aria-pressed={aba === a} onClick={() => setAba(a)}>
            {ABAS[a]}
          </button>
        ))}
      </div>
      {series.length === 0 ? (
        <p className="dica">{aba === 'exames' ? 'Nenhum exame registrado nas fichas.' : 'Nenhum parâmetro registrado nas fichas.'}</p>
      ) : (
        <>
          <div className="fichas-marcar" role="group" aria-label="Medidas no gráfico">
            {desenhaveis.map((s) => {
              const ligada = visiveis.includes(s);
              return (
                <button key={s.id} type="button" aria-pressed={ligada} onClick={() => setEscolhas((e) => ({ ...e, [s.id]: !ligada }))}>
                  {s.nome}
                </button>
              );
            })}
          </div>
          {visiveis.length > 0 ? (
            <PaineisNoTempo
              titulo={`Evolução: ${ABAS[aba].toLowerCase()}`}
              idTabela={idTabela}
              dias={evolucao.dias}
              series={visiveis}
              suportes={evolucao.suportes}
              eventos={evolucao.eventos}
            />
          ) : (
            <p className="dica">Escolha uma medida para ver o gráfico.</p>
          )}
          <p className="dica">
            Valores como foram digitados nas fichas, sem interpretação. O eixo de cada painel se ajusta aos valores do paciente.
            {textos > 0 && ` ${textos === 1 ? '1 valor não é número e aparece' : `${textos} valores não são números e aparecem`} só na tabela.`}
          </p>
          <Tabela id={idTabela} dias={evolucao.dias} series={series} />
        </>
      )}
    </div>
  );
}
