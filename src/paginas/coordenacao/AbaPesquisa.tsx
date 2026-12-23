import { useState, type FormEvent } from 'react';
import { EnvioDrive } from '../../componentes/EnvioDrive';
import { ErroCarregar } from '../../componentes/ErroCarregar';
import { baixarTexto, montarCsv } from '../../lib/csv';
import { mensagemDe } from '../../lib/erros';
import { useBackendAtivo, useCarregar } from '../../lib/sessao';
import type { LinhaPesquisa } from '../../lib/tipos-dados';
import { Aviso, Botao } from '../../componentes/ui';

export function csvPesquisa(linhas: LinhaPesquisa[]): string {
  return montarCsv(
    ['codigo_paciente', 'internacao', 'dia_internacao', 'escala', 'versao_escala', 'pontuacao', 'pontuacao_maxima', 'respostas'],
    linhas.map((l) => [
      l.codigo,
      l.internacao,
      l.dia,
      l.escala,
      l.versao,
      l.pontuacao,
      l.maxima,
      Object.entries(l.respostas)
        .map(([item, v]) => `${item}=${v}`)
        .join(' | '),
    ]),
  );
}

export function AbaPesquisa() {
  const backend = useBackendAtivo();
  const anteriores = useCarregar((b) => b.listarExportacoes(), []);
  const [protocolo, setProtocolo] = useState('');
  const [finalidade, setFinalidade] = useState('');
  const [aprovado, setAprovado] = useState(false);
  const [mensagem, setMensagem] = useState<{ ok: boolean; texto: string } | null>(null);
  const [ocupado, setOcupado] = useState(false);

  /** Confere, registra a exportação e monta o arquivo, para baixar ou para o Drive. */
  async function gerar() {
    if (!backend) throw new Error('Entre de novo para exportar.');
    if (!aprovado) throw new Error('Confirme que o estudo tem aprovação do comitê de ética.');
    const linhas = await backend.exportarPesquisa({ protocolo, finalidade });
    anteriores.atualizar();
    return { nome: `escalas-pesquisa-${new Date().toISOString().slice(0, 10)}.csv`, conteudo: csvPesquisa(linhas), tipo: 'text/csv;charset=utf-8', total: linhas.length };
  }

  async function exportar(e: FormEvent) {
    e.preventDefault();
    if (!backend) return;
    setOcupado(true);
    setMensagem(null);
    try {
      const arquivo = await gerar();
      baixarTexto(arquivo.nome, arquivo.conteudo, arquivo.tipo);
      setMensagem({ ok: true, texto: `${arquivo.total} avaliações exportadas.` });
    } catch (falha) {
      setMensagem({ ok: false, texto: mensagemDe(falha, 'Não foi possível exportar.') });
    } finally {
      setOcupado(false);
    }
  }

  return (
    <>
      <p>
        O arquivo sai sem prontuário, iniciais, leito, datas, observações nem nome de profissional. Cada paciente tem um código fixo, e o
        momento vira o dia da internação. Avaliações anuladas ficam de fora.
      </p>
      <Aviso>
        Isso reduz o risco de identificação, mas não o elimina: em amostras pequenas, uma combinação rara de resultados pode apontar alguém.
        Trate o arquivo como dado de saúde. O app não verifica a aprovação ética.
      </Aviso>
      <form className="salvar" onSubmit={exportar} noValidate>
        <label>
          Protocolo no comitê de ética (CAAE)
          <input value={protocolo} onChange={(e) => setProtocolo(e.target.value)} maxLength={60} autoComplete="off" />
        </label>
        <label>
          Finalidade
          <textarea value={finalidade} onChange={(e) => setFinalidade(e.target.value)} rows={2} maxLength={500} />
        </label>
        <label className="caixa-marcar">
          <input type="checkbox" checked={aprovado} onChange={(e) => setAprovado(e.target.checked)} />O estudo está aprovado e este uso está previsto nele
        </label>
        <Botao tom="primario" type="submit" disabled={ocupado}>
          {ocupado ? 'Exportando…' : 'Exportar CSV'}
        </Botao>
        {mensagem && (
          <p className={mensagem.ok ? 'sucesso' : 'erro'} role="status">
            {mensagem.texto}
          </p>
        )}
      </form>
      <EnvioDrive gerar={gerar} desativado={ocupado} />
      <ErroCarregar erro={anteriores.erro} onTentar={anteriores.atualizar} />
      {anteriores.dados && anteriores.dados.length > 0 && (
        <section className="secao" aria-labelledby="titulo-exportacoes">
          <h2 id="titulo-exportacoes">Exportações feitas</h2>
          <ul>
            {anteriores.dados.map((x) => (
              <li key={x.id}>
                {new Date(x.feitaEm).toLocaleString('pt-BR')} · {x.protocolo} · {x.linhas} avaliações · {x.finalidade}
              </li>
            ))}
          </ul>
        </section>
      )}
    </>
  );
}
