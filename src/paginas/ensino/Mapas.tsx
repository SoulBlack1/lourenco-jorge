import { hco3De, phDe, saturacao } from '../../ensino/gasometria';
import type { Mapa } from '../../ensino/tipos';
import { useLargura } from './Curvas';

const M = { e: 40, d: 12, t: 24, b: 38 };

/** PCO₂ na horizontal, HCO₃ na vertical, e a faixa em que o pH fica normal. */
export function MapaAcidoBase({ mapa }: { mapa: Mapa }) {
  const { caixa, largura } = useLargura();
  const L = Math.min(largura, 560);
  const A = Math.round(Math.min(320, L * 0.72));
  const x = (p: number) => M.e + ((p - 10) / 80) * (L - M.e - M.d);
  const y = (h: number) => M.t + ((45 - h) / 45) * (A - M.t - M.b);
  const linha = (ph: number) => [10, 90].map((p) => [p, hco3De(ph, p)] as const);
  const [baixo, alto] = [linha(7.35), linha(7.45)];
  const faixa = [...baixo, ...[...alto].reverse()].map(([p, h]) => `${x(p)},${y(h)}`).join(' ');
  return (
    <figure className="curvas" ref={caixa}>
      <svg width={L} height={A} viewBox={`0 0 ${L} ${A}`} role="img" aria-label={`Mapa ácido-base. ${mapa.pontos.map((p) => `${p.nome}: PCO₂ ${p.pco2}, HCO₃ ${p.hco3}, pH ${phDe(p.pco2, p.hco3).toFixed(2).replace('.', ',')}`).join('; ')}`}>
        <defs><clipPath id="area-mapa"><rect x={M.e} y={M.t} width={L - M.e - M.d} height={A - M.t - M.b} /></clipPath></defs>
        <text x={0} y={12} className="curva-nome">HCO₃ (mEq/L)</text>
        <text x={L - M.d} y={A - 4} textAnchor="end" className="curva-nome">PCO₂ (mmHg)</text>
        {[0, 10, 20, 30, 40].map((h) => <g key={h}><line x1={M.e} x2={L - M.d} y1={y(h)} y2={y(h)} className="curva-grade" /><text x={M.e - 6} y={y(h) + 4} textAnchor="end" className="curva-numero">{h}</text></g>)}
        {[20, 40, 60, 80].map((p) => <g key={p}><line x1={x(p)} x2={x(p)} y1={M.t} y2={A - M.b} className="curva-grade" /><text x={x(p)} y={A - M.b + 15} textAnchor="middle" className="curva-numero">{p}</text></g>)}
        <g clipPath="url(#area-mapa)">
          <polygon points={faixa} className="mapa-faixa" />
        </g>
        <text x={M.e + 8} y={M.t + 14} className="mapa-lado">alcalemia</text>
        <text x={L - M.d - 6} y={A - M.b - 8} textAnchor="end" className="mapa-lado">acidemia</text>
        {mapa.pontos.map((p) => {
          const direita = x(p.pco2) > L * 0.66;
          return (
            <g key={p.nome}>
              <circle cx={x(p.pco2)} cy={y(p.hco3)} r={6} className="mapa-ponto" />
              <text x={x(p.pco2) + (direita ? -11 : 11)} y={y(p.hco3) + 4} textAnchor={direita ? 'end' : 'start'} className="mapa-nome">{p.nome}</text>
            </g>
          );
        })}
      </svg>
      <figcaption>{mapa.legenda}</figcaption>
    </figure>
  );
}

/** Valores de bolso, os mesmos do texto da ficha. */
const MARCAS = [[40, 75], [60, 90], [80, 96], [100, 98]] as const;
export function Dissociacao() {
  const { caixa, largura } = useLargura();
  const L = Math.min(largura, 560);
  const A = Math.round(Math.min(280, L * 0.62));
  const x = (p: number) => M.e + (p / 120) * (L - M.e - M.d);
  const y = (s: number) => M.t + ((100 - s) / 100) * (A - M.t - M.b);
  const pontos = Array.from({ length: 121 }, (_, p) => `${x(p).toFixed(1)},${y(saturacao(p)).toFixed(1)}`).join(' ');
  return (
    <figure className="curvas" ref={caixa}>
      <svg width={L} height={A} viewBox={`0 0 ${L} ${A}`} aria-hidden="true">
        <text x={0} y={12} className="curva-nome">SaO₂ (%)</text>
        <text x={L - M.d} y={A - 4} textAnchor="end" className="curva-nome">PO₂ (mmHg)</text>
        {[0, 25, 50, 75, 100].map((s) => <g key={s}><line x1={M.e} x2={L - M.d} y1={y(s)} y2={y(s)} className="curva-grade" /><text x={M.e - 6} y={y(s) + 4} textAnchor="end" className="curva-numero">{s}</text></g>)}
        {[20, 40, 60, 80, 100].map((p) => <text key={p} x={x(p)} y={A - M.b + 15} textAnchor="middle" className="curva-numero">{p}</text>)}
        <polyline points={pontos} className="curva-linha depois" />
        {MARCAS.map(([p, s]) => (
          <g key={p}>
            <circle cx={x(p)} cy={y(saturacao(p))} r={5} className="mapa-ponto" />
            <text x={x(p) + 4} y={y(saturacao(p)) + 20} className="mapa-nome">{s}%</text>
          </g>
        ))}
      </svg>
      <figcaption>Curva da hemoglobina a 37 °C e pH 7,40. Até PO₂ 60 a queda é suave; abaixo disso, a saturação despenca.</figcaption>
    </figure>
  );
}
