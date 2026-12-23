import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { SeloPav } from '../../componentes/AvisoPav';
import { ErroCarregar } from '../../componentes/ErroCarregar';
import { diaDeInternacao, formatarDataHora } from '../../escalas/evolucao';
import { resumirAlertas, type FaixaUnidade } from '../../formularios/alertas';
import { checklistDeHoje, pavDaUltima } from '../../formularios/pav';
import { TURNOS } from '../../formularios/plantao';
import { AVISO_FAIXAS, carregarFaixas } from '../../lib/faixas';
import { useHoje } from '../../lib/hoje';
import { useCarregar } from '../../lib/sessao';
import type { PacienteNoPlantao } from '../../lib/tipos-dados';
import { diaLocal } from '../../lib/validacao';
import { textoEscala } from './EscalasDoPlantao';
import { Aviso, Botao, Filtro, Selo, Vazio } from '../../componentes/ui';

type FiltroPlantao = 'todos' | 'falta' | 'critico' | 'pav';

export function ConteudoPlantao({ lista, faixas = [], hoje = new Date(), inicial = 'todos' }: { lista: PacienteNoPlantao[]; faixas?: FaixaUnidade[]; hoje?: Date; inicial?: FiltroPlantao }) {
  const dia = diaLocal(hoje);
  const [filtro, setFiltro] = useState<FiltroPlantao>(inicial);
  const leitos = lista.map((p) => ({
    p,
    pav: pavDaUltima(p.ficha),
    feita: p.ficha?.dia === dia,
    criticos: p.ficha ? resumirAlertas(p.ficha.dados, p.ficha.dia, faixas).criticos : 0,
  }));
  const filtros: { id: FiltroPlantao; nome: string; passa: (l: (typeof leitos)[number]) => boolean }[] = [
    { id: 'todos', nome: 'Todos', passa: () => true },
    { id: 'falta', nome: 'Falta a de hoje', passa: (l) => !l.feita },
    { id: 'critico', nome: 'Com valor crítico', passa: (l) => l.criticos > 0 },
  ];
  // Só aparece quando há paciente em VM.
  if (leitos.some((l) => l.pav) || filtro === 'pav') filtros.push({ id: 'pav', nome: 'Falta PAV', passa: (l) => l.pav !== null && !checklistDeHoje(l.p.escalas, dia) });
  const feitas = leitos.filter((l) => l.feita).length;
  const visiveis = leitos.filter(filtros.find((f) => f.id === filtro)!.passa);
  if (lista.length === 0) return <Vazio>Nenhum paciente internado.</Vazio>;
  return (
    <>
      <p role="status">
        <strong>
          {feitas} de {lista.length}
        </strong>{' '}
        com ficha de hoje.
      </p>
      <div className="chips chips-quebra" role="group" aria-label="Filtrar leitos">
        {filtros.map((f) => (
          <Filtro key={f.id} ligado={filtro === f.id} onLigar={() => setFiltro(f.id)} contagem={leitos.filter(f.passa).length}>
            {f.nome}
          </Filtro>
        ))}
      </div>
      {visiveis.length === 0 && <Vazio>{filtro === 'falta' ? 'Todos os leitos têm ficha de hoje.' : filtro === 'pav' ? 'Todos os pacientes em ventilação mecânica têm o checklist de hoje.' : 'Nenhum valor crítico nas últimas fichas.'}</Vazio>}
      <ul className="grade-pacientes">
        {visiveis.map(({ p, feita, criticos, pav }) => {
          const f = p.ficha;
          const internado = diaDeInternacao(p.entrada, hoje);
          const resumo = [f?.dados.valores.suporte, ...['rass', 'ims'].filter((id) => p.escalas[id]).map((id) => `${id.toUpperCase()} ${textoEscala(id, p.escalas[id])}`)].filter(Boolean);
          return (
            <li key={p.internacaoId}>
              <Link to={`/plantao/${p.pacienteId}`} className={criticos > 0 ? 'cartao-paciente com-critico' : 'cartao-paciente'}>
                <span className="cartao-topo">
                  <span className="prontuario">{p.leito ?? 'Sem leito'}</span>
                  {feita ? <span className="cartao-situacao">Ficha de hoje</span> : <Selo tom="atencao">Falta a de hoje</Selo>}
                </span>
                <span className="cartao-meta-linha">
                  <span>{p.prontuario}</span>
                  {p.iniciais && <span>{p.iniciais}</span>}
                  {internado !== null && <span>D{internado}</span>}
                </span>
                {resumo.length > 0 && <span>{resumo.join(' · ')}</span>}
                {criticos > 0 && <Selo tom="critico">{criticos === 1 ? '1 crítico' : `${criticos} críticos`} na última ficha</Selo>}
                {pav && <SeloPav situacao={pav} escalas={p.escalas} hoje={dia} />}
                {f?.dados.valores.pendencias && <span className="pendencia-plantao"><strong>Pendente:</strong> {f.dados.valores.pendencias}</span>}
                <span className="cartao-meta">{f ? `${TURNOS[f.turno]} · ${f.autor ?? 'profissional'}, ${formatarDataHora(Date.parse(f.criadoEm))}` : 'Nenhuma ficha ainda'}</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </>
  );
}

export function PaginaPlantao() {
  const [parametros] = useSearchParams();
  const hoje = useHoje();
  const plantao = useCarregar(async (b) => {
    const [lista, unidade] = await Promise.all([b.listarPlantao(), carregarFaixas(b)]);
    return { lista, unidade };
  }, [hoje]);
  return (
    <main id="conteudo" className="catalogo">
      <header className="catalogo-cabecalho cabecalho-com-acao">
        <div>
          <h1>Passagem de plantão</h1>
          <p>Todos os internados, por leito.</p>
        </div>
        <Botao para="/plantao/imprimir">
          Imprimir todas
        </Botao>
      </header>
      <ErroCarregar erro={plantao.erro} onTentar={plantao.atualizar} />
      {plantao.dados?.unidade.falhou && <Aviso>{AVISO_FAIXAS}</Aviso>}
      {plantao.dados ? <ConteudoPlantao inicial={parametros.get('filtro') === 'pav' ? 'pav' : 'todos'} lista={plantao.dados.lista} faixas={plantao.dados.unidade.faixas} hoje={new Date(`${hoje}T12:00`)} /> : !plantao.erro && <p className="dica" role="status">Carregando…</p>}
    </main>
  );
}
