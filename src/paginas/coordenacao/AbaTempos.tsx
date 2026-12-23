import { ErroCarregar } from '../../componentes/ErroCarregar';
import { buscarEscala } from '../../escalas/registro';
import { useCarregar } from '../../lib/sessao';
import { Vazio } from '../../componentes/ui';

export function formatarDuracao(segundos: number): string {
  const m = Math.floor(segundos / 60);
  const s = Math.round(segundos % 60);
  return m === 0 ? `${s} s` : `${m} min ${String(s).padStart(2, '0')} s`;
}

/** Quanto tempo leva preencher cada escala, para o piloto e para achar telas lentas. */
export function AbaTempos() {
  const tempos = useCarregar((b) => b.temposPorEscala(), []);
  return (
    <>
      <p>
        Da primeira resposta até salvar. Não inclui o exame do paciente feito antes de abrir a tela, nem avaliações recuperadas de rascunho.
        Não mostra quem preencheu: serve para melhorar o app, não para avaliar a equipe.
      </p>
      <ErroCarregar erro={tempos.erro} onTentar={tempos.atualizar} />
      {tempos.dados?.length === 0 && <Vazio>Ainda não há avaliações com tempo medido.</Vazio>}
      {tempos.dados && tempos.dados.length > 0 && (
        <div className="tabela-rolagem secao">
          <table className="tabela">
            <thead>
              <tr>
                <th scope="col">Escala</th>
                <th scope="col">Metade leva até</th>
                <th scope="col">9 em 10 levam até</th>
                <th scope="col">Avaliações</th>
              </tr>
            </thead>
            <tbody>
              {[...tempos.dados]
                .sort((a, b) => b.mediana - a.mediana)
                .map((t) => {
                  const e = buscarEscala(t.escalaId);
                  return (
                    <tr key={t.escalaId}>
                      <th scope="row">{e?.sigla ?? e?.nome ?? t.escalaId}</th>
                      <td className="numero">{formatarDuracao(t.mediana)}</td>
                      <td className="numero">{formatarDuracao(t.p90)}</td>
                      <td className="numero">{t.medidas}</td>
                    </tr>
                  );
                })}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}
