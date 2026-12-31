import { useEffect, useRef, useState } from 'react';
import { curvas, calcular } from '../../ensino/pulmao';
import type { Curva, Regua } from '../../ensino/tipos';

const NOMES = { pressao: 'Pressão (cmH₂O)', fluxo: 'Fluxo (L/min)', volume: 'Volume (mL)' } as const;
const ALTURA = 116;
const M = { e: 40, d: 8, t: 20, b: 6 };
export const br = (n: number, casas = 0) => n.toLocaleString('pt-BR', { maximumFractionDigits: casas }).replace('-', '−');

export function useLargura() {
  const caixa = useRef<HTMLDivElement>(null);
  const [largura, setLargura] = useState(600);
  useEffect(() => {
    const o = new ResizeObserver(([e]) => e && setLargura(Math.max(240, Math.round(e.contentRect.width))));
    if (caixa.current) o.observe(caixa.current);
    return () => o.disconnect();
  }, []);
  return { caixa, largura };
}

export const passoBom = (faixa: number) => [5, 10, 20, 50, 100, 200, 500, 1000].find((p) => faixa / p <= 4) ?? 2000;

/** `teto`: escala mínima fixa, para a curva não "respirar" enquanto se mexe no simulador. */
export function Curvas({ curva, teto, segundos = 8 }: { curva: Curva; teto?: Partial<Record<Curva['mostra'][number], [number, number]>>; segundos?: number }) {
  const { caixa, largura } = useLargura();
  const series = [curva.antes, ...(curva.depois ? [curva.depois] : [])].map((a) => curvas(a, segundos));
  const r = calcular(curva.depois ?? curva.antes);
  const x = (t: number) => M.e + (t / segundos) * (largura - M.e - M.d);
  return (
    <figure className="curvas" ref={caixa}>
      {curva.nomes && curva.depois && (
        <p className="curvas-legenda" aria-hidden="true">
          <span className="serie-antes">{curva.nomes[0]}</span>
          <span className="serie-depois">{curva.nomes[1]}</span>
        </p>
      )}
      {curva.mostra.map((qual) => {
        const valores = series.flat().map((p) => p[qual]);
        const base = teto?.[qual];
        const max = Math.max(base?.[1] ?? 0, ...valores);
        const min = Math.min(base?.[0] ?? 0, ...valores);
        const passo = passoBom(max - min);
        const [de, ate] = [Math.floor(min / passo) * passo, Math.ceil((max * 1.02) / passo) * passo];
        const y = (v: number) => M.t + ((ate - v) / (ate - de || 1)) * (ALTURA - M.t - M.b);
        const marcas: number[] = [];
        for (let v = de; v <= ate; v += passo) marcas.push(v);
        return (
          <svg key={qual} width={largura} height={ALTURA} viewBox={`0 0 ${largura} ${ALTURA}`} aria-hidden="true">
            <text x={0} y={11} className="curva-nome">{NOMES[qual]}</text>
            {marcas.map((v) => (
              <g key={v}>
                <line x1={M.e} x2={largura - M.d} y1={y(v)} y2={y(v)} className={v === 0 ? 'curva-zero' : 'curva-grade'} />
                <text x={M.e - 6} y={y(v) + 4} textAnchor="end" className="curva-numero">{br(v)}</text>
              </g>
            ))}
            {qual === 'pressao' && !curva.depois && r && (
              <>
                <line x1={M.e} x2={largura - M.d} y1={y(r.pplato)} y2={y(r.pplato)} className="curva-alvo" />
                <text x={largura - M.d} y={11} textAnchor="end" className="curva-marca">┄ P platô {br(r.pplato)}</text>
              </>
            )}
            {series.map((s, i) => (
              <polyline key={i} className={series.length > 1 && i === 0 ? 'curva-linha antes' : 'curva-linha depois'} points={s.map((p) => `${x(p.t).toFixed(1)},${y(p[qual]).toFixed(1)}`).join(' ')} />
            ))}
          </svg>
        );
      })}
      {curva.legenda && <figcaption>{curva.legenda}</figcaption>}
    </figure>
  );
}

export function ReguaReferencia({ regua }: { regua: Regua }) {
  const [a, b] = regua.faixa;
  const pct = (v: number) => ((v - regua.de) / (regua.ate - regua.de)) * 100;
  const [de, ate] = [a ?? regua.de, b ?? regua.ate];
  return (
    <figure className="regua">
      <div className="regua-barra" aria-hidden="true">
        <span style={{ left: `${pct(de)}%`, width: `${pct(ate) - pct(de)}%` }} />
      </div>
      <div className="regua-numeros" aria-hidden="true">
        {a !== null && <span style={{ left: `${pct(a)}%` }}>{br(a, 2)}</span>}
        {b !== null && <span style={{ left: `${pct(b)}%` }}>{br(b, 2)}</span>}
      </div>
      <figcaption>
        {regua.legenda}: {a === null ? `até ${br(b!, 2)}` : b === null ? `acima de ${br(a, 2)}` : `${br(a, 2)} a ${br(b, 2)}`} {regua.unidade}
      </figcaption>
    </figure>
  );
}
