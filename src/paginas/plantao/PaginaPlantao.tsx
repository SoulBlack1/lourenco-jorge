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

export function ConteudoPlantao({ lista, faixas = [], hoje = new Date() }: { lista: PacienteNoPlantao[]; faixas?: FaixaUnidade[]; hoje?: Date }) {
  const dia = diaLocal(hoje);
  const feitas = lista.filter((p) => p.ficha?.dia === dia).length;
  if (lista.length === 0) return <p className="vazio">Nenhum paciente internado.</p>;
  return (
    <>
      <p role="status">
        <strong>
          {feitas} de {lista.length}
        </strong>{' '}
        com ficha de hoje.
      </p>
      <ul className="grade-pacientes">
        {lista.map((p) => {
          const f = p.ficha;
          const criticos = f ? resumirAlertas(f.dados, f.dia, faixas).criticos : 0;
          const internado = diaDeInternacao(p.entrada, hoje);
          const resumo = [f?.dados.valores.suporte, ...['rass', 'ims'].filter((id) => p.escalas[id]).map((id) => `${id.toUpperCase()} ${textoEscala(id, p.escalas[id])}`)].filter(Boolean);
          return (
            <li key={p.internacaoId}>
              <Link to={`/plantao/${p.pacienteId}`} className="cartao-paciente">
                <span className="cartao-topo">
                  <span className="prontuario">{p.leito ?? 'Sem leito'}</span>
                  <span className={f?.dia === dia ? 'selo selo-alta' : 'selo selo-pendente'}>{f?.dia === dia ? 'Ficha de hoje' : 'Falta a de hoje'}</span>
                </span>
                <span className="cartao-meta-linha">
                  <span>{p.prontuario}</span>
                  {p.iniciais && <span>{p.iniciais}</span>}
                  {internado !== null && <span>D{internado}</span>}
                </span>
                {resumo.length > 0 && <span>{resumo.join(' · ')}</span>}
                {criticos > 0 && <span className="selo selo-critico">{criticos === 1 ? '1 valor crítico' : `${criticos} valores críticos`} na última ficha</span>}
                {f?.dados.valores.pendencias && <span className="pendencia-plantao">Pendente: {f.dados.valores.pendencias}</span>}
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
