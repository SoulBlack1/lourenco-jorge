import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { DesfechosDoMes } from '../componentes/DesfechosDoMes';
import { SeloDesfecho } from '../componentes/SeloDesfecho';
import { Carregando } from '../componentes/Carregando';
import { ErroCarregar } from '../componentes/ErroCarregar';
import { diaDeInternacao, formatarData, textoDias } from '../escalas/evolucao';
import { mensagemDe } from '../lib/erros';
import { useBackendAtivo, useCarregar, useEspera } from '../lib/sessao';
import type { FiltroPacientes, ResumoPaciente } from '../lib/tipos-dados';
import { Botao, Filtro, Selo, Vazio } from '../componentes/ui';
import { useItensNovos } from '../lib/movimento';

const POR_PAGINA = 50;
const ROTULOS: Record<FiltroPacientes, string> = {
  internados: 'Internados',
  semhoje: 'Sem avaliação hoje',
  nunca: 'Nunca avaliados',
  reavaliar: 'Reavaliar',
  alta: 'Desfechos',
  todos: 'Todos',
};

interface PropsConteudo {
  itens: ResumoPaciente[];
  /** Pacientes que atendem ao filtro e à busca, em todas as páginas. */
  total: number;
  contagens: { internados: number; alta: number; reavaliar: number } | null;
  filtro: FiltroPacientes;
  onFiltro: (f: FiltroPacientes) => void;
  busca: string;
  onBusca: (texto: string) => void;
  onMais?: () => void;
  carregando?: boolean;
  hoje?: Date;
  /** Desfechos agrupados por mês. Com busca, a lista procura em todos os meses. */
  porMes?: ReactNode;
}

