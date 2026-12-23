import { useState, type FormEvent } from 'react';
import { formatarData } from '../escalas/evolucao';
import { baixarTexto } from '../lib/csv';
import { mensagemDe } from '../lib/erros';
import { montarFhir } from '../lib/fhir';
import { useBackendAtivo } from '../lib/sessao';
import type { AvaliacaoSalva, Internacao } from '../lib/tipos-dados';
import { EnvioDrive } from './EnvioDrive';
import { Botao } from './ui';

/** Baixa uma internação em FHIR R4. Só a coordenação, e cada exportação fica registrada antes. */
export function ExportarFhir({ internacoes, avaliacoes }: { internacoes: Internacao[]; avaliacoes: AvaliacaoSalva[] }) {
  const backend = useBackendAtivo();
  const [internacaoId, setInternacaoId] = useState(internacoes.at(-1)?.id ?? '');
  const [finalidade, setFinalidade] = useState('');
  const [mensagem, setMensagem] = useState<{ ok: boolean; texto: string } | null>(null);
  const [ocupado, setOcupado] = useState(false);
  const internacao = internacoes.find((i) => i.id === internacaoId);
  if (!internacao) return null;

  /** Registra a exportação e monta o arquivo, para baixar ou para o Drive. */
  async function gerar() {
    if (!backend || !internacao) throw new Error('Entre de novo para exportar.');
    const fichas = await backend.listarFichasNoTempo(internacao.id);
    const { bundle, observacoes, omitidos } = montarFhir({ internacao, fichas, avaliacoes });
    await backend.registrarExportacaoPaciente({ internacaoId: internacao.id, finalidade });
    return { nome: `internacao-fhir-${new Date().toISOString().slice(0, 10)}.json`, conteudo: JSON.stringify(bundle, null, 2), tipo: 'application/fhir+json', observacoes, omitidos };
  }

  async function exportar(e: FormEvent) {
    e.preventDefault();
    if (!backend || !internacao) return;
    setOcupado(true);
    setMensagem(null);
    try {
      const { nome, conteudo, tipo, observacoes, omitidos } = await gerar();
      baixarTexto(nome, conteudo, tipo);
      setMensagem({ ok: true, texto: `Arquivo com ${observacoes} registros.${omitidos ? ` ${omitidos === 1 ? '1 valor ficou de fora' : `${omitidos} valores ficaram de fora`} por não ser número ou parecer erro de digitação.` : ''}` });
    } catch (falha) {
      setMensagem({ ok: false, texto: mensagemDe(falha, 'Não foi possível exportar.') });
    } finally {
      setOcupado(false);
    }
  }

  return (
    <details className="secao">
      <summary>Exportar para outro sistema (FHIR)</summary>
      <form className="form-entrar form-fhir" noValidate onSubmit={(e) => void exportar(e)}>
        <p>
          Gera um arquivo FHIR R4 com medidas, exames e escalas da internação. Prontuário, iniciais, leito e textos livres não saem. As datas saem: continua sendo dado de saúde de
          uma pessoa.
        </p>
        {internacoes.length > 1 && (
          <label>
            Internação
            <select value={internacaoId} onChange={(e) => setInternacaoId(e.target.value)}>
              {internacoes.map((i) => (
                <option key={i.id} value={i.id}>
                  {i.entrada ? formatarData(new Date(`${i.entrada}T12:00`).getTime(), true) : 'Sem data de entrada'}
                  {i.alta ? ` a ${formatarData(new Date(`${i.alta}T12:00`).getTime(), true)}` : ', em curso'}
                </option>
              ))}
            </select>
          </label>
        )}
        <label>
          Para quê
          <input value={finalidade} onChange={(e) => setFinalidade(e.target.value)} maxLength={500} placeholder="Ex.: integração com o prontuário do hospital" autoComplete="off" />
        </label>
        <Botao type="submit" disabled={ocupado || !backend}>
          {ocupado ? 'Gerando…' : 'Registrar e baixar'}
        </Botao>
        {mensagem && (
          <p className={mensagem.ok ? 'sucesso' : 'erro'} role="status">
            {mensagem.texto}
          </p>
        )}
      </form>
      <EnvioDrive gerar={gerar} desativado={ocupado} key={internacaoId} />
    </details>
  );
}
