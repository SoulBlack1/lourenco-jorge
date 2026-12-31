import { useEffect, useState, useSyncExternalStore } from 'react';
import { Botao, Aviso } from '../../componentes/ui';
import { conferirMetas, DESAFIOS, porKg, type Desafio } from '../../ensino/desafios';
import { ajuste, calcular, pesoPredito, type Ajuste } from '../../ensino/pulmao';
import type { UsoProgresso } from '../../ensino/progresso';
import { Curvas } from './Curvas';

const br = (n: number, casas = 0) => n.toLocaleString('pt-BR', { minimumFractionDigits: casas, maximumFractionDigits: casas });

interface Controle {
  id: Exclude<keyof Ajuste, 'modo'>;
  nome: string;
  unidade: string;
  de: number;
  ate: number;
  passo: number;
  so?: Ajuste['modo'];
}
const VENTILADOR: Controle[] = [
  { id: 'vc', nome: 'VC', unidade: 'mL', de: 200, ate: 800, passo: 10, so: 'VCV' },
  { id: 'pc', nome: 'PC (acima da PEEP)', unidade: 'cmH₂O', de: 5, ate: 30, passo: 1, so: 'PCV' },
  { id: 'fr', nome: 'FR', unidade: 'irpm', de: 8, ate: 35, passo: 1 },
  { id: 'peep', nome: 'PEEP', unidade: 'cmH₂O', de: 0, ate: 20, passo: 1 },
  { id: 'fluxo', nome: 'Fluxo inspiratório', unidade: 'L/min', de: 20, ate: 90, passo: 5, so: 'VCV' },
  { id: 'pausa', nome: 'Pausa inspiratória', unidade: 's', de: 0, ate: 1, passo: 0.1, so: 'VCV' },
  { id: 'tins', nome: 'T ins', unidade: 's', de: 0.4, ate: 2, passo: 0.1, so: 'PCV' },
];
const PULMAO: Controle[] = [
  { id: 'c', nome: 'Complacência', unidade: 'mL/cmH₂O', de: 10, ate: 100, passo: 5 },
  { id: 'r', nome: 'Resistência', unidade: 'cmH₂O/L/s', de: 5, ate: 50, passo: 1 },
];
const EXEMPLOS = [
  { nome: 'Sem doença', c: 50, r: 10 },
  { nome: 'SDRA', c: 25, r: 10 },
  { nome: 'DPOC', c: 60, r: 22 },
  { nome: 'Asma grave', c: 60, r: 40 },
];

const LARGO = '(min-width: 900px)';
const ouvirLargura = (avisar: () => void) => {
  const m = window.matchMedia(LARGO);
  m.addEventListener('change', avisar);
  return () => m.removeEventListener('change', avisar);
};
const CURVAS = [['pressao', 'Pressão'], ['fluxo', 'Fluxo'], ['volume', 'Volume']] as const;

function Deslizante({ c, valor, onMudar }: { c: Controle; valor: number; onMudar: (v: number) => void }) {
  const casas = c.passo < 1 ? 1 : 0;
  return (
    <label className="deslizante">
      <span>
        {c.nome}
        <output>{br(valor, casas)} <small>{c.unidade}</small></output>
      </span>
      <input type="range" min={c.de} max={c.ate} step={c.passo} value={valor} aria-valuetext={`${br(valor, casas)} ${c.unidade}`} onChange={(e) => onMudar(Number(e.target.value))} />
    </label>
  );
}

