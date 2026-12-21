import { formatarVariacao } from '../escalas/evolucao';
import { lerVariacao } from '../escalas/sentido';
import type { DefinicaoEscala } from '../escalas/tipos';

/** Variação com sinal e, quando a escala tem sentido definido, "Melhora" ou "Piora" em texto e cor. */
export function Variacao({ escala, valor, comDetalhe = false }: { escala: DefinicaoEscala; valor: number; comDetalhe?: boolean }) {
  const leitura = lerVariacao(escala, valor);
  return (
    <span className={leitura ? `variacao ${leitura.tom}` : 'variacao'}>
      {formatarVariacao(valor)}
      {leitura && ` ${leitura.rotulo}`}
      {comDetalhe && leitura?.detalhe && <small> · {leitura.detalhe}</small>}
    </span>
  );
}
