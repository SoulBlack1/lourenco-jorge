import { Link, Navigate } from 'react-router-dom';
import { ehBackendDemo } from '../lib/backend-demo';
import { CASOS_TESTE } from '../lib/pacientes-teste';
import { useSessao } from '../lib/sessao';

/** Roteiro dos 15 pacientes inventados. Só existe no modo de demonstração. */
export function PaginaRoteiroTeste() {
  const { backend } = useSessao();
  if (!ehBackendDemo(backend)) return <Navigate to="/pacientes" replace />;
  return (
    <main id="conteudo" className="catalogo">
      <header className="catalogo-cabecalho">
        <h1>Roteiro de teste</h1>
        <p>15 pacientes inventados. O esperado é o que a última ficha salva mostra ao ser aberta; mudar um valor muda o alerta.</p>
      </header>
      <ol className="roteiro-teste">
        {CASOS_TESTE.map((c, i) => (
          <li key={c.id} className="secao">
            <h2>
              <Link to={`/plantao/teste-${c.id}`}>
                {c.leito}: {c.titulo}
              </Link>
            </h2>
            <p className="dica">
              TESTE-{String(i + 1).padStart(2, '0')} · {c.fichas === 0 ? 'sem ficha' : `última ficha ${c.ultimaHa === 0 ? 'de hoje' : 'de ontem'}`}
            </p>
            <p>
              <strong>Testar:</strong> {c.testar}
            </p>
            <p>
              <strong>Distúrbios esperados:</strong> {c.esperado.desligado ? 'nenhum, alertas desligados' : c.esperado.hipoteses.join('; ') || 'nenhum'}
            </p>
          </li>
        ))}
      </ol>
    </main>
  );
}
