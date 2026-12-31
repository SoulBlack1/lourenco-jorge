import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Carregando } from '../componentes/Carregando';
import { ErroCarregar } from '../componentes/ErroCarregar';
import { GraficoEvolucao } from '../componentes/GraficoEvolucao';
import { formatarNumero } from '../escalas/apresentacao';
import { amplitudeDaEscala, formatarData } from '../escalas/evolucao';
import { buscarEscala } from '../escalas/registro';
import { useCarregar, useSessao } from '../lib/sessao';
import { useHoje } from '../lib/hoje';
import type { PainelUnidade } from '../lib/tipos-dados';
import { cargaDaUnidade, segundaDe, type CargaDaUnidade } from '../lib/unidade';
import { diaLocal } from '../lib/validacao';
import { Vazio } from '../componentes/ui';

export const ESCALAS_DO_PAINEL = ['ims', 'perme'];

const SEMANA_MS = 7 * 24 * 60 * 60 * 1000;

function meioDia(dia: string): number {
  return new Date(`${dia}T12:00`).getTime();
}

function Numero({ rotulo, valor, detalhe, para, acao = 'Ver pacientes' }: { rotulo: string; valor: number | string; detalhe?: string; para?: string; acao?: string }) {
  return (
    <li className="numero-unidade">
      <span className="rotulo-secao">{rotulo}</span>
      <strong>{valor}</strong>
      {detalhe && <span className="dica">{detalhe}</span>}
      {para && <Link to={para}>{acao}</Link>}
    </li>
  );
}

function Contagem({ titulo, itens }: { titulo: string; itens: { nome: string; n: number }[] }) {
  const maior = Math.max(1, ...itens.map((i) => i.n));
  return (
    <div>
      <h3>{titulo}</h3>
      <ul className="contagens-unidade">
        {itens.map((i) => (
          <li key={i.nome}>
            <span>{i.nome}</span>
            <strong>{i.n}</strong>
            <span className="contagem-barra" aria-hidden="true" style={{ width: `${(i.n / maior) * 100}%` }} />
          </li>
        ))}
      </ul>
    </div>
  );
}

interface PropsUnidade {
  painel: PainelUnidade;
  /** Internados sem nenhuma avaliação válida; `null` se não deu para contar. */
  nunca?: number | null;
  /** Falso quando nenhuma escala tem prazo; `null` se não deu para saber. */
  temPrazo?: boolean | null;
  carga?: CargaDaUnidade | null;
  coordenacao?: boolean;
  hoje?: string;
}

