import { FONTES, GRUPOS, PALAVRA, SEM_FAIXA, textoFaixa, type Alerta, type Referencia, type ResumoAlertas } from '../formularios/alertas';
import { formatarData } from '../escalas/evolucao';
import { Aviso } from './ui';

const curta = (iso: string) => formatarData(new Date(`${iso}T12:00`).getTime());

function Linha({ alerta: a, dia, referencia: ref }: { alerta: Alerta; dia: string; referencia: Referencia }) {
  const { situacao, critico } = a.avaliacao;
  return (
    <li className={critico ? 'alerta alerta-critico' : 'alerta'}>
      <strong>
        {a.rotulo} {a.texto} {ref.unidade}
      </strong>
      <span className="alerta-situacao">{situacao === 'conferir' ? PALAVRA.conferir : <>{critico && 'Crítico, '}{PALAVRA[situacao as 'baixo' | 'alto']}<span className="so-largo"> da faixa</span></>}</span>
      <small>
        Ref. {textoFaixa(ref)}
        {ref.daUnidade && ', da unidade'}
        {a.data && a.data !== dia && ` · coleta de ${curta(a.data)}`}
      </small>
    </li>
  );
}

/** Resumo do que está fora da faixa e do que a gasometria sugere. Atualiza enquanto a ficha é preenchida. */
export function PainelAlertas({ resumo, dia }: { resumo: ResumoAlertas; dia: string }) {
  const { alertas, hipoteses, dataGasometria } = resumo;
  return (
    <section className="secao painel-alertas" aria-labelledby="secao-alertas">
      <h2 id="secao-alertas" tabIndex={-1}>
        Alertas
      </h2>
      {resumo.menorDeIdade ? (
        <p>As faixas do app são de adulto. Abaixo de 18 anos, os alertas ficam desligados.</p>
      ) : (
        <>
          {resumo.gestante && (
            <Aviso>
              Gestante: pH, PCO₂ e HCO₃ usam a faixa da gestação, em que PCO₂ e HCO₃ são mais baixos. O app não sugere distúrbio ácido-base, porque as regras usadas partem de valores
              de não gestante.
            </Aviso>
          )}
          {hipoteses.length > 0 && (
            <>
              <h3>Distúrbios sugeridos pela gasometria de {curta(dataGasometria!)}</h3>
              <ul className="lista-hipoteses">
                {hipoteses.map((h) => (
                  <li key={h.titulo}>
                    <strong>{h.titulo}</strong>
                    <span>{h.porque}</span>
                    {h.considerar && <span>Considerar: {h.considerar}</span>}
                  </li>
                ))}
              </ul>
            </>
          )}
          {hipoteses.length > 0 && alertas.length > 0 && <h3>Valores fora da faixa</h3>}
          {alertas.length === 0 ? <p>Nenhum valor preenchido fora da faixa.</p> : <ul className="lista-alertas">{alertas.map((a) => <Linha key={a.id} alerta={a} dia={dia} referencia={resumo.referencias.get(a.id)!} />)}</ul>}
          <p className="dica">Sugestão automática, para gasometria arterial de adulto. Não é diagnóstico: confirme com o laudo, o quadro clínico e a equipe médica.</p>
        </>
      )}
      <details>
        <summary>Valores de referência e fontes</summary>
        <div className="rolagem-tabela">
          <table className="tabela-referencias">
            <thead>
              <tr>
                <th scope="col">Variável</th>
                <th scope="col">Faixa</th>
                <th scope="col">Crítico</th>
                <th scope="col">Fonte</th>
              </tr>
            </thead>
            <tbody>
              {[...resumo.referencias.values()].map((x) => (
                <tr key={x.id}>
                  <th scope="row">
                    {x.rotulo} {x.unidade && <small>{x.unidade}</small>}
                  </th>
                  <td>
                    {textoFaixa(x)}
                    {x.nota && <small>{x.nota}</small>}
                  </td>
                  <td>
                    {x.critico && (x.critico.ate !== undefined || x.critico.desde !== undefined)
                      ? [x.critico.ate !== undefined && `até ${x.critico.ate.toLocaleString('pt-BR')}`, x.critico.desde !== undefined && `de ${x.critico.desde.toLocaleString('pt-BR')} para cima`].filter(Boolean).join('; ')
                      : '—'}
                  </td>
                  <td>
                    {x.daUnidade ? (
                      <>
                        Definida pela coordenação: {x.daUnidade.fonte}
                        <small>
                          {GRUPOS[x.daUnidade.grupo]}
                          {x.daUnidade.idadeDe !== null && `, ${x.daUnidade.idadeDe} anos ou mais`} · {x.daUnidade.definidaPor}, {new Date(x.daUnidade.definidaEm).toLocaleDateString('pt-BR')}
                        </small>
                      </>
                    ) : (
                      x.fontes.map((f) => (
                        <a key={f} href={FONTES[f].url} target="_blank" rel="noreferrer">
                          {FONTES[f].nome}
                        </a>
                      ))
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p>Sem faixa no app:</p>
        <ul>
          {SEM_FAIXA.map((s) => (
            <li key={s.rotulo}>
              <strong>{s.rotulo}:</strong> {s.motivo}
            </li>
          ))}
        </ul>
        <p>
          Regras dos distúrbios:{' '}
          {(['msd', 'compensacao', 'ucsf', 'irpa', 'sdra'] as const).map((f, i) => (
            <span key={f}>
              {i > 0 && '; '}
              <a href={FONTES[f].url} target="_blank" rel="noreferrer">
                {FONTES[f].nome}
              </a>
            </span>
          ))}
          . O laboratório do hospital pode usar outras faixas: valem as do laudo.
        </p>
      </details>
    </section>
  );
}
