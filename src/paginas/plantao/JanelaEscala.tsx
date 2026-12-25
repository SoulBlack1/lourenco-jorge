import { useLayoutEffect, useRef, useState } from 'react';
import { Citacao } from '../../componentes/Citacao';
import { FormularioEscala } from '../../componentes/FormularioEscala';
import { escalaCombinaComBusca } from '../../escalas/apresentacao';
import { catalogo } from '../../escalas/categorias';
import { buscarEscala } from '../../escalas/registro';
import type { EscalaNoPlantao } from '../../formularios/plantao';
import type { FonteEscala } from '../../formularios/reaproveitar';
import { abrirJanela } from '../../lib/movimento';
import { useConferencias } from '../../lib/conferencias';
import { quandoFoi, textoEscala } from './EscalasDoPlantao';
import { Aviso, Botao } from '../../componentes/ui';

interface Props {
  /** Id da escala ou `escolher`, para a lista com todas. */
  aberta: string;
  paciente: { id: string; prontuario: string; leito: string | null };
  escalas: Record<string, EscalaNoPlantao>;
  hoje: string;
  onEscolher: (id: string) => void;
  onFechar: () => void;
  onSalvo: (escalaId: string) => void;
  fonte: FonteEscala;
  /** Lançamento em sequência: quantas ainda faltam depois desta e como pular. */
  sequencia?: { faltam: number; aviso: string | null; onPular: () => void };
}

/** Lançamento de escala por cima da ficha de plantão, que continua aberta e com o que foi digitado. */
export function JanelaEscala({ aberta, paciente, escalas, hoje, onEscolher, onFechar, onSalvo, fonte, sequencia }: Props) {
  const janela = useRef<HTMLDialogElement>(null);
  const titulo = useRef<HTMLHeadingElement>(null);
  const abertaAntes = useRef(aberta);
  const [busca, setBusca] = useState('');
  const { pendentes } = useConferencias();
  const escala = buscarEscala(aberta);
  useLayoutEffect(() => {
    const d = janela.current;
    d?.showModal();
    if (d) abrirJanela(d);
    return () => d?.close();
  }, []);
  useLayoutEffect(() => {
    janela.current?.scrollTo(0, 0);
    // O botão tocado sumiu com a tela anterior da janela: o foco recomeça no nome da escala.
    if (abertaAntes.current !== aberta) titulo.current?.focus({ preventScroll: true });
    abertaAntes.current = aberta;
  }, [aberta]);

  const grupos = catalogo()
    .map((g) => ({ ...g, escalas: g.escalas.filter((e) => escalaCombinaComBusca(e, busca)) }))
    .filter((g) => g.escalas.length > 0);
  const aConferir = escala ? pendentes(escala).length : 0;

  return (
    <dialog
      ref={janela}
      className="janela-escala"
      aria-labelledby="titulo-janela"
      onCancel={(e) => {
        e.preventDefault();
        onFechar();
      }}
    >
      <header className="janela-topo">
        <div>
          <p className="rotulo-secao">
            Passagem de plantão · {paciente.leito ? `leito ${paciente.leito.replace(/^leito\s+/i, '')}` : paciente.prontuario}
          </p>
          <h2 id="titulo-janela" ref={titulo} tabIndex={-1}>{escala ? escala.nome : 'Escolha a escala'}</h2>
        </div>
        <div className="acoes-linha">
          {sequencia && (
            <Botao onClick={sequencia.onPular}>
              {sequencia.faltam > 0 ? 'Pular esta' : 'Pular e terminar'}
            </Botao>
          )}
          <Botao onClick={onFechar}>
            Voltar à ficha
          </Botao>
        </div>
      </header>
      <div className="janela-corpo">
        {escala ? (
          <>
            {sequencia?.aviso && (
              <p className="sucesso" role="status">
                {sequencia.aviso}
              </p>
            )}
            {sequencia && <p className="dica">{sequencia.faltam === 0 ? 'Última da sequência.' : `Depois desta, ${sequencia.faltam === 1 ? 'falta 1' : `faltam ${sequencia.faltam}`}.`}</p>}
            <p className="dica">{escala.descricao}</p>
            {aConferir > 0 && (
              <Aviso className="aviso-conferir">
                {aConferir === 1 ? '1 item tem' : `${aConferir} itens têm`} redação em português ainda não conferida na ficha oficial.
              </Aviso>
            )}
            {escala.avisos?.map((a) => (
              <Aviso key={a}>
                {a}
              </Aviso>
            ))}
            <FormularioEscala key={escala.id} escala={escala} pacienteFixo={paciente} fonte={fonte} onSalvo={onSalvo} />
            <Citacao escala={escala} />
          </>
        ) : (
          <>
            <label className="busca">
              <span className="visualmente-oculto">Buscar escala</span>
              <input type="search" placeholder="Buscar por nome ou sigla" value={busca} onChange={(e) => setBusca(e.target.value)} />
            </label>
            {grupos.length === 0 && <p role="status">Nenhuma escala com esse nome.</p>}
            {grupos.map((g) => (
              <section key={g.categoria.id} className="grupo">
                <div className="grupo-cabecalho">
                  <h3>{g.categoria.nome}</h3>
                </div>
                <ul className="lista-escolha">
                  {g.escalas.map((e) => {
                    const ultima = escalas[e.id];
                    return (
                      <li key={e.id}>
                        <button type="button" onClick={() => onEscolher(e.id)}>
                          <span>
                            {e.sigla && <strong>{e.sigla} · </strong>}
                            {e.nome}
                          </span>
                          {ultima && (
                            <span className="dica">
                              {textoEscala(e.id, ultima)} · {quandoFoi(ultima.em, hoje).texto}
                            </span>
                          )}
                        </button>
                      </li>
                    );
                  })}
                </ul>
              </section>
            ))}
          </>
        )}
      </div>
    </dialog>
  );
}
