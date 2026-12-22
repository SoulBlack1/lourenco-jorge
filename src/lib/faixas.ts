import type { FaixaUnidade } from '../formularios/alertas';
import type { Backend } from './tipos-dados';

export interface FaixasCarregadas {
  faixas: FaixaUnidade[];
  /** A leitura falhou: a tela segue com as faixas do app e avisa. */
  falhou: boolean;
}

/** As faixas nunca impedem de abrir a ficha. */
export async function carregarFaixas(b: Backend): Promise<FaixasCarregadas> {
  try {
    return { faixas: await b.listarFaixas(), falhou: false };
  } catch {
    return { faixas: [], falhou: true };
  }
}

export const AVISO_FAIXAS = 'Não deu para ler as faixas definidas pela coordenação. Os alertas estão usando as do app.';
