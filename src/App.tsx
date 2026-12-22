import { useState } from 'react';
import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { RotaProtegida } from './componentes/RotaProtegida';
import { Topo } from './componentes/Topo';
import { backendPadrao, ProvedorSessao } from './lib/sessao';
import { ListaEscalas } from './paginas/ListaEscalas';
import { ListaPacientes } from './paginas/ListaPacientes';
import { PaginaEntrar, PaginaRedefinirSenha } from './paginas/PaginaEntrar';
import { PaginaEscala } from './paginas/PaginaEscala';
import { PaginaNovaAvaliacao } from './paginas/PaginaNovaAvaliacao';
import { PaginaNovoPaciente } from './paginas/PaginaNovoPaciente';
import { PaginaPaciente } from './paginas/PaginaPaciente';
import { PaginaConta } from './paginas/PaginaConta';
import { PaginaCoordenacao } from './paginas/coordenacao/PaginaCoordenacao';
import { PaginaSbar, PaginaSbarPaciente } from './paginas/PaginaSbar';
import { PaginaFichaPlantao } from './paginas/plantao/PaginaFichaPlantao';
import { PaginaImprimirPlantao } from './paginas/plantao/PaginaImprimirPlantao';
import { PaginaPlantao } from './paginas/plantao/PaginaPlantao';
import { PaginaUnidade } from './paginas/PaginaUnidade';

export function App() {
  const [backend] = useState(backendPadrao);
  return (
    <BrowserRouter>
      <ProvedorSessao backend={backend}>
        <a className="pular" href="#conteudo">
          Pular para o conteúdo
        </a>
        <Topo />
        <Routes>
          <Route path="/entrar" element={<PaginaEntrar />} />
          <Route path="/redefinir-senha" element={<PaginaRedefinirSenha />} />
          <Route element={<RotaProtegida />}>
            <Route path="/" element={<ListaEscalas />} />
            <Route path="/escalas/:id" element={<PaginaEscala />} />
            <Route path="/formularios/sbar" element={<PaginaSbar />} />
            <Route path="/plantao" element={<PaginaPlantao />} />
            <Route path="/plantao/imprimir" element={<PaginaImprimirPlantao />} />
            <Route path="/plantao/:pacienteId" element={<PaginaFichaPlantao />} />
            <Route path="/unidade" element={<PaginaUnidade />} />
            <Route path="/coordenacao" element={<PaginaCoordenacao />} />
            <Route path="/conta" element={<PaginaConta />} />
            <Route path="/pacientes" element={<ListaPacientes />} />
            <Route path="/pacientes/novo" element={<PaginaNovoPaciente />} />
            <Route path="/pacientes/:pacienteId" element={<PaginaPaciente />} />
            <Route path="/pacientes/:pacienteId/sbar" element={<PaginaSbarPaciente />} />
            <Route path="/pacientes/:pacienteId/nova" element={<PaginaNovaAvaliacao />} />
            <Route path="/pacientes/:pacienteId/avaliar/:id" element={<PaginaEscala />} />
          </Route>
        </Routes>
      </ProvedorSessao>
    </BrowserRouter>
  );
}
