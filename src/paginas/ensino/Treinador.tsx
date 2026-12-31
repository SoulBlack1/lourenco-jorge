import { useState } from 'react';
import { Aviso, Botao } from '../../componentes/ui';
import { sortear, textoGaso, TIPOS, type Etapa1, type Etapa2, type Etapa3, type Exercicio } from '../../ensino/gasometria';
import type { UsoProgresso } from '../../ensino/progresso';
import { Escolha } from './Escolha';
import { MapaAcidoBase } from './Mapas';

type Op<T> = { id: T; texto: string };
const P1: Op<Etapa1>[] = [{ id: 'acidemia', texto: 'Acidemia' }, { id: 'normal', texto: 'pH normal' }, { id: 'alcalemia', texto: 'Alcalemia' }];
const P2: Op<Etapa2>[] = [
  { id: 'respiratorio', texto: 'A PCO₂: é respiratório' },
  { id: 'metabolico', texto: 'O HCO₃: é metabólico' },
  { id: 'ambos', texto: 'Os dois, para o mesmo lado' },
  { id: 'nenhum', texto: 'Nenhum: PCO₂ e HCO₃ estão na faixa' },
];
const P3_METABOLICO: Op<Etapa3>[] = [{ id: 'esperada', texto: 'A PCO₂ está dentro do esperado' }, { id: 'acidose', texto: 'PCO₂ acima do esperado: acidose respiratória junto' }, { id: 'alcalose', texto: 'PCO₂ abaixo do esperado: alcalose respiratória junto' }];
const P3_RESPIRATORIO: Op<Etapa3>[] = [{ id: 'agudo', texto: 'O HCO₃ mudou pouco: agudo' }, { id: 'cronico', texto: 'O HCO₃ mudou bastante: crônico' }];

/** Primeiro os distúrbios que a pessoa ainda não acertou, sem repetir o último. */
function proximo(vencidos: string[], ultimo?: string): Exercicio {
  const outros = TIPOS.filter((t) => t.codigo !== ultimo);
  const faltam = outros.filter((t) => !vencidos.includes(t.codigo));
  const lista = faltam.length > 0 ? faltam : outros;
  const inicio = Math.floor(Math.random() * lista.length);
  for (let i = 0; i < lista.length; i++) {
    const x = sortear(lista[(inicio + i) % lista.length]!);
    if (x) return x;
  }
  return { tipo: TIPOS[9]!, ph: 7.39, pco2: 40, hco3: 24, porque: 'pH 7,39, PCO₂ 40, HCO₃ 24. Os três estão na faixa.' };
}

export function Treinador({ uso }: { uso: UsoProgresso }) {
  const vencidos = TIPOS.map((t) => t.codigo).filter((c) => uso.progresso.desafios.includes(c));
  const [x, setX] = useState(() => proximo(vencidos));
  const [respostas, setRespostas] = useState<number[]>([]);
  const [sequencia, setSequencia] = useState(0);
  const t = textoGaso(x);
  const [certo1, certo2, certo3] = x.tipo.passos;

  const passos = [
    { pergunta: '1. Como está o pH?', ops: P1 as Op<string>[], certo: certo1 as string, porque: `pH ${t.ph}. A faixa é de 7,35 a 7,45.` },
    {
      pergunta: '2. Quem explica o pH?', ops: P2 as Op<string>[], certo: certo2 as string,
      porque: `PCO₂ ${t.pco2} (35 a 45): ${x.pco2 > 45 ? 'acidifica' : x.pco2 < 35 ? 'alcaliniza' : 'na faixa'}. HCO₃ ${t.hco3} (22 a 26): ${x.hco3 > 26 ? 'alcaliniza' : x.hco3 < 22 ? 'acidifica' : 'na faixa'}.`,
    },
    ...(certo3 ? [{ pergunta: certo2 === 'metabolico' ? '3. A compensação está do tamanho certo?' : '3. É agudo ou crônico?', ops: (certo2 === 'metabolico' ? P3_METABOLICO : P3_RESPIRATORIO) as Op<string>[], certo: certo3 as string, porque: x.porque }] : []),
  ];
  const fim = respostas.length === passos.length;
  const tudoCerto = fim && passos.every((p, i) => p.ops[respostas[i]!]!.id === p.certo);

  function responder(i: number) {
    const novas = [...respostas, i];
    setRespostas(novas);
    if (novas.length < passos.length) return;
    const acertou = passos.every((p, k) => p.ops[novas[k]!]!.id === p.certo);
    setSequencia((n) => (acertou ? n + 1 : 0));
    if (acertou) uso.vencer(x.tipo.codigo);
  }

  return (
    <>
      <Aviso tipo="info">Valores inventados pelo app, para adulto fora da gestação. Ele corrige com as mesmas contas dos alertas da ficha de plantão.</Aviso>
      <section className="cartao-ensino" aria-label="Gasometria para interpretar">
        <p className="etapa">
          {vencidos.length} de {TIPOS.length} tipos dominados{sequencia > 1 && ` · ${sequencia} seguidas`}
        </p>
        <dl className="simulador-numeros tres">
          <div><dt>pH</dt><dd>{t.ph}</dd></div>
          <div><dt>PCO₂</dt><dd>{t.pco2} <small>mmHg</small></dd></div>
          <div><dt>HCO₃</dt><dd>{t.hco3} <small>mEq/L</small></dd></div>
        </dl>
        {passos.slice(0, respostas.length + 1).map((p, i) => {
          const certa = p.ops.findIndex((o) => o.id === p.certo);
          return (
            <div key={`${t.ph}-${t.pco2}-${p.pergunta}`} className="passo-treino">
              <h2>{p.pergunta}</h2>
              <Escolha nome={p.pergunta} opcoes={p.ops.map((o, k) => ({ texto: o.texto, porque: k === certa ? p.porque : '' }))} certa={certa} escolhida={respostas[i] ?? null} onEscolher={responder} />
            </div>
          );
        })}
        {fim && (
          <>
            <div role="status" className={`bloco-ensino ${tudoCerto ? 'referencia' : 'armadilha'}`}>
              <h2>{x.tipo.nome}</h2>
              <p>{tudoCerto ? 'Você acertou todos os passos.' : 'Reveja o passo marcado. Este tipo volta a aparecer.'}</p>
            </div>
            <MapaAcidoBase mapa={{ pontos: [{ nome: 'esta', pco2: x.pco2, hco3: x.hco3 }], legenda: 'Onde esta gasometria cai no mapa.' }} />
            <Botao tom="primario" onClick={() => { setX(proximo(vencidos, x.tipo.codigo)); setRespostas([]); }}>Outra gasometria</Botao>
          </>
        )}
      </section>
    </>
  );
}
