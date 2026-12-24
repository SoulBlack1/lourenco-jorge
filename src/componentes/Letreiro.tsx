import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { carregarFaixas } from '../lib/faixas';
import { useHoje } from '../lib/hoje';
import { itensDoLetreiro, type ItemLetreiro } from '../lib/letreiro';
import { useCarregar } from '../lib/sessao';
import './letreiro.css';

const ATUALIZAR_MS = 60_000;
/** Devagar o bastante para ler andando. */
const PX_POR_SEGUNDO = 55;

/** `copia`: a segunda volta da fita, que emenda o fim com o começo. O leitor de tela e o Tab passam só pela primeira. */
export function Fita({ itens, copia = false }: { itens: ItemLetreiro[]; copia?: boolean }) {
  return (
    <ul className="letreiro-fita" aria-hidden={copia || undefined}>
      {itens.map((i) => (
        <li key={i.pacienteId}>
          <Link to={`/plantao/${i.pacienteId}`} tabIndex={copia ? -1 : undefined}>
            <strong>{i.leito}</strong>
            {i.dados.length > 0 && <span>{i.dados.join(' · ')}</span>}
            {i.criticos.length > 0 && <span className="letreiro-critico">Crítico: {i.criticos.join('; ')}</span>}
            {i.avisos.map((a) => (
              <span key={a} className="letreiro-aviso">
                {a}
              </span>
            ))}
          </Link>
        </li>
      ))}
    </ul>
  );
}

/** Barra que passa os internados no alto de todas as telas. Roda sozinha; para com o mouse, com o teclado e no botão, até recarregar. */
export function Letreiro() {
  const hoje = useHoje();
  const { pathname } = useLocation();
  const plantao = useCarregar(async (b) => {
    const [lista, unidade] = await Promise.all([b.listarPlantao(), carregarFaixas(b)]);
    return { lista, faixas: unidade.faixas, lidoEm: new Date() };
  }, [hoje]);
  const { atualizar } = plantao;
  const [parado, setParado] = useState(false);
  const janela = useRef<HTMLDivElement>(null);
  const [segundos, setSegundos] = useState(0);
  const itens = useMemo(() => (plantao.dados ? itensDoLetreiro(plantao.dados.lista, plantao.dados.faixas, hoje) : []), [plantao.dados, hoje]);

  // De minuto em minuto, ao trocar de tela e ao voltar para a aba. Escondida, não pede nada.
  const primeira = useRef(true);
  useEffect(() => {
    if (primeira.current) primeira.current = false;
    else atualizar();
  }, [pathname, atualizar]);
  useEffect(() => {
    const seVisivel = () => document.visibilityState === 'visible' && atualizar();
    const relogio = setInterval(seVisivel, ATUALIZAR_MS);
    document.addEventListener('visibilitychange', seVisivel);
    return () => {
      clearInterval(relogio);
      document.removeEventListener('visibilitychange', seVisivel);
    };
  }, [atualizar]);

  // Anda sempre, até com um paciente só: a fita ocupa no mínimo a tela toda. A duração segue o tamanho, para a velocidade ser a mesma.
  useEffect(() => {
    const j = janela.current;
    const fita = j?.querySelector<HTMLElement>('.letreiro-fita');
    if (!j || !fita) return;
    const medir = () => setSegundos(Math.round(fita.offsetWidth / PX_POR_SEGUNDO));
    medir();
    const olheiro = new ResizeObserver(medir);
    olheiro.observe(j);
    olheiro.observe(fita);
    return () => olheiro.disconnect();
  }, [itens.length > 0]);

  function alternar() {
    setParado(!parado);
    if (parado && janela.current) janela.current.scrollLeft = 0;
  }

  const hora = plantao.dados?.lidoEm.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
  return (
    <section className={parado ? 'letreiro parado' : 'letreiro'} aria-label="Pacientes internados">
      {plantao.erro && <span className="letreiro-velho">{hora ? `Sem atualizar desde ${hora}` : 'Não deu para carregar os pacientes'}</span>}
      {itens.length > 0 ? (
        <>
          <div
            className="letreiro-janela"
            ref={janela}
            onBlur={(e) => {
              if (!parado && !e.currentTarget.contains(e.relatedTarget)) e.currentTarget.scrollLeft = 0;
            }}
          >
            <div className="letreiro-trilho" style={{ animationDuration: `${segundos}s` }}>
              <Fita itens={itens} />
              <Fita itens={itens} copia />
            </div>
          </div>
          <button type="button" className="letreiro-botao" onClick={alternar} aria-label={parado ? 'Continuar o letreiro' : 'Parar o letreiro'} title={parado ? 'Continuar' : 'Parar'}>
            <svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor" aria-hidden="true" focusable="false">
              <path d={parado ? 'M7 4v16l13-8z' : 'M6 4h4v16H6zM14 4h4v16h-4z'} />
            </svg>
          </button>
        </>
      ) : (
        !plantao.erro && <span className="letreiro-vazio">{plantao.dados ? 'Nenhum paciente internado.' : 'Carregando os pacientes…'}</span>
      )}
    </section>
  );
}