export function Simulador({ uso }: { uso: UsoProgresso }) {
  const [a, setA] = useState<Ajuste>(() => ajuste());
  const [sexo, setSexo] = useState<'homem' | 'mulher'>('homem');
  const [altura, setAltura] = useState(170);
  const [desafio, setDesafio] = useState<Desafio | null>(null);
  const largo = useSyncExternalStore(ouvirLargura, () => window.matchMedia(LARGO).matches);
  const [qual, setQual] = useState<(typeof CURVAS)[number][0]>('pressao');
  const r = calcular(a);
  const metas = desafio ? conferirMetas(desafio, a) : [];
  const venceu = desafio !== null && metas.every(Boolean);
  const { vencer } = uso;
  useEffect(() => {
    if (venceu && desafio) vencer(desafio.codigo);
  }, [venceu, desafio, vencer]);

  const mudar = (id: Controle['id'], v: number) => setA((x) => ({ ...x, [id]: v }));
  function comecar(d: Desafio) {
    setDesafio(d);
    setA(d.comeco);
    setSexo(d.sexo);
    setAltura(d.altura);
  }
  const kg = pesoPredito(sexo, altura);
  const mlkg = r ? porKg({ sexo, altura }, r.vc) : 0;
  const saidas: [string, string, string, boolean?][] = r
    ? [
        ['VC', `${br(r.vc)}`, 'mL'],
        ['VC por peso', br(mlkg, 1), 'mL/kg', mlkg > 8],
        ['Volume min.', br(r.vm, 1), 'L/min'],
        ['P pico', br(r.ppico), 'cmH₂O'],
        ['P platô', br(r.pplato), 'cmH₂O', r.pplato > 30],
        ['DP', br(r.dp), 'cmH₂O', Math.round(r.dp * 10) / 10 > 15],
        ['Auto-PEEP', br(r.autoPeep, 1), 'cmH₂O', r.autoPeep > 1],
        ['I:E', `1:${br(r.ie, 1)}`, `expira ${br(r.texp, 1)} s`],
      ]
    : [];

  return (
    <>
      <Aviso tipo="info">Modelo simplificado, com paciente sem esforço, só para aprender. Não serve para ajustar o ventilador de um paciente.</Aviso>

      <section className="cartao-ensino" aria-labelledby="t-desafios">
        <h2 id="t-desafios">Desafios</h2>
        <div className="chips chips-quebra">
          {DESAFIOS.map((d) => (
            <button type="button" key={d.codigo} className="opcao-chip" aria-pressed={desafio?.codigo === d.codigo} onClick={() => comecar(d)}>
              {uso.progresso.desafios.includes(d.codigo) && <span aria-label="vencido">✓ </span>}
              {d.titulo}
            </button>
          ))}
          {desafio && (
            <button type="button" className="opcao-chip" onClick={() => setDesafio(null)}>
              Voltar ao livre
            </button>
          )}
        </div>
        {desafio && (
          <>
            <p>{desafio.situacao}</p>
            <ul className="metas">
              {desafio.metas.map((m, i) => (
                <li key={m.texto} className={metas[i] ? 'ok' : ''}>
                  <span aria-hidden="true">{metas[i] ? '✓' : '○'}</span> {m.texto}
                  <span className="visualmente-oculto">{metas[i] ? ' (atingida)' : ' (ainda não)'}</span>
                </li>
              ))}
            </ul>
            <div role="status">
              {venceu && <p className="resultado-escolha bom">Metas atingidas. {desafio.licao}</p>}
            </div>
            <Botao tom="discreto" onClick={() => comecar(desafio)}>Recomeçar o desafio</Botao>
          </>
        )}
      </section>

      <div className="simulador">
        <section className="simulador-tela" aria-label="Tela do ventilador">
          {r ? (
            <>
              <dl className="simulador-numeros">
                {saidas.map(([nome, valor, unidade, fora]) => (
                  <div key={nome} className={fora ? 'fora' : ''}>
                    <dt>{nome}</dt>
                    <dd>
                      {valor} <small>{unidade}</small>
                      {fora && <span className="visualmente-oculto"> acima do limite</span>}
                    </dd>
                  </div>
                ))}
              </dl>
              {/* No celular, uma curva por vez, presa no alto: dá para ver a mudança enquanto se mexe no controle. */}
              {!largo && (
                <div className="escolhe-curva" role="group" aria-label="Curva">
                  {CURVAS.map(([id, nome]) => <button type="button" key={id} aria-pressed={qual === id} onClick={() => setQual(id)}>{nome}</button>)}
                </div>
              )}
              <Curvas curva={{ antes: a, mostra: largo ? ['pressao', 'fluxo', 'volume'] : [qual], legenda: largo ? `Peso predito de ${br(kg, 1)} kg. Em destaque, o que passou da referência.` : '' }} teto={{ pressao: [0, 39], fluxo: [-58, 58], volume: [0, 580] }} />
            </>
          ) : (
            <Aviso>Com esses ajustes, a inspiração ocupa o ciclo inteiro e não sobra tempo para expirar. Diminua a FR, a pausa ou o tempo inspiratório.</Aviso>
          )}
        </section>

        <section className="simulador-controles" aria-label="Ajustes">
          <h2>Ventilador</h2>
          <div className="chips" role="group" aria-label="Modo">
            {(['VCV', 'PCV'] as const).map((m) => (
              <button type="button" key={m} className="opcao-chip" aria-pressed={a.modo === m} disabled={desafio !== null} onClick={() => setA((x) => ({ ...x, modo: m }))}>
                {m === 'VCV' ? 'VCV (volume)' : 'PCV (pressão)'}
              </button>
            ))}
          </div>
          {VENTILADOR.filter((c) => !c.so || c.so === a.modo).map((c) => <Deslizante key={c.id} c={c} valor={a[c.id]} onMudar={(v) => mudar(c.id, v)} />)}

          <h2>Paciente</h2>
          {desafio ? (
            <p className="dica">Fixo no desafio: complacência {a.c}, resistência {a.r}, {sexo} de {br(altura / 100, 2)} m.</p>
          ) : (
            <>
              <div className="chips chips-quebra" role="group" aria-label="Exemplos de pulmão">
                {EXEMPLOS.map((e) => (
                  <button type="button" key={e.nome} className="opcao-chip" aria-pressed={a.c === e.c && a.r === e.r} onClick={() => setA((x) => ({ ...x, c: e.c, r: e.r }))}>
                    {e.nome}
                  </button>
                ))}
              </div>
              {PULMAO.map((c) => <Deslizante key={c.id} c={c} valor={a[c.id]} onMudar={(v) => mudar(c.id, v)} />)}
              <div className="chips" role="group" aria-label="Sexo">
                {(['homem', 'mulher'] as const).map((s) => (
                  <button type="button" key={s} className="opcao-chip" aria-pressed={sexo === s} onClick={() => setSexo(s)}>
                    {s === 'homem' ? 'Homem' : 'Mulher'}
                  </button>
                ))}
              </div>
              <Deslizante c={{ id: 'vc', nome: 'Altura', unidade: 'cm', de: 145, ate: 200, passo: 1 }} valor={altura} onMudar={setAltura} />
            </>
          )}
        </section>
      </div>
    </>
  );
}
