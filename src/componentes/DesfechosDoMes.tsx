import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { formatarNumero } from '../escalas/apresentacao';
import { diaDeInternacao, formatarData, textoDias } from '../escalas/evolucao';
import { DESFECHOS, nomeDoMes, resumirMes, SEM_TIPO, somarMeses, TIPOS_DESFECHO, validarMes, type Desfecho, type InternacaoDoMes } from '../lib/desfechos';
import { useHoje } from '../lib/hoje';
import { useCarregar } from '../lib/sessao';
import { Carregando } from './Carregando';
import { ErroCarregar } from './ErroCarregar';
import { SeloDesfecho } from './SeloDesfecho';
import { Botao, Filtro, Vazio } from './ui';
import { useItensNovos } from '../lib/movimento';

function Seta({ para }: { para: 'esquerda' | 'direita' }) {
  return (
    <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
      <path d={para === 'esquerda' ? 'M15 5l-7 7 7 7' : 'M9 5l7 7-7 7'} />
    </svg>
  );
}

const MESES_NA_LISTA = 24;
type Escolha = Desfecho | 'todos' | 'sem';

function Numero({ rotulo, valor, detalhe }: { rotulo: string; valor: string | number; detalhe?: string }) {
  return (
    <li className="numero-unidade">
      <span className="rotulo-secao">{rotulo}</span>
      <strong>{valor}</strong>
      {detalhe && <span className="dica">{detalhe}</span>}
    </li>
  );
}

export function ConteudoDesfechos({ lista, mes }: { lista: InternacaoDoMes[]; mes: string }) {
  const cartoes = useItensNovos<HTMLUListElement>();
  const [escolha, setEscolha] = useState<Escolha>('todos');
  const r = resumirMes(lista, mes);
  const visiveis = r.saidas.filter((i) => escolha === 'todos' || (escolha === 'sem' ? !i.desfecho : i.desfecho === escolha));
  const foraDaMedia = r.saidas.length - r.comPermanencia;
  return (
    <>
      <ul className="numeros-unidade">
        <Numero rotulo="Internações" valor={r.entradas} detalhe="entraram no mês" />
        <Numero rotulo="Altas" valor={r.porTipo.alta_enfermaria + r.porTipo.alta_hospitalar} detalhe={`${r.porTipo.alta_enfermaria} para a enfermaria, ${r.porTipo.alta_hospitalar} hospitalares`} />
        <Numero rotulo="Transferências" valor={r.porTipo.transferencia} detalhe="para outro hospital" />
        <Numero rotulo="Óbitos" valor={r.porTipo.obito} />
        {r.semTipo > 0 && <Numero rotulo="Sem tipo" valor={r.semTipo} detalhe="abra o paciente e informe" />}
        <Numero
          rotulo="Permanência média"
          valor={r.permanencia === null ? '—' : `${formatarNumero(r.permanencia)} ${r.permanencia === 1 ? 'dia' : 'dias'}`}
          detalhe={r.permanencia === null ? 'nenhuma saída no mês' : `de quem saiu no mês${foraDaMedia > 0 ? `; ${foraDaMedia} sem data de entrada` : ''}`}
        />
      </ul>
      <p className="dica nota-mes">A internação conta no mês da entrada, e o desfecho, no mês da saída. A permanência inclui o dia da entrada e o da saída.</p>
      {r.saidas.length === 0 ? (
        <Vazio role="status">Nenhum desfecho em {nomeDoMes(mes).toLowerCase()}.</Vazio>
      ) : (
        <>
          <div className="chips" role="group" aria-label="Filtrar por tipo de desfecho">
            <Filtro ligado={escolha === 'todos'} onLigar={() => setEscolha('todos')} contagem={r.saidas.length}>
              Todos do mês
            </Filtro>
            {TIPOS_DESFECHO.map((t) => (
              <Filtro key={t} ligado={escolha === t} onLigar={() => setEscolha(t)} contagem={r.porTipo[t]}>
                {DESFECHOS[t].plural}
              </Filtro>
            ))}
            {r.semTipo > 0 && (
              <Filtro ligado={escolha === 'sem'} onLigar={() => setEscolha('sem')} contagem={r.semTipo}>
                {SEM_TIPO}
              </Filtro>
            )}
          </div>
          {visiveis.length === 0 ? (
            <Vazio role="status">Nenhum desfecho deste tipo no mês.</Vazio>
          ) : (
            <ul ref={cartoes} className="grade-pacientes">
              {visiveis.map((i) => {
                const dias = diaDeInternacao(i.entrada, undefined, i.alta);
                return (
                  <li key={i.id}>
                    <Link to={`/pacientes/${i.pacienteId}`} className="cartao-paciente linha sem-leito">
                      <span className="cartao-topo">
                        <span className="prontuario">{i.prontuario}</span>
                      </span>
                      <span className="cartao-corpo">
                      <span className="cartao-quem">
                        <SeloDesfecho alta={i.alta!} desfecho={i.desfecho} comAno={false} />
                        {i.iniciais && <span className="cartao-meta-linha">{i.iniciais}</span>}
                      </span>
                      <span className="cartao-meta">
                        {i.entrada ? `Entrou em ${formatarData(new Date(`${i.entrada}T12:00`).getTime(), true)}` : 'Data de entrada não informada'}
                        {dias !== null && ` · ${textoDias(dias)}`}
                      </span>
                      </span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          )}
        </>
      )}
    </>
  );
}

function mesDoEndereco(texto: string | null, atual: string): string {
  try {
    const mes = validarMes(texto ?? '');
    return mes > atual ? atual : mes;
  } catch {
    return atual;
  }
}

export function DesfechosDoMes() {
  const atual = useHoje().slice(0, 7);
  const [parametros, setParametros] = useSearchParams();
  const mes = mesDoEndereco(parametros.get('mes'), atual);
  // Guarda o mês com os dados: ao trocar, os números do mês anterior não aparecem no título do novo.
  const dados = useCarregar(async (b) => ({ mes, lista: await b.listarInternacoesDoMes(mes) }), [mes]);
  const irPara = (m: string) => setParametros(m === atual ? { filtro: 'alta' } : { filtro: 'alta', mes: m }, { replace: true });
  const meses = Array.from({ length: MESES_NA_LISTA }, (_, n) => somarMeses(atual, -n));
  if (!meses.includes(mes)) meses.push(mes);
  return (
    <section className="desfechos-mes" aria-labelledby="titulo-mes">
      <div className="escolher-mes">
        <h2 id="titulo-mes">Desfechos de {nomeDoMes(mes).toLowerCase()}</h2>
        <div className="acoes-linha">
          <Botao aria-label="Mês anterior" onClick={() => irPara(somarMeses(mes, -1))}><Seta para="esquerda" /></Botao>
          <label>
            <span className="visualmente-oculto">Escolher o mês</span>
            <select value={mes} onChange={(e) => irPara(e.target.value)}>
              {meses.map((m) => (
                <option key={m} value={m}>
                  {nomeDoMes(m)}
                </option>
              ))}
            </select>
          </label>
          <Botao aria-label="Mês seguinte" onClick={() => irPara(somarMeses(mes, 1))} disabled={mes === atual}>
            <Seta para="direita" />
          </Botao>
        </div>
      </div>
      <ErroCarregar erro={dados.erro} onTentar={dados.atualizar} />
      {dados.dados?.mes === mes ? <ConteudoDesfechos key={mes} lista={dados.dados.lista} mes={mes} /> : !dados.erro && <Carregando className="esqueleto esqueleto-linhas" linhas={5} />}
    </section>
  );
}
