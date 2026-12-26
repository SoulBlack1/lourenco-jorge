import { useState, type FormEvent } from 'react';
import { diaDeInternacao, formatarData, formatarDataHora, textoDias } from '../escalas/evolucao';
import { mensagemDe } from '../lib/erros';
import { mudancasDaInternacao, outrosNoLeito } from '../lib/leito';
import type { Internacao, MudancasPaciente, Paciente, PacienteNoPlantao } from '../lib/tipos-dados';
import { DESFECHOS, nomeCurto, TIPOS_DESFECHO, validarDesfecho, type Desfecho } from '../lib/desfechos';
import type { AcoesPaciente } from './PainelPaciente';
import { SeloDesfecho } from './SeloDesfecho';
import { Botao, Filtro } from './ui';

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
          <Filtro key={i.id} ligado={i.id === selecionada} onLigar={() => onEscolher(i.id)}>
            {internacoes.length - posicao}ª · {rotuloPeriodo(i)}
          </Filtro>
        ))}
      </div>
    </div>
  );
}

type Painel = 'alta' | 'tipo' | 'desfazer' | 'nova' | 'corrigir' | null;

/** As do painel, mais a correção da internação aberta. */
export interface AcoesCabecalho extends AcoesPaciente {
  /** Completa o tipo de uma saída registrada sem ele. */
  informarDesfecho?(internacaoId: string, tipo: Desfecho): Promise<void>;
  corrigir?(mudancas: MudancasPaciente): Promise<void>;
  /** Para avisar quando o leito digitado já tem outro paciente. */
  listarInternados?(): Promise<PacienteNoPlantao[]>;
  /** Alta da internação anterior: a entrada não pode ser antes dela. */
  altaAnterior?: string | null;
}

interface PropsCabecalho {
  paciente: Paciente;
  internacao: Internacao | undefined;
  /** Alta e reinternação só mudam a partir da última internação. */
  ehUltima: boolean;
  hoje: Date;
  acoes?: AcoesCabecalho;
}

