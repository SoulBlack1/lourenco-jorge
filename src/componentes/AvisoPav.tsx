import { formatarNumero } from '../escalas/apresentacao';
import { formatarData, formatarDataHora } from '../escalas/evolucao';
import { checklistDeHoje, type SituacaoPav } from '../formularios/pav';
import { diasDesde, type EscalaNoPlantao } from '../formularios/plantao';
import { Aviso, Botao, Selo } from './ui';

interface Props {
  situacao: SituacaoPav;
  escalas: Record<string, EscalaNoPlantao>;
  hoje: string;
  /** Na ficha, abre a janela por cima; nas outras telas, leva ao checklist. */
  onAbrir?: () => void;
  para?: string;
}

/** Fica preso no alto enquanto o paciente está em VM. Não tem botão de fechar: só a extubação tira. */
export function AvisoPav({ situacao, escalas, hoje, onAbrir, para }: Props) {
  const feito = checklistDeHoje(escalas, hoje);
  const dias = diasDesde(situacao.desde, hoje);
  return (
    <Aviso tipo={feito ? 'info' : 'warning'} className="aviso-pav" aria-labelledby="titulo-pav">
      <div className="aviso-pav-texto">
        <h2 id="titulo-pav">Prevenção de PAV: {feito ? 'checklist de hoje feito' : 'falta o checklist de hoje'}</h2>
        <p>
          Em ventilação mecânica por {situacao.via} desde {formatarData(new Date(`${situacao.desde}T12:00`).getTime())}
          {dias !== null && dias > 0 && ` (há ${dias === 1 ? '1 dia' : `${dias} dias`})`}.{' '}
          {feito && `${formatarNumero(feito.valor)} de 17 cuidados realizados, às ${formatarDataHora(Date.parse(feito.em)).split(', ').at(-1)}.`}
        </p>
        <p className="dica">
          {situacao.faltaEot
            ? 'A ficha diz que o paciente saiu da VM. Para o checklist sair, preencha a Data da EOT na ficha.'
            : situacao.via === 'TOT'
              ? 'Obrigatório todos os dias até a extubação. Sai quando a ficha tiver a Data da EOT e a ventilação nova.'
              : 'Obrigatório todos os dias até sair do ventilador. Sai quando a ficha registrar a ventilação fora da VM.'}
        </p>
      </div>
      <Botao tom={feito ? 'normal' : 'primario'} para={para} onClick={onAbrir}>
        {feito ? 'Fazer outro' : 'Preencher o checklist'}
      </Botao>
    </Aviso>
  );
}

/** Marca no cartão do leito. */
export function SeloPav({ situacao, escalas, hoje }: Pick<Props, 'situacao' | 'escalas' | 'hoje'>) {
  const feito = checklistDeHoje(escalas, hoje);
  return (
    <Selo tom={feito ? 'bom' : 'atencao'} className="selo-solto">
      {feito ? 'PAV: checklist feito' : situacao.faltaEot ? 'PAV: falta a Data da EOT' : 'PAV: falta o checklist'}
    </Selo>
  );
}
