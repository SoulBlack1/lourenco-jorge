import { useEffect, useId, useMemo, useRef, useState, type KeyboardEvent, type PointerEvent } from 'react';
import { formatarNumero } from '../escalas/apresentacao';
import { dominioDatas, formatarData, formatarDataHora, ticksDatas, ticksNumericos, type BandaFaixa } from '../escalas/evolucao';
import { useDesenharLinhas } from '../lib/movimento';

/*
 * Gráfico de linha da evolução ao longo do tempo, em SVG, sem biblioteca.
 * Linhas de 2 px, marcadores de 8 px com anel da cor do fundo, grade fina, faixas de
 * interpretação como bandas de fundo, linha vertical que acompanha o dedo/mouse e
 * caixa com os valores. Setas do teclado percorrem as datas. A tabela de valores
 * fica fora do gráfico (o componente pai mostra), então nenhum valor depende do hover.
 */

export interface PontoGrafico {
  x: number;
  y: number;
  rotulo: string;
  detalhe?: string | null;
  /** Texto curto sob a data do ponto (ex.: quantas internações entraram na média). */
  nota?: string;
  /** Período ainda não terminado: marcador vazado. */
  emCurso?: boolean;
}

export interface SerieGrafico {
  id: string;
  nome: string;
  /** Posição na paleta categórica fixa (1 a 8). */
  cor: number; // 0: gráfico de uma linha só, na cor do app; 1 a 8: paleta categórica.
  pontos: PontoGrafico[];
  /** Linha em degraus, para resultados que só mudam de estado (ex.: CAM-ICU positiva/negativa). */
  degraus?: boolean;
  /** Distância (ms) entre dois pontos a partir da qual a linha é interrompida, para não ligar períodos sem dado. */
  vaoMaximo?: number;
}

interface Props {
  /** Nome acessível do gráfico (ex.: "Evolução do Perme Escore"). */
  titulo: string;
  series: SerieGrafico[];
  dominioY: [number, number];
  formatarY?: (v: number) => string;
  bandas?: BandaFaixa[];
  altura?: number;
  /** Id da tabela com os mesmos valores, para leitores de tela. */
  idTabela?: string;
  /** Escreve as datas dos próprios pontos no eixo, com a nota de cada um embaixo. */
  datasDosPontos?: boolean;
}

const MARGEM = { topo: 14, direita: 14, base: 30, esquerda: 46 };
/** Distância máxima (ms) para um ponto entrar na caixa de valores da data escolhida. */
const JANELA_MS = 12 * 60 * 60 * 1000;

export function useLargura(padrao: number) {
  const ref = useRef<HTMLDivElement>(null);
  const [largura, setLargura] = useState(padrao);
  useEffect(() => {
    const el = ref.current;
    if (!el || typeof ResizeObserver === 'undefined') return;
    const obs = new ResizeObserver(([entrada]) => {
      const w = Math.round(entrada?.contentRect.width ?? padrao);
      if (w > 0) setLargura(w);
    });
    obs.observe(el);
    return () => obs.disconnect();
  }, [padrao]);
  return [ref, largura] as const;
}

/** Corta o texto da faixa para caber na banda (≈6,5 px por caractere a 11 px). */
function caber(texto: string, larguraPx: number): string {
  const max = Math.floor(larguraPx / 6.5);
  if (texto.length <= max) return texto;
  return max <= 1 ? '' : `${texto.slice(0, max - 1).trimEnd()}…`;
}

