import type { ReactNode } from 'react';
import { formatarNumero } from '../../escalas/apresentacao';
import { formatarData, formatarDataHora } from '../../escalas/evolucao';
import {
  calcularMecanica,
  calcularPF,
  camposPlantao,
  diasDesde,
  EXAMES,
  GASOMETRIA,
  lerVarias,
  secoesPlantao,
  TURNOS,
  type CampoPlantao,
  type EscalaNoPlantao,
  type FichaPlantao,
} from '../../formularios/plantao';
import { avaliarValor, emVmInvasiva, menorDeIdade, resumirAlertas, type FaixaUnidade } from '../../formularios/alertas';
import { buscarEscala } from '../../escalas/registro';
import { textoEscala } from './EscalasDoPlantao';

export interface Identificacao {
  prontuario: string;
  iniciais: string | null;
  leito: string | null;
}

const dataBR = (iso: string) => formatarData(new Date(`${iso}T12:00`).getTime(), true);
const DISPOSITIVOS = ['dataTot', 'dataReiot', 'dataTqt'];
const porId = new Map(camposPlantao.map((c) => [c.id, c]));

function valorImpresso(c: CampoPlantao, v: string, dia: string): string {
  if (c.tipo === 'data') {
    const n = DISPOSITIVOS.includes(c.id) ? diasDesde(v, dia) : null;
    return `${dataBR(v)}${n === null ? '' : ` (há ${n === 1 ? '1 dia' : `${n} dias`})`}`;
  }
  return c.tipo === 'numero' && c.unidade ? `${v} ${c.unidade}` : v;
}

