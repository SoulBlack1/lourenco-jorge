import { escalasEmUso } from './registro';
import type { DefinicaoEscala } from './tipos';

/**
 * Agrupamento das escalas no catálogo da tela inicial.
 * É só organização de navegação: não muda definição, pontuação nem registro no banco.
 */
export interface CategoriaEscala {
  id: string;
  nome: string;
  descricao: string;
  /** Ids das escalas (os mesmos de `registro.ts`), na ordem em que aparecem no catálogo. */
  escalas: string[];
}

export const categorias: CategoriaEscala[] = [
  {
    id: 'ventilacao-mecanica',
    nome: 'Ventilação mecânica',
    descricao: 'Cuidados diários do paciente em ventilação mecânica',
    escalas: ['bundle-pav'],
  },
  {
    id: 'sedacao-delirium',
    nome: 'Sedação e delirium',
    descricao: 'Nível de sedação e agitação, rastreio de delirium na UTI',
    escalas: ['rass', 'ramsay', 'cam-icu'],
  },
  {
    id: 'neurologico',
    nome: 'Consciência e neurológico',
    descricao: 'Nível de consciência e déficit neurológico',
    escalas: ['glasgow', 'nihss'],
  },
  {
    id: 'mobilidade-forca',
    nome: 'Mobilidade e força',
    descricao: 'Mobilidade no leito e fora dele, força muscular periférica',
    escalas: ['perme', 'ims', 'fss-icu', 'cpax', 'mrc-ss', 'preensao-palmar'],
  },
  {
    id: 'dor',
    nome: 'Dor',
    descricao: 'Intensidade da dor, com e sem comunicação verbal',
    escalas: ['dor-numerica', 'bps'],
  },
  {
    id: 'funcionalidade-equilibrio',
    nome: 'Funcionalidade e equilíbrio',
    descricao: 'Atividades de vida diária, equilíbrio e marcha',
    escalas: ['barthel', 'katz', 'berg', 'tinetti'],
  },
  {
    id: 'cognicao-humor',
    nome: 'Cognição e humor',
    descricao: 'Rastreio cognitivo e de depressão',
    escalas: ['meem', 'moca', 'cornell'],
  },
  {
    id: 'risco-gravidade',
    nome: 'Risco e gravidade',
    descricao: 'Gravidade da doença, risco de lesão por pressão e de amputação',
    escalas: ['apache-ii', 'curb-65', 'braden', 'wifi'],
  },
  {
    id: 'cuidados-enfermagem',
    nome: 'Dependência de cuidados',
    descricao: 'Classificação de pacientes pela necessidade de cuidados de enfermagem',
    escalas: ['fugulin', 'perroca'],
  },
];

export interface GrupoCatalogo {
  categoria: CategoriaEscala;
  escalas: DefinicaoEscala[];
}

/** Escalas registradas agrupadas por categoria, na ordem do catálogo. */
export function catalogo(lista: DefinicaoEscala[] = escalasEmUso()): GrupoCatalogo[] {
  const porId = new Map(lista.map((e) => [e.id, e]));
  return categorias
    .map((categoria) => ({
      categoria,
      escalas: categoria.escalas.map((id) => porId.get(id)).filter((e): e is DefinicaoEscala => !!e),
    }))
    .filter((g) => g.escalas.length > 0);
}

export function categoriaDaEscala(id: string): CategoriaEscala | undefined {
  return categorias.find((c) => c.escalas.includes(id));
}
