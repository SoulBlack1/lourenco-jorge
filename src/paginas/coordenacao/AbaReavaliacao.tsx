import { useState } from 'react';
import { ErroCarregar } from '../../componentes/ErroCarregar';
import { escalas } from '../../escalas/registro';
import type { DefinicaoEscala } from '../../escalas/tipos';
import { mensagemDe } from '../../lib/erros';
import { useBackendAtivo, useCarregar } from '../../lib/sessao';
import { Botao } from '../../componentes/ui';

function LinhaIntervalo({ escala, atual, onSalvo }: { escala: DefinicaoEscala; atual: number | undefined; onSalvo: () => void }) {
  const backend = useBackendAtivo();
  const [texto, setTexto] = useState(atual === undefined ? '' : String(atual));
  const [mensagem, setMensagem] = useState<{ ok: boolean; texto: string } | null>(null);
  const mudou = texto.trim() !== (atual === undefined ? '' : String(atual));

  async function salvar() {
    try {
      await backend?.definirIntervalo(escala.id, texto.trim() === '' ? null : Number(texto));
      setMensagem({ ok: true, texto: 'Salvo.' });
      onSalvo();
    } catch (e) {
      setMensagem({ ok: false, texto: mensagemDe(e, 'Não foi possível salvar.') });
    }
  }

  return (
    <li>
      <form
        className="linha-intervalo"
        noValidate
        onSubmit={(e) => {
          e.preventDefault();
          void salvar();
        }}
      >
        <label htmlFor={`horas-${escala.id}`}>{escala.sigla ? `${escala.sigla} · ${escala.nome}` : escala.nome}</label>
        <span className="acoes-linha">
          <input
            id={`horas-${escala.id}`}
            type="number"
            inputMode="numeric"
            min={1}
            max={2160}
            value={texto}
            onChange={(e) => {
              setTexto(e.target.value);
              setMensagem(null);
            }}
            placeholder="sem prazo"
          />
          horas
          {/* Só aparece quando há o que salvar, mas o lugar fica guardado para a linha não pular. */}
          <span className={mudou ? undefined : 'guarda-lugar'}>
            <Botao type="submit" disabled={!mudou}>
              Salvar
            </Botao>
          </span>
        </span>
        {mensagem && (
          <span className={mensagem.ok ? 'sucesso' : 'erro'} role="status">
            {mensagem.texto}
          </span>
        )}
      </form>
    </li>
  );
}

export function AbaReavaliacao() {
  const intervalos = useCarregar((b) => b.listarIntervalos(), []);
  return (
    <>
      <p>
        De quantas em quantas horas reavaliar cada escala. O prazo conta da última avaliação válida de cada paciente internado e só vale para
        escalas que ele já tem. Deixe em branco para não ter prazo. O app não sugere intervalos: eles vêm do protocolo da unidade.
      </p>
      <ErroCarregar erro={intervalos.erro} onTentar={intervalos.atualizar} />
      {intervalos.dados && (
        <ul className="lista-intervalos secao">
          {escalas.map((e) => (
            <LinhaIntervalo key={e.id} escala={e} atual={intervalos.dados![e.id]} onSalvo={intervalos.atualizar} />
          ))}
        </ul>
      )}
    </>
  );
}
