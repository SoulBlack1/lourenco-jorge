import { formatarData } from '../escalas/evolucao';
import { nomeCurto, type Desfecho } from '../lib/desfechos';
import { Selo } from './ui';

const TOM = { alta_enfermaria: 'bom', alta_hospitalar: 'bom', transferencia: 'leito', obito: 'neutro' } as const;

/** Tipo e data de como terminou a internação. */
export function SeloDesfecho({ alta, desfecho, comAno = true }: { alta: string; desfecho?: Desfecho | null; comAno?: boolean }) {
  return (
    <Selo tom={desfecho ? TOM[desfecho] : 'atencao'}>
      {nomeCurto(desfecho)} em {formatarData(new Date(`${alta}T12:00`).getTime(), comAno)}
    </Selo>
  );
}
