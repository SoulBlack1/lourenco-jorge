import { Link } from 'react-router-dom';
import { escalas } from '../escalas/registro';
import { pontuacaoMaxima } from '../escalas/pontuacao';

export function ListaEscalas() {
  return (
    <main>
      <h1>Escalas</h1>
      <ul className="lista-escalas">
        {escalas.map((e) => (
          <li key={e.id}>
            <Link to={`/escalas/${e.id}`}>{e.nome}</Link>
            <span className="meta">
              {e.nomeOriginal} · 0 a {pontuacaoMaxima(e)} pontos
            </span>
          </li>
        ))}
      </ul>
    </main>
  );
}