/** A ficha no formato do papel: A4 deitado, cinco colunas. O nome é uma linha em branco, para preencher à mão. */
export function FichaImpressa({ ficha, paciente, escalas, faixas = [] }: { ficha: FichaPlantao; paciente: Identificacao; escalas: Record<string, EscalaNoPlantao>; faixas?: FaixaUnidade[] }) {
  const v = ficha.dados.valores;
  const resumo = resumirAlertas(ficha.dados, ficha.dia, faixas);
  /** Seta ao lado do número: ↑ acima, ↓ abaixo da referência; "!" quando crítico. */
  const seta = (id: string, texto: string | null | undefined): string => {
    const a = menorDeIdade(v) ? null : avaliarValor(id, texto ?? undefined, emVmInvasiva(v), resumo.referencias.get(id));
    if (!a || a.situacao === 'normal' || a.situacao === 'conferir') return '';
    return ` ${a.situacao === 'alto' ? '↑' : '↓'}${a.critico ? '!' : ''}`;
  };
  const linha = (id: string, sempre = false): ReactNode => {
    const c = porId.get(id)!;
    const valor = v[id]?.trim();
    if (!valor && !sempre) return null;
    const longo = c.tipo === 'texto' && (c.linhas ?? 1) > 1;
    return (
      <div key={id} className={longo ? 'imp-campo imp-longo' : 'imp-campo'}>
        <b>{c.rotulo}:</b> <span>{valor ? valorImpresso(c, valor, ficha.dia) + seta(id, valor) : ''}</span>
      </div>
    );
  };
  const suporte = secoesPlantao.find((s) => s.id === 'suporte')!.campos;
  const mobilidade = porId.get('mobilidade')!;
  const marcadas = lerVarias(v.mobilidade);
  const escala = (id: string, rotulo: string) => (
    <div className="imp-campo">
      <b>{rotulo}:</b> {textoEscala(id, escalas[id])}
      {escalas[id] && <small> ({formatarDataHora(Date.parse(escalas[id].em))})</small>}
    </div>
  );
  const tabela = (linhas: typeof EXAMES, comPF: boolean) => (
    <table className="imp-exames">
      <thead>
        <tr>
          <th scope="col">Data</th>
          {ficha.dados.exames.map((e) => (
            <th key={e.data} scope="col">
              {formatarData(new Date(`${e.data}T12:00`).getTime())}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {linhas.map((l) => (
          <tr key={l.id}>
            <th scope="row">{l.rotulo}</th>
            {ficha.dados.exames.map((e) => (
              <td key={e.data}>
                {e.valores[l.id]}
                {seta(l.id, e.valores[l.id])}
              </td>
            ))}
          </tr>
        ))}
        {comPF && (
          <tr>
            <th scope="row">P/F</th>
            {ficha.dados.exames.map((e) => (
              <td key={e.data}>
                {calcularPF(e)}
                {seta('pf', calcularPF(e))}
              </td>
            ))}
          </tr>
        )}
      </tbody>
    </table>
  );

  return (
    <article className="ficha-impressa" aria-label={`Ficha de plantão do prontuário ${paciente.prontuario}`}>
      <h2>
        Passagem de plantão · {dataBR(ficha.dia)} · {TURNOS[ficha.turno]}
      </h2>
      <div className="imp-colunas">
        <section>
          <h3>Paciente</h3>
          <div className="imp-campo">
            <b>Leito:</b> {paciente.leito}
          </div>
          <div className="imp-campo imp-nome">
            <b>Nome:</b> <span className="imp-linha" />
          </div>
          <div className="imp-campo">
            <b>Prontuário:</b> {paciente.prontuario}
            {paciente.iniciais && ` · ${paciente.iniciais}`}
          </div>
          {secoesPlantao[0]!.campos.map((c) => linha(c.id, true))}
        </section>
        <section>
          <h3>Suporte ventilatório e via aérea</h3>
          {suporte.map((c) => linha(c.id))}
          {calcularMecanica(v).map((k) => (
            <div key={k.rotulo} className="imp-campo">
              <b>{k.rotulo}:</b> {k.valor}
              {k.rotulo === 'DP' && seta('dp', k.valor.replace(' cmH₂O', ''))}
            </div>
          ))}
          {resumo.hipoteses.length > 0 && (
            <div className="imp-campo">
              <b>Sugestão do app, a confirmar ({formatarData(new Date(`${resumo.dataGasometria}T12:00`).getTime())}):</b> {resumo.hipoteses.map((h) => h.titulo).join('; ')}
            </div>
          )}
        </section>
        <section>
          <h3>Proposta pela rotina</h3>
          {linha('dripping', true)}
          {escala('glasgow', 'GCS-P')}
          {escala('rass', 'RASS')}
          {linha('rotina', true)}
          {linha('imagens', true)}
          {linha('obs')}
        </section>
        <section>
          <h3>Exames</h3>
          {tabela(EXAMES, false)}
          {tabela(GASOMETRIA, true)}
        </section>
        <section>
          <h3>Últimas 24 horas</h3>
          <div className="imp-campo">
            <b>Fisioterapeuta:</b> {ficha.autor}
          </div>
          {escala('dor-numerica', 'Dor (0 a 10)')}
          {escalas.bps && escala('bps', 'Dor, BPS (3 a 12)')}
          {linha('dorLocal')}
          {escala('mrc-ss', 'MRC')}
          <div className="imp-campo">
            <b>IMS máximo na internação:</b> {escalas.ims && formatarNumero(escalas.ims.maximo)}
          </div>
          {escala('ims', 'IMS do dia')}
          {Object.keys(escalas)
            .filter((id) => !['rass', 'glasgow', 'dor-numerica', 'bps', 'mrc-ss', 'ims'].includes(id) && buscarEscala(id))
            .map((id) => (
              <div key={id}>{escala(id, buscarEscala(id)!.sigla ?? buscarEscala(id)!.nome)}</div>
            ))}
          {linha('escalasNa')}
          <div className="imp-campo">
            {mobilidade.tipo === 'varias' && mobilidade.opcoes.map((o) => (
              <span key={o} className="imp-opcao">
                ({marcadas.includes(o) ? 'X' : ' '}) {o}{' '}
              </span>
            ))}
          </div>
          {['despertar', 'secrecao', 'secrecaoAspecto', 'hd', 'evolucao', 'pendencias'].map((id) => linha(id, id !== 'secrecaoAspecto'))}
        </section>
      </div>
      <p className="imp-rodape">
        Salva por {ficha.autor ?? 'profissional'} em {formatarDataHora(Date.parse(ficha.criadoEm))}. {resumo.alertas.length > 0 && '↑ acima e ↓ abaixo da referência; ! crítico. '}Contém dados de saúde: não deixe exposta e descarte com segurança.
      </p>
    </article>
  );
}
