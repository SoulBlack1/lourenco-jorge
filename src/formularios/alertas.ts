/*
 * Alertas da passagem de plantão: compara o que foi digitado com valores de referência de adulto e sugere
 * distúrbios pela gasometria. É apoio: não diagnostica, não indica conduta e não impede salvar.
 *
 * Todo número daqui tem fonte (FONTES). Para mudar uma faixa, mude a fonte e o teste junto.
 */
import { calcularPF, lerNumero, mecanica, type ColunaExames, type DadosPlantao } from './plantao';

export const FONTES = {
  abim: { nome: 'ABIM, Laboratory Test Reference Ranges, 2025', url: 'https://www.abim.org/Media/bfijryql/laboratory-reference-ranges.pdf' },
  abem: { nome: 'ABEM, Laboratory Normal Values, 2024', url: 'https://abem.org/wp-content/uploads/2024/08/laboratory-normal-values.pdf' },
  resus: { nome: 'Resuscitation Council UK, curso ALS, gasometria', url: 'https://lms.resus.org.uk/modules/m35-v2-blood-gasses/10346/m35/t05/content/m35_t05_005.htm' },
  msd: { nome: 'Manual MSD, Acid-Base Disorders, 2025', url: 'https://www.msdmanuals.com/professional/nephrology/acid-base-regulation-and-disorders/acid-base-disorders' },
  compensacao: { nome: 'Kidney360 2022;3(8):1458, tabela 3', url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC9416819/table/T3' },
  ucsf: { nome: 'UCSF Hospital Handbook, distúrbios ácido-base', url: 'https://hospitalhandbook.ucsf.edu/node/1256' },
  thomas: { nome: 'Thomas L, EJIFCC 2003;14(1):11, limites críticos', url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC6178782' },
  sunnybrook: { nome: 'Sunnybrook, Critical Results List, 2024', url: 'https://sunnybrook.ca/content/?page=63235' },
  iowa: { nome: 'University of Iowa, Critical Laboratory Values', url: 'https://www.healthcare.uiowa.edu/path_handbook/Appendix/Common/UN_CRIT_LAB_VAL.html' },
  vm: { nome: 'AMIB/SBPT, Orientações práticas de ventilação mecânica', url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC11796564' },
  p01: { nome: 'Telias et al., AJRCCM 2020;201(9):1086', url: 'https://pubmed.ncbi.nlm.nih.gov/32097569/' },
  news: { nome: 'Royal College of Physicians, NEWS2, 2017', url: 'https://www.rcp.ac.uk/media/a4ibkkbf/news2-final-report_0_0.pdf' },
  irpa: { nome: 'Insuficiência respiratória aguda, revisão, PubMed 38432694', url: 'https://pubmed.ncbi.nlm.nih.gov/38432694/' },
  gestacao: { nome: 'Alterações respiratórias na gestação normal, NIHMS1763708, tabela 1', url: 'https://pmc.ncbi.nlm.nih.gov/articles/mid/NIHMS1763708/table/T1' },
  sdra: { nome: 'Matthay et al., definição global de SDRA, AJRCCM 2024;209(1):37', url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC10870872/' },
} as const;
export type Fonte = keyof typeof FONTES;

export interface Referencia {
  id: string;
  rotulo: string;
  unidade: string;
  /** Limites incluídos na faixa; null = sem limite desse lado. */
  faixa: [number | null, number | null];
  /** Valor crítico: até / a partir de (incluídos). */
  critico?: { ate?: number; desde?: number };
  /** Fora daqui é mais provável erro de digitação ou de unidade. */
  plausivel: [number, number];
  nota?: string;
  fontes: Fonte[];
  /** Preenchida quando a coordenação trocou a faixa: vale esta fonte, e não `fontes`. */
  daUnidade?: FaixaUnidade;
}

export const GRUPOS = { todos: 'Todos os adultos', mulher: 'Mulher', homem: 'Homem', gestante: 'Gestante' } as const;
export type Grupo = keyof typeof GRUPOS;

/** Faixa definida pela coordenação. A chave é variável + grupo + idade. */
export interface NovaFaixa {
  variavel: string;
  grupo: Grupo;
  /** Vale desta idade para cima; nulo = qualquer adulto. */
  idadeDe: number | null;
  criticoAte: number | null;
  de: number | null;
  ate: number | null;
  criticoDesde: number | null;
  /** De onde veio: laudo do laboratório, protocolo da unidade. */
  fonte: string;
}
export interface FaixaUnidade extends NovaFaixa {
  definidaPor: string;
  definidaEm: string;
}

export interface Perfil {
  grupo: Exclude<Grupo, 'todos'> | null;
  idade: number | null;
}
export const PERFIL_GERAL: Perfil = { grupo: null, idade: null };
const GRUPO_DO_SEXO: Record<string, Perfil['grupo']> = { Feminino: 'mulher', Masculino: 'homem', Gestante: 'gestante' };
export const perfilDe = (valores: Record<string, string>): Perfil => ({ grupo: GRUPO_DO_SEXO[valores.sexo ?? ''] ?? null, idade: lerNumero(valores.idade) });

const r = (id: string, rotulo: string, unidade: string, faixa: Referencia['faixa'], plausivel: [number, number], fontes: Fonte[], extra: Pick<Referencia, 'critico' | 'nota'> = {}): Referencia => ({
  id, rotulo, unidade, faixa, plausivel, fontes, ...extra,
});

export const REFERENCIAS: Referencia[] = [
  r('fr', 'FR', 'irpm', [12, 20], [1, 80], ['news'], { critico: { ate: 8, desde: 25 }, nota: 'Em ventilação invasiva, a FR alta pode ser ajustada de propósito: o app avisa, mas não marca como crítica.' }),
  r('pplato', 'P platô', 'cmH₂O', [null, 30], [1, 80], ['vm']),
  r('dp', 'DP', 'cmH₂O', [null, 15], [0, 80], ['vm']),
  r('pcuff', 'P cuff', 'cmH₂O', [20, 30], [0, 120], ['vm']),
  r('po1', 'P0.1', 'cmH₂O', [1.1, 3.5], [0, 30], ['p01'], { nota: 'Sem contar o sinal. Até 1,0 sugere esforço baixo; acima de 3,5, esforço alto. Alguns ventiladores subestimam a P0.1.' }),
  r('ph', 'pH', '', [7.35, 7.45], [6.5, 8], ['msd', 'thomas'], { critico: { ate: 7.19, desde: 7.61 } }),
  r('pco2', 'PCO₂', 'mmHg', [35, 45], [5, 200], ['abem', 'thomas'], { critico: { ate: 18.9, desde: 67.1 } }),
  r('po2', 'PO₂', 'mmHg', [80, 100], [10, 700], ['abem', 'irpa'], { critico: { ate: 59.9 }, nota: 'Faixa em ar ambiente. Com oxigênio, veja também o P/F.' }),
  r('hco3', 'HCO₃', 'mEq/L', [22, 26], [1, 80], ['abem', 'sunnybrook'], { critico: { ate: 10, desde: 40 } }),
  r('be', 'BE', 'mEq/L', [-2, 2], [-40, 40], ['resus']),
  r('sao2', 'SaO₂', '%', [92, null], [10, 100], ['vm', 'irpa'], { critico: { ate: 87.9 }, nota: 'Alvo de 92 a 96% com suporte; em ar ambiente, o normal é 95% ou mais. Quem retém CO₂ pode ter alvo de 88 a 92%.' }),
  r('lac', 'LAC', 'mmol/L', [null, 2.1], [0, 30], ['abim', 'thomas'], { critico: { desde: 5.1 }, nota: 'Só em mmol/L. Se o laudo vier em mg/dL, divida por 9.' }),
  r('pf', 'P/F', 'mmHg', [301, null], [10, 800], ['sdra'], { critico: { ate: 100 } }),
  r('htc', 'HTC', '%', [37, 50], [5, 75], ['abim', 'iowa'], { critico: { ate: 18, desde: 55 }, nota: 'Mulher 37 a 47; homem 42 a 50.' }),
  r('hb', 'Hb', 'g/dL', [12, 18], [2, 25], ['abim', 'thomas'], { critico: { ate: 6.5, desde: 20 }, nota: 'Mulher 12 a 16; homem 14 a 18.' }),
  r('leuc', 'Leuc', '/mm³', [4000, 11000], [100, 500000], ['abim', 'thomas'], { critico: { ate: 1999, desde: 50001 }, nota: 'Aceita 12500, 12.500 ou 12,5 (mil).' }),
  r('bastoes', 'B', '%', [null, 5], [0, 100], ['abim'], { nota: 'Bastões em porcentagem.' }),
  r('cr', 'Cr', 'mg/dL', [null, 1.3], [0.1, 30], ['abim', 'thomas'], { critico: { desde: 7.5 }, nota: 'Mulher até 1,1; homem até 1,3.' }),
  r('ur', 'Ur', 'mg/dL', [null, 43], [1, 600], ['abim', 'thomas'], { critico: { desde: 215 }, nota: 'Ureia, convertida do BUN de até 20 mg/dL (× 2,14).' }),
  r('na', 'Na', 'mEq/L', [136, 145], [90, 200], ['abim', 'iowa'], { critico: { ate: 120, desde: 160 } }),
  r('k', 'K', 'mEq/L', [3.5, 5], [1, 12], ['abim', 'sunnybrook'], { critico: { ate: 2.7, desde: 6 } }),
  r('cl', 'Cl', 'mEq/L', [98, 106], [50, 160], ['abim', 'thomas'], { critico: { ate: 74, desde: 126 } }),
];
const porId = new Map(REFERENCIAS.map((x) => [x.id, x]));
export const referencia = (id: string): Referencia | undefined => porId.get(id);

/** O que muda nas faixas do app conforme o sexo e a gestação. O resto é igual para todo adulto. */
const POR_GRUPO: Partial<Record<Exclude<Grupo, 'todos'>, Record<string, Pick<Referencia, 'faixa' | 'nota'> & { fontes?: Fonte[] }>>> = {
  mulher: { htc: { faixa: [37, 47] }, hb: { faixa: [12, 16] }, cr: { faixa: [null, 1.1] } },
  homem: { htc: { faixa: [42, 50] }, hb: { faixa: [14, 18] }, cr: { faixa: [null, 1.3] } },
  gestante: {
    ph: { faixa: [7.4, 7.47], fontes: ['gestacao', 'thomas'] },
    pco2: { faixa: [28, 32], fontes: ['gestacao', 'thomas'] },
    hco3: { faixa: [18, 22], fontes: ['gestacao', 'sunnybrook'] },
    ...Object.fromEntries((['htc', 'hb', 'cr'] as const).map((id) => [id, { faixa: ({ htc: [37, 47], hb: [12, 16], cr: [null, 1.1] } as const)[id] as unknown as Referencia['faixa'], nota: 'Faixa de mulher não gestante: na gestação, valores menores são comuns.' }])),
  },
};

export type Referencias = Map<string, Referencia>;

function daUnidade(faixas: FaixaUnidade[], variavel: string, grupo: Grupo, idade: number | null): FaixaUnidade | undefined {
  return faixas
    .filter((f) => f.variavel === variavel && f.grupo === grupo && (f.idadeDe === null || (idade !== null && idade >= f.idadeDe)))
    .sort((a, b) => (b.idadeDe ?? -1) - (a.idadeDe ?? -1))[0];
}

/**
 * A faixa que vale para cada variável neste paciente, da mais específica para a mais geral. A da unidade vence a do
 * app, com uma exceção: "todos os adultos" não apaga a faixa de gestante, que é outra fisiologia.
 */
export function referenciasPara(perfil: Perfil, faixas: FaixaUnidade[] = []): Referencias {
  return new Map(
    REFERENCIAS.map((base) => {
      const { grupo, idade } = perfil;
      const doApp = grupo ? POR_GRUPO[grupo]?.[base.id] : undefined;
      const propria = doApp ? { ...base, nota: undefined, ...doApp, fontes: doApp.fontes ?? base.fontes } : base;
      const u = (g: Grupo) => daUnidade(faixas, base.id, g, idade);
      const escolhida = grupo === 'gestante' ? (u('gestante') ?? (doApp?.fontes ? undefined : (u('mulher') ?? u('todos')))) : ((grupo && u(grupo)) ?? u('todos'));
      if (!escolhida) return [base.id, propria];
      const { criticoAte, criticoDesde, de, ate } = escolhida;
      const critico = { ...(criticoAte !== null && { ate: criticoAte }), ...(criticoDesde !== null && { desde: criticoDesde }) };
      return [base.id, { ...propria, faixa: [de, ate], critico, daUnidade: escolhida, nota: base.id === 'fr' || base.id === 'po1' ? base.nota : undefined }];
    }),
  );
}

/** Confere a faixa antes de gravar. As mesmas regras de ordem estão no banco. */
export function validarFaixa(n: NovaFaixa): NovaFaixa {
  const ref = porId.get(n.variavel);
  if (!ref) throw new Error('Variável sem referência no app.');
  if (n.de === null && n.ate === null) throw new Error('Preencha pelo menos um limite da faixa.');
  const ordem = [n.criticoAte, n.de, n.ate, n.criticoDesde];
  const usados = ordem.filter((x): x is number => x !== null);
  for (const x of usados) {
    if (!Number.isFinite(x) || x < ref.plausivel[0] || x > ref.plausivel[1]) throw new Error(`Confira os números: ${ref.rotulo} vai de ${br(ref.plausivel[0])} a ${br(ref.plausivel[1])}${ref.unidade && ` ${ref.unidade}`}.`);
  }
  if (usados.some((x, i) => i > 0 && x <= usados[i - 1]!)) throw new Error('Os limites precisam estar em ordem: crítico baixo, mínimo, máximo, crítico alto.');
  if (n.idadeDe !== null && (!Number.isInteger(n.idadeDe) || n.idadeDe < 18 || n.idadeDe > 120)) throw new Error('A idade vai de 18 a 120 anos.');
  const fonte = n.fonte.trim();
  if (fonte.length < 5) throw new Error('Diga de onde veio a faixa (laboratório ou protocolo).');
  return { ...n, fonte: fonte.slice(0, 300) };
}

/** Variáveis da ficha sem faixa única, com o motivo. */
export const SEM_FAIXA = [
  { rotulo: 'VT', motivo: 'depende do peso predito (6 a 8 mL/kg; na SDRA, 4 a 8), e a ficha não tem altura.' },
  { rotulo: 'PEEP, PS/PC, FiO₂, fluxo, T ins e VM', motivo: 'são ajustes: o valor certo depende do paciente e do modo.' },
  { rotulo: 'Cest', motivo: 'depende do tamanho do pulmão; acompanhe a tendência nos gráficos.' },
];

const br = (n: number, casas = 2) => n.toLocaleString('pt-BR', { maximumFractionDigits: casas });

export function textoFaixa(ref: Referencia): string {
  const [min, max] = ref.faixa;
  if (ref.id === 'pf' && !ref.daUnidade) return 'acima de 300';
  if (min === null) return `até ${br(max!)}`;
  if (max === null) return `${br(min)} ou mais`;
  return `${br(min).replace('-', '−')} a ${br(max)}`;
}

/** Número digitado, na unidade da referência. Texto que não é um número só ("<0,5", "7,3/7,4") fica sem leitura. */
export function lerValor(id: string, texto: string | undefined): number | null {
  const t = texto?.trim().replace('−', '-') ?? '';
  if (id === 'leuc') {
    if (/^\d{1,3}\.\d{3}$/.test(t)) return Number(t.replace('.', ''));
    const n = lerNumero(t);
    return n !== null && n < 100 ? n * 1000 : n;
  }
  const n = lerNumero(t);
  return n !== null && id === 'po1' ? Math.abs(n) : n;
}

export type Situacao = 'normal' | 'baixo' | 'alto' | 'conferir';
export interface Avaliacao {
  situacao: Situacao;
  critico: boolean;
}

/** `null`: campo vazio, variável sem referência ou texto que não dá para ler como número. */
export function avaliarValor(id: string, texto: string | undefined, emVmInvasiva = false, ref = porId.get(id)): Avaliacao | null {
  const n = lerValor(id, texto);
  if (!ref || n === null) return null;
  if (n < ref.plausivel[0] || n > ref.plausivel[1]) return { situacao: 'conferir', critico: false };
  const [min, max] = ref.faixa;
  const situacao = min !== null && n < min ? 'baixo' : max !== null && n > max ? 'alto' : 'normal';
  const critico = (ref.critico?.ate !== undefined && n <= ref.critico.ate) || (ref.critico?.desde !== undefined && n >= ref.critico.desde);
  return { situacao, critico: critico && !(id === 'fr' && emVmInvasiva && situacao === 'alto') };
}

export const PALAVRA: Record<Exclude<Situacao, 'normal'>, string> = { baixo: 'abaixo', alto: 'acima', conferir: 'confira a digitação ou a unidade' };

export interface Hipotese {
  titulo: string;
  porque: string;
  /** Causas comuns para a equipe considerar. */
  considerar?: string;
}

const CAUSAS = {
  acResp: 'hipoventilação por sedação, fadiga, obstrução de via aérea ou volume-minuto baixo.',
  alResp: 'hiperventilação por dor, ansiedade, hipoxemia, sepse ou ajuste do ventilador.',
  alMet: 'perda gástrica, diurético, potássio baixo ou resposta a CO₂ alto crônico.',
};

/** Tipo de acidose metabólica pelo ânion gap, quando há Na e Cl da mesma coluna. */
function anionGap(v: Record<string, number | null>): Hipotese[] {
  const { na, cl, hco3 } = v;
  if (na == null || cl == null || hco3 == null) return [];
  const ag = na - (cl + hco3);
  const conta = `Ânion gap ${br(ag, 1)} (Na − Cl − HCO₃; referência 7 a 13).`;
  const albumina = ' Albumina baixa reduz o ânion gap em cerca de 2,5 para cada 1 g/dL.';
  if (hco3 >= 22) {
    return ag > 20 ? [{ titulo: 'Possível acidose metabólica escondida, com ânion gap alto', porque: `${conta} O HCO₃ não está baixo, o que pode indicar alcalose metabólica junto.` }] : [];
  }
  if (ag <= 13) {
    return [{ titulo: 'Tipo: ânion gap normal (hiperclorêmica)', porque: conta + albumina, considerar: 'diarreia, muito soro fisiológico ou acidose tubular renal.' }];
  }
  const extras: string[] = [];
  const corrigido = ag - 12 + hco3;
  if (corrigido > 29) extras.push(' O HCO₃ corrigido pelo ânion gap passa de 29: possível alcalose metabólica junto.');
  else if (24 - hco3 - (ag - 12) > 5) extras.push(' O HCO₃ caiu mais do que o ânion gap subiu: possível acidose hiperclorêmica junto.');
  const pistas = [v.lac != null && v.lac > 2.1 && 'lactato alto nesta coleta', v.cr != null && v.cr > 1.3 && 'creatinina alta nesta coleta'].filter(Boolean).join(' e ');
  return [
    {
      titulo: 'Tipo: ânion gap alto',
      porque: conta + extras.join(''),
      considerar: `${pistas ? `${pistas}; ` : ''}acidose láctica, cetoacidose, insuficiência renal ou intoxicação.`,
    },
  ];
}

/** Sugestões a partir de uma coleta. Vazio quando não há alteração ou faltam dados. */
export function sugerirDisturbios(coluna: ColunaExames, gestante = false): Hipotese[] {
  const v: Record<string, number | null> = {};
  for (const id of ['ph', 'pco2', 'po2', 'hco3', 'sao2', 'lac', 'na', 'cl', 'cr']) {
    const a = avaliarValor(id, coluna.valores[id]);
    v[id] = a && a.situacao !== 'conferir' ? lerValor(id, coluna.valores[id]) : null;
  }
  // As regras de compensação partem de PCO₂ 40 e HCO₃ 24: na gestação, chamariam o normal de alcalose crônica.
  return [...(gestante ? [] : acidoBase(v)), ...oxigenacao(v, coluna)];
}

function acidoBase(v: Record<string, number | null>): Hipotese[] {
  const { ph, pco2, hco3 } = v;
  if (ph == null || pco2 == null || hco3 == null) return [];
  // Henderson-Hasselbalch: os três valores vêm da mesma conta. Se não fecham, um deles foi digitado errado.
  const esperado = 6.1 + Math.log10(hco3 / (0.0307 * pco2));
  if (Math.abs(esperado - ph) > 0.08) {
    return [{ titulo: 'pH, PCO₂ e HCO₃ não combinam entre si', porque: `Com esta PCO₂ e este HCO₃, o pH seria perto de ${br(esperado)}. Confira a digitação: sem isso, o app não sugere distúrbio.` }];
  }
  const medida = `pH ${br(ph)}, PCO₂ ${br(pco2)}, HCO₃ ${br(hco3)}.`;

  if (ph < 7.35) {
    if (hco3 < 22 && pco2 > 45) {
      return [{ titulo: 'Acidose mista: respiratória e metabólica', porque: `${medida} PCO₂ alta e HCO₃ baixo empurram o pH para o mesmo lado.`, considerar: CAUSAS.acResp }, ...anionGap(v)];
    }
    if (hco3 < 22) {
      const alvo = 1.5 * hco3 + 8;
      const conta = `PCO₂ esperada de ${br(alvo - 2, 0)} a ${br(alvo + 2, 0)} (fórmula de Winter).`;
      const [titulo, resto] =
        pco2 > alvo + 2
          ? ['Acidose metabólica com acidose respiratória associada', ` A medida está acima: a ventilação não está compensando o suficiente.`]
          : pco2 < alvo - 2
            ? ['Acidose metabólica com alcalose respiratória associada', ' A medida está abaixo do esperado só pela compensação.']
            : ['Acidose metabólica com compensação respiratória esperada', ''];
      return [{ titulo, porque: `${medida} ${conta}${resto}` }, ...anionGap(v)];
    }
    if (pco2 > 45) {
      const d = pco2 - 40;
      const faixas = `HCO₃ esperado: ${br(24 + 0.1 * d, 0)} a ${br(24 + 0.2 * d, 0)} se aguda, ${br(24 + 0.3 * d, 0)} a ${br(24 + 0.4 * d, 0)} se crônica.`;
      const titulo =
        hco3 < 24 + 0.1 * d - 2
          ? 'Acidose respiratória com acidose metabólica associada'
          : hco3 > 24 + 0.4 * d + 2
            ? 'Acidose respiratória com alcalose metabólica associada'
            : d < 15
              ? 'Acidose respiratória'
              : hco3 <= 24 + 0.25 * d
                ? 'Acidose respiratória, perfil agudo'
                : 'Acidose respiratória, perfil crônico ou crônico agudizado';
      return [{ titulo, porque: `${medida} ${faixas}`, considerar: CAUSAS.acResp }, ...anionGap(v)];
    }
    return [{ titulo: 'Acidemia sem componente definido', porque: `${medida} PCO₂ e HCO₃ estão na faixa; repita ou acompanhe.` }, ...anionGap(v)];
  }

  if (ph > 7.45) {
    if (hco3 > 26 && pco2 < 35) {
      return [{ titulo: 'Alcalose mista: respiratória e metabólica', porque: `${medida} PCO₂ baixa e HCO₃ alto empurram o pH para o mesmo lado.`, considerar: `${CAUSAS.alResp} Também: ${CAUSAS.alMet}` }, ...anionGap(v)];
    }
    if (hco3 > 26) {
      const alvo = 0.7 * hco3 + 20;
      const conta = `PCO₂ esperada de ${br(alvo - 5, 0)} a ${br(alvo + 5, 0)}.`;
      const titulo =
        pco2 > alvo + 5
          ? 'Alcalose metabólica com acidose respiratória associada'
          : pco2 < alvo - 5
            ? 'Alcalose metabólica com alcalose respiratória associada'
            : 'Alcalose metabólica com compensação respiratória esperada';
      return [{ titulo, porque: `${medida} ${conta}`, considerar: CAUSAS.alMet }, ...anionGap(v)];
    }
    if (pco2 < 35) {
      const d = 40 - pco2;
      const faixas = `HCO₃ esperado: ${br(24 - 0.2 * d, 0)} a ${br(24 - 0.1 * d, 0)} se aguda, ${br(24 - 0.5 * d, 0)} a ${br(24 - 0.4 * d, 0)} se crônica.`;
      const titulo =
        hco3 > 24 - 0.1 * d + 2
          ? 'Alcalose respiratória com alcalose metabólica associada'
          : hco3 < 24 - 0.5 * d - 2
            ? 'Alcalose respiratória com acidose metabólica associada'
            : d < 10
              ? 'Alcalose respiratória'
              : hco3 >= 24 - 0.3 * d
                ? 'Alcalose respiratória, perfil agudo'
                : 'Alcalose respiratória, perfil crônico';
      return [{ titulo, porque: `${medida} ${faixas}`, considerar: CAUSAS.alResp }, ...anionGap(v)];
    }
    return [{ titulo: 'Alcalemia sem componente definido', porque: `${medida} PCO₂ e HCO₃ estão na faixa; repita ou acompanhe.` }, ...anionGap(v)];
  }

  // pH na faixa não exclui distúrbio: a compensação raramente normaliza o pH, então os dois lados podem estar alterados.
  if (pco2 > 45 && hco3 > 26) {
    return [{ titulo: 'Acidose respiratória crônica compensada ou distúrbio misto', porque: `${medida} Com pH normal, pode ser retenção crônica de CO₂ ou acidose respiratória junto com alcalose metabólica.`, considerar: 'história de DPOC ou outra retenção crônica, e gasometrias anteriores.' }, ...anionGap(v)];
  }
  if (pco2 < 35 && hco3 < 22) {
    return [{ titulo: 'Alcalose respiratória crônica ou distúrbio misto', porque: `${medida} Com pH normal, pode ser alcalose respiratória crônica ou acidose metabólica junto com alcalose respiratória.` }, ...anionGap(v)];
  }
  if (pco2 > 45 || pco2 < 35) return [{ titulo: pco2 > 45 ? 'PCO₂ alta com pH normal' : 'PCO₂ baixa com pH normal', porque: `${medida} Alteração isolada: acompanhe a tendência.` }, ...anionGap(v)];
  if (hco3 > 26 || hco3 < 22) return [{ titulo: hco3 > 26 ? 'HCO₃ alto com pH normal' : 'HCO₃ baixo com pH normal', porque: `${medida} Alteração isolada: acompanhe a tendência.` }, ...anionGap(v)];
  return anionGap(v);
}

function oxigenacao(v: Record<string, number | null>, coluna: ColunaExames): Hipotese[] {
  const h: Hipotese[] = [];
  const { po2, sao2, pco2, ph } = v;
  if ((po2 != null && po2 < 60) || (sao2 != null && sao2 < 88)) {
    h.push({ titulo: 'Critério de insuficiência respiratória hipoxêmica', porque: `${[po2 != null && `PO₂ ${br(po2)} mmHg`, sao2 != null && `SaO₂ ${br(sao2)}%`].filter(Boolean).join(', ')}. O critério é PO₂ abaixo de 60 ou SaO₂ abaixo de 88%, em sangue arterial.` });
  }
  if (pco2 != null && ph != null && pco2 > 45 && ph < 7.35) {
    h.push({ titulo: 'Critério de insuficiência respiratória hipercápnica aguda', porque: `PCO₂ ${br(pco2)} mmHg com pH ${br(ph)}. O critério é PCO₂ de 45 ou mais com pH abaixo de 7,35.` });
  }
  const pf = po2 == null ? null : lerNumero(calcularPF(coluna) ?? '');
  if (pf !== null && pf <= 300) {
    const faixa = pf <= 100 ? 'grave' : pf <= 200 ? 'moderada' : 'leve';
    h.push({
      titulo: `Troca gasosa reduzida: P/F ${br(pf, 0)}`,
      porque: `Na faixa ${faixa} da classificação de SDRA. SDRA só se houver também início em até 1 semana, opacidades bilaterais na imagem e causa não explicada só por coração ou excesso de líquido.`,
    });
  }
  return h;
}

export interface Alerta {
  id: string;
  rotulo: string;
  texto: string;
  /** Dia da coleta, só para exames. */
  data: string | null;
  avaliacao: Avaliacao;
}

export interface ResumoAlertas {
  alertas: Alerta[];
  criticos: number;
  hipoteses: Hipotese[];
  /** Dia da gasometria usada nas hipóteses. */
  dataGasometria: string | null;
  /** As faixas são de adulto: abaixo de 18 anos nada é avaliado. */
  menorDeIdade: boolean;
  gestante: boolean;
  /** As faixas usadas, já ajustadas ao paciente e à unidade. */
  referencias: Referencias;
}

export const menorDeIdade = (valores: Record<string, string>): boolean => {
  const idade = lerNumero(valores.idade);
  return idade !== null && idade < 18;
};
export const emVmInvasiva = (valores: Record<string, string>): boolean => (valores.suporte ?? '').startsWith('VM +');

const DA_VENTILACAO = ['fr', 'pplato', 'dp', 'pcuff', 'po1'];

/** Tudo o que está fora da faixa: ventilação do plantão e o último valor de cada exame até o dia da ficha. */
export function resumirAlertas(dados: Pick<DadosPlantao, 'valores' | 'exames'>, dia: string, faixas: FaixaUnidade[] = []): ResumoAlertas {
  const perfil = perfilDe(dados.valores);
  const referencias = referenciasPara(perfil, faixas);
  const gestante = perfil.grupo === 'gestante';
  if (menorDeIdade(dados.valores)) return { alertas: [], criticos: 0, hipoteses: [], dataGasometria: null, menorDeIdade: true, gestante, referencias };
  const vm = emVmInvasiva(dados.valores);
  const { dp } = mecanica(dados.valores);
  const colunas = dados.exames.filter((e) => e.data <= dia).sort((a, b) => b.data.localeCompare(a.data));
  const alertas = [...referencias.values()].flatMap((ref): Alerta[] => {
    let texto: string | undefined;
    let data: string | null = null;
    if (DA_VENTILACAO.includes(ref.id)) texto = ref.id === 'dp' ? (dp === null ? undefined : br(dp, 1)) : dados.valores[ref.id];
    else {
      const ler = (e: ColunaExames) => (ref.id === 'pf' ? (calcularPF(e) ?? undefined) : e.valores[ref.id]?.trim());
      const coluna = colunas.find(ler);
      if (coluna) [texto, data] = [ler(coluna), coluna.data];
    }
    const avaliacao = avaliarValor(ref.id, texto, vm, ref);
    if (!avaliacao || avaliacao.situacao === 'normal') return [];
    return [{ id: ref.id, rotulo: ref.rotulo, texto: texto!.trim(), data, avaliacao }];
  });
  alertas.sort((a, b) => Number(b.avaliacao.critico) - Number(a.avaliacao.critico));
  const gaso = colunas.find((e) => ['ph', 'pco2', 'po2', 'hco3'].some((id) => e.valores[id]?.trim()));
  return {
    alertas,
    criticos: alertas.filter((a) => a.avaliacao.critico).length,
    hipoteses: gaso ? sugerirDisturbios(gaso, gestante) : [],
    dataGasometria: gaso?.data ?? null,
    menorDeIdade: false,
    gestante,
    referencias,
  };
}
