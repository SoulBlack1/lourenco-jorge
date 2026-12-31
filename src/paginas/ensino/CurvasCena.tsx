import { useMemo } from 'react';
import { simular, type Cena } from '../../ensino/modos';
import type { CurvaCena } from '../../ensino/tipos';
import { br, passoBom, useLargura } from './Curvas';

const NOMES = { pressao: 'Pressão (cmH₂O)', fluxo: 'Fluxo (L/min)', volume: 'Volume (mL)', esforco: 'Esforço do paciente (cmH₂O)' } as const;
type Qual = keyof typeof NOMES;
const M = { e: 40, d: 8, t: 20, b: 6 };

/** Um traçado: um painel por grandeza, no mesmo tempo. `marcas` mostra quem começou cada ciclo. */
export function Tracos({ cena, mostra, segundos = 10, marcas = false, escalas }: { cena: Cena; mostra: Qual[]; segundos?: number; marcas?: boolean; escalas?: Partial<Record<Qual, [number, number]>> }) {
  const { caixa, largura } = useLargura();
  const { pontos, ciclos } = useMemo(() => simular(cena, segundos), [cena, segundos]);
  const x = (t: number) => M.e + (t / segundos) * (largura - M.e - M.d);
  const desenho = pontos.filter((_, i) => i % 4 === 0);
  return (
    <div ref={caixa} className="tracos">
      {mostra.map((qual, n) => {
        const valores = [...desenho.map((p) => p[qual]), ...(escalas?.[qual] ?? [])];
        const [min, max] = [Math.min(0, ...valores), Math.max(qual === 'esforco' ? 5 : 0, ...valores)];
        const passo = passoBom(max - min);
        const [de, ate] = [Math.floor(min / passo) * passo, Math.ceil((max * 1.02) / passo) * passo];
        const altura = qual === 'esforco' ? 74 : 112;
        const y = (v: number) => M.t + ((ate - v) / (ate - de || 1)) * (altura - M.t - M.b);
        const linhas: number[] = [];
        for (let v = de; v <= ate; v += passo) linhas.push(v);
        return (
          <svg key={qual} width={largura} height={altura} viewBox={`0 0 ${largura} ${altura}`} aria-hidden="true">
            <text x={0} y={11} className="curva-nome">{NOMES[qual]}</text>
            {linhas.map((v) => (
              <g key={v}>
                <line x1={M.e} x2={largura - M.d} y1={y(v)} y2={y(v)} className={v === 0 ? 'curva-zero' : 'curva-grade'} />
                <text x={M.e - 6} y={y(v) + 4} textAnchor="end" className="curva-numero">{br(v)}</text>
              </g>
            ))}
            <polyline className={`curva-linha ${qual === 'esforco' ? 'esforco' : 'depois'}`} points={desenho.map((p) => `${x(p.t).toFixed(1)},${y(p[qual]).toFixed(1)}`).join(' ')} />
            {marcas && n === 0 && ciclos.map((c) => <path key={c.inicio} d={`M${x(c.inicio) - 5},${M.t - 5}h10l-5,8z`} className={c.por === 'paciente' ? 'marca-paciente' : 'marca-tempo'} />)}
          </svg>
        );
      })}
    </div>
  );
}

export function LegendaMarcas({ cena, segundos = 10 }: { cena: Cena; segundos?: number }) {
  const por = new Set(simular(cena, segundos).ciclos.map((c) => c.por));
  if (por.size === 0) return null;
  return (
    <p className="legenda-marcas">
      {por.has('paciente') && <span><svg width="12" height="10" aria-hidden="true"><path d="M1,1h10l-5,8z" className="marca-paciente" /></svg> ciclo que o paciente disparou</span>}
      {por.has('tempo') && <span><svg width="12" height="10" aria-hidden="true"><path d="M1,1h10l-5,8z" className="marca-tempo" /></svg> ciclo que o ventilador começou</span>}
    </p>
  );
}

export function CurvasCena({ cena: c }: { cena: CurvaCena }) {
  const lados = [c.antes, ...(c.depois ? [c.depois] : [])];
  // Dois traçados comparados usam a mesma escala: senão, um volume menor parece igual.
  const escalas = useMemo(() => {
    if (!c.depois) return undefined;
    const pontos = [c.antes, c.depois].flatMap((a) => simular(a, c.segundos ?? 10).pontos);
    return Object.fromEntries(c.mostra.map((q) => { const v = pontos.map((p) => p[q]); return [q, [v.reduce((x, y) => Math.min(x, y)), v.reduce((x, y) => Math.max(x, y))]]; })) as Partial<Record<Qual, [number, number]>>;
  }, [c]);
  return (
    <figure className="curvas curvas-cena">
      {lados.map((a, i) => (
        <div key={i}>
          {c.nomes && c.depois && <p className="cena-nome">{c.nomes[i]}</p>}
          <LegendaMarcas cena={a} segundos={c.segundos} />
          <Tracos cena={a} mostra={c.mostra} segundos={c.segundos} escalas={escalas} marcas />
        </div>
      ))}
      <figcaption>{c.legenda}</figcaption>
    </figure>
  );
}