export function ConteudoListaPacientes({ itens, total, contagens, filtro, onFiltro, busca, onBusca, onMais, carregando = false, hoje = new Date(), porMes }: PropsConteudo) {
  const cartoes = useItensNovos<HTMLUListElement>();
  const contagem = (f: FiltroPacientes) => (!contagens ? '' : f === 'todos' ? contagens.internados + contagens.alta : f === 'semhoje' || f === 'nunca' ? '' : contagens[f]);
  return (
    <>
      <div className="catalogo-filtros">
        <label className="busca">
          <span className="visualmente-oculto">Buscar paciente</span>
          <svg viewBox="0 0 20 20" width="18" height="18" aria-hidden="true" focusable="false">
            <circle cx="8.5" cy="8.5" r="5.5" fill="none" stroke="currentColor" strokeWidth="2" />
            <path d="M13 13l4.5 4.5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
          </svg>
          <input type="search" placeholder="Buscar por prontuário, leito ou iniciais" value={busca} onChange={(e) => onBusca(e.target.value)} />
        </label>
        <div className="chips chips-quebra" role="group" aria-label="Filtrar pacientes">
          {(Object.keys(ROTULOS) as FiltroPacientes[]).map((f) => (
            <Filtro key={f} ligado={filtro === f} onLigar={() => onFiltro(f)} contagem={contagem(f)}>
              {ROTULOS[f]}
            </Filtro>
          ))}
        </div>
      </div>

      {filtro === 'alta' && porMes && !busca.trim() ? (
        porMes
      ) : itens.length === 0 ? (
        carregando ? <Carregando texto="Carregando pacientes…" className="esqueleto esqueleto-linhas" linhas={8} /> : <Vazio role="status">
          {filtro === 'reavaliar' && !busca
              ? 'Nenhuma reavaliação atrasada. Os prazos são definidos pela coordenação.'
              : filtro === 'semhoje' && !busca
              ? 'Todos os internados já têm avaliação hoje.'
              : contagens && contagens.internados + contagens.alta === 0
              ? 'Nenhum paciente cadastrado ainda.'
              : 'Nenhum paciente encontrado com esse filtro.'}
        </Vazio>
      ) : (
        <ul ref={cartoes} className="grade-pacientes">
          {itens.map(({ paciente: p, ultima, escalas, avaliacoes: n, atrasadas }) => {
            const dia = diaDeInternacao(p.dataInternacao, hoje, p.dataAlta);
            return (
              <li key={p.id}>
                <Link to={`/pacientes/${p.id}`} className={p.dataAlta || !p.leito ? 'cartao-paciente linha sem-leito' : 'cartao-paciente linha'}>
                  <span className="cartao-topo">
                    {/* Internado: a placa traz o leito, como no Plantão. Quem saiu não tem mais leito. */}
                    <span className={/\S{8,}/.test(p.leito ?? '') ? 'prontuario longo' : 'prontuario'}>{(!p.dataAlta && p.leito) || p.prontuario}</span>
                  </span>
                  <span className="cartao-corpo">
                  <span className="cartao-meta-linha">
                    {!p.dataAlta && p.leito && <span>{p.prontuario}</span>}
                    {p.iniciais && <span>{p.iniciais}</span>}
                    {dia !== null && <span>{p.dataAlta ? textoDias(dia) : `D${dia}`}</span>}
                  </span>
                  {p.dataAlta && <span className="selo-solto"><SeloDesfecho alta={p.dataAlta} desfecho={p.desfecho} /></span>}
                  {atrasadas > 0 && <Selo tom="atraso" className="selo-solto">{atrasadas === 1 ? '1 reavaliação atrasada' : `${atrasadas} reavaliações atrasadas`}</Selo>}
                  <span className="cartao-meta">
                    {ultima ? (
                      <>
                        <span>Última avaliação {formatarData(new Date(ultima).getTime())}</span>{' '}
                        <span>
                          {escalas === 1 ? '1 escala' : `${escalas} escalas`}, {n === 1 ? '1 avaliação' : `${n} avaliações`}
                        </span>
                      </>
                    ) : (
                      'Sem avaliações'
                    )}
                  </span>
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
      {itens.length > 0 && !(filtro === 'alta' && porMes && !busca.trim()) && (
        <div className="paginacao">
          <p className="dica" role="status">
            {itens.length < total ? `Mostrando ${itens.length} de ${total} pacientes.` : total === 1 ? '1 paciente.' : `${total} pacientes.`}
          </p>
          {itens.length < total && onMais && (
            <Botao onClick={onMais} disabled={carregando}>
              {carregando ? 'Carregando…' : 'Mostrar mais'}
            </Botao>
          )}
        </div>
      )}
    </>
  );
}

/** Páginas da lista já carregadas. Trocar o filtro ou a busca recomeça da primeira. */
function usePaginas(filtro: FiltroPacientes, busca: string) {
  const backend = useBackendAtivo();
  const [lista, setLista] = useState<{ itens: ResumoPaciente[]; total: number } | null>(null);
  const [erro, setErro] = useState<string | null>(null);
  const [carregando, setCarregando] = useState(true);
  const pedido = useRef(0);

  const buscar = useCallback(
    async (jaCarregados: ResumoPaciente[]) => {
      if (!backend) return;
      const meu = ++pedido.current;
      setCarregando(true);
      setErro(null);
      try {
        const pagina = await backend.listarPacientes({ busca, filtro, limite: POR_PAGINA, deslocamento: jaCarregados.length });
        if (meu !== pedido.current) return;
        // Uma avaliação nova pode mudar a ordem entre uma página e outra; ninguém aparece duas vezes.
        const ids = new Set(jaCarregados.map((r) => r.paciente.id));
        setLista({ itens: [...jaCarregados, ...pagina.itens.filter((r) => !ids.has(r.paciente.id))], total: pagina.total });
      } catch (e) {
        if (meu === pedido.current) setErro(mensagemDe(e, 'Não foi possível carregar os pacientes.'));
      } finally {
        if (meu === pedido.current) setCarregando(false);
      }
    },
    [backend, busca, filtro],
  );

  useEffect(() => {
    setLista(null);
    void buscar([]);
  }, [buscar]);

  const itens = lista?.itens ?? [];
  return { itens, total: lista?.total ?? 0, erro, carregando, mais: () => void buscar(itens) };
}

export function ListaPacientes() {
  const [parametros, setParametros] = useSearchParams();
  const [busca, setBusca] = useState('');
  const filtro = (Object.keys(ROTULOS) as FiltroPacientes[]).find((f) => f === parametros.get('filtro')) ?? 'internados';
  const lista = usePaginas(filtro, useEspera(busca, 300));
  const contagens = useCarregar((b) => b.contarPacientes(), []);
  return (
    <main id="conteudo" className="catalogo">
      <header className="catalogo-cabecalho cabecalho-com-acao">
        <div>
          <h1>Pacientes</h1>
          <p>Evolução nas escalas e novas avaliações.</p>
        </div>
        <Botao tom="primario" para="/pacientes/novo" aria-label="Cadastrar paciente">
          Cadastrar
        </Botao>
      </header>
      <ErroCarregar
        erro={lista.erro ?? contagens.erro}
        onTentar={() => {
          lista.mais();
          contagens.atualizar();
        }}
      />
      {!(lista.erro && lista.itens.length === 0) && (
        <ConteudoListaPacientes
          itens={lista.itens}
          total={lista.total}
          contagens={contagens.dados}
          filtro={filtro}
          onFiltro={(f) => setParametros(f === 'internados' ? {} : { filtro: f }, { replace: true })}
          busca={busca}
          onBusca={setBusca}
          onMais={lista.mais}
          carregando={lista.carregando}
          porMes={<DesfechosDoMes />}
        />
      )}
    </main>
  );
}
