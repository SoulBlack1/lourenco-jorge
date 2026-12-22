import { formatarNumero, formatarPontosOpcao, layoutOpcoes, passoNumerico } from '../escalas/apresentacao';
import type { ItemNumerico, ItemOpcoes } from '../escalas/tipos';
import type { Conferencia } from '../lib/tipos-dados';

interface CabecalhoProps {
  numero: string;
  enunciado: string;
  rotuloId: string;
  textoConferido: boolean;
  /** Conferência registrada pela coordenação nesta versão da escala. */
  conferencia?: Conferencia;
  respondido: boolean;
  opcional?: boolean;
  instrucao?: string;
  /** De onde veio a resposta, quando foi o app que preencheu. */
  origem?: string;
}

/** Número, enunciado, selos (conferência, opcional, respondido) e instrução do item. */
function CabecalhoItem({ numero, enunciado, rotuloId, textoConferido, conferencia, respondido, opcional, instrucao, origem }: CabecalhoProps) {
  return (
    <div className="item-cabecalho">
      <span className={respondido ? 'item-numero respondido' : 'item-numero'} aria-hidden="true">
        {respondido ? (
          <svg viewBox="0 0 16 16" width="14" height="14" focusable="false">
            <path d="M3 8.5l3.2 3L13 4.5" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        ) : (
          numero
        )}
      </span>
      <div className="item-texto">
        <p id={rotuloId} className="enunciado">
          <span className="visualmente-oculto">Item {numero}. </span>
          {enunciado}
          {respondido && <span className="visualmente-oculto"> (respondido)</span>}
        </p>
        <div className="selos">
          {origem && <span className="selo selo-automatico">Preenchido pelo app. {origem}. Confira.</span>}
          {!textoConferido && conferencia?.situacao === 'confere' && (
            <span className="selo selo-alta" title={`Fonte: ${conferencia.fonte}`}>
              conferido por {conferencia.conferidoPor} em {new Date(conferencia.conferidoEm).toLocaleDateString('pt-BR')}
            </span>
          )}
          {!textoConferido && conferencia?.situacao === 'diverge' && (
            <span className="selo selo-anulada">texto diferente da ficha: {conferencia.observacao}</span>
          )}
          {!textoConferido && !conferencia && (
            <span className="selo selo-pendente" title="Texto ainda não conferido com a ficha oficial">
              conferir na ficha oficial
            </span>
          )}
          {opcional && <span className="selo selo-opcional">opcional</span>}
        </div>
        {instrucao && <p className="instrucao">{instrucao}</p>}
      </div>
    </div>
  );
}

interface CampoOpcoesProps {
  item: ItemOpcoes;
  conferencia?: Conferencia;
  valor: number | undefined;
  origem?: string;
  onEscolher: (pontos: number) => void;
  /** A escala tem pontos negativos (ex.: RASS): mostra o sinal de + nas opções positivas. */
  comSinal: boolean;
  destacarPendente: boolean;
  /** A legenda é igual à do item de cima: no celular, só o grau escolhido fica à vista. */
  legendaRepetida?: boolean;
}

export const legendaDaRegua = (item: ItemOpcoes) => (layoutOpcoes(item) === 'regua' ? item.opcoes.map((o) => `${o.rotulo} ${o.descricao ?? ''}`).join('|') : '');

