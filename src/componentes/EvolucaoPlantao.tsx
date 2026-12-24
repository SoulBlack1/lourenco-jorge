import { useId, useMemo, useState } from 'react';
import { COMBINACOES, comFaixas, montarEvolucao, type FichaNoTempo, type SerieNoTempo } from '../formularios/evolucao-plantao';
import { diasInvasiva, episodiosDeSuporte, TIPOS_SUPORTE } from '../formularios/ventilacao';
import { carregarFaixas } from '../lib/faixas';
import { useCarregar } from '../lib/sessao';
import { Filtro } from './ui';
import { ErroCarregar } from './ErroCarregar';
import { dataCurta, PaineisNoTempo } from './PaineisNoTempo';

const ABAS = { juntas: 'Tudo junto', ventilacao: 'Ventilação e mobilidade', exames: 'Exames' } as const;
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

const plural = (n: number) => (n === 1 ? '1 dia' : `${n} dias`);

/** Períodos em cada suporte, para ver de uma vez quanto tempo o paciente ficou no ventilador. */
function EpisodiosDeSuporte({ fichas }: { fichas: FichaNoTempo[] }) {
  const episodios = episodiosDeSuporte(fichas);
  const invasiva = diasInvasiva(fichas);
  if (episodios.length === 0) return null;
  return (
    <details className="episodios-suporte">
      <summary>
        Períodos de suporte{invasiva > 0 && `: ${plural(invasiva)} com ventilação invasiva registrada`}
      </summary>
      <ol>
        {episodios.map((e) => (
          <li key={`${e.tipo}-${e.de}`}>
            <strong>{TIPOS_SUPORTE[e.tipo]}</strong>, {e.de === e.ate ? dataCurta(e.de) : `${dataCurta(e.de)} a ${dataCurta(e.ate)}`} ({plural(e.dias)})
            {e.semRegistroAntes && <span className="dica"> · faltam fichas antes deste período</span>}
          </li>
        ))}
      </ol>
      <p className="dica">
        Conta só os dias com ficha. TOT e TQT com ventilador são o mesmo período. Um período novo começa quando o suporte muda ou quando faltam 14 horas ou mais de registro.
      </p>
    </details>
  );
}

/** Evolução do que foi registrado nas fichas de plantão de uma internação. */
export function EvolucaoPlantao({ pacienteId, internacaoId }: { pacienteId: string; internacaoId: string }) {
  const fichas = useCarregar((b) => b.listarFichasNoTempo(internacaoId), [internacaoId]);
  const avaliacoes = useCarregar((b) => b.listarAvaliacoes({ pacienteId }), [pacienteId]);
  const unidade = useCarregar(carregarFaixas, []);
  const [aba, setAba] = useState<Aba>('juntas');
  /** Medidas ligadas ou desligadas à mão; as outras seguem o padrão. */
  const [escolhas, setEscolhas] = useState<Record<string, boolean>>({});
  /** Na aba Tudo junto: a combinação pronta, ou nulo quando a pessoa monta a sua. */
  const [combinacao, setCombinacao] = useState<string | null>(null);
  const [minhas, setMinhas] = useState<string[] | null>(null);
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

  const series = comFaixas(aba === 'juntas' ? [...evolucao.ventilacao, ...evolucao.exames] : evolucao[aba], fichas.dados[0]!.valores, unidade.dados?.faixas ?? []);
  // Só entra no gráfico o que tem número; texto como "não coletado" fica na tabela.
  const desenhaveis = series.filter((s) => s.pontos.some((p) => p.y !== null));
  const prontas = COMBINACOES.filter((c) => desenhaveis.some((s) => c.medidas.includes(s.id)));
  const pronta = minhas ? undefined : (prontas.find((c) => c.id === combinacao) ?? prontas[0]);
  const juntas = minhas ?? pronta?.medidas ?? desenhaveis.slice(0, ABERTOS_NO_INICIO).map((s) => s.id);
  const visiveis = desenhaveis.filter((s, i) => (aba === 'juntas' ? juntas.includes(s.id) : (escolhas[s.id] ?? i < ABERTOS_NO_INICIO)));
  const textos = series.reduce((n, s) => n + s.pontos.filter((p) => p.y === null).length, 0);

  const marcar = (
    <div className="fichas-marcar" role="group" aria-label="Medidas no gráfico">
      {desenhaveis.map((s) => {
        const ligada = visiveis.includes(s);
        return (
          <button key={s.id} type="button" aria-pressed={ligada} onClick={() => (aba === 'juntas' ? setMinhas(ligada ? visiveis.filter((v) => v !== s).map((v) => v.id) : [...visiveis.map((v) => v.id), s.id]) : setEscolhas((e) => ({ ...e, [s.id]: !ligada })))}>
            {s.nome}
          </button>
        );
      })}
    </div>
  );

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
        <p className="dica">{aba === 'exames' ? 'Nenhum exame registrado nas fichas.' : aba === 'juntas' ? 'Nenhuma medida registrada nas fichas.' : 'Nenhum parâmetro registrado nas fichas.'}</p>
      ) : (
        <>
          {aba === 'juntas' && prontas.length > 0 && (
            <div className="chips chips-quebra" role="group" aria-label="Combinações prontas">
              {prontas.map((c) => (
                <Filtro
                  key={c.id}
                  ligado={pronta?.id === c.id}
                  onLigar={() => {
                    setMinhas(null);
                    setCombinacao(c.id);
                  }}
                >
                  {c.nome}
                </Filtro>
              ))}
            </div>
          )}
          {aba === 'juntas' ? (
            <details className="escolher-medidas">
              <summary>{pronta ? 'Escolher medidas' : `Minha escolha: ${visiveis.length === 1 ? '1 medida' : `${visiveis.length} medidas`}`}</summary>
              {marcar}
            </details>
          ) : (
            marcar
          )}
          {visiveis.length > 0 ? (
            <PaineisNoTempo
              titulo={`Evolução: ${(aba === 'juntas' ? (pronta?.nome ?? 'medidas escolhidas') : ABAS[aba]).toLowerCase()}`}
              idTabela={idTabela}
              dias={evolucao.dias}
              series={visiveis}
              juntar={aba === 'juntas'}
              suportes={evolucao.suportes}
              eventos={evolucao.eventos}
            />
          ) : (
            <p className="dica">Escolha uma medida para ver o gráfico.</p>
          )}
          <p className="dica">
            Toque em um dia para ver todos os valores dele. Valores como foram digitados nas fichas. {visiveis.some((s) => s.faixa) && 'A faixa verde é a de referência, pelo sexo e pela idade da última ficha. '}O eixo de cada painel se ajusta aos valores do paciente.
            {textos > 0 && ` ${textos === 1 ? '1 valor não é número e aparece' : `${textos} valores não são números e aparecem`} só na tabela.`}
          </p>
          <Tabela id={idTabela} dias={evolucao.dias} series={series} />
          <EpisodiosDeSuporte fichas={fichas.dados} />
        </>
      )}
    </div>
  );
}
