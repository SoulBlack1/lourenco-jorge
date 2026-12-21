import { item, op } from './ajudantes';
import type { DefinicaoEscala } from './tipos';

/*
 * CURB-65 para gravidade de pneumonia adquirida na comunidade.
 *
 * Um ponto para cada critério: Confusão, Ureia > 7 mmol/L, frequência Respiratória
 * ≥ 30/min, pressão arterial (Blood pressure) sistólica < 90 mmHg ou diastólica
 * ≤ 60 mmHg, idade ≥ 65 anos. Critérios e mortalidade em 30 dias por escore conferidos
 * no resumo de Lim et al. (2003) no PubMed.
 * A ficha do site Calculadoras de Enfermagem usa ureia > 50 mg/dL; o original é
 * > 7 mmol/L (cerca de 42 mg/dL de ureia, ou BUN > 19 mg/dL).
 */
const PRESENTE = (rotulo0: string, rotulo1: string) => [op(0, rotulo0), op(1, rotulo1)];

export const curb65: DefinicaoEscala = {
  id: 'curb-65',
  versao: '1.0.0',
  nome: 'CURB-65',
  nomeOriginal: 'CURB-65',
  sigla: 'CURB-65',
  descricao: 'Gravidade da pneumonia adquirida na comunidade, de 0 a 5 pontos.',
  direitos: 'Regra clínica publicada (Lim et al., 2003), sem licença específica.',
  dominios: [
    {
      id: 'criterios',
      nome: 'Critérios',
      itens: [
        item('confusao', 'C', 'Confusão mental', PRESENTE('Ausente', 'Presente'), true, {
          instrucao: 'Confusão de início recente.',
        }),
        item('ureia', 'U', 'Ureia sérica', PRESENTE('≤ 7 mmol/L', '> 7 mmol/L'), true, {
          instrucao: '7 mmol/L de ureia equivalem a cerca de 42 mg/dL de ureia, ou BUN de 19,6 mg/dL.',
        }),
        item('fr', 'R', 'Frequência respiratória', PRESENTE('< 30 ipm', '≥ 30 ipm'), true),
        item('pa', 'B', 'Pressão arterial', PRESENTE('Sistólica ≥ 90 e diastólica > 60 mmHg', 'Sistólica < 90 ou diastólica ≤ 60 mmHg'), true),
        item('idade', '65', 'Idade', PRESENTE('< 65 anos', '≥ 65 anos'), true),
      ],
    },
  ],
  interpretacao: {
    resumo: 'Um ponto por critério presente. Quanto maior o escore, maior a mortalidade em 30 dias.',
    faixas: [
      { minimo: 0, maximo: 1, texto: 'Baixo risco: candidato a tratamento domiciliar (Lim et al., 2003).' },
      { minimo: 2, maximo: 2, texto: 'Risco intermediário: considerar tratamento hospitalar (Lim et al., 2003).' },
      { minimo: 3, maximo: 5, texto: 'Pneumonia grave: tratamento hospitalar; com 4 ou 5, avaliar UTI (Lim et al., 2003).' },
    ],
    notas: [
      'Mortalidade em 30 dias no grupo de derivação: escore 0, 0,7%; 1, 3,2%; 2, 3%; 3, 17%; 4, 41,5%; 5, 57% (Lim et al., 2003).',
      'Os três grupos de conduta vêm do texto integral de Lim et al. (2003), que não foi relido nesta conferência.',
    ],
  },
  referencias: [
    {
      papel: 'original',
      autores: 'Lim WS, van der Eerden MM, Laing R, Boersma WG, Karalus N, Town GI, Lewis SA, Macfarlane JT',
      ano: 2003,
      titulo:
        'Defining community acquired pneumonia severity on presentation to hospital: an international derivation and validation study',
      periodico: 'Thorax',
      volume: '58(5)',
      paginas: '377-382',
      pmid: '12728155',
      doi: '10.1136/thorax.58.5.377',
    },
  ],
};