export function CampoOpcoes({ item, conferencia, valor, origem, onEscolher, comSinal, destacarPendente, legendaRepetida }: CampoOpcoesProps) {
  const rotuloId = `rotulo-${item.id}`;
  const avisoId = `pendente-${item.id}`;
  const layout = layoutOpcoes(item);
  return (
    <div
      id={`item-${item.id}`}
      className={`item${destacarPendente ? ' pendente' : ''}${valor !== undefined ? ' com-resposta' : ''}`}
      role="radiogroup"
      aria-labelledby={rotuloId}
      aria-describedby={destacarPendente ? avisoId : undefined}
      aria-required={!item.opcional}
    >
      <CabecalhoItem
        numero={item.numero}
        enunciado={item.enunciado}
        rotuloId={rotuloId}
        textoConferido={item.textoConferido}
        conferencia={conferencia}
        respondido={valor !== undefined}
        opcional={item.opcional}
        instrucao={item.instrucao}
        origem={origem}
      />
      <div className={`opcoes ${layout}`}>
        {item.opcoes.map((opcao) => {
          const marcada = valor === opcao.pontos;
          return (
            <label key={opcao.pontos} className={marcada ? 'opcao marcada' : 'opcao'}>
              <input
                type="radio"
                name={item.id}
                value={opcao.pontos}
                checked={marcada}
                onChange={() => onEscolher(opcao.pontos)}
              />
              {layout === 'regua' ? (
                <>
                  <span className="rotulo">{opcao.rotulo}</span>
                  {opcao.descricao && <span className="visualmente-oculto">, {opcao.descricao}</span>}
                </>
              ) : (
                <>
                  <span className="opcao-linha">
                    <span className="rotulo">{opcao.rotulo}</span>
                    <span className="pontos">
                      {formatarPontosOpcao(opcao.pontos, comSinal)}
                      <span className="visualmente-oculto"> {Math.abs(opcao.pontos) === 1 ? 'ponto' : 'pontos'}</span>
                    </span>
                  </span>
                  {opcao.descricao && <span className="descricao">{opcao.descricao}</span>}
                </>
              )}
            </label>
          );
        })}
      </div>
      {layout === 'regua' && item.opcoes.some((o) => o.descricao) && (
        <div className={legendaRepetida ? 'regua-legendas repetida' : 'regua-legendas'} aria-hidden="true">
          {item.opcoes
            .filter((o) => o.descricao)
            .map((o) => (
              <span key={o.pontos} className={o.pontos === valor ? 'escolhida' : undefined}>
                <strong>{o.rotulo}</strong> {o.descricao}
              </span>
            ))}
        </div>
      )}
      {destacarPendente && (
        <p id={avisoId} className="aviso-pendente">
          Escolha uma opção.
        </p>
      )}
    </div>
  );
}

interface CampoNumericoProps {
  item: ItemNumerico;
  conferencia?: Conferencia;
  /** Texto digitado (aceita valores parciais como "12,"). */
  rascunho: string;
  valor: number | undefined;
  erro?: string;
  onDigitar: (texto: string) => void;
  destacarPendente: boolean;
}

export function CampoNumerico({ item, conferencia, rascunho, valor, erro, onDigitar, destacarPendente }: CampoNumericoProps) {
  const rotuloId = `rotulo-${item.id}`;
  const ajudaId = `ajuda-${item.id}`;
  const erroId = `erro-${item.id}`;
  const descritores = [ajudaId, erro || destacarPendente ? erroId : null].filter(Boolean).join(' ');

  function passo(direcao: 1 | -1) {
    onDigitar(String(passoNumerico(valor, direcao, item)));
  }

  return (
    <div id={`item-${item.id}`} className={`item${destacarPendente ? ' pendente' : ''}${valor !== undefined ? ' com-resposta' : ''}`}>
      <CabecalhoItem
        numero={item.numero}
        enunciado={item.enunciado}
        rotuloId={rotuloId}
        textoConferido={item.textoConferido}
        conferencia={conferencia}
        respondido={valor !== undefined}
        opcional={item.opcional}
        instrucao={item.instrucao}
      />
      <div className="campo-numero">
        <div className="campo-numero-linha">
          <button type="button" className="botao-passo" onClick={() => passo(-1)} aria-label={`Diminuir ${item.passo} ${item.unidade}`}>
            −
          </button>
          <span className="campo-numero-entrada">
            <input
              type="number"
              inputMode="decimal"
              min={item.minimo}
              max={item.maximo}
              step={item.passo}
              value={rascunho}
              onChange={(e) => onDigitar(e.target.value)}
              aria-labelledby={rotuloId}
              aria-describedby={descritores}
              aria-invalid={erro ? true : undefined}
              aria-required={!item.opcional}
              placeholder="—"
            />
            <span className="unidade">{item.unidade}</span>
          </span>
          <button type="button" className="botao-passo" onClick={() => passo(1)} aria-label={`Aumentar ${item.passo} ${item.unidade}`}>
            +
          </button>
        </div>
        <input
          type="range"
          className={valor === undefined ? 'deslizante vazio' : 'deslizante'}
          min={item.minimo}
          max={item.maximo}
          step={item.passo}
          value={valor ?? item.minimo}
          onChange={(e) => onDigitar(e.target.value)}
          aria-labelledby={rotuloId}
          aria-valuetext={valor === undefined ? 'sem valor' : `${formatarNumero(valor)} ${item.unidade}`}
        />
        <p id={ajudaId} className="limites">
          De {formatarNumero(item.minimo)} a {formatarNumero(item.maximo)} {item.unidade}
        </p>
        {erro ? (
          <p id={erroId} className="aviso-pendente" role="alert">
            {erro}
          </p>
        ) : (
          destacarPendente && (
            <p id={erroId} className="aviso-pendente">
              Informe o valor medido.
            </p>
          )
        )}
      </div>
    </div>
  );
}
