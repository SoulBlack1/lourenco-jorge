import { useMemo, useState, type KeyboardEvent, type PointerEvent } from 'react';
import { formatarNumero } from '../escalas/apresentacao';
import { formatarData } from '../escalas/evolucao';
import { dominioDoQuadro, montarQuadros, type EvolucaoPlantao, type PontoNoTempo, type SerieNoTempo } from '../formularios/evolucao-plantao';
import { useDesenharLinhas } from '../lib/movimento';
import { useLargura } from './GraficoEvolucao';

/*
 * Um painel por medida, todos na mesma linha do tempo, para comparar sem misturar unidades num eixo só.
 * Com `juntar`, medidas de mesma unidade dividem o painel; cor e formato do ponto dizem qual é qual.
 * O dedo, o mouse ou as setas escolhem um dia, e a caixa mostra todos os valores dele.
 */

const ESQ = 44;
const DIR = 12;
const TITULO = 20;
const PLOT = 74;
const PAINEL = TITULO + PLOT + 14;

export const dataCurta = (iso: string) => formatarData(new Date(`${iso}T12:00`).getTime());
const curto = (texto: string, largura: number) => {
  const max = Math.floor((largura - 8) / 6.4);
  return texto.length <= max ? texto : max < 3 ? '' : `${texto.slice(0, max - 1).trimEnd()}…`;
};

const FORMAS = ['●', '■', '◆'];
function Ponto({ forma, x, y, r }: { forma: number; x: number; y: number; r: number }) {
  if (forma === 0) return <circle cx={x} cy={y} r={r} className="serie-ponto" />;
  return <rect x={x - r} y={y - r} width={2 * r} height={2 * r} transform={forma === 2 ? `rotate(45 ${x} ${y})` : undefined} className="serie-ponto" />;
}

/** Só diz se passou da faixa desenhada; quanto, a ficha mostra. */
function foraDaFaixa(s: SerieNoTempo, p: PontoNoTempo | undefined): ['↑' | '↓', string] | null {
  if (!s.faixa || p?.y == null) return null;
  const [min, max] = s.faixa;
  return min !== null && p.y < min ? ['↓', 'abaixo da faixa'] : max !== null && p.y > max ? ['↑', 'acima da faixa'] : null;
}

interface Props {
  /** Põe no mesmo quadro as medidas de mesma unidade. */
  juntar?: boolean;
  titulo: string;
  idTabela: string;
  dias: string[];
  series: SerieNoTempo[];
  suportes?: EvolucaoPlantao['suportes'];
  eventos?: EvolucaoPlantao['eventos'];
}

