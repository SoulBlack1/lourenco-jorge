import { Link } from 'react-router-dom';
import { escalas } from '../escalas/registro';
import { pontuacaoMaxima, pontuacaoMinima } from '../escalas/pontuacao';

export function ListaEscalas() {
  return (
    <main>
      <h1>Escalas</h1>
      <ul className="lista-escalas">
        {escalas.map((e) => (
          <li key={e.id}>
            <Link to={`/escalas/${e.id}`}>{e.nome}</Link>
            <span className="meta">
              {e.nomeOriginal}
              {(() => {
                const max = pontuacaoMaxima(e);
                if (e.pontuacao?.modo === 'regra') return ' · resultado positivo ou negativo';
                return max !== null ? ` · ${pontuacaoMinima(e)} a ${max} pontos` : ` · medida em ${e.unidade ?? ''}`;
              })()}
            </span>
          </li>
        ))}
      </ul>
    </main>
  );
}
