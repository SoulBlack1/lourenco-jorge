import { useRef, useState, type FormEvent } from 'react';
import { formatarNumero } from '../escalas/apresentacao';
import { formatarDataHora, rotuloDoValor } from '../escalas/evolucao';
import { buscarEscala } from '../escalas/registro';
import { mensagemDe } from '../lib/erros';
import type { AvaliacaoSalva, Profissional } from '../lib/tipos-dados';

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
        <button type="submit" className="botao botao-perigo" disabled={salvando}>
          {salvando ? 'Anulando…' : 'Anular avaliação'}
        </button>
        <button type="button" className="botao" onClick={onCancelar} disabled={salvando}>
          Cancelar
        </button>
      </div>
      {erro && (
        <p className="erro" role="alert">
          {erro}
        </p>
      )}
    </form>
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
  const titulo = useRef<HTMLHeadingElement>(null);
  const linhas = [...avaliacoes].sort((a, b) => b.avaliadoEm.localeCompare(a.avaliadoEm));
  const temAcao = !!onAnular && linhas.some((a) => podeAnular(a, profissional));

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
        <table className="tabela">
          <thead>
            <tr>
              <th scope="col">Data</th>
              <th scope="col">Escala</th>
              <th scope="col">Resultado</th>
              <th scope="col">Faixa</th>
              <th scope="col">Profissional</th>
              {temAcao && <th scope="col">Ação</th>}
            </tr>
          </thead>
          <tbody>
            {linhas.slice(0, visiveis).flatMap((a) => {
              const escala = buscarEscala(a.escalaId);
              const nome = escala?.sigla ?? escala?.nome ?? a.escalaId;
              const quando = formatarDataHora(new Date(a.avaliadoEm).getTime());
              const colunas = temAcao ? 6 : 5;
              const linha = (
                <tr key={a.id} className={a.anulacao ? 'anulada' : undefined}>
                  <td>{quando}</td>
                  <td>
                    {nome} {a.anulacao && <span className="selo selo-anulada">Anulada</span>}
                  </td>
                  <td className="numero">
                    <span className="valor-historico">{escala ? rotuloDoValor(escala, a.pontuacaoTotal, a.faixaTexto) : formatarNumero(a.pontuacaoTotal)}</span>
                  </td>
                  <td>{escala?.pontuacao?.modo === 'regra' ? '—' : (a.faixaTexto ?? '—')}</td>
                  <td>{a.avaliadorNome ?? '—'}</td>
                  {temAcao && (
                    <td>
                      {podeAnular(a, profissional) && anulando !== a.id && (
                        <button type="button" className="botao" onClick={() => setAnulando(a.id)} aria-label={`Anular ${nome} de ${quando}`}>
                          Anular
                        </button>
                      )}
                    </td>
                  )}
                </tr>
              );
              if (a.anulacao) {
                return [
                  linha,
                  <tr key={`${a.id}-motivo`} className="linha-motivo">
                    <td colSpan={colunas}>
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
                  <tr key={`${a.id}-anular`}>
                    <td colSpan={colunas}>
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
              return [linha];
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
            <button type="button" className="botao" onClick={() => setVisiveis((v) => v + POR_PAGINA)}>
              Mostrar mais
            </button>
          )}
        </div>
      )}
    </section>
  );
}
