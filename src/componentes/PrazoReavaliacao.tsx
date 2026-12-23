import { Link } from 'react-router-dom';
import { buscarEscala } from '../escalas/registro';
import type { Reavaliacao } from '../lib/tipos-dados';
import { Selo } from './ui';

export function textoPrazo(venceEm: string, agora: Date): string {
  const horas = (new Date(venceEm).getTime() - agora.getTime()) / 36e5;
  const n = Math.abs(horas);
  const quanto = n < 1 ? 'menos de 1 h' : n < 48 ? `${Math.floor(n)} h` : `${Math.floor(n / 24)} dias`;
  return horas < 0 ? `atrasada há ${quanto}` : `vence em ${quanto}`;
}

/** Prazos do paciente na internação aberta, do mais atrasado para o mais folgado. */
export function PrazosReavaliacao({ pacienteId, prazos, agora = new Date() }: { pacienteId: string; prazos: Reavaliacao[]; agora?: Date }) {
  if (prazos.length === 0) return null;
  return (
    <section className="secao" aria-labelledby="titulo-prazos">
      <h2 id="titulo-prazos">Reavaliações</h2>
      <ul className="lista-prazos">
        {prazos.map((p) => {
          const escala = buscarEscala(p.escalaId);
          const atrasada = new Date(p.venceEm) < agora;
          return (
            <li key={p.escalaId}>
              <Link to={`/pacientes/${pacienteId}/avaliar/${p.escalaId}`}>{escala?.sigla ?? escala?.nome ?? p.escalaId}</Link>
              <Selo tom={atrasada ? 'atraso' : 'neutro'}>{textoPrazo(p.venceEm, agora)}</Selo>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
