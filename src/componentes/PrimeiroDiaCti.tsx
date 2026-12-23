import { primeiroDiaDeCti } from '../formularios/ventilacao';
import type { Sugestao } from '../formularios/reaproveitar';
import { todosOsItens } from '../escalas/pontuacao';
import { apache2 } from '../escalas/apache2';
import { buscarEscala } from '../escalas/registro';
import { useCarregar } from '../lib/sessao';
import { Aviso, Botao } from './ui';

/** Com o texto em uso, que a coordenação pode ter editado. */
const enunciadoDe = (id: string) => todosOsItens(buscarEscala(apache2.id)!).find((i) => i.id === id)?.enunciado;

/** O que as fichas salvas já dizem do primeiro dia no CTI, para o APACHE II. Só entra se a pessoa mandar. */
export function PrimeiroDiaCti({ pacienteId, respondidos, onUsar }: { pacienteId: string; respondidos: string[]; onUsar: (s: Sugestao[]) => void }) {
  const dados = useCarregar(
    async (b) => {
      const p = (await b.listarPlantao()).find((x) => x.pacienteId === pacienteId);
      return p?.ficha ? primeiroDiaDeCti(await b.listarFichasNoTempo(p.internacaoId)) : null;
    },
    [pacienteId],
  ).dados;
  if (!dados) return null;
  if (!dados.entrada) return <p className="dica">Com a data de entrada no CTI na ficha de plantão, o app mostra aqui os exames do primeiro dia.</p>;
  if (dados.sugestoes.length === 0) return <p className="dica">As fichas de plantão não têm exames do primeiro dia no CTI.</p>;
  const novas = dados.sugestoes.filter((s) => !respondidos.includes(s.itemId));
  return (
    <Aviso className="primeiro-dia" aria-labelledby="titulo-primeiro-dia">
      <h2 id="titulo-primeiro-dia">Das fichas: primeiro dia no CTI</h2>
      <p>
        Pior valor registrado no dia da entrada ({dados.entrada.slice(8)}/{dados.entrada.slice(5, 7)}) e no seguinte. A ficha não tem hora: confira se cada um é das primeiras 24
        horas.
      </p>
      <ul>
        {dados.sugestoes.map((s) => (
          <li key={s.itemId}>
            <strong>{enunciadoDe(s.itemId)}:</strong> {s.origem} → {s.pontos === 1 ? '1 ponto' : `${s.pontos} pontos`}
          </li>
        ))}
      </ul>
      {novas.length > 0 ? (
        <Botao onClick={() => onUsar(novas)}>
          {novas.length === 1 ? 'Usar este valor' : `Usar estes ${novas.length} valores`}
        </Botao>
      ) : (
        <p className="dica">Todos estes itens já têm resposta.</p>
      )}
    </Aviso>
  );
}
