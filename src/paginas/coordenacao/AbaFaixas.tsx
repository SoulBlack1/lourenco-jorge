import { useState, type FormEvent } from 'react';
import { ErroCarregar } from '../../componentes/ErroCarregar';
import { formatarDataHora } from '../../escalas/evolucao';
import { GRUPOS, PERFIL_GERAL, REFERENCIAS, referenciasPara, textoFaixa, validarFaixa, type FaixaUnidade, type Grupo, type Referencia } from '../../formularios/alertas';
import { lerNumero } from '../../formularios/plantao';
import { mensagemDe } from '../../lib/erros';
import { useBackendAtivo, useCarregar } from '../../lib/sessao';

const escrever = (n: number | null | undefined) => (n === null || n === undefined ? '' : String(n).replace('.', ','));
const LIMITES = [
  ['criticoAte', 'Crítico até'],
  ['de', 'Mínimo'],
  ['ate', 'Máximo'],
  ['criticoDesde', 'Crítico a partir de'],
] as const;

/** Campo vazio = sem limite. Texto que não é número não vira "sem limite" em silêncio. */
function lerLimite(texto: string, nome: string): number | null {
  if (texto.trim() === '') return null;
  const n = lerNumero(texto);
  if (n === null) throw new Error(`${nome}: use só números.`);
  return n;
}

function Editor({ base, onSalvo, onCancelar }: { base: Referencia; onSalvo: () => void; onCancelar: () => void }) {
  const backend = useBackendAtivo();
  const [grupo, setGrupo] = useState<Grupo>('todos');
  /** A faixa do app para o grupo escolhido: é dela que a coordenação parte. */
  const doApp = (g: Grupo) => {
    const r = referenciasPara(g === 'todos' ? PERFIL_GERAL : { grupo: g, idade: null }).get(base.id)!;
    return { criticoAte: escrever(r.critico?.ate), de: escrever(r.faixa[0]), ate: escrever(r.faixa[1]), criticoDesde: escrever(r.critico?.desde) };
  };
  const [limites, setLimites] = useState(() => doApp('todos'));
  const [idade, setIdade] = useState('');
  const [fonte, setFonte] = useState('');
  const [erro, setErro] = useState<string | null>(null);
  const [salvando, setSalvando] = useState(false);
  const id = (campo: string) => `faixa-${base.id}-${campo}`;

  async function salvar(e: FormEvent) {
    e.preventDefault();
    setErro(null);
    setSalvando(true);
    try {
      const numeros = Object.fromEntries(LIMITES.map(([k, nome]) => [k, lerLimite(limites[k], nome)])) as Record<(typeof LIMITES)[number][0], number | null>;
      await backend?.definirFaixa(validarFaixa({ variavel: base.id, grupo, idadeDe: lerLimite(idade, 'Idade'), ...numeros, fonte }));
      onSalvo();
    } catch (falha) {
      setErro(mensagemDe(falha, 'Não foi possível salvar.'));
    } finally {
      setSalvando(false);
    }
  }

  return (
    <form className="editor-faixa" noValidate onSubmit={(e) => void salvar(e)}>
      <label htmlFor={id('grupo')}>
        Para quem
        <select
          id={id('grupo')}
          value={grupo}
          onChange={(e) => {
            const g = e.target.value as Grupo;
            setGrupo(g);
            setLimites(doApp(g));
          }}
        >
          {(Object.keys(GRUPOS) as Grupo[]).map((g) => (
            <option key={g} value={g}>
              {GRUPOS[g]}
            </option>
          ))}
        </select>
      </label>
      <label htmlFor={id('idade')}>
        A partir de (anos)
        <input id={id('idade')} value={idade} onChange={(e) => setIdade(e.target.value)} inputMode="numeric" maxLength={3} placeholder="qualquer" autoComplete="off" />
      </label>
      {LIMITES.map(([k, nome]) => (
        <label key={k} htmlFor={id(k)}>
          {nome}
          <input id={id(k)} value={limites[k]} onChange={(e) => setLimites((l) => ({ ...l, [k]: e.target.value }))} maxLength={10} placeholder="sem limite" autoComplete="off" />
        </label>
      ))}
      <label htmlFor={id('fonte')} className="editor-fonte">
        Fonte
        <input id={id('fonte')} value={fonte} onChange={(e) => setFonte(e.target.value)} maxLength={300} placeholder="Ex.: laudo do laboratório do hospital, jan/2027" autoComplete="off" />
      </label>
      <div className="acoes-linha">
        <button type="submit" className="botao botao-primario" disabled={salvando || !backend}>
          {salvando ? 'Salvando…' : 'Salvar faixa'}
        </button>
        <button type="button" className="botao" onClick={onCancelar}>
          Cancelar
        </button>
      </div>
      {erro && (
        <p className="erro" role="alert">
          {erro}
        </p>
      )}
    </form>
  );
}

