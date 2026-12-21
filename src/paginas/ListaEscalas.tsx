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
                if (e.descricaoResultado) return ` · ${e.descricaoResultado}`;
                if (e.pontuacao?.modo === 'regra' && pontuacaoMinima(e) === 0 && max === 1) {
                  return ' · resultado positivo ou negativo';
                }
                return max !== null ? ` · ${pontuacaoMinima(e)} a ${max} pontos` : ` · medida em ${e.unidade ?? ''}`;
              })()}
            </span>
          </li>
        ))}
      </ul>
      <h2>Formulários</h2>
      <ul className="lista-escalas">
        <li>
          <Link to="/formularios/sbar">SBAR: passagem de plantão</Link>
          <span className="meta">Situação, breve histórico, avaliação e recomendação</span>
        </li>
      </ul>
    </main>
  );
}
