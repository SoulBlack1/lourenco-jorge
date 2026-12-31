import { useRef, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { ErroCarregar } from '../../componentes/ErroCarregar';
import { itensAConferir } from '../../escalas/apresentacao';
import { versaoDoItem } from '../../escalas/edicao';
import { ehNumerico } from '../../escalas/pontuacao';
import { escalasEmUso } from '../../escalas/registro';
import type { DefinicaoEscala, ItemEscala } from '../../escalas/tipos';
import { useConferencias } from '../../lib/conferencias';
import { mensagemDe } from '../../lib/erros';
import { useBackendAtivo } from '../../lib/sessao';
import { Botao, Progresso } from '../../componentes/ui';

const aConferir = () => escalasEmUso().filter((e) => itensAConferir(e).length > 0);

function CartaoItem({ escala, item, fonte, onFonte }: { escala: DefinicaoEscala; item: ItemEscala; fonte: string; onFonte: () => void }) {
  const backend = useBackendAtivo();
  const { conferenciaDe, atualizar } = useConferencias();
  const atual = conferenciaDe(escala, item.id);
  const [aberto, setAberto] = useState(!atual);
  const [divergencia, setDivergencia] = useState<string | null>(null);
  const [erro, setErro] = useState<string | null>(null);
  const [salvando, setSalvando] = useState(false);

  async function registrar(situacao: 'confere' | 'diverge', e?: FormEvent) {
    e?.preventDefault();
    if (!backend) return;
    // Sem a fonte não há registro: leva ao campo, que explica o que falta.
    if (fonte.trim().length < 5) return onFonte();
    setSalvando(true);
    setErro(null);
    try {
      await backend.registrarConferencia({ escalaId: escala.id, escalaVersao: versaoDoItem(escala, item.id), itemId: item.id, situacao, fonte, observacao: divergencia });
      setDivergencia(null);
      setAberto(false);
      atualizar();
    } catch (falha) {
      setErro(mensagemDe(falha, 'Não foi possível registrar.'));
    } finally {
      setSalvando(false);
    }
  }

  return (
    <li className="secao">
      <h2>
        {item.numero}. {item.enunciado}
      </h2>
      {item.instrucao && <p className="dica">{item.instrucao}</p>}
      {ehNumerico(item) ? (
        <p>
          Valor de {item.minimo} a {item.maximo} {item.unidade}
        </p>
      ) : (
        <ul className="opcoes-conferir">
          {item.opcoes.map((o) => (
            <li key={o.pontos}>
              <strong>{o.pontos}</strong> {o.rotulo}
              {o.descricao && <span className="dica"> {o.descricao}</span>}
            </li>
          ))}
        </ul>
      )}
      {atual && (
        <p className={atual.situacao === 'confere' ? 'sucesso' : 'erro'}>
          {atual.situacao === 'confere' ? 'Confere' : 'Diverge'} · {atual.conferidoPor}, {new Date(atual.conferidoEm).toLocaleDateString('pt-BR')} · {atual.fonte}
          {atual.observacao && ` · ${atual.observacao}`}
        </p>
      )}
      {!aberto ? (
        <Botao onClick={() => setAberto(true)}>
          Conferir de novo
        </Botao>
      ) : divergencia === null ? (
        <div className="acoes-linha">
          <Botao tom="primario" disabled={salvando} onClick={() => void registrar('confere')}>
            Igual à ficha
          </Botao>
          <Botao disabled={salvando} onClick={() => setDivergencia('')}>
            Está diferente
          </Botao>
        </div>
      ) : (
        <form className="form-anular" onSubmit={(e) => void registrar('diverge', e)} noValidate>
          <label>
            O que está diferente
            <textarea value={divergencia} onChange={(e) => setDivergencia(e.target.value)} rows={2} maxLength={1000} autoFocus />
          </label>
          <div className="acoes-linha">
            <Botao tom="primario" type="submit" disabled={salvando}>
              Registrar divergência
            </Botao>
            <Botao onClick={() => setDivergencia(null)}>
              Cancelar
            </Botao>
          </div>
        </form>
      )}
      {erro && (
        <p className="erro" role="alert">
          {erro}
        </p>
      )}
    </li>
  );
}

/** Conferir os textos com a ficha oficial, item a item, com registro de quem conferiu e em que fonte. */
export function AbaConferencia() {
  const { pendentes, erro, atualizar } = useConferencias();
  const PENDENTES = aConferir();
  const [id, setId] = useState(PENDENTES[0]!.id);
  const [fontes, setFontes] = useState<Record<string, string>>({});
  const [faltaFonte, setFaltaFonte] = useState(false);
  const campoFonte = useRef<HTMLInputElement>(null);
  const semFonte = faltaFonte && (fontes[id] ?? '').trim().length < 5;
  const escala = PENDENTES.find((e) => e.id === id) ?? PENDENTES[0]!;
  const total = PENDENTES.reduce((n, e) => n + itensAConferir(e).length, 0);
  const faltam = PENDENTES.reduce((n, e) => n + pendentes(e).length, 0);
  return (
    <>
      <p>
        Abra a ficha oficial ao lado e compare o texto, as opções e os pontos de cada item. O registro guarda seu nome, a data e a fonte. Item
        com divergência continua marcado “a conferir” para a equipe até o texto ser corrigido em <Link to="/coordenacao?aba=textos">Editar textos</Link>.
      </p>
      <Progresso nome="Itens conferidos" valor={total - faltam} total={total} />
      <ErroCarregar erro={erro} onTentar={atualizar} />
      <div className="salvar">
        <label>
          Escala
          <select value={id} onChange={(e) => setId(e.target.value)}>
            {PENDENTES.map((e) => (
              <option key={e.id} value={e.id}>
                {e.nome} ({pendentes(e).length === 0 ? 'conferida' : `faltam ${pendentes(e).length}`})
              </option>
            ))}
          </select>
        </label>
        <label>
          Fonte que você está usando
          <input ref={campoFonte} aria-invalid={semFonte || undefined} aria-describedby="fonte-falta" value={fontes[id] ?? ''} onChange={(e) => setFontes({ ...fontes, [id]: e.target.value })} placeholder="Ex.: ficha oficial da VCU, p. 1" maxLength={300} />
          <small id="fonte-falta" className={semFonte ? 'erro' : undefined} role={semFonte ? 'alert' : undefined}>
            {semFonte ? 'Escreva a fonte antes de conferir os itens.' : 'Vale para todos os itens desta escala.'}
          </small>
        </label>
      </div>
      <ul className="lista-conferir">
        {itensAConferir(escala).map((i) => (
          <CartaoItem key={`${escala.id}-${versaoDoItem(escala, i.id)}-${i.id}`} escala={escala} item={i} fonte={fontes[id] ?? ''} onFonte={() => {
              setFaltaFonte(true);
              campoFonte.current?.focus();
            }} />
        ))}
      </ul>
    </>
  );
}
