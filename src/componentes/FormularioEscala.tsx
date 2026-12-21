import { useMemo, useState } from 'react';
import { calcularPontuacao, ehNumerico, pontuacaoMinima, todosOsItens } from '../escalas/pontuacao';
import type { DefinicaoEscala, Respostas } from '../escalas/tipos';
import { salvarAvaliacao } from '../lib/avaliacoes';
import { supabaseConfigurado } from '../lib/supabase';

function formatarNumero(n: number): string {
  const texto = Number.isInteger(n) ? String(Math.abs(n)) : Math.abs(n).toLocaleString('pt-BR', { maximumFractionDigits: 1 });
  return n < 0 ? `−${texto}` : texto;
}

export function FormularioEscala({ escala }: { escala: DefinicaoEscala }) {
  const [respostas, setRespostas] = useState<Respostas>({});
  /** Texto digitado nos campos numéricos, para aceitar valores parciais como "12,". */
  const [rascunhos, setRascunhos] = useState<Record<string, string>>({});
  const [pacienteRef, setPacienteRef] = useState('');
  const [observacoes, setObservacoes] = useState('');
  const [status, setStatus] = useState<{ tipo: 'ok' | 'erro'; texto: string } | null>(null);
  const [salvando, setSalvando] = useState(false);

  const resultado = useMemo(() => calcularPontuacao(escala, respostas), [escala, respostas]);

  function responder(itemId: string, pontos: number) {
    setRespostas((atual) => ({ ...atual, [itemId]: pontos }));
    setStatus(null);
  }

  const itensNumericos = useMemo(
    () => new Map(todosOsItens(escala).filter(ehNumerico).map((i) => [i.id, i])),
    [escala],
  );

  const erroCampo = useMemo(() => {
    const erros: Record<string, string> = {};
    for (const [id, texto] of Object.entries(rascunhos)) {
      const item = itensNumericos.get(id);
      if (!item || texto.trim() === '') continue;
      const valor = Number(texto.replace(',', '.'));
      if (!Number.isFinite(valor) || valor < item.minimo || valor > item.maximo) {
        erros[id] = `Use um valor entre ${item.minimo} e ${item.maximo}.`;
      }
    }
    return erros;
  }, [rascunhos, itensNumericos]);

  function digitar(itemId: string, texto: string) {
    setRascunhos((atual) => ({ ...atual, [itemId]: texto }));
    setStatus(null);
    const item = itensNumericos.get(itemId);
    const valor = Number(texto.replace(',', '.'));
    setRespostas((atual) => {
      const proximo = { ...atual };
      if (item && texto.trim() !== '' && Number.isFinite(valor) && valor >= item.minimo && valor <= item.maximo) {
        proximo[itemId] = valor;
      } else {
        delete proximo[itemId];
      }
      return proximo;
    });
  }

  async function salvar() {
    setSalvando(true);
    setStatus(null);
    try {
      await salvarAvaliacao({ escala, respostas, pacienteRef, observacoes });
      setStatus({ tipo: 'ok', texto: 'Avaliação salva.' });
      setRespostas({});
      setRascunhos({});
      setObservacoes('');
    } catch (e) {
      setStatus({ tipo: 'erro', texto: e instanceof Error ? e.message : 'Não foi possível salvar.' });
    } finally {
      setSalvando(false);
    }
  }

  return (
    <form className="formulario" onSubmit={(e) => e.preventDefault()}>
      {escala.dominios.map((dominio) => (
        <fieldset key={dominio.id} className="dominio">
          <legend>{dominio.nome}</legend>
          {dominio.itens.map((item) => (
            <div key={item.id} className="item" role="radiogroup" aria-labelledby={`rotulo-${item.id}`}>
              <p id={`rotulo-${item.id}`} className="enunciado">
                <span className="numero">{item.numero}.</span> {item.enunciado}
                {!item.textoConferido && (
                  <span className="selo-pendente" title="Texto ainda não conferido com a ficha oficial">
                    conferir na ficha oficial
                  </span>
                )}
              </p>
              {item.instrucao && <p className="instrucao">{item.instrucao}</p>}
              {ehNumerico(item) ? (
                <label className="campo-numero">
                  <input
                    type="number"
                    inputMode="decimal"
                    min={item.minimo}
                    max={item.maximo}
                    step={item.passo}
                    value={rascunhos[item.id] ?? ''}
                    onChange={(e) => digitar(item.id, e.target.value)}
                    aria-invalid={erroCampo[item.id] ? true : undefined}
                  />
                  <span>{item.unidade}</span>
                  {item.opcional && <span className="opcional">opcional</span>}
                  {erroCampo[item.id] && <span className="erro">{erroCampo[item.id]}</span>}
                </label>
              ) : (
                <div className="opcoes">
                  {item.opcoes.map((opcao) => (
                    <label key={opcao.pontos} className={respostas[item.id] === opcao.pontos ? 'opcao marcada' : 'opcao'}>
                      <input
                        type="radio"
                        name={item.id}
                        value={opcao.pontos}
                        checked={respostas[item.id] === opcao.pontos}
                        onChange={() => responder(item.id, opcao.pontos)}
                      />
                      <span className="rotulo">
                        {opcao.rotulo} <span className="pontos">({opcao.pontos})</span>
                      </span>
                      {opcao.descricao && <span className="descricao">{opcao.descricao}</span>}
                    </label>
                  ))}
                </div>
              )}
            </div>
          ))}
        </fieldset>
      ))}

      <div className="resultado" aria-live="polite">
        {escala.pontuacao?.modo === 'regra' ? (
          <p className="total">
            Resultado:{' '}
            <strong>
              {resultado.completa
                ? (resultado.faixa?.texto ?? formatarNumero(resultado.total))
                : 'aguardando respostas'}
            </strong>
          </p>
        ) : (
          <p className="total">
            {escala.pontuacao?.modo === 'item' ? 'Resultado' : 'Escore'}:{' '}
            <strong>{formatarNumero(resultado.total)}</strong>
            {resultado.maximo === null
              ? ` ${escala.unidade ?? ''}`
              : pontuacaoMinima(escala) === 0
                ? ` de ${resultado.maximo}`
                : ''}
          </p>
        )}
        {!resultado.completa && <p className="pendentes">Faltam {resultado.itensPendentes.length} itens.</p>}
        {resultado.faixa && escala.pontuacao?.modo !== 'regra' && <p>{resultado.faixa.texto}</p>}
        <p className="interpretacao">{escala.interpretacao.resumo}</p>
        <ul className="notas">
          {escala.interpretacao.notas.map((n) => (
            <li key={n}>{n}</li>
          ))}
        </ul>
      </div>

      <div className="salvar">
        <label>
          Identificador do paciente (prontuário)
          <input value={pacienteRef} onChange={(e) => setPacienteRef(e.target.value)} autoComplete="off" />
        </label>
        <label>
          Observações
          <textarea value={observacoes} onChange={(e) => setObservacoes(e.target.value)} rows={2} />
        </label>
        <button type="button" onClick={salvar} disabled={!supabaseConfigurado || !resultado.completa || salvando}>
          {salvando ? 'Salvando…' : 'Salvar avaliação'}
        </button>
        {!supabaseConfigurado && (
          <p className="aviso">O banco ainda não está configurado. O cálculo funciona, mas a avaliação não é salva.</p>
        )}
        {status && <p className={status.tipo === 'ok' ? 'sucesso' : 'erro'}>{status.texto}</p>}
      </div>
    </form>
  );
}
