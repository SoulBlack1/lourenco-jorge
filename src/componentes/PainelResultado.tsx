import {
  formatarNumero,
  posicaoNaRegua,
  reguaDeFaixas,
  type Progresso,
} from '../escalas/apresentacao';
import type { ResultadoPontuacao } from '../escalas/pontuacao';
import { pontuacaoMinima } from '../escalas/pontuacao';
import type { DefinicaoEscala } from '../escalas/tipos';

interface Props {
  escala: DefinicaoEscala;
  resultado: ResultadoPontuacao;
  progresso: Progresso;
  /** Quantos itens desta escala têm texto ainda não conferido na ficha oficial. */
  itensAConferir: number;
  temRespostas: boolean;
  onProximoPendente: () => void;
  onLimpar: () => void;
  confirmandoLimpar: boolean;
  onCancelarLimpar: () => void;
}

/** Valor principal do resultado, com a mesma regra de exibição da tela anterior. */
export function valorResultado(escala: DefinicaoEscala, resultado: ResultadoPontuacao) {
  const modo = escala.pontuacao?.modo ?? 'soma';
  if (modo === 'regra') {
    if (!resultado.completa) return { principal: 'Aguardando', complemento: 'respostas' };
    if (resultado.faixa) return { principal: resultado.faixa.texto, complemento: '', texto: true };
    const de = pontuacaoMinima(escala) === 0 && resultado.maximo !== null && resultado.maximo > 1 ? `de ${resultado.maximo}` : '';
    return { principal: formatarNumero(resultado.total), complemento: de };
  }
  const complemento =
    resultado.maximo === null
      ? (escala.unidade ?? '')
      : pontuacaoMinima(escala) === 0
        ? `de ${resultado.maximo}`
        : '';
  return { principal: formatarNumero(resultado.total), complemento };
}

export function PainelResultado({
  escala,
  resultado,
  progresso,
  itensAConferir,
  temRespostas,
  onProximoPendente,
  onLimpar,
  confirmandoLimpar,
  onCancelarLimpar,
}: Props) {
  const modo = escala.pontuacao?.modo ?? 'soma';
  const rotulo = modo === 'soma' ? 'Escore' : 'Resultado';
  const valor = valorResultado(escala, resultado);
  const parcial = !resultado.completa && modo !== 'regra';
  const regua = reguaDeFaixas(escala);
  const posicao = temRespostas ? posicaoNaRegua(escala, resultado.total) : null;
  const pendentes = resultado.itensPendentes.length;
  const soOpcionais = progresso.obrigatorios === 0;

  return (
    <section className="painel-resultado" aria-labelledby="titulo-resultado">
      <div className="painel-topo">
        <h2 id="titulo-resultado" className="painel-rotulo">
          {rotulo}
          {parcial && <span className="selo selo-parcial">parcial</span>}
        </h2>
        <p className={`painel-valor${valor.texto ? ' texto' : ''}${resultado.completa ? ' completo' : ''}`} aria-live="polite" aria-atomic="true">
          <strong>{valor.principal}</strong>
          {valor.complemento && <span className="painel-complemento"> {valor.complemento}</span>}
        </p>
        {resultado.completa && resultado.faixa && modo !== 'regra' && (
          <p className="painel-faixa" aria-live="polite">
            {resultado.faixa.texto}
          </p>
        )}
      </div>

      <div className="progresso">
        <div className="progresso-texto">
          {soOpcionais ? (
            <span>
              {progresso.respondidos} de {progresso.total} itens respondidos · todos opcionais
            </span>
          ) : (
            <span>
              {progresso.obrigatoriosRespondidos} de {progresso.obrigatorios} itens obrigatórios
            </span>
          )}
        </div>
        <div
          className="barra-progresso"
          role="progressbar"
          aria-label="Itens respondidos"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={Math.round(progresso.fracao * 100)}
        >
          <span style={{ width: `${progresso.fracao * 100}%` }} />
        </div>
        {pendentes > 0 ? (
          <button type="button" className="botao botao-primario largo" onClick={onProximoPendente}>
            Ir para o próximo item pendente ({pendentes})
          </button>
        ) : (
          <p className="tudo-respondido">Todos os itens obrigatórios respondidos.</p>
        )}
      </div>

      {regua && (
        <div className="regua" aria-hidden="true">
          <div className="regua-trilho">
            <div className="regua-faixas">
            {regua.map((s, i) => (
              <span
                key={s.faixa.texto}
                className={`regua-segmento tom-${i % 4}${resultado.completa && resultado.faixa === s.faixa ? ' ativo' : ''}`}
                style={{ left: `${s.inicio}%`, width: `${s.largura}%` }}
              />
            ))}
            </div>
            {posicao !== null && (
              <span className={resultado.completa ? 'regua-marcador' : 'regua-marcador parcial'} style={{ left: `${posicao}%` }} />
            )}
          </div>
        </div>
      )}

      {escala.interpretacao.faixas.length > 0 && modo !== 'regra' && (
        <ul className="faixas" aria-label="Faixas de interpretação">
          {[...escala.interpretacao.faixas]
            .sort((a, b) => a.minimo - b.minimo)
            .map((f) => {
              const ativa = resultado.completa && resultado.faixa === f;
              return (
                <li key={f.texto} className={ativa ? 'ativa' : undefined} aria-current={ativa ? 'true' : undefined}>
                  <span className="faixa-intervalo">
                    {f.minimo === f.maximo ? formatarNumero(f.minimo) : `${formatarNumero(f.minimo)} a ${formatarNumero(f.maximo)}`}
                  </span>
                  <span>{f.texto}</span>
                </li>
              );
            })}
        </ul>
      )}

      {itensAConferir > 0 && (
        <p className="painel-conferir">
          <strong>{itensAConferir === 1 ? '1 item' : `${itensAConferir} itens`}</strong> com texto a conferir na ficha oficial.
        </p>
      )}

      <details className="painel-interpretacao">
        <summary>Como interpretar</summary>
        <p>{escala.interpretacao.resumo}</p>
        {escala.interpretacao.notas.length > 0 && (
          <ul className="notas">
            {escala.interpretacao.notas.map((n) => (
              <li key={n}>{n}</li>
            ))}
          </ul>
        )}
      </details>

      <div className="painel-acoes">
        {confirmandoLimpar ? (
          <div className="confirmar-limpar" role="group" aria-label="Confirmar limpeza">
            <span>Apagar todas as respostas?</span>
            <button type="button" className="botao botao-perigo" onClick={onLimpar}>
              Apagar
            </button>
            <button type="button" className="botao" onClick={onCancelarLimpar}>
              Manter
            </button>
          </div>
        ) : (
          <button type="button" className="botao botao-discreto" onClick={onLimpar} disabled={!temRespostas}>
            Limpar respostas
          </button>
        )}
      </div>
    </section>
  );
}
