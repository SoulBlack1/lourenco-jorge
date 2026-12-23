import { Link } from 'react-router-dom';
import { ErroCarregar } from '../componentes/ErroCarregar';
import { GraficoEvolucao } from '../componentes/GraficoEvolucao';
import { formatarNumero } from '../escalas/apresentacao';
import { amplitudeDaEscala, formatarData } from '../escalas/evolucao';
import { buscarEscala } from '../escalas/registro';
import { useCarregar } from '../lib/sessao';
import type { PainelUnidade } from '../lib/tipos-dados';
import { Vazio } from '../componentes/ui';

export const ESCALAS_DO_PAINEL = ['ims', 'perme'];

function meioDia(dia: string): number {
  return new Date(`${dia}T12:00`).getTime();
}

function Numero({ rotulo, valor, detalhe, para }: { rotulo: string; valor: number | string; detalhe?: string; para?: string }) {
  return (
    <li className="numero-unidade">
      <span className="rotulo-secao">{rotulo}</span>
      <strong>{valor}</strong>
      {detalhe && <span className="dica">{detalhe}</span>}
      {para && <Link to={para}>Ver pacientes</Link>}
    </li>
  );
}

export function ConteudoUnidade({ painel }: { painel: PainelUnidade }) {
  return (
    <>
      <ul className="numeros-unidade">
        <Numero rotulo="Internados" valor={painel.internados} para="/pacientes" />
        <Numero rotulo="Avaliados hoje" valor={painel.avaliadosHoje} detalhe={`de ${painel.internados} internados`} />
        <Numero rotulo="Com reavaliação atrasada" valor={painel.comAtraso} para={painel.comAtraso > 0 ? '/pacientes?filtro=reavaliar' : undefined} />
        <Numero rotulo="Altas no período" valor={painel.altas} detalhe={`desde ${formatarData(meioDia(painel.inicio), true)}`} />
      </ul>
      {ESCALAS_DO_PAINEL.map((id) => {
        const escala = buscarEscala(id)!;
        const amp = amplitudeDaEscala(escala);
        const semanas = painel.semanas.filter((s) => s.escala === id);
        const alta = painel.naAlta.find((a) => a.escala === id);
        const nome = escala.sigla ?? escala.nome;
        return (
          <section key={id} className="secao" aria-labelledby={`unidade-${id}`}>
            <h2 id={`unidade-${id}`}>{nome}: média da unidade por semana</h2>
            <p className="dica">
              Conta a última avaliação de cada internação na semana. A média muda também quando mudam os pacientes, então não mede sozinha
              o efeito do atendimento.
            </p>
            {semanas.length === 0 ? (
              <Vazio>Nenhuma avaliação de {nome} no período.</Vazio>
            ) : (
              <>
                <GraficoEvolucao
                  titulo={`${nome}: média semanal da unidade, ${semanas.length} semanas`}
                  dominioY={[amp.minimo, amp.maximo]}
                  idTabela={`tabela-${id}`}
                  altura={240}
                  series={[
                    {
                      id,
                      nome,
                      cor: 1,
                      pontos: semanas.map((s) => ({
                        x: meioDia(s.semana),
                        y: s.media,
                        rotulo: formatarNumero(s.media),
                        detalhe: `semana de ${formatarData(meioDia(s.semana))}, ${s.n === 1 ? '1 internação' : `${s.n} internações`}`,
                      })),
                    },
                  ]}
                />
                <details className="detalhe-tabela">
                  <summary>Tabela de valores</summary>
                  <div className="tabela-rolagem">
                    <table id={`tabela-${id}`} className="tabela">
                      <thead>
                        <tr>
                          <th scope="col">Semana de</th>
                          <th scope="col">Média</th>
                          <th scope="col">Internações</th>
                        </tr>
                      </thead>
                      <tbody>
                        {semanas.map((s) => (
                          <tr key={s.semana}>
                            <th scope="row">{formatarData(meioDia(s.semana), true)}</th>
                            <td className="numero">{formatarNumero(s.media)}</td>
                            <td className="numero">{s.n}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </details>
              </>
            )}
            <h3>Mobilidade na alta</h3>
            {!alta || alta.n === 0 || alta.medianaPrimeira === null || alta.medianaUltima === null ? (
              <p className="dica">Nenhuma alta do período tem {nome} registrado.</p>
            ) : (
              <p>
                Mediana de <strong>{formatarNumero(alta.medianaPrimeira)}</strong> na primeira avaliação para{' '}
                <strong>{formatarNumero(alta.medianaUltima)}</strong> na última, em {alta.n} de {painel.altas} altas com {nome} registrado.
              </p>
            )}
          </section>
        );
      })}
    </>
  );
}

export function PaginaUnidade() {
  const painel = useCarregar((b) => b.painelUnidade(ESCALAS_DO_PAINEL), []);
  return (
    <main id="conteudo" className="catalogo">
      <header className="catalogo-cabecalho">
        <h1>Unidade</h1>
        <p>Últimas 12 semanas, sem identificar pacientes. Avaliações anuladas não contam.</p>
      </header>
      <ErroCarregar erro={painel.erro} onTentar={painel.atualizar} />
      {painel.dados ? <ConteudoUnidade painel={painel.dados} /> : !painel.erro && <p className="dica" role="status">Carregando…</p>}
    </main>
  );
}