function LinhaFaixa({ base, faixas, onMudou }: { base: Referencia; faixas: FaixaUnidade[]; onMudou: () => void }) {
  const backend = useBackendAtivo();
  const [aberto, setAberto] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const porGrupo = (['mulher', 'homem', 'gestante'] as const).flatMap((g) => {
    const t = textoFaixa(referenciasPara({ grupo: g, idade: null }).get(base.id)!);
    return t === textoFaixa(base) ? [] : [`${GRUPOS[g].toLowerCase()} ${t}`];
  });
  return (
    <li className="linha-faixa">
      <div className="linha-faixa-topo">
        <span>
          <strong>{base.rotulo}</strong> {base.unidade && <small>{base.unidade}</small>}
          <br />
          <span className="dica">
            Do app: {textoFaixa(base)}
            {porGrupo.length > 0 && `; ${porGrupo.join('; ')}`}
          </span>
        </span>
        {!aberto && (
          <button type="button" className="botao" onClick={() => setAberto(true)} aria-label={`Mudar a faixa de ${base.rotulo}`}>
            Mudar
          </button>
        )}
      </div>
      {faixas.length > 0 && (
        <ul className="faixas-unidade">
          {faixas.map((f) => (
            <li key={`${f.grupo}-${f.idadeDe}`}>
              <span>
                <strong>
                  {GRUPOS[f.grupo]}
                  {f.idadeDe !== null && `, ${f.idadeDe} anos ou mais`}: {textoFaixa({ ...base, faixa: [f.de, f.ate], daUnidade: f })}
                </strong>
                {(f.criticoAte !== null || f.criticoDesde !== null) &&
                  ` · crítico ${[f.criticoAte !== null && `até ${escrever(f.criticoAte)}`, f.criticoDesde !== null && `de ${escrever(f.criticoDesde)} para cima`].filter(Boolean).join('; ')}`}
                <small>
                  {f.fonte} · {f.definidaPor}, {formatarDataHora(Date.parse(f.definidaEm))}
                </small>
              </span>
              <button
                type="button"
                className="botao"
                onClick={() => {
                  setErro(null);
                  backend?.removerFaixa(f).then(onMudou, (e: unknown) => setErro(mensagemDe(e, 'Não foi possível tirar.')));
                }}
              >
                Voltar à do app
              </button>
            </li>
          ))}
        </ul>
      )}
      {erro && (
        <p className="erro" role="alert">
          {erro}
        </p>
      )}
      {aberto && (
        <Editor
          base={base}
          onCancelar={() => setAberto(false)}
          onSalvo={() => {
            setAberto(false);
            onMudou();
          }}
        />
      )}
    </li>
  );
}

export function AbaFaixas() {
  const faixas = useCarregar((b) => b.listarFaixas(), []);
  return (
    <>
      <p>
        Faixas usadas nos alertas da passagem de plantão. Sem mudança, valem as do app, com a fonte na ficha. Ajuste pelas do laboratório do hospital. Vale para todas as fichas,
        inclusive as antigas, assim que salvar.
      </p>
      <p className="dica">
        Mudar uma faixa muda quando o valor é marcado. Não muda as regras que sugerem distúrbios, que seguem as fontes publicadas. O grupo vem do campo Sexo da ficha: sem ele, vale
        “{GRUPOS.todos}”.
      </p>
      <ErroCarregar erro={faixas.erro} onTentar={faixas.atualizar} />
      {faixas.dados && (
        <ul className="lista-intervalos secao">
          {REFERENCIAS.map((r) => (
            <LinhaFaixa key={r.id} base={r} faixas={faixas.dados!.filter((f) => f.variavel === r.id)} onMudou={faixas.atualizar} />
          ))}
        </ul>
      )}
    </>
  );
}
