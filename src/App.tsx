import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { ListaEscalas } from './paginas/ListaEscalas';
import { PaginaEscala } from './paginas/PaginaEscala';
import { PaginaSbar } from './paginas/PaginaSbar';

export function App() {
  return (
    <BrowserRouter>
      <header className="topo">Lourenço Jorge · Fisioterapia</header>
      <Routes>
        <Route path="/" element={<ListaEscalas />} />
        <Route path="/escalas/:id" element={<PaginaEscala />} />
        <Route path="/formularios/sbar" element={<PaginaSbar />} />
      </Routes>
    </BrowserRouter>
  );
}
