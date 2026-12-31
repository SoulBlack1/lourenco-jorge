import { useState } from 'react';
import { Aviso, Botao } from '../../componentes/ui';
import { LEITURAS, monitor, SEGUNDOS, sortearLeitura, type Leitura } from '../../ensino/leitor';
import type { UsoProgresso } from '../../ensino/progresso';
import { LegendaMarcas, Tracos } from './CurvasCena';
import { Escolha } from './Escolha';

/** Primeiro as leituras que a pessoa ainda não acertou, sem repetir a última. */
function proxima(vencidas: string[], ultima?: string) {
  const outras = LEITURAS.filter((l) => l.codigo !== ultima);
  const faltam = outras.filter((l) => !vencidas.includes(l.codigo));
  const lista = faltam.length > 0 ? faltam : outras;
  const inicio = Math.floor(Math.random() * lista.length);
  for (let i = 0; i < lista.length; i++) {
    const leitura = lista[(inicio + i) % lista.length]!;
    const x = sortearLeitura(leitura);
    if (x) return { leitura, ...x };
  }
  return null;
}

export function Leitor({ uso }: { uso: UsoProgresso }) {
  const vencidas = LEITURAS.map((l) => l.codigo).filter((c) => uso.progresso.desafios.includes(c));
  const [x, setX] = useState(() => proxima(vencidas));
  const [respostas, setRespostas] = useState<number[]>([]);
  const [vez, setVez] = useState(0);
  if (!x) return null;
  const l: Leitura = x.leitura;
  const fim = respostas.length === l.passos.length;
  const tudoCerto = fim && l.passos.every((p, i) => respostas[i] === p.certa);

  function responder(i: number) {
    const novas = [...respostas, i];
    setRespostas(novas);
    if (novas.length === l.passos.length && l.passos.every((p, k) => novas[k] === p.certa)) uso.vencer(l.codigo);
  }

  return (
    <>
      <Aviso tipo="info">Curvas desenhadas por um modelo simplificado, só para treinar o olho. No ventilador real há ruído, vazamento e secreção.</Aviso>
      <section className="cartao-ensino" aria-label="Curvas para ler">
        <p className="etapa">{vencidas.length} de {LEITURAS.length} leituras dominadas</p>
        <h2>{l.grupo === 'modo' ? 'Que modo é este?' : 'O que há de errado aqui?'}</h2>
        <p>{l.contexto}</p>
        <dl className="simulador-numeros leitura">
          {monitor(l, x.tracado).map(([n, v]) => <div key={n}><dt>{n}</dt><dd>{v}</dd></div>)}
        </dl>
        <figure className="curvas curvas-cena">
          {fim && <LegendaMarcas cena={x.cena} segundos={SEGUNDOS} />}
          <Tracos cena={x.cena} mostra={fim ? ['pressao', 'fluxo', 'volume', 'esforco'] : ['pressao', 'fluxo', 'volume']} segundos={SEGUNDOS} marcas={fim} />
          <figcaption>{fim ? 'Agora com o esforço do paciente, que o monitor comum não mostra.' : `${SEGUNDOS} segundos de traçado.`}</figcaption>
        </figure>
        <details className="saiba-mais">
          <summary>Ler as curvas em palavras</summary>
          <p>{l.descricao}</p>
        </details>
        {l.passos.slice(0, respostas.length + 1).map((p, i) => (
          <div key={`${vez}-${p.pergunta}`} className="passo-treino">
            <h3>{p.pergunta}</h3>
            <Escolha nome={p.pergunta} opcoes={p.opcoes} certa={p.certa} escolhida={respostas[i] ?? null} onEscolher={responder} />
          </div>
        ))}
        {fim && (
          <>
            <div role="status" className={`bloco-ensino ${tudoCerto ? 'referencia' : 'armadilha'}`}>
              <h3>{l.nome} <span className="codigo-ensino">{l.codigo}</span></h3>
              <p>{l.licao}</p>
              <p>{tudoCerto ? 'Você acertou todos os passos.' : 'Reveja o passo marcado. Esta leitura volta a aparecer.'}</p>
            </div>
            <Botao tom="primario" onClick={() => { setX(proxima(vencidas, l.codigo)); setRespostas([]); setVez((n) => n + 1); }}>Outro traçado</Botao>
          </>
        )}
      </section>
    </>
  );
}
