import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { diaDeInternacao, formatarData, formatarDataHora, textoDias } from '../escalas/evolucao';
import { mensagemDe } from '../lib/erros';
import type { Internacao, Paciente } from '../lib/tipos-dados';
import type { AcoesPaciente } from './PainelPaciente';

function paraISO(d: Date): string {
  const p = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

function dataCurta(iso: string): string {
  return formatarData(new Date(`${iso}T12:00`).getTime(), true);
}

export function rotuloPeriodo(i: Internacao): string {
  const de = i.entrada ? dataCurta(i.entrada) : 'data não informada';
  return i.alta ? `${de} a ${dataCurta(i.alta)}` : `desde ${de}`;
}

/** Uma internação por vez: resumo, gráficos e histórico mostram só o período escolhido. */
export function SeletorInternacao({ internacoes, selecionada, onEscolher }: { internacoes: Internacao[]; selecionada: string; onEscolher: (id: string) => void }) {
  return (
    <div className="seletor-internacao">
      <p className="rotulo-secao" id="rotulo-internacoes">
        {internacoes.length} internações
      </p>
      <div className="chips" role="group" aria-labelledby="rotulo-internacoes">
        {[...internacoes].reverse().map((i, posicao) => (
          <button key={i.id} type="button" className="chip" aria-pressed={i.id === selecionada} onClick={() => onEscolher(i.id)}>
            {internacoes.length - posicao}ª · {rotuloPeriodo(i)}
          </button>
        ))}
      </div>
    </div>
  );
}

type Painel = 'alta' | 'desfazer' | 'nova' | null;

interface PropsCabecalho {
  paciente: Paciente;
  internacao: Internacao | undefined;
  /** Alta e reinternação só mudam a partir da última internação. */
  ehUltima: boolean;
  hoje: Date;
  acoes?: AcoesPaciente;
}

/** Cabeçalho com dados da internação e as ações de alta, reinternação e nova avaliação. */
export function CabecalhoPaciente({ paciente, internacao, ehUltima, hoje, acoes }: PropsCabecalho) {
  const [aberto, setAberto] = useState<Painel>(null);
  const [data, setData] = useState('');
  const [leito, setLeito] = useState('');
  const [erro, setErro] = useState<string | null>(null);
  const [salvando, setSalvando] = useState(false);
  const alta = internacao?.alta ?? null;
  const dia = internacao ? diaDeInternacao(internacao.entrada, hoje, alta) : null;

  function abrir(p: Painel) {
    setAberto(p);
    setErro(null);
    setData(paraISO(hoje));
    setLeito('');
  }

  async function confirmar(e: FormEvent, fazer: () => Promise<void> | undefined) {
    e.preventDefault();
    setSalvando(true);
    setErro(null);
    try {
      await fazer();
      setAberto(null);
    } catch (falha) {
      setErro(mensagemDe(falha, 'Não foi possível salvar.'));
    } finally {
      setSalvando(false);
    }
  }

  const botoes = (texto: string) => (
    <>
      <button type="submit" className="botao botao-primario" disabled={salvando}>
        {salvando ? 'Salvando…' : texto}
      </button>
      <button type="button" className="botao" onClick={() => setAberto(null)} disabled={salvando}>
        Cancelar
      </button>
    </>
  );

  return (
    <header className="cabecalho-paciente">
      <div>
        <p className="rotulo-secao">Paciente</p>
        <h1>
          {paciente.prontuario}
          {paciente.iniciais && <span className="iniciais"> · {paciente.iniciais}</span>}
        </h1>
        <ul className="dados-paciente">
          {internacao?.leito && !alta && <li>Leito {internacao.leito}</li>}
          {internacao?.entrada && <li>Internação em {dataCurta(internacao.entrada)}</li>}
          {dia !== null && <li>{alta ? textoDias(dia) : `D${dia} de internação`}</li>}
          {alta && <li className="selo selo-alta">Alta em {dataCurta(alta)}</li>}
        </ul>
        {internacao?.altasDesfeitas.map((d) => (
          <p key={d.desfeitaEm} className="dica">
            Alta de {dataCurta(d.altaAnterior)} desfeita em {formatarDataHora(new Date(d.desfeitaEm).getTime())}
            {d.desfeitaPor && ` por ${d.desfeitaPor}`}.
          </p>
        ))}
      </div>
      {ehUltima && internacao && (
        <div className="acoes-paciente">
          {aberto === null && (
            <>
              {alta ? (
                acoes && (
                  <button type="button" className="botao botao-primario" onClick={() => abrir('nova')}>
                    Nova internação
                  </button>
                )
              ) : (
                <Link to={`/pacientes/${paciente.id}/nova`} className="botao botao-primario">
                  Nova avaliação
                </Link>
              )}
              {!alta && (
                <Link to={`/plantao/${paciente.id}`} className="botao">
                  Passagem de plantão
                </Link>
              )}
              <Link to={`/pacientes/${paciente.id}/sbar`} className="botao">
                Texto SBAR
              </Link>
              {alta && (
                <Link to={`/pacientes/${paciente.id}/nova`} className="botao">
                  Lançar avaliação atrasada
                </Link>
              )}
              {acoes && (
                <button type="button" className="botao" onClick={() => abrir(alta ? 'desfazer' : 'alta')}>
                  {alta ? 'Desfazer alta' : 'Registrar alta'}
                </button>
              )}
            </>
          )}
          {aberto === 'alta' && (
            <form className="confirmar-alta" aria-label="Registrar alta" onSubmit={(e) => confirmar(e, () => acoes?.registrarAlta(internacao.id, data))}>
              <label>
                Data da alta
                <input
                  type="date"
                  value={data}
                  min={internacao.entrada ?? undefined}
                  max={paraISO(hoje)}
                  onChange={(e) => setData(e.target.value)}
                  autoFocus
                  required
                />
              </label>
              {botoes('Confirmar alta')}
            </form>
          )}
          {aberto === 'desfazer' && alta && (
            <form className="confirmar-alta" aria-label="Desfazer alta" onSubmit={(e) => confirmar(e, () => acoes?.desfazerAlta(internacao.id))}>
              <p className="texto-confirmar">
                Use só se a alta de {dataCurta(alta)} foi registrada por engano. A mudança fica registrada em seu nome. Se o paciente voltou
                ao hospital, use “Nova internação”.
              </p>
              {botoes('Desfazer alta')}
            </form>
          )}
          {aberto === 'nova' && alta && (
            <form
              className="confirmar-alta"
              aria-label="Nova internação"
              onSubmit={(e) => confirmar(e, () => acoes?.novaInternacao({ leito, entrada: data }))}
            >
              <label>
                Data de internação
                <input type="date" value={data} min={alta} max={paraISO(hoje)} onChange={(e) => setData(e.target.value)} autoFocus required />
              </label>
              <label>
                Leito <small>(opcional)</small>
                <input value={leito} onChange={(e) => setLeito(e.target.value)} autoComplete="off" />
              </label>
              {botoes('Internar')}
            </form>
          )}
          {erro && (
            <p className="erro" role="alert">
              {erro}
            </p>
          )}
        </div>
      )}
    </header>
  );
}
