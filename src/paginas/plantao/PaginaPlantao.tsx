import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { SeloPav } from '../../componentes/AvisoPav';
import { Carregando } from '../../componentes/Carregando';
import { ErroCarregar } from '../../componentes/ErroCarregar';
import { diaDeInternacao, formatarDataHora } from '../../escalas/evolucao';
import { emVmInvasiva, type FaixaUnidade } from '../../formularios/alertas';
import { checklistDeHoje, pavDaUltima } from '../../formularios/pav';
import { TURNOS } from '../../formularios/plantao';
import { passaNaBusca, resumoDoCartao, type NumeroDoCartao } from '../../lib/cartao-plantao';
import { AVISO_FAIXAS, carregarFaixas } from '../../lib/faixas';
import { useHoje } from '../../lib/hoje';
import { useCarregar } from '../../lib/sessao';
import type { PacienteNoPlantao } from '../../lib/tipos-dados';
import { diaLocal } from '../../lib/validacao';
import { Aviso, Botao, Filtro, Selo, Vazio } from '../../componentes/ui';
import { useItensNovos } from '../../lib/movimento';

const curta = (dia: string) => `${dia.slice(8)}/${dia.slice(5, 7)}`;
/** "24 horas · 11:00 · Nome". A data só entra quando a ficha foi salva em outro dia: a do plantão já está na placa. */
function rodapeDaFicha(f: NonNullable<PacienteNoPlantao['ficha']>): string {
  const salva = new Date(f.criadoEm);
  const quando = diaLocal(salva) === f.dia ? salva.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }) : formatarDataHora(salva.getTime());
  return `${TURNOS[f.turno]} · ${quando} · ${f.autor ?? 'profissional'}`;
}
const LEITURA = { alto: ['↑', 'acima da faixa'], baixo: ['↓', 'abaixo da faixa'], conferir: ['?', 'conferir a digitação'] } as const;

/** Um valor da ficha. Vermelho só para crítico, amarelo para fora da faixa; a seta diz o mesmo sem depender da cor. */
function Numero({ n }: { n: NumeroDoCartao }) {
  const fora = n.situacao && n.situacao !== 'normal' ? LEITURA[n.situacao] : null;
  return (
    <span className={n.critico ? 'numero critico' : fora ? 'numero fora' : 'numero'}>
      <span className="numero-rotulo">
        <b>{n.rotulo}</b> {n.unidade && <small>{n.unidade}</small>}
      </span>
      <span className="numero-valor">
        {n.texto ?? <span className="numero-vazio">—<span className="visualmente-oculto"> sem registro</span></span>}
        {fora && <span aria-hidden="true"> {fora[0]}</span>}
        {fora && <span className="visualmente-oculto"> {fora[1]}{n.critico && ', crítico'}</span>}
        {n.texto && n.dia && <small className="numero-dia"> {curta(n.dia)}</small>}
      </span>
    </span>
  );
}

type FiltroPlantao = 'todos' | 'falta' | 'critico' | 'pav';

