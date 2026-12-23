import { formatarNumero } from '../../escalas/apresentacao';
import { formatarDataHora, rotuloDoValor } from '../../escalas/evolucao';
import { buscarEscala } from '../../escalas/registro';
import { diasDesde, type EscalaNoPlantao } from '../../formularios/plantao';
import { diaLocal } from '../../lib/validacao';

/** As escalas que a ficha em papel pede. Os valores vêm das avaliações, sem digitar de novo. */
export const ESCALAS_DA_FICHA = ['rass', 'glasgow', 'dor-numerica', 'bps', 'mrc-ss', 'ims', 'perme'];

export function textoEscala(id: string, e: EscalaNoPlantao | undefined): string {
  const escala = buscarEscala(id);
  if (!escala || !e) return '';
  return rotuloDoValor(escala, e.valor, e.faixa);
}

/** Quando a escala foi aplicada, em relação a hoje: resultado velho não passa por atual. */
export function quandoFoi(em: string, hoje: string): { texto: string; antiga: boolean } {
  const hora = formatarDataHora(Date.parse(em)).split(', ').at(-1);
  const dias = diasDesde(diaLocal(em), hoje);
  if (dias === 0) return { texto: `Hoje, ${hora}`, antiga: false };
  if (dias === 1) return { texto: `Ontem, ${hora}`, antiga: false };
  return { texto: dias === null ? formatarDataHora(Date.parse(em)) : `Há ${dias} dias`, antiga: true };
}

interface Props {
  /** Sempre na tela, mesmo sem resultado: as da ficha em papel e, em VM, o checklist de PAV. */
  fixas?: string[];
  escalas: Record<string, EscalaNoPlantao>;
  hoje: string;
  /** Abre a escala por cima da ficha; `escolher` abre a lista com todas. */
  onAbrir: (id: string) => void;
}

export function EscalasDoPlantao({ fixas = ESCALAS_DA_FICHA, escalas, hoje, onAbrir }: Props) {
  const outras = Object.keys(escalas).filter((id) => !fixas.includes(id) && buscarEscala(id));
  return (
    <ul className="escalas-plantao">
      {[...fixas, ...outras].map((id) => {
        const escala = buscarEscala(id)!;
        const e = escalas[id];
        const quando = e && quandoFoi(e.em, hoje);
        return (
          <li key={id}>
            <button type="button" className={e ? 'celula-escala' : 'celula-escala vazia'} onClick={() => onAbrir(id)}>
              <span className="rotulo-secao">{id === 'ims' ? 'IMS do dia' : (escala.sigla ?? escala.nome)}</span>
              {e ? <strong>{textoEscala(id, e)}</strong> : <span className="dica">Sem registro</span>}
              {id === 'ims' && e && <span className="dica">Máximo na internação: {formatarNumero(e.maximo)}</span>}
              {quando && <span className={quando.antiga ? 'dica escala-antiga' : 'dica'}>{quando.texto}</span>}
              <span className="acao-escala">{e ? 'Lançar outra' : 'Lançar'}</span>
            </button>
          </li>
        );
      })}
      <li>
        <button type="button" className="celula-escala adicionar" onClick={() => onAbrir('escolher')}>
          <span aria-hidden="true" className="mais">
            +
          </span>
          Adicionar outra escala
        </button>
      </li>
    </ul>
  );
}