/** Cabeçalho com dados da internação e as ações de alta, reinternação e nova avaliação. */
export function CabecalhoPaciente({ paciente, internacao, ehUltima, hoje, acoes }: PropsCabecalho) {
  const [aberto, setAberto] = useState<Painel>(null);
  const [data, setData] = useState('');
  const [leito, setLeito] = useState('');
  const [tipo, setTipo] = useState('');
  const [erro, setErro] = useState<string | null>(null);
  const [salvando, setSalvando] = useState(false);
  const [corrigido, setCorrigido] = useState(false);
  const [internados, setInternados] = useState<PacienteNoPlantao[]>([]);
  const noMesmoLeito = aberto === 'corrigir' || aberto === 'nova' ? outrosNoLeito(leito, internados, paciente.id) : [];
  const alta = internacao?.alta ?? null;
  const dia = internacao ? diaDeInternacao(internacao.entrada, hoje, alta) : null;

  function abrir(p: Painel) {
    setAberto(p);
    setErro(null);
    setTipo('');
    setCorrigido(false);
    setData(p === 'corrigir' ? (internacao?.entrada ?? '') : paraISO(hoje));
    setLeito(p === 'corrigir' ? (internacao?.leito ?? '') : '');
    // Sem a lista, só falta o aviso de leito ocupado: a correção continua possível.
    if (p === 'corrigir' || p === 'nova') acoes?.listarInternados?.().then(setInternados, () => setInternados([]));
  }

  async function corrigir(atual: Internacao) {
    const mudancas = mudancasDaInternacao(atual, leito, data);
    if (Object.keys(mudancas).length === 0) return;
    await acoes?.corrigir?.(mudancas);
    setCorrigido(true);
  }

  const campoTipo = (
    <label>
      Tipo de desfecho
      <select value={tipo} onChange={(e) => setTipo(e.target.value)} autoFocus required>
        <option value="">Escolha</option>
        {TIPOS_DESFECHO.map((t) => (
          <option key={t} value={t}>
            {DESFECHOS[t].nome}
          </option>
        ))}
      </select>
    </label>
  );

  const avisoLeito = (
    <p className="texto-confirmar" role="status">
      {noMesmoLeito.length > 0 && (
        <strong>
          Este leito já tem outro internado: {noMesmoLeito.map((p) => p.prontuario).join(', ')}. Confira antes de salvar.
        </strong>
      )}
    </p>
  );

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
      <Botao tom="primario" type="submit" disabled={salvando}>
        {salvando ? 'Salvando…' : texto}
      </Botao>
      <Botao onClick={() => setAberto(null)} disabled={salvando}>
        Cancelar
      </Botao>
    </>
  );

  return (
    <header className="cabecalho-paciente">
      <div>
        <h1>
          <span className="visualmente-oculto">Paciente </span>
          {paciente.prontuario}
          {paciente.iniciais && <span className="iniciais"> · {paciente.iniciais}</span>}
        </h1>
        <ul className="dados-paciente">
          {internacao?.leito && !alta && <li>Leito {internacao.leito}</li>}
          {internacao?.entrada && <li>Internação em {dataCurta(internacao.entrada)}</li>}
          {dia !== null && <li>{alta ? textoDias(dia) : `D${dia} de internação`}</li>}
          {alta && <li><SeloDesfecho alta={alta} desfecho={internacao?.desfecho} /></li>}
        </ul>
        {internacao?.altasDesfeitas.map((d) => (
          <p key={d.desfeitaEm} className="dica">
            {nomeCurto(d.desfecho)} de {dataCurta(d.altaAnterior)}: registro desfeito em {formatarDataHora(new Date(d.desfeitaEm).getTime())}
            {d.desfeitaPor && ` por ${d.desfeitaPor}`}.
          </p>
        ))}
      </div>
      {ehUltima && internacao && (
        <div className="acoes-paciente">
          {aberto === null && (
            <>
              {alta ? (
                acoes &&
                internacao.desfecho !== 'obito' && (
                  <Botao tom="primario" onClick={() => abrir('nova')}>
                    Nova internação
                  </Botao>
                )
              ) : (
                <Botao tom="primario" para={`/pacientes/${paciente.id}/nova`}>
                  Nova avaliação
                </Botao>
              )}
              {!alta && (
                <Botao para={`/plantao/${paciente.id}`}>
                  Passagem de plantão
                </Botao>
              )}
              <Botao para={`/pacientes/${paciente.id}/sbar`}>
                Texto SBAR
              </Botao>
              {alta && (
                <Botao para={`/pacientes/${paciente.id}/nova`}>
                  Lançar avaliação atrasada
                </Botao>
              )}
              {acoes?.corrigir && !alta && (
                <Botao onClick={() => abrir('corrigir')}>
                  Corrigir leito ou data
                </Botao>
              )}
              {acoes?.informarDesfecho && alta && !internacao.desfecho && (
                <Botao onClick={() => abrir('tipo')}>
                  Informar tipo de desfecho
                </Botao>
              )}
              {acoes && (
                <Botao onClick={() => abrir(alta ? 'desfazer' : 'alta')}>
                  {alta ? 'Desfazer desfecho' : 'Registrar desfecho'}
                </Botao>
              )}
            </>
          )}
          {aberto === 'alta' && (
            <form className="confirmar-alta" aria-label="Registrar desfecho" onSubmit={(e) => confirmar(e, async () => acoes?.registrarAlta(internacao.id, data, validarDesfecho(tipo)))}>
              {campoTipo}
              <label>
                Data do desfecho
                <input
                  type="date"
                  value={data}
                  min={internacao.entrada ?? undefined}
                  max={paraISO(hoje)}
                  onChange={(e) => setData(e.target.value)}
                  required
                />
              </label>
              {tipo === 'obito' && <p className="texto-confirmar">Depois do óbito, o paciente não pode ser internado de novo, a menos que o registro seja desfeito.</p>}
              {botoes('Confirmar desfecho')}
            </form>
          )}
          {aberto === 'tipo' && alta && (
            <form className="confirmar-alta" aria-label="Informar tipo de desfecho" onSubmit={(e) => confirmar(e, async () => acoes?.informarDesfecho?.(internacao.id, validarDesfecho(tipo)))}>
              {campoTipo}
              {botoes('Salvar tipo')}
            </form>
          )}
          {aberto === 'corrigir' && !alta && (
            <form className="confirmar-alta" aria-label="Corrigir leito ou data" onSubmit={(e) => confirmar(e, () => corrigir(internacao))}>
              <label>
                Leito
                <input value={leito} onChange={(e) => setLeito(e.target.value)} autoComplete="off" autoFocus />
              </label>
              <label>
                Data de internação
                <input
                  type="date"
                  value={data}
                  min={acoes?.altaAnterior ?? undefined}
                  max={paraISO(hoje)}
                  onChange={(e) => setData(e.target.value)}
                  required={internacao.entrada !== null}
                />
              </label>
              {avisoLeito}
              {botoes('Salvar correção')}
            </form>
          )}
          {aberto === 'desfazer' && alta && (
            <form className="confirmar-alta" aria-label="Desfazer desfecho" onSubmit={(e) => confirmar(e, () => acoes?.desfazerAlta(internacao.id))}>
              <p className="texto-confirmar">
                Use só se o desfecho de {dataCurta(alta)} foi registrado por engano. A mudança fica registrada em seu nome.
                {internacao.desfecho !== 'obito' && ' Se o paciente voltou para a UTI, use “Nova internação”.'}
              </p>
              {botoes('Desfazer desfecho')}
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
              {avisoLeito}
              {botoes('Internar')}
            </form>
          )}
          {corrigido && aberto === null && (
            <p className="sucesso" role="status">
              Correção salva.
            </p>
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
