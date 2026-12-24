import { diaDeInternacao } from '../escalas/evolucao';
import { resumirAlertas, type FaixaUnidade } from '../formularios/alertas';
import { checklistDeHoje, pavDaUltima } from '../formularios/pav';
import { textoEscala } from '../paginas/plantao/EscalasDoPlantao';
import type { PacienteNoPlantao } from './tipos-dados';
import { diaLocal } from './validacao';

export interface ItemLetreiro {
  pacienteId: string;
  leito: string;
  /** Dias de internação, suporte e escalas. */
  dados: string[];
  criticos: string[];
  avisos: string[];
}

const curta = (dia: string) => `${dia.slice(8)}/${dia.slice(5, 7)}`;

/**
 * O que passa no letreiro, um item por leito. A barra aparece em todas as telas, até com o tablet virado para o corredor:
 * por isso não leva iniciais, diagnóstico nem texto livre. O prontuário só entra quando não há leito para dizer quem é.
 */
export function itensDoLetreiro(lista: PacienteNoPlantao[], faixas: FaixaUnidade[], hoje: string): ItemLetreiro[] {
  return lista.map((p) => {
    const f = p.ficha;
    const internado = diaDeInternacao(p.entrada, new Date(`${hoje}T12:00`));
    const dados = internado === null ? [] : [`D${internado}`];
    if (f?.dados.valores.suporte) dados.push(f.dados.valores.suporte);
    for (const id of ['rass', 'ims']) {
      const e = p.escalas[id];
      if (!e) continue;
      // Resultado velho não passa por atual.
      const dia = diaLocal(new Date(e.em));
      dados.push(`${id.toUpperCase()} ${textoEscala(id, e)}${dia === hoje ? '' : ` (${curta(dia)})`}`);
    }
    const criticos = f
      ? resumirAlertas(f.dados, f.dia, faixas)
          .alertas.filter((a) => a.avaliacao.critico)
          .map((a) => `${a.rotulo} ${a.texto} ${a.avaliacao.situacao}`)
      : [];
    const avisos: string[] = [];
    if (!f) avisos.push('Sem ficha');
    else if (f.dia !== hoje) avisos.push(`Falta a ficha de hoje (última: ${curta(f.dia)})`);
    if (pavDaUltima(f) && !checklistDeHoje(p.escalas, hoje)) avisos.push('Falta o checklist de PAV');
    return { pacienteId: p.pacienteId, leito: p.leito ?? `Sem leito, ${p.prontuario}`, dados, criticos, avisos };
  });
}
