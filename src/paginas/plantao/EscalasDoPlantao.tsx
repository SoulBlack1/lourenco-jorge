import { Link } from 'react-router-dom';
import { formatarDataHora, rotuloDoValor } from '../../escalas/evolucao';
import { buscarEscala } from '../../escalas/registro';
import { formatarNumero } from '../../escalas/apresentacao';
import type { EscalaNoPlantao } from '../../formularios/plantao';

/** As escalas que a ficha em papel pede. Os valores vêm das avaliações, sem digitar de novo. */
export const ESCALAS_DA_FICHA = ['rass', 'glasgow', 'dor-numerica', 'bps', 'mrc-ss', 'ims', 'perme'];

export function textoEscala(id: string, e: EscalaNoPlantao | undefined): string {
  const escala = buscarEscala(id);
  if (!escala || !e) return '';
  return rotuloDoValor(escala, e.valor, e.faixa);
}

export function EscalasDoPlantao({ escalas, pacienteId }: { escalas: Record<string, EscalaNoPlantao>; pacienteId: string }) {
  return (
    <ul className="escalas-plantao">
      {ESCALAS_DA_FICHA.map((id) => {
        const escala = buscarEscala(id)!;
        const e = escalas[id];
        return (
          <li key={id}>
            <span className="rotulo-secao">{id === 'ims' ? 'IMS do dia' : (escala.sigla ?? escala.nome)}</span>
            {e ? (
              <>
                <strong>{textoEscala(id, e)}</strong>
                <span className="dica">{formatarDataHora(Date.parse(e.em))}</span>
                {id === 'ims' && <span className="dica">Máximo na internação: {formatarNumero(e.maximo)}</span>}
              </>
            ) : (
              <span className="dica">Sem registro</span>
            )}
            <Link to={`/pacientes/${pacienteId}/avaliar/${id}`}>Lançar</Link>
          </li>
        );
      })}
    </ul>
  );
}
