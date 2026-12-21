import { item, op } from './ajudantes';
import type { DefinicaoEscala } from './tipos';

/*
 * Escala Numérica de Dor (0 a 10).
 *
 * Escala numérica de 11 pontos; Downie et al. (1978) mostraram que ela funcionou melhor
 * que a descritiva de 4 pontos e que a analógica visual contínua (resumo conferido).
 * A ficha do site traz condutas de medicação por faixa; o app não as inclui.
 */
const ROTULOS: Record<number, string> = { 0: 'Sem dor', 10: 'Pior dor imaginável' };

export const dorNumerica: DefinicaoEscala = {
  id: 'dor-numerica',
  versao: '1.0.0',
  nome: 'Escala Numérica de Dor',
  nomeOriginal: 'Numerical Rating Scale (NRS-11)',
  descricao: 'Intensidade da dor relatada pelo paciente, de 0 (sem dor) a 10.',
  direitos: 'Escala numérica de uso livre.',
  avisos: ['O paciente escolhe o número. Use só com quem consegue relatar a dor.'],
  dominios: [
    {
      id: 'intensidade',
      nome: 'Intensidade',
      itens: [
        item(
          'intensidade',
          '1',
          'De 0 a 10, quanto dói agora?',
          Array.from({ length: 11 }, (_, n) => op(n, String(n), ROTULOS[n])),
          true,
        ),
      ],
    },
  ],
  interpretacao: {
    resumo: '0 é sem dor e 10 é a pior dor imaginável.',
    faixas: [],
    notas: [
      'Faixas leve, moderada e intensa (ex.: 1–3, 4–6, 7–10) variam entre protocolos e não vêm do estudo de Downie et al. (1978).',
      'O app não sugere medicação. A conduta analgésica segue o protocolo da unidade.',
    ],
  },
  referencias: [
    {
      papel: 'original',
      autores: 'Downie WW, Leatham PA, Rhind VM, Wright V, Branco JA, Anderson JA',
      ano: 1978,
      titulo: 'Studies with pain rating scales',
      periodico: 'Annals of the Rheumatic Diseases',
      volume: '37(4)',
      paginas: '378-381',
      pmid: '686873',
      doi: '10.1136/ard.37.4.378',
    },
  ],
};
