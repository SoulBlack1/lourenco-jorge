import { useSearchParams } from 'react-router-dom';
import { ErroCarregar } from '../../componentes/ErroCarregar';
import { formatarData } from '../../escalas/evolucao';
import { AVISO_FAIXAS, carregarFaixas } from '../../lib/faixas';
import { useHoje } from '../../lib/hoje';
import { useCarregar } from '../../lib/sessao';
import { FichaImpressa } from './FichaImpressa';
import { Aviso, Botao, Trilha } from '../../componentes/ui';

/** Fichas prontas para o papel. `?paciente=` imprime só uma; `?versao=`, uma versão antiga dela. */
export function PaginaImprimirPlantao() {
  const [parametros] = useSearchParams();
  const pacienteId = parametros.get('paciente');
  const versao = parametros.get('versao');
  const unidade = useCarregar(carregarFaixas, []);
  const plantao = useCarregar(
    async (b) => {
      const lista = (await b.listarPlantao()).filter((p) => !pacienteId || p.pacienteId === pacienteId);
      if (!versao || !lista[0]) return lista;
      const ficha = (await b.listarFichas(lista[0].internacaoId)).find((f) => f.id === versao);
      // Versão antiga: as escalas são as que estavam nela, não as de hoje.
      return ficha ? [{ ...lista[0], ficha, escalas: ficha.dados.escalas }] : [];
    },
    [pacienteId ?? undefined, versao ?? undefined],
  );
  const comFicha = plantao.dados?.filter((p) => p.ficha) ?? [];
  const hoje = useHoje();
  /** Fora de quem pediu uma versão antiga de propósito. */
  const deOutroDia = versao ? [] : comFicha.filter((p) => p.ficha!.dia !== hoje);
  const semFicha = plantao.dados?.filter((p) => !p.ficha) ?? [];
  return (
    <main id="conteudo" className="pagina-impressao">
      <div className="nao-imprimir">
        <Trilha itens={[{ para: '/plantao', nome: 'Plantão' }]} />
        <h1>Imprimir plantão</h1>
        <ErroCarregar erro={plantao.erro} onTentar={plantao.atualizar} />
        {unidade.dados?.falhou && <Aviso>{AVISO_FAIXAS}</Aviso>}
        {plantao.carregando && <p className="dica" role="status">Carregando…</p>}
        {plantao.dados && (
          <>
            <p>
              {comFicha.length === 1 ? '1 ficha' : `${comFicha.length} fichas`}, em A4 deitado, cada uma começando em folha nova. Ficha longa segue na folha seguinte, com leito e prontuário no alto. O nome sai em branco para preencher à
              mão, porque o app não guarda nome.
            </p>
            {semFicha.length > 0 && (
              <Aviso>Sem ficha, fora da impressão: {semFicha.map((p) => p.leito ?? p.prontuario).join(', ')}.</Aviso>
            )}
            {deOutroDia.length > 0 && (
              <Aviso>
                Ficha de outro dia: {deOutroDia.map((p) => `${p.leito ?? p.prontuario} (${formatarData(new Date(`${p.ficha!.dia}T12:00`).getTime())})`).join(', ')}. A data sai destacada na folha.
              </Aviso>
            )}
            <Botao tom="primario" disabled={comFicha.length === 0 || !unidade.dados} onClick={() => window.print()}>
              Imprimir ou salvar em PDF
            </Botao>
          </>
        )}
      </div>
      {unidade.dados && comFicha.map((p) => (
        <FichaImpressa key={p.internacaoId} ficha={p.ficha!} paciente={p} escalas={p.escalas} faixas={unidade.dados!.faixas} impressaEm={versao ? undefined : hoje} />
      ))}
    </main>
  );
}
