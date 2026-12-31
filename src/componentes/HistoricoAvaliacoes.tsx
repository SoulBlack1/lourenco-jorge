import { useRef, useState, type FormEvent } from 'react';
import { formatarNumero } from '../escalas/apresentacao';
import { formatarDataHora, rotuloDoValor } from '../escalas/evolucao';
import { itensSemResposta, respostasPorItem, textoSemResposta } from '../escalas/preenchimento';
import { buscarEscala, buscarEscalaNaVersao } from '../escalas/registro';
import { mensagemDe } from '../lib/erros';
import type { AvaliacaoSalva, Profissional } from '../lib/tipos-dados';
import { Botao, Selo } from './ui';
import './formulario-escala.css';

const POR_PAGINA = 50;

/** A mesma regra do banco: só quem avaliou ou a coordenação. */
export function podeAnular(a: AvaliacaoSalva, p: Profissional | undefined): boolean {
  return !!p && !a.anulacao && (a.avaliadorId === p.id || p.papel === 'coordenador');
}

function FormularioAnular({ descricao, onConfirmar, onCancelar }: { descricao: string; onConfirmar: (motivo: string) => Promise<void>; onCancelar: () => void }) {
  const [motivo, setMotivo] = useState('');
  const [erro, setErro] = useState<string | null>(null);
  const [salvando, setSalvando] = useState(false);

  async function enviar(e: FormEvent) {
    e.preventDefault();
    setSalvando(true);
    setErro(null);
    try {
      await onConfirmar(motivo);
    } catch (falha) {
      setErro(mensagemDe(falha, 'Não foi possível anular.'));
      setSalvando(false);
    }
  }

  return (
    <form className="form-anular largura-visivel" onSubmit={enviar} aria-label={`Anular ${descricao}`} noValidate>
      <label>
        Motivo da anulação de {descricao}
        <textarea value={motivo} onChange={(e) => setMotivo(e.target.value)} rows={2} maxLength={500} autoFocus required />
        <small>Ex.: lançada no paciente errado. Não escreva o nome do paciente. A anulação não pode ser desfeita.</small>
      </label>
      <div className="acoes-linha">
        <Botao tom="perigo" type="submit" disabled={salvando}>
          {salvando ? 'Anulando…' : 'Anular avaliação'}
        </Botao>
        <Botao onClick={onCancelar} disabled={salvando}>
          Cancelar
        </Botao>
      </div>
      {erro && (
        <p className="erro" role="alert">
          {erro}
        </p>
      )}
    </form>
  );
}

/** O que foi respondido numa avaliação gravada. Só leitura. */
function RespostasGravadas({ a }: { a: AvaliacaoSalva }) {
  // Com o texto que estava na tela naquele dia, mesmo que a coordenação tenha editado depois.
  const escala = buscarEscalaNaVersao(a.escalaId, a.escalaVersao);
  const { mesmaVersao, linhas } = respostasPorItem(escala, a.escalaVersao, a.respostas);
  return (
    <div className="largura-visivel">
      {!mesmaVersao && <p className="dica">A escala mudou desde esta avaliação (versão {a.escalaVersao}). Aparecem só o código do item e os pontos gravados.</p>}
      <ul className="respostas-gravadas">
        {linhas.map((l) => (
          <li key={l.id}>
            {l.numero && `${l.numero}. `}
            {l.enunciado}:{' '}
            {l.resposta === null && l.pontos === null ? (
              <span className="sem-resposta">{escala?.rotuloSemResposta?.botao.toLowerCase() ?? 'sem resposta'}</span>
            ) : (
              <strong>{[l.resposta, l.pontos !== null && !(escala?.rotuloResultado && l.resposta) && `${formatarNumero(l.pontos)} ${Math.abs(l.pontos) === 1 ? 'ponto' : 'pontos'}`].filter(Boolean).join(' · ')}</strong>
            )}
          </li>
        ))}
      </ul>
      {a.observacoes && <p>Observações: {a.observacoes}</p>}
    </div>
  );
}

interface Props {
  avaliacoes: AvaliacaoSalva[];
  profissional?: Profissional;
  onAnular?: (avaliacaoId: string, motivo: string) => Promise<void>;
}

