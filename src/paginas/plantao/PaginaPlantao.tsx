import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ErroCarregar } from '../../componentes/ErroCarregar';
import { diaDeInternacao, formatarDataHora } from '../../escalas/evolucao';
import { resumirAlertas, type FaixaUnidade } from '../../formularios/alertas';
import { TURNOS } from '../../formularios/plantao';
import { AVISO_FAIXAS, carregarFaixas } from '../../lib/faixas';
import { useHoje } from '../../lib/hoje';
import { useCarregar } from '../../lib/sessao';
import type { PacienteNoPlantao } from '../../lib/tipos-dados';
import { diaLocal } from '../../lib/validacao';
import { textoEscala } from './EscalasDoPlantao';

type FiltroPlantao = 'todos' | 'falta' | 'critico';

export function ConteudoPlantao({ lista, faixas = [], hoje = new Date() }: { lista: PacienteNoPlantao[]; faixas?: FaixaUnidade[]; hoje?: Date }) {
  const dia = diaLocal(hoje);
  const [filtro, setFiltro] = useState<FiltroPlantao>('todos');
  const leitos = lista.map((p) => ({
    p,
    feita: p.ficha?.dia === dia,
    criticos: p.ficha ? resumirAlertas(p.ficha.dados, p.ficha.dia, faixas).criticos : 0,
  }));
  const filtros: { id: FiltroPlantao; nome: string; passa: (l: (typeof leitos)[number]) => boolean }[] = [
    { id: 'todos', nome: 'Todos', passa: () => true },
    { id: 'falta', nome: 'Falta a de hoje', passa: (l) => !l.feita },
    { id: 'critico', nome: 'Com valor crítico', passa: (l) => l.criticos > 0 },
  ];
  const feitas = leitos.filter((l) => l.feita).length;
  const visiveis = leitos.filter(filtros.find((f) => f.id === filtro)!.passa);
  if (lista.length === 0) return <p className="vazio">Nenhum paciente internado.</p>;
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
          <button key={f.id} type="button" className="chip" aria-pressed={filtro === f.id} onClick={() => setFiltro(f.id)}>
            {f.nome} <span className="chip-contagem">{leitos.filter(f.passa).length}</span>
          </button>
        ))}
      </div>
      {visiveis.length === 0 && <p className="vazio">{filtro === 'falta' ? 'Todos os leitos têm ficha de hoje.' : 'Nenhum valor crítico nas últimas fichas.'}</p>}
      <ul className="grade-pacientes">
        {visiveis.map(({ p, feita, criticos }) => {
          const f = p.ficha;
          const internado = diaDeInternacao(p.entrada, hoje);
          const resumo = [f?.dados.valores.suporte, ...['rass', 'ims'].filter((id) => p.escalas[id]).map((id) => `${id.toUpperCase()} ${textoEscala(id, p.escalas[id])}`)].filter(Boolean);
          return (
            <li key={p.internacaoId}>
              <Link to={`/plantao/${p.pacienteId}`} className={criticos > 0 ? 'cartao-paciente com-critico' : 'cartao-paciente'}>
                <span className="cartao-topo">
                  <span className="prontuario">{p.leito ?? 'Sem leito'}</span>
                  <span className={feita ? 'cartao-situacao' : 'selo selo-pendente'}>{feita ? 'Ficha de hoje' : 'Falta a de hoje'}</span>
                </span>
                <span className="cartao-meta-linha">
                  <span>{p.prontuario}</span>
                  {p.iniciais && <span>{p.iniciais}</span>}
                  {internado !== null && <span>D{internado}</span>}
                </span>
                {resumo.length > 0 && <span>{resumo.join(' · ')}</span>}
                {criticos > 0 && <span className="selo selo-critico">{criticos === 1 ? '1 valor crítico' : `${criticos} valores críticos`} na última ficha</span>}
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
        <Link to="/plantao/imprimir" className="botao">
          Imprimir todas
        </Link>
      </header>
      <ErroCarregar erro={plantao.erro} onTentar={plantao.atualizar} />
      {plantao.dados?.unidade.falhou && <p className="aviso">{AVISO_FAIXAS}</p>}
      {plantao.dados ? <ConteudoPlantao lista={plantao.dados.lista} faixas={plantao.dados.unidade.faixas} hoje={new Date(`${hoje}T12:00`)} /> : !plantao.erro && <p className="dica" role="status">Carregando…</p>}
    </main>
  );
}