export function PaineisNoTempo({ titulo, idTabela, dias, series, juntar = false, suportes = [], eventos = [] }: Props) {
  const [ref, largura] = useLargura(640);
  useDesenharLinhas(ref);
  const [ativo, setAtivo] = useState<number | null>(null);
  const plot = Math.max(largura - ESQ - DIR, 80);
  const porDia = plot / dias.length;
  const px = (x: number) => ESQ + x * porDia;

  const marcos = useMemo(() => {
    const porData = new Map<number, string[]>();
    for (const e of eventos) {
      const i = dias.indexOf(e.dia);
      if (i >= 0) porData.set(i, [...(porData.get(i) ?? []), e.nome]);
    }
    // Rótulos próximos descem para outra linha em vez de ficarem um sobre o outro.
    const fins: number[] = [];
    return [...porData].map(([i, nomes]) => {
      const texto = nomes.join(' · ');
      const meia = texto.length * 3.4 + 4;
      const centro = Math.min(Math.max(px(i + 0.5), ESQ + meia), largura - DIR - meia);
      let linha = fins.findIndex((fim) => centro - meia > fim);
      if (linha < 0) linha = fins.length;
      fins[linha] = centro + meia;
      return { i, texto, centro, linha };
    });
  }, [eventos, dias, largura]);
  const linhas = marcos.length ? Math.max(...marcos.map((m) => m.linha)) + 1 : 0;

  const topoSuporte = linhas * 16 + (linhas ? 4 : 0);
  const topo = topoSuporte + (suportes.length ? 40 : 0);
  const quadros = montarQuadros(series, juntar);
  const altura = topo + quadros.length * PAINEL + 22;
  const fundo = altura - 22;
  const passo = Math.max(1, Math.ceil(46 / porDia));

  const comDados = useMemo(() => {
    const s = new Set<number>();
    for (const serie of series) for (const p of serie.pontos) s.add(Math.floor(p.x));
    return [...s].sort((a, b) => a - b);
  }, [series]);

  function aoMover(e: PointerEvent<SVGRectElement>) {
    const caixa = e.currentTarget.getBoundingClientRect();
    const alvo = ((e.clientX - caixa.left) / (caixa.width || 1)) * dias.length - 0.5;
    setAtivo(comDados.reduce<number | null>((m, d) => (m === null || Math.abs(d - alvo) < Math.abs(m - alvo) ? d : m), null));
  }
  function aoTeclar(e: KeyboardEvent) {
    const i = ativo === null ? -1 : comDados.indexOf(ativo);
    const destino = { ArrowRight: Math.min(i + 1, comDados.length - 1), ArrowLeft: Math.max(i - 1, 0), Home: 0, End: comDados.length - 1 }[e.key];
    if (e.key === 'Escape') setAtivo(null);
    if (destino === undefined) return;
    e.preventDefault();
    setAtivo(comDados[destino] ?? null);
  }

  const suporteAtivo = ativo === null ? [] : suportes.filter((s) => s.de < ativo + 1 && s.ate > ativo).map((s) => s.nome);
  const xAtivo = ativo === null ? 0 : px(ativo + 0.5);

  return (
    <div className="grafico" ref={ref}>
      <svg width={largura} height={altura} viewBox={`0 0 ${largura} ${altura}`} role="img" aria-label={titulo} aria-describedby={idTabela} className="grafico-svg">
        <g aria-hidden="true">
          {marcos.map((m) => (
            <g key={m.i}>
              <line x1={px(m.i + 0.5)} x2={px(m.i + 0.5)} y1={(m.linha + 1) * 16} y2={fundo} className="marco" />
              <text x={m.centro} y={m.linha * 16 + 12} textAnchor="middle" className="marca marco-rotulo">
                {m.texto}
              </text>
            </g>
          ))}
          {suportes.map((s) => {
            const w = (s.ate - s.de) * porDia - 2;
            return (
              <g key={s.de}>
                <rect x={px(s.de) + 1} y={topoSuporte} width={Math.max(w, 1)} height={26} rx={4} className={s.nome.startsWith('VM') ? 'suporte suporte-vm' : 'suporte'}>
                  <title>{s.nome}</title>
                </rect>
                <text x={px((s.de + s.ate) / 2)} y={topoSuporte + 17} textAnchor="middle" className="marca suporte-rotulo">
                  {curto(s.nome, w)}
                </text>
              </g>
            );
          })}
          {ativo !== null && <line x1={xAtivo} x2={xAtivo} y1={topoSuporte} y2={fundo} className="mira" />}
          {quadros.map((q, i) => {
            const t = topo + i * PAINEL + TITULO;
            const [y0, y1] = dominioDoQuadro(q);
            const py = (y: number) => t + (1 - (y - y0) / (y1 - y0)) * PLOT;
            const faixa = q.series[0]!.faixa;
            const casas = y1 - y0 < 1 ? 2 : y1 - y0 < 10 ? 1 : 0;
            return (
              <g key={q.series[0]!.id}>
                {q.series.length === 1 && faixa && (
                  <rect
                    x={ESQ}
                    width={plot}
                    y={py(Math.min(faixa[1] ?? y1, y1))}
                    height={Math.max(py(Math.max(faixa[0] ?? y0, y0)) - py(Math.min(faixa[1] ?? y1, y1)), 0)}
                    className="faixa-referencia"
                  />
                )}
                <text x={ESQ} y={t - 7} className="painel-titulo">
                  {q.nome}
                  <tspan className="marca" dx={6}>
                    {q.unidade}
                  </tspan>
                  {q.series.length > 1 &&
                    q.series.map((s, k) => (
                      <tspan key={s.id} className="legenda-quadro">
                        <tspan dx={12} className={`legenda-forma serie-${k + 1}`}>{FORMAS[k]}</tspan>
                        <tspan dx={4}>{s.nome}</tspan>
                      </tspan>
                    ))}
                </text>
                {[y0, y1].map((v) => (
                  <g key={v}>
                    <line x1={ESQ} x2={ESQ + plot} y1={py(v)} y2={py(v)} className="grade" />
                    <text x={ESQ - 6} y={py(v) + 4} textAnchor="end" className="marca">
                      {formatarNumero(Number(v.toFixed(casas)))}
                    </text>
                  </g>
                ))}
                {q.series.map((s, k) => {
                  const pontos = s.pontos.filter((p) => p.y !== null);
                  return (
                    <g key={s.id} className={`serie-${q.series.length > 1 ? k + 1 : 0}`}>
                      <path className="serie-linha" d={pontos.map((p, j) => `${j === 0 || p.quebra ? 'M' : 'L'}${px(p.x).toFixed(1)},${py(p.y!).toFixed(1)}`).join(' ')} />
                      {pontos.map((p) => (
                        <Ponto key={p.x} forma={k} x={px(p.x)} y={py(p.y!)} r={Math.floor(p.x) === ativo ? 6 : 4} />
                      ))}
                    </g>
                  );
                })}
              </g>
            );
          })}
          {dias.map((d, i) =>
            i % passo === 0 ? (
              <text key={d} x={px(i + 0.5)} y={altura - 6} textAnchor="middle" className="marca">
                {dataCurta(d)}
              </text>
            ) : null,
          )}
        </g>
        <g
          tabIndex={0}
          role="group"
          aria-label={`${titulo}. Use as setas para percorrer os dias.`}
          onKeyDown={aoTeclar}
          onFocus={() => ativo === null && setAtivo(comDados.at(-1) ?? null)}
          onBlur={() => setAtivo(null)}
          className="grafico-alvo"
        >
          <rect x={ESQ} y={topoSuporte} width={plot} height={fundo - topoSuporte} fill="transparent" onPointerMove={aoMover} onPointerDown={aoMover} onPointerLeave={() => setAtivo(null)} />
        </g>
      </svg>
      {ativo !== null && (
        <div className="grafico-dica" role="status" style={xAtivo < largura / 2 ? { left: xAtivo + 12 } : { right: largura - xAtivo + 12 }}>
          <div className="grafico-dica-data">
            {dataCurta(dias[ativo]!)}
            {suporteAtivo.length > 0 && ` · ${[...new Set(suporteAtivo)].join(' → ')}`}
          </div>
          {series.map((s) => {
            const doDia = s.pontos.filter((p) => Math.floor(p.x) === ativo);
            const fora = foraDaFaixa(s, doDia.at(-1));
            return doDia.length ? (
              <div key={s.id} className="grafico-dica-linha">
                <span className="grafico-dica-nome">{s.nome}</span>
                <strong>
                  {doDia.map((p) => p.texto).join(' → ')}
                  {s.unidade && <small> {s.unidade}</small>}
                  {fora && (
                    <span className="dica-fora">
                      {' '}
                      <span aria-hidden="true">{fora[0]}</span>
                      <span className="visualmente-oculto">{fora[1]}</span>
                    </span>
                  )}
                </strong>
              </div>
            ) : null;
          })}
        </div>
      )}
    </div>
  );
}
