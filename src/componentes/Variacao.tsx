import { formatarVariacao } from '../escalas/evolucao';
import { lerVariacao } from '../escalas/sentido';
import type { DefinicaoEscala } from '../escalas/tipos';

/**
 * Variação com sinal e, quando a escala tem sentido definido, "Melhora" ou "Piora" em texto e cor.
 * `comparavel` falso: os itens respondidos mudaram entre as duas avaliações, então o app não diz melhora nem piora.
 */
export function Variacao({ escala, valor, comparavel = true, comDetalhe = false }: { escala: DefinicaoEscala; valor: number; comparavel?: boolean; comDetalhe?: boolean }) {
  const leitura = comparavel ? lerVariacao(escala, valor) : null;
  return (
    <span className={leitura ? `variacao ${leitura.tom}` : 'variacao'}>
      {formatarVariacao(valor)}
      {leitura && ` ${leitura.rotulo}`}
      {!comparavel && ' (itens respondidos diferentes)'}
      {comDetalhe && leitura?.detalhe && <small> · {leitura.detalhe}</small>}
    </span>
  );
}