export function ConteudoPlantao({ lista, faixas = [], hoje = new Date(), inicial = 'todos' }: { lista: PacienteNoPlantao[]; faixas?: FaixaUnidade[]; hoje?: Date; inicial?: FiltroPlantao }) {
  const cartoes = useItensNovos<HTMLUListElement>();
  const dia = diaLocal(hoje);
  const [filtro, setFiltro] = useState<FiltroPlantao>(inicial);
  const [busca, setBusca] = useState('');
  const leitos = lista.map((p) => ({
    p,
    pav: pavDaUltima(p.ficha),
    feita: p.ficha?.dia === dia,
    ...resumoDoCartao(p, faixas, dia),
  }));
  const filtros: { id: FiltroPlantao; nome: string; passa: (l: (typeof leitos)[number]) => boolean }[] = [
    { id: 'todos', nome: 'Todos', passa: () => true },
    { id: 'falta', nome: 'Falta a de hoje', passa: (l) => !l.feita },
    { id: 'critico', nome: 'Com valor crítico', passa: (l) => l.criticos > 0 },
  ];
  // Só aparece quando há paciente em VM.
  if (leitos.some((l) => l.pav) || filtro === 'pav') filtros.push({ id: 'pav', nome: 'Falta PAV', passa: (l) => l.pav !== null && !checklistDeHoje(l.p.escalas, dia) });
  const feitas = leitos.filter((l) => l.feita).length;
  const emVm = leitos.filter((l) => l.p.ficha && emVmInvasiva(l.p.ficha.dados.valores)).length;
  const doFiltro = leitos.filter(filtros.find((f) => f.id === filtro)!.passa);
  const visiveis = doFiltro.filter((l) => passaNaBusca(l.p, busca));
  if (lista.length === 0) return <Vazio>Nenhum paciente internado.</Vazio>;
  return (
    <>
      <ul className="contagem-plantao" aria-label="Resumo do plantão">
        <li>
          <strong>{lista.length}</strong> {lista.length === 1 ? 'internado' : 'internados'}
        </li>
        <li>
          <strong>{emVm}</strong> em ventilação invasiva
        </li>
        <li>
          <strong>
            {feitas} de {lista.length}
          </strong>{' '}
          com ficha de hoje
        </li>
      </ul>
      <label className="busca">
        <span className="visualmente-oculto">Buscar leito</span>
        <svg viewBox="0 0 20 20" width="18" height="18" aria-hidden="true" focusable="false">
          <circle cx="8.5" cy="8.5" r="5.5" fill="none" stroke="currentColor" strokeWidth="2" />
          <path d="M13 13l4.5 4.5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
        </svg>
        <input type="search" placeholder="Buscar por leito, prontuário ou iniciais" value={busca} onChange={(e) => setBusca(e.target.value)} />
      </label>
      <div className="chips chips-quebra" role="group" aria-label="Filtrar leitos">
        {filtros.map((f) => (
          <Filtro key={f.id} ligado={filtro === f.id} onLigar={() => setFiltro(f.id)} contagem={leitos.filter(f.passa).length}>
            {f.nome}
          </Filtro>
        ))}
      </div>
      {doFiltro.length > 0 && visiveis.length === 0 && <Vazio role="status">Nenhum leito com essa busca neste filtro.</Vazio>}
      {doFiltro.length === 0 && <Vazio>{filtro === 'falta' ? 'Todos os leitos têm ficha de hoje.' : filtro === 'pav' ? 'Todos os pacientes em ventilação mecânica têm o checklist de hoje.' : 'Nenhum valor crítico nas últimas fichas.'}</Vazio>}
      <ul ref={cartoes} className="grade-pacientes grade-plantao">
        {visiveis.map(({ p, feita, criticos, numeros, outrosCriticos, pav }) => {
          const f = p.ficha;
          const internado = diaDeInternacao(p.entrada, hoje);
          // Sem ficha, só o que existe (RASS e IMS): oito traços não dizem nada.
          const mostrados = f ? numeros : numeros.filter((n) => n.texto);
          return (
            <li key={p.internacaoId}>
              <Link to={`/plantao/${p.pacienteId}`} className={criticos > 0 ? 'cartao-paciente com-critico' : 'cartao-paciente'}>
                <span className="cartao-topo">
                  <span className="prontuario">{p.leito ?? 'Sem leito'}</span>
                  {feita ? <span className="cartao-situacao">Ficha de hoje</span> : <Selo tom="atencao">{f ? `Ficha de ${curta(f.dia)}` : 'Sem ficha'}</Selo>}
                </span>
                <span className="cartao-quem">
                  <span className="cartao-meta-linha">
                    <span>{p.prontuario}</span>
                    {p.iniciais && <span>{p.iniciais}</span>}
                    {internado !== null && <span>D{internado}</span>}
                  </span>
                  {f && <strong className="cartao-suporte">{f.dados.valores.suporte || 'Suporte não registrado'}</strong>}
                </span>
                {mostrados.length > 0 && (
                  <span className="numeros">
                    {mostrados.map((n) => (
                      <Numero key={n.id} n={n} />
                    ))}
                  </span>
                )}
                {outrosCriticos.length > 0 && <Selo tom="critico" className="selo-solto">Também crítico: {outrosCriticos.join(' · ')}</Selo>}
                {pav && <SeloPav situacao={pav} escalas={p.escalas} hoje={dia} />}
                {f?.dados.valores.pendencias && <span className="pendencia-plantao"><strong>Pendente:</strong> {f.dados.valores.pendencias}</span>}
                <span className="cartao-meta">{f ? rodapeDaFicha(f) : 'Nenhuma ficha ainda. Abra para fazer a primeira.'}</span>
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
        <Botao para="/plantao/imprimir" aria-label="Imprimir todas as fichas">
          Imprimir
        </Botao>
      </header>
      <ErroCarregar erro={plantao.erro} onTentar={plantao.atualizar} />
      {plantao.dados?.unidade.falhou && <Aviso>{AVISO_FAIXAS}</Aviso>}
      {plantao.dados ? <ConteudoPlantao inicial={parametros.get('filtro') === 'pav' ? 'pav' : 'todos'} lista={plantao.dados.lista} faixas={plantao.dados.unidade.faixas} hoje={new Date(`${hoje}T12:00`)} /> : !plantao.erro && <Carregando className="esqueleto esqueleto-cartoes" linhas={6} />}
    </main>
  );
}