export function ConteudoUnidade({ painel, nunca = null, temPrazo = null, carga = null, coordenacao = false, hoje = diaLocal(new Date()) }: PropsUnidade) {
  const faltam = painel.internados - painel.avaliadosHoje;
  const semanaAtual = segundaDe(hoje);
  return (
    <>
      <ul className="numeros-unidade">
        <Numero rotulo="Internados" valor={painel.internados} para="/pacientes" />
        <Numero rotulo="Avaliados hoje" valor={painel.avaliadosHoje} detalhe={`de ${painel.internados} internados`} para={faltam > 0 ? '/pacientes?filtro=semhoje' : undefined} acao={faltam === 1 ? 'Ver quem falta (1)' : `Ver quem falta (${faltam})`} />
        {nunca !== null && <Numero rotulo="Nunca avaliados" valor={nunca} detalhe="sem avaliação em nenhuma internação" para={nunca > 0 ? '/pacientes?filtro=nunca' : undefined} />}
        {temPrazo === false ? (
          <Numero rotulo="Com reavaliação atrasada" valor="—" detalhe="Nenhuma escala tem prazo definido." para={coordenacao ? '/coordenacao?aba=reavaliacao' : undefined} acao="Definir prazos" />
        ) : (
          <Numero rotulo="Com reavaliação atrasada" valor={painel.comAtraso} para={painel.comAtraso > 0 ? '/pacientes?filtro=reavaliar' : undefined} />
        )}
        <Numero rotulo="Desfechos no período" valor={painel.altas} detalhe={`desde ${formatarData(meioDia(painel.inicio), true)}`} para="/pacientes?filtro=alta" acao="Ver por tipo e por mês" />
      </ul>
      {carga && (
        <section className="secao" aria-labelledby="unidade-agora">
          <h2 id="unidade-agora">Hoje na unidade</h2>
          <p className="dica">
            Pelas fichas de plantão de hoje: {carga.comFicha} de {painel.internados} internados.{' '}
            {carga.comFicha < painel.internados && <Link to="/plantao">Ver o plantão</Link>}
          </p>
          {carga.pav.fixados > 0 && (
            <p>
              <strong>Prevenção de PAV:</strong> {carga.pav.feitos} de {carga.pav.fixados} {carga.pav.fixados === 1 ? 'paciente' : 'pacientes'} em ventilação mecânica com o checklist de hoje.{' '}
              {carga.pav.feitos < carga.pav.fixados && <Link to="/plantao?filtro=pav">Ver quem falta</Link>}
            </p>
          )}
          {carga.comFicha > 0 && (
            <div className="duas-contagens">
              <Contagem titulo="Ventilação" itens={carga.suporte} />
              <Contagem titulo="Maior mobilidade no plantão" itens={carga.mobilidade} />
            </div>
          )}
        </section>
      )}
      <section className="medias-unidade" aria-labelledby="titulo-medias">
        <h2 id="titulo-medias">Mobilidade: média da unidade por semana</h2>
        <p className="dica">
          Conta a última avaliação de cada internação na semana. A média muda também quando mudam os pacientes, então não mede sozinha o efeito do atendimento. Sob cada ponto, quantas
          internações entraram na média: com poucas, ela oscila mais. A linha para onde não houve avaliação, e o ponto vazado é a semana em curso.
        </p>
        <div className="medias-unidade-graficos">
      {ESCALAS_DO_PAINEL.map((id) => {
        const escala = buscarEscala(id)!;
        const amp = amplitudeDaEscala(escala);
        const semanas = painel.semanas.filter((s) => s.escala === id);
        const alta = painel.naAlta.find((a) => a.escala === id);
        const nome = escala.sigla ?? escala.nome;
        return (
          <section key={id} className="secao" aria-labelledby={`unidade-${id}`}>
            <h3 id={`unidade-${id}`} className="titulo-grafico">{nome}</h3>
            {semanas.length === 0 ? (
              <Vazio>Nenhuma avaliação de {nome} no período.</Vazio>
            ) : (
              <>
                <GraficoEvolucao
                  datasDosPontos
                  titulo={`${nome}: média semanal da unidade, ${semanas.length} semanas`}
                  dominioY={[amp.minimo, amp.maximo]}
                  idTabela={`tabela-${id}`}
                  altura={240}
                  series={[
                    {
                      id,
                      nome,
                      cor: 0,
                      vaoMaximo: SEMANA_MS * 1.5,
                      pontos: semanas.map((s) => ({
                        x: meioDia(s.semana),
                        y: s.media,
                        rotulo: formatarNumero(s.media),
                        nota: `n=${s.n}`,
                        emCurso: s.semana === semanaAtual,
                        detalhe: `${s.semana === semanaAtual ? 'em curso, ' : ''}semana de ${formatarData(meioDia(s.semana))}, ${s.n === 1 ? '1 internação' : `${s.n} internações`}`,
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
            <h4>No desfecho</h4>
            {!alta || alta.n === 0 || alta.medianaPrimeira === null || alta.medianaUltima === null ? (
              <p className="dica">Nenhum desfecho do período tem {nome} registrado.</p>
            ) : (
              <p>
                Mediana de <strong>{formatarNumero(alta.medianaPrimeira)}</strong> na primeira avaliação para{' '}
                <strong>{formatarNumero(alta.medianaUltima)}</strong> na última, em {alta.n} de {painel.altas} desfechos com {nome} registrado. Inclui altas, transferências e óbitos.
              </p>
            )}
          </section>
        );
      })}
        </div>
      </section>
    </>
  );
}

export function PaginaUnidade() {
  const hoje = useHoje();
  const { estado } = useSessao();
  const painel = useCarregar((b) => b.painelUnidade(ESCALAS_DO_PAINEL), [hoje]);
  // À parte: se um destes falhar, os números principais continuam na tela.
  const extras = useCarregar(async (b) => {
    const [nunca, prazos, plantao] = await Promise.allSettled([b.listarPacientes({ filtro: 'nunca', limite: 1 }), b.listarIntervalos(), b.listarPlantao()]);
    return {
      nunca: nunca.status === 'fulfilled' ? nunca.value.total : null,
      temPrazo: prazos.status === 'fulfilled' ? Object.keys(prazos.value).length > 0 : null,
      carga: plantao.status === 'fulfilled' ? cargaDaUnidade(plantao.value, hoje) : null,
    };
  }, [hoje]);
  // A tela costuma ficar aberta: ao voltar para ela, busca de novo.
  useEffect(() => {
    const aoVoltar = () => {
      if (document.visibilityState !== 'visible') return;
      painel.atualizar();
      extras.atualizar();
    };
    document.addEventListener('visibilitychange', aoVoltar);
    return () => document.removeEventListener('visibilitychange', aoVoltar);
  }, [painel.atualizar, extras.atualizar]);
  return (
    <main id="conteudo" className="catalogo">
      <header className="catalogo-cabecalho">
        <h1>Unidade</h1>
        <p>Últimas 12 semanas, sem identificar pacientes. Avaliações anuladas não contam.</p>
      </header>
      <ErroCarregar erro={painel.erro} onTentar={painel.atualizar} />
      {painel.dados ? <ConteudoUnidade painel={painel.dados} {...extras.dados} coordenacao={estado.tipo === 'ativo' && estado.profissional.papel === 'coordenador'} hoje={hoje} /> : !painel.erro && <Carregando className="esqueleto" linhas={4} />}
    </main>
  );
}
