import { useEffect, useRef } from 'react';
import {
  formatarNumero,
  posicaoNaRegua,
  reguaDeFaixas,
  type Progresso,
} from '../escalas/apresentacao';
import type { ResultadoPontuacao } from '../escalas/pontuacao';
import { pontuacaoMinima } from '../escalas/pontuacao';
import type { DefinicaoEscala } from '../escalas/tipos';
import { useRealce } from '../lib/movimento';
import { Botao, Selo } from './ui';

interface Props {
  escala: DefinicaoEscala;
  resultado: ResultadoPontuacao;
  progresso: Progresso;
  /** Quantos itens desta escala têm texto ainda não conferido na ficha oficial. */
  itensAConferir: number;
  temRespostas: boolean;
  /** Itens marcados como não testados. */
  naoTestados: number;
  onProximoPendente: () => void;
  onLimpar: () => void;
  confirmandoLimpar: boolean;
  onCancelarLimpar: () => void;
}

/** Resultado em uma linha, para o leitor de tela e para a confirmação de que salvou. */
export function resultadoEmTexto(escala: DefinicaoEscala, resultado: ResultadoPontuacao, naoTestados: number): string {
  const v = valorResultado(escala, resultado);
  const partes = [[v.principal, v.complemento].filter(Boolean).join(' ')];
  if (resultado.faixa && escala.pontuacao?.modo !== 'regra') partes.push(resultado.faixa.texto.replace(/\.$/, ''));
  if (naoTestados > 0) partes.push(textoNaoTestados(naoTestados, escala));
  return `${partes.join('. ')}.`;
}

export function textoNaoTestados(n: number, escala?: DefinicaoEscala): string {
  const r = escala?.rotuloSemResposta;
  return n === 1 ? (r?.um ?? '1 item não testado') : `${n} ${r?.varios ?? 'itens não testados'}`;
}

/** "Escore" só onde há um; medida, regra e checklist têm outro nome. */
export function rotuloDoResultado(escala: DefinicaoEscala): string {
  return escala.rotuloResultado ?? ((escala.pontuacao?.modo ?? 'soma') === 'soma' ? 'Escore' : 'Resultado');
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
  naoTestados,
  onProximoPendente,
  onLimpar,
  confirmandoLimpar,
  onCancelarLimpar,
}: Props) {
  const modo = escala.pontuacao?.modo ?? 'soma';
  const rotulo = rotuloDoResultado(escala);
  const valor = valorResultado(escala, resultado);
  const numero = useRealce<HTMLElement>(valor.principal);
  const parcial = !resultado.completa && modo !== 'regra';
  const regua = reguaDeFaixas(escala);
  const posicao = temRespostas ? posicaoNaRegua(escala, resultado.total) : null;
  const pendentes = resultado.itensPendentes.length;
  const manter = useRef<HTMLButtonElement>(null);
  const titulo = useRef<HTMLHeadingElement>(null);
  const confirmavaAntes = useRef(false);
  // O botão que tinha o foco some da tela; o foco vai para um lugar previsível.
  useEffect(() => {
    if (confirmandoLimpar) manter.current?.focus();
    else if (confirmavaAntes.current && (document.activeElement === document.body || !document.activeElement)) titulo.current?.focus();
    confirmavaAntes.current = confirmandoLimpar;
  }, [confirmandoLimpar]);

  return (
    <section className="painel-resultado" aria-labelledby="titulo-resultado">
      <div className="painel-topo">
        <h2 id="titulo-resultado" ref={titulo} tabIndex={-1} className="painel-rotulo">
          {rotulo}
          {parcial && <Selo className="selo-parcial">parcial</Selo>}
        </h2>
        <p className={`painel-valor${valor.texto ? ' texto' : ''}${resultado.completa ? ' completo' : ''}`}>
          <strong ref={numero}>{valor.principal}</strong>
          {valor.complemento && <span className="painel-complemento"> {valor.complemento}</span>}
        </p>
        {resultado.completa && resultado.faixa && modo !== 'regra' && (
          <p className="painel-faixa">
            {resultado.faixa.texto}
          </p>
        )}
        {naoTestados > 0 && <p className="dica">{textoNaoTestados(naoTestados, escala)}{escala.rotuloSemResposta ? '.' : ': não somam ponto.'}</p>}
        {/* Sempre na tela: região viva que nasce já com o texto pode não ser lida. */}
        <p className="visualmente-oculto" role="status">
          {temRespostas && `${rotulo}${parcial ? ' parcial' : ''}: ${resultadoEmTexto(escala, resultado, naoTestados)}`}
        </p>
      </div>

      <div className="progresso">
        <div className="progresso-texto">
          <span>
            {progresso.obrigatoriosRespondidos} de {progresso.obrigatorios} itens obrigatórios
          </span>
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
          <Botao tom="primario" largo onClick={onProximoPendente}>
            Ir para o próximo item pendente ({pendentes})
          </Botao>
        ) : resultado.completa ? (
          <p className="tudo-respondido">Todos os itens obrigatórios respondidos.</p>
        ) : (
          <p className="dica">Nenhum item testado: não há resultado para gravar.</p>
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
            <Botao tom="perigo" onClick={onLimpar}>
              Apagar
            </Botao>
            <Botao ref={manter} onClick={onCancelarLimpar}>
              Manter
            </Botao>
          </div>
        ) : (
          <Botao tom="discreto" onClick={onLimpar} disabled={!temRespostas}>
            Limpar respostas
          </Botao>
        )}
      </div>
    </section>
  );
}
