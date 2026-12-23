import { useState } from 'react';
import { createBrowserRouter, createRoutesFromElements, Outlet, Route, RouterProvider } from 'react-router-dom';
import { AvisoFila } from './componentes/AvisoFila';
import { ProvedorVisual } from './componentes/ui';
import { RotaProtegida } from './componentes/RotaProtegida';
import { Topo } from './componentes/Topo';
import { ProvedorFila } from './lib/fila';
import { useFocoNaRota } from './lib/foco-rota';
import { backendPadrao, ProvedorSessao } from './lib/sessao';
import { ListaEscalas } from './paginas/ListaEscalas';
import { ListaPacientes } from './paginas/ListaPacientes';
import { PaginaConvite } from './paginas/PaginaConvite';
import { PaginaEntrar, PaginaRedefinirSenha } from './paginas/PaginaEntrar';
import { PaginaErro } from './paginas/PaginaErro';
import { PaginaEscala } from './paginas/PaginaEscala';
import { PaginaNovaAvaliacao } from './paginas/PaginaNovaAvaliacao';
import { PaginaNovoPaciente } from './paginas/PaginaNovoPaciente';
import { PaginaPaciente } from './paginas/PaginaPaciente';
import { PaginaConta } from './paginas/PaginaConta';
import { PaginaSbar, PaginaSbarPaciente } from './paginas/PaginaSbar';
import { PaginaFichaPlantao } from './paginas/plantao/PaginaFichaPlantao';
import { PaginaImprimirPlantao } from './paginas/plantao/PaginaImprimirPlantao';
import { PaginaPlantao } from './paginas/plantao/PaginaPlantao';
import { PaginaRoteiroTeste } from './paginas/PaginaRoteiroTeste';
import { PaginaUnidade } from './paginas/PaginaUnidade';

function Casca() {
  const [backend] = useState(backendPadrao);
  useFocoNaRota();
  return (
    <ProvedorSessao backend={backend}>
      <ProvedorFila>
      <a className="pular" href="#conteudo">
        Pular para o conteúdo
      </a>
      <Topo />
      <AvisoFila />
      <Outlet />
      </ProvedorFila>
    </ProvedorSessao>
  );
}

const rotas = createRoutesFromElements(
  <Route element={<Casca />} errorElement={<PaginaErro />}>
    <Route path="/entrar" element={<PaginaEntrar />} />
    <Route path="/convite" element={<PaginaConvite />} />
    <Route path="/redefinir-senha" element={<PaginaRedefinirSenha />} />
    <Route element={<RotaProtegida />}>
      <Route path="/" element={<ListaEscalas />} />
      <Route path="/escalas/:id" element={<PaginaEscala />} />
      <Route path="/formularios/sbar" element={<PaginaSbar />} />
      <Route path="/plantao" element={<PaginaPlantao />} />
      <Route path="/plantao/imprimir" element={<PaginaImprimirPlantao />} />
      <Route path="/plantao/:pacienteId" element={<PaginaFichaPlantao />} />
      <Route path="/roteiro-teste" element={<PaginaRoteiroTeste />} />
      <Route path="/unidade" element={<PaginaUnidade />} />
      <Route
        path="/coordenacao"
        lazy={async () => ({ Component: (await import('./paginas/coordenacao/PaginaCoordenacao')).PaginaCoordenacao })}
        HydrateFallback={() => null}
      />
      <Route path="/conta" element={<PaginaConta />} />
      <Route path="/pacientes" element={<ListaPacientes />} />
      <Route path="/pacientes/novo" element={<PaginaNovoPaciente />} />
      <Route path="/pacientes/:pacienteId" element={<PaginaPaciente />} />
      <Route path="/pacientes/:pacienteId/sbar" element={<PaginaSbarPaciente />} />
      <Route path="/pacientes/:pacienteId/nova" element={<PaginaNovaAvaliacao />} />
      <Route path="/pacientes/:pacienteId/avaliar/:id" element={<PaginaEscala />} />
    </Route>
  </Route>,
);

export function App() {
  // Roteador de dados: é o que permite segurar a saída da ficha de plantão com texto não salvo.
  const [roteador] = useState(() => createBrowserRouter(rotas));
  return (
    <ProvedorVisual>
      <RouterProvider router={roteador} />
    </ProvedorVisual>
  );
}