export function GraficoEvolucao({ titulo, series, dominioY, formatarY = formatarNumero, bandas = [], altura = 280, idTabela, datasDosPontos = false }: Props) {
  const [ref, largura] = useLargura(640);
  useDesenharLinhas(ref);
  const [ativo, setAtivo] = useState<number | null>(null);
  const idDica = useId();

  const todosX = useMemo(() => [...new Set(series.flatMap((s) => s.pontos.map((p) => p.x)))].sort((a, b) => a - b), [series]);
  const [x0, x1] = useMemo(() => dominioDatas(todosX), [todosX]);
  const [y0, y1] = dominioY;

  const larguraPlot = Math.max(largura - MARGEM.esquerda - MARGEM.direita, 80);
  const base = MARGEM.base + (datasDosPontos ? 18 : 0);
  const alturaPlot = altura - MARGEM.topo - base;
  const px = (x: number) => MARGEM.esquerda + ((x - x0) / (x1 - x0 || 1)) * larguraPlot;
  const py = (y: number) => MARGEM.topo + (1 - (y - y0) / (y1 - y0 || 1)) * alturaPlot;

  const marcasY = useMemo(() => ticksNumericos(y0, y1, altura < 200 ? 3 : 5), [y0, y1, altura]);
  const marcasX = useMemo(() => {
    if (!datasDosPontos) return ticksDatas(x0, x1, Math.max(2, Math.floor(larguraPlot / 90)));
    // Da mais recente para trás, pulando as que ficariam uma sobre a outra.
    const escolhidas: number[] = [];
    for (const x of [...todosX].reverse()) {
      const ultima = escolhidas[escolhidas.length - 1];
      if (ultima === undefined || ((ultima - x) / (x1 - x0 || 1)) * larguraPlot >= 48) escolhidas.push(x);
    }
    return escolhidas;
  }, [x0, x1, larguraPlot, datasDosPontos, todosX]);
  const comAno = new Date(x0).getFullYear() !== new Date(x1).getFullYear();

  const pontosAtivos = useMemo(() => {
    if (ativo === null) return [];
    return series
      .map((s) => {
        let melhor: PontoGrafico | undefined;
        for (const p of s.pontos) {
          if (Math.abs(p.x - ativo) <= JANELA_MS && (!melhor || Math.abs(p.x - ativo) < Math.abs(melhor.x - ativo))) melhor = p;
        }
        return melhor ? { serie: s, ponto: melhor } : null;
      })
      .filter((v): v is { serie: SerieGrafico; ponto: PontoGrafico } => v !== null);
  }, [ativo, series]);

  function maisProximo(xDado: number): number | null {
    let melhor: number | null = null;
    for (const x of todosX) if (melhor === null || Math.abs(x - xDado) < Math.abs(melhor - xDado)) melhor = x;
    return melhor;
  }

  function aoMover(e: PointerEvent<SVGRectElement>) {
    const caixa = e.currentTarget.getBoundingClientRect();
    const fracao = (e.clientX - caixa.left) / (caixa.width || 1);
    setAtivo(maisProximo(x0 + fracao * (x1 - x0)));
  }

  function aoTeclar(e: KeyboardEvent<SVGGElement>) {
    if (todosX.length === 0) return;
    const i = ativo === null ? -1 : todosX.indexOf(ativo);
    let proximo: number | undefined;
    if (e.key === 'ArrowRight') proximo = todosX[Math.min(i + 1, todosX.length - 1)];
    else if (e.key === 'ArrowLeft') proximo = todosX[i <= 0 ? 0 : i - 1];
    else if (e.key === 'Home') proximo = todosX[0];
    else if (e.key === 'End') proximo = todosX[todosX.length - 1];
    else if (e.key === 'Escape') {
      setAtivo(null);
      return;
    } else return;
    e.preventDefault();
    if (proximo !== undefined) setAtivo(proximo);
  }

  const xAtivo = ativo === null ? null : px(ativo);
  const dicaADireita = xAtivo !== null && xAtivo < largura / 2;

  return (
    <div className="grafico" ref={ref}>
      <svg
        width={largura}
        height={altura}
        viewBox={`0 0 ${largura} ${altura}`}
        role="img"
        aria-label={titulo}
        aria-describedby={idTabela}
        className="grafico-svg"
      >
        <g className="grafico-bandas" aria-hidden="true">
          {bandas.map((b) => {
            const topo = py(b.ate);
            const h = py(b.de) - topo;
            return (
              <g key={b.texto}>
                <rect x={MARGEM.esquerda} y={topo} width={larguraPlot} height={h} className={`banda tom-${b.ordem % 4}`}>
                  <title>{b.texto}</title>
                </rect>
                {h >= 22 && (
                  <text x={MARGEM.esquerda + 8} y={topo + 15} className="banda-rotulo">
                    {caber(b.texto, larguraPlot * 0.55)}
                  </text>
                )}
              </g>
            );
          })}
        </g>

        <g className="grafico-eixos" aria-hidden="true">
          {marcasY.map((v) => (
            <g key={v}>
              <line x1={MARGEM.esquerda} x2={MARGEM.esquerda + larguraPlot} y1={py(v)} y2={py(v)} className="grade" />
              <text x={MARGEM.esquerda - 8} y={py(v) + 4} textAnchor="end" className="marca">
                {formatarY(v)}
              </text>
            </g>
          ))}
          <line
            x1={MARGEM.esquerda}
            x2={MARGEM.esquerda + larguraPlot}
            y1={MARGEM.topo + alturaPlot}
            y2={MARGEM.topo + alturaPlot}
            className="eixo"
          />
          {marcasX.map((x) => (
            <text key={x} x={px(x)} y={altura - base + 20} textAnchor="middle" className="marca">
              {formatarData(x, comAno)}
            </text>
          ))}
        </g>

        {datasDosPontos && (
          <g aria-hidden="true">
            {series[0]?.pontos.map((p) => p.nota && (
              <text key={p.x} x={px(p.x)} y={altura - 8} textAnchor="middle" className="marca marca-nota">
                {p.nota}
              </text>
            ))}
          </g>
        )}

        {xAtivo !== null && (
          <line x1={xAtivo} x2={xAtivo} y1={MARGEM.topo} y2={MARGEM.topo + alturaPlot} className="mira" aria-hidden="true" />
        )}

        <g aria-hidden="true">
          {series.map((s) => {
            const caminho = s.pontos
              .map((p, i) => {
                const ponto = `${px(p.x).toFixed(1)},${py(p.y).toFixed(1)}`;
                if (i === 0 || (s.vaoMaximo && p.x - s.pontos[i - 1]!.x > s.vaoMaximo)) return `M${ponto}`;
                // Em degraus: segue no valor anterior até a data nova, depois muda.
                return s.degraus ? `H${px(p.x).toFixed(1)} V${py(p.y).toFixed(1)}` : `L${ponto}`;
              })
              .join(' ');
            return (
              <g key={s.id} className={`serie serie-${s.cor}`}>
                {s.pontos.length > 1 && <path d={caminho} className="serie-linha" />}
                {s.pontos.map((p) => (
                  <circle
                    key={p.x}
                    cx={px(p.x)}
                    cy={py(p.y)}
                    r={pontosAtivos.some((a) => a.ponto === p) ? 6 : 4}
                    className={p.emCurso ? 'serie-ponto em-curso' : 'serie-ponto'}
                  />
                ))}
              </g>
            );
          })}
        </g>

        {/* Área de toque maior que as marcas: o dedo escolhe a data, não precisa acertar o ponto. */}
        <g
          tabIndex={todosX.length > 0 ? 0 : -1}
          role="group"
          aria-label={`${titulo}. Use as setas para percorrer as datas.`}
          aria-describedby={ativo !== null ? idDica : undefined}
          onKeyDown={aoTeclar}
          onFocus={() => ativo === null && setAtivo(todosX[todosX.length - 1] ?? null)}
          onBlur={() => setAtivo(null)}
          className="grafico-alvo"
        >
          <rect
            x={MARGEM.esquerda - 8}
            y={MARGEM.topo}
            width={larguraPlot + 16}
            height={alturaPlot}
            fill="transparent"
            onPointerMove={aoMover}
            onPointerDown={aoMover}
            onPointerLeave={() => setAtivo(null)}
          />
        </g>
      </svg>

      {ativo !== null && pontosAtivos.length > 0 && (
        <div
          id={idDica}
          className="grafico-dica"
          role="status"
          style={dicaADireita ? { left: (xAtivo ?? 0) + 12 } : { right: largura - (xAtivo ?? 0) + 12 }}
        >
          <div className="grafico-dica-data">{formatarDataHora(pontosAtivos[0]!.ponto.x)}</div>
          {pontosAtivos.map(({ serie, ponto }) => (
            <div key={serie.id} className="grafico-dica-linha">
              <span className={`chave serie-${serie.cor}`} aria-hidden="true" />
              <strong>{ponto.rotulo}</strong>
              {series.length > 1 && <span className="grafico-dica-nome">{serie.nome}</span>}
              {ponto.detalhe && <span className="grafico-dica-detalhe">{ponto.detalhe}</span>}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

/** Linha mínima de tendência para os cartões de resumo (sem eixos). */
export function Minigrafico({ pontos, dominioY, rotulo }: { pontos: PontoGrafico[]; dominioY: [number, number]; rotulo: string }) {
  const w = 132;
  const h = 40;
  const m = 5;
  if (pontos.length === 0) return null;
  const [x0, x1] = pontos.length > 1 ? [pontos[0]!.x, pontos[pontos.length - 1]!.x] : [pontos[0]!.x - 1, pontos[0]!.x + 1];
  const [y0, y1] = dominioY;
  const px = (x: number) => m + ((x - x0) / (x1 - x0 || 1)) * (w - 2 * m);
  const py = (y: number) => m + (1 - (y - y0) / (y1 - y0 || 1)) * (h - 2 * m);
  const ultimo = pontos[pontos.length - 1]!;
  return (
    <svg width={w} height={h} viewBox={`0 0 ${w} ${h}`} role="img" aria-label={rotulo} className="minigrafico">
      {pontos.length > 1 && (
        <path d={pontos.map((p, i) => `${i === 0 ? 'M' : 'L'}${px(p.x).toFixed(1)},${py(p.y).toFixed(1)}`).join(' ')} className="minigrafico-linha" />
      )}
      <circle cx={px(ultimo.x)} cy={py(ultimo.y)} r={4} className="minigrafico-ultimo" />
    </svg>
  );
}