/** Todas as avaliações, inclusive as anuladas, da mais recente para a mais antiga. */
export function HistoricoAvaliacoes({ avaliacoes, profissional, onAnular }: Props) {
  const [visiveis, setVisiveis] = useState(POR_PAGINA);
  const [anulando, setAnulando] = useState<string | null>(null);
  const [aberta, setAberta] = useState<string | null>(null);
  const titulo = useRef<HTMLHeadingElement>(null);
  const linhas = [...avaliacoes].sort((a, b) => b.avaliadoEm.localeCompare(a.avaliadoEm));

  function fechar() {
    setAnulando(null);
    // O campo que tinha o foco some da tela; o foco volta para um lugar previsível.
    titulo.current?.focus();
  }

  return (
    <section className="secao" aria-labelledby="titulo-historico">
      <h2 id="titulo-historico" ref={titulo} tabIndex={-1}>
        Histórico de avaliações
      </h2>
      <div className="tabela-rolagem">
        <table className="tabela tabela-empilhada" role="table">
          <thead role="rowgroup">
            <tr role="row">
              <th role="columnheader" scope="col">Data</th>
              <th role="columnheader" scope="col">Escala</th>
              <th role="columnheader" scope="col">Resultado</th>
              <th role="columnheader" scope="col">Faixa</th>
              <th role="columnheader" scope="col">Profissional</th>
              <th role="columnheader" scope="col">Ação</th>
            </tr>
          </thead>
          <tbody role="rowgroup">
            {linhas.slice(0, visiveis).flatMap((a) => {
              const escala = buscarEscala(a.escalaId);
              const nome = escala?.sigla ?? escala?.nome ?? a.escalaId;
              const quando = formatarDataHora(new Date(a.avaliadoEm).getTime());
              const colunas = 6;
              const daEpoca = buscarEscalaNaVersao(a.escalaId, a.escalaVersao);
              const faltas = daEpoca ? itensSemResposta(daEpoca, a.respostas).length : 0;
              const linha = (
                <tr key={a.id} role="row" className={a.anulacao ? 'anulada' : undefined}>
                  <td role="cell" className="c-data">{quando}</td>
                  <td role="cell" className="c-escala">
                    {nome} {a.anulacao && <Selo tom="atraso">Anulada</Selo>}
                  </td>
                  <td role="cell" className="numero c-resultado">
                    <span className="valor-historico">{escala ? rotuloDoValor(escala, a.pontuacaoTotal, a.faixaTexto) : formatarNumero(a.pontuacaoTotal)}</span>
                    {faltas > 0 && <small> · {textoSemResposta(faltas)}</small>}
                  </td>
                  <td role="cell" className={escala?.pontuacao?.modo === 'regra' || !a.faixaTexto ? 'c-faixa c-nada' : 'c-faixa'}>{escala?.pontuacao?.modo === 'regra' ? '—' : (a.faixaTexto ?? '—')}</td>
                  <td role="cell" className="c-autor">{a.avaliadorNome ?? '—'}</td>
                  <td role="cell" className="c-acao">
                    <div className="acoes-linha acoes-historico">
                      <Botao tom="discreto" onClick={() => setAberta(aberta === a.id ? null : a.id)} aria-label={`${aberta === a.id ? 'Fechar' : 'Ver'} respostas de ${nome} de ${quando}`}>
                        {aberta === a.id ? 'Fechar' : 'Respostas'}
                      </Botao>
                      {onAnular && podeAnular(a, profissional) && anulando !== a.id && (
                        <Botao tom="discreto" onClick={() => setAnulando(a.id)} aria-label={`Anular ${nome} de ${quando}`}>
                          Anular
                        </Botao>
                      )}
                    </div>
                  </td>
                </tr>
              );
              const respostas = aberta === a.id && (
                <tr role="row" key={`${a.id}-respostas`}>
                  <td role="cell" colSpan={colunas}>
                    <RespostasGravadas a={a} />
                  </td>
                </tr>
              );
              if (a.anulacao) {
                return [
                  linha,
                  respostas,
                  <tr role="row" key={`${a.id}-motivo`} className="linha-motivo">
                    <td role="cell" colSpan={colunas}>
                      <div className="largura-visivel">
                        Anulada por {a.anulacao.autorNome ?? 'profissional'} em {formatarDataHora(new Date(a.anulacao.anuladaEm).getTime())}. Motivo:{' '}
                        {a.anulacao.motivo}
                      </div>
                    </td>
                  </tr>,
                ];
              }
              if (anulando === a.id && onAnular) {
                return [
                  linha,
                  respostas,
                  <tr role="row" key={`${a.id}-anular`}>
                    <td role="cell" colSpan={colunas}>
                      <FormularioAnular
                        descricao={`${nome} de ${quando}`}
                        onCancelar={fechar}
                        onConfirmar={async (motivo) => {
                          await onAnular(a.id, motivo);
                          fechar();
                        }}
                      />
                    </td>
                  </tr>,
                ];
              }
              return [linha, respostas];
            })}
          </tbody>
        </table>
      </div>
      {linhas.length > POR_PAGINA && (
        <div className="paginacao">
          <p className="dica" role="status">
            Mostrando {Math.min(visiveis, linhas.length)} de {linhas.length} avaliações.
          </p>
          {visiveis < linhas.length && (
            <Botao onClick={() => setVisiveis((v) => v + POR_PAGINA)}>
              Mostrar mais
            </Botao>
          )}
        </div>
      )}
    </section>
  );
}
