/** Contas de gasometria do ensino. Mesma equação e mesmas regras dos alertas da ficha de plantão. */
import { sugerirDisturbios } from '../formularios/alertas';

export const phDe = (pco2: number, hco3: number) => 6.1 + Math.log10(hco3 / (0.0307 * pco2));
/** HCO₃ que dá este pH com esta PCO₂: as linhas do mapa. */
export const hco3De = (ph: number, pco2: number) => 0.0307 * pco2 * 10 ** (ph - 6.1);
/** Severinghaus: SaO₂ (%) a partir da PO₂, com pH 7,40 e 37 °C. */
export const saturacao = (po2: number) => (po2 <= 0 ? 0 : 100 / (23400 / (po2 ** 3 + 150 * po2) + 1));
/** Gradiente alvéolo-arterial ao nível do mar. FiO₂ em fração. */
export const gradienteAa = (fio2: number, pco2: number, po2: number) => fio2 * 713 - pco2 / 0.8 - po2;

export type Etapa1 = 'acidemia' | 'normal' | 'alcalemia';
export type Etapa2 = 'respiratorio' | 'metabolico' | 'ambos' | 'nenhum';
export type Etapa3 = 'esperada' | 'acidose' | 'alcalose' | 'agudo' | 'cronico';

export interface Tipo {
  codigo: string;
  nome: string;
  passos: [Etapa1, Etapa2, Etapa3?];
  /** Como o alerta da ficha chama este distúrbio. */
  titulo: RegExp | null;
  gerar: (s: () => number) => [pco2: number, hco3: number];
}
const entre = (s: () => number, a: number, b: number) => a + s() * (b - a);

export const TIPOS: Tipo[] = [
  { codigo: 'T1', nome: 'Acidose respiratória aguda', passos: ['acidemia', 'respiratorio', 'agudo'], titulo: /^Acidose respiratória, perfil agudo$/, gerar: (s) => { const p = entre(s, 57, 82); return [p, 24 + entre(s, 0.1, 0.2) * (p - 40)]; } },
  { codigo: 'T2', nome: 'Acidose respiratória crônica', passos: ['acidemia', 'respiratorio', 'cronico'], titulo: /^Acidose respiratória, perfil crônico/, gerar: (s) => { const p = entre(s, 57, 75); return [p, 24 + entre(s, 0.32, 0.38) * (p - 40)]; } },
  { codigo: 'T3', nome: 'Acidose metabólica com compensação esperada', passos: ['acidemia', 'metabolico', 'esperada'], titulo: /^Acidose metabólica com compensação/, gerar: (s) => { const h = entre(s, 7, 17); return [1.5 * h + 8 + entre(s, -1, 1), h]; } },
  { codigo: 'T4', nome: 'Acidose metabólica com acidose respiratória junto', passos: ['acidemia', 'metabolico', 'acidose'], titulo: /^Acidose metabólica com acidose respiratória/, gerar: (s) => { const h = entre(s, 9, 17); return [Math.min(44, 1.5 * h + 8 + entre(s, 5, 12)), h]; } },
  { codigo: 'T5', nome: 'Acidose metabólica com alcalose respiratória junto', passos: ['acidemia', 'metabolico', 'alcalose'], titulo: /^Acidose metabólica com alcalose respiratória/, gerar: (s) => { const h = entre(s, 7, 13); return [1.5 * h + 8 - entre(s, 4, 7), h]; } },
  { codigo: 'T6', nome: 'Alcalose metabólica com compensação esperada', passos: ['alcalemia', 'metabolico', 'esperada'], titulo: /^Alcalose metabólica com compensação/, gerar: (s) => { const h = entre(s, 32, 42); return [0.7 * h + 20 + entre(s, -2.5, 2.5), h]; } },
  { codigo: 'T7', nome: 'Alcalose respiratória aguda', passos: ['alcalemia', 'respiratorio', 'agudo'], titulo: /^Alcalose respiratória, perfil agudo$/, gerar: (s) => { const p = entre(s, 20, 29); return [p, 24 - entre(s, 0.1, 0.2) * (40 - p)]; } },
  { codigo: 'T8', nome: 'Acidose mista: respiratória e metabólica', passos: ['acidemia', 'ambos'], titulo: /^Acidose mista/, gerar: (s) => [entre(s, 50, 65), entre(s, 13, 20)] },
  { codigo: 'T9', nome: 'Alcalose mista: respiratória e metabólica', passos: ['alcalemia', 'ambos'], titulo: /^Alcalose mista/, gerar: (s) => [entre(s, 25, 33), entre(s, 28, 33)] },
  { codigo: 'T10', nome: 'Gasometria normal', passos: ['normal', 'nenhum'], titulo: null, gerar: (s) => [entre(s, 36, 42), entre(s, 22.5, 25.5)] },
];

export interface Exercicio {
  tipo: Tipo;
  ph: number;
  pco2: number;
  hco3: number;
  /** Explicação com a conta, a mesma do alerta da ficha. */
  porque: string;
}

const br = (n: number, casas: number) => n.toFixed(casas).replace('.', ',');
export const textoGaso = (x: Pick<Exercicio, 'ph' | 'pco2' | 'hco3'>) => ({ ph: br(x.ph, 2), pco2: br(x.pco2, 0), hco3: br(x.hco3, 0) });

/** Sorteia até os valores já arredondados darem, sem dúvida, o distúrbio pedido. `null` se não conseguir. */
export function sortear(tipo: Tipo, sorte: () => number = Math.random): Exercicio | null {
  for (let i = 0; i < 400; i++) {
    const [p, h] = tipo.gerar(sorte);
    const [pco2, hco3] = [Math.round(p), Math.round(h)];
    const ph = Math.round(phDe(pco2, hco3) * 100) / 100;
    const estado: Etapa1 = ph < 7.35 ? 'acidemia' : ph > 7.45 ? 'alcalemia' : 'normal';
    if (estado !== tipo.passos[0]) continue;
    const t = textoGaso({ ph, pco2, hco3 });
    const [achado, ...outros] = sugerirDisturbios({ data: '2026-01-01', valores: { ph: t.ph, pco2: t.pco2, hco3: t.hco3 } }).filter((x) => !x.titulo.startsWith('Critério'));
    if (outros.length > 0) continue;
    if (tipo.titulo ? achado && tipo.titulo.test(achado.titulo) : !achado) {
      return { tipo, ph, pco2, hco3, porque: achado?.porque.replace(/^pH [\d,]+/, `pH ${t.ph}`) ?? `pH ${t.ph}, PCO₂ ${t.pco2}, HCO₃ ${t.hco3}. Os três estão na faixa.` };
    }
  }
  return null;
}
