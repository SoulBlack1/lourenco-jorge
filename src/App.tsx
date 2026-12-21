import { BrowserRouter, Link, Route, Routes } from 'react-router-dom';
import { ListaEscalas } from './paginas/ListaEscalas';
import { PaginaEscala } from './paginas/PaginaEscala';
import { PaginaSbar } from './paginas/PaginaSbar';

export function App() {
  return (
    <BrowserRouter>
      <a className="pular" href="#conteudo">
        Pular para o conteúdo
      </a>
      <header className="topo">
        <Link to="/" className="topo-marca">
          <span className="topo-logo" aria-hidden="true">LJ</span>
          <span>
            Lourenço Jorge <span className="topo-sub">Fisioterapia</span>
          </span>
        </Link>
      </header>
      <Routes>
        <Route path="/" element={<ListaEscalas />} />
        <Route path="/escalas/:id" element={<PaginaEscala />} />
        <Route path="/formularios/sbar" element={<PaginaSbar />} />
      </Routes>
    </BrowserRouter>
  );
}
