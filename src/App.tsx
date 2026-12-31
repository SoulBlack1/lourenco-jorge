import { useState } from 'react';
import { createBrowserRouter, createRoutesFromElements, Outlet, Route, RouterProvider } from 'react-router-dom';
import { AvisoFila } from './componentes/AvisoFila';
import { ProvedorVisual } from './componentes/ui';
import { RotaProtegida } from './componentes/RotaProtegida';
import { Letreiro } from './componentes/Letreiro';
import { MenuGaveta, MenuLateral } from './componentes/MenuLateral';
import { Topo } from './componentes/Topo';
import { ProvedorFila } from './lib/fila';
import { useFocoNaRota } from './lib/foco-rota';
import { useMovimentoNaRota } from './lib/movimento';
import { ProvedorSessao, useSessao } from './lib/sessao';
import { BASE_SIMULACAO, simulacao } from './lib/simulacao';
import type { Backend } from './lib/tipos-dados';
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
import { PaginaUnidade } from './paginas/PaginaUnidade';

const CHAVE_MENU = 'lourenco-jorge:menu';
const LARGO = '(min-width: 1200px)';

function menuRecolhido(): boolean {
  try {
    return window.localStorage.getItem(CHAVE_MENU) === 'recolhido';
  } catch {
    return false;
  }
}

/** Topo, menu lateral e a tela. O menu só existe para quem entrou. */
function Estrutura() {
  const { estado } = useSessao();
  const [recolhido, setRecolhido] = useState(menuRecolhido);
  const [gaveta, setGaveta] = useState(false);
  const ativo = estado.tipo === 'ativo';
  const coordena = ativo && estado.profissional.papel === 'coordenador';

  /** No computador, mostra ou recolhe a coluna; nas telas menores, abre a gaveta. */
  function alternar() {
    if (!window.matchMedia(LARGO).matches) return setGaveta(true);
    setRecolhido(!recolhido);
    try {
      window.localStorage.setItem(CHAVE_MENU, recolhido ? 'aberto' : 'recolhido');
    } catch {
      // Sem armazenamento, vale só nesta visita.
    }
  }

  return (
    <>
      <Topo onMenu={ativo ? alternar : undefined} menuAberto={!recolhido} />
      {ativo && <MenuGaveta coordena={coordena} aberto={gaveta} onFechar={() => setGaveta(false)} />}
      {ativo && <Letreiro />}
      <div className={ativo && !recolhido ? 'corpo com-menu' : 'corpo'}>
        {ativo && !recolhido && <MenuLateral coordena={coordena} />}
        <div>
          <AvisoFila />
          <Outlet />
        </div>
      </div>
    </>
  );
}

function Casca({ backend }: { backend: Backend }) {
  useFocoNaRota();
  useMovimentoNaRota();
  return (
    <ProvedorSessao backend={backend}>
      <ProvedorFila>
        <a className="pular" href="#conteudo">
          Pular para o conteúdo
        </a>
        <Estrutura />
      </ProvedorFila>
    </ProvedorSessao>
  );
}

const rotas = (backend: Backend) => createRoutesFromElements(
  <Route element={<Casca backend={backend} />} errorElement={<PaginaErro />}>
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
      <Route path="/roteiro-teste" lazy={async () => ({ Component: (await import('./paginas/PaginaRoteiroTeste')).PaginaRoteiroTeste })} HydrateFallback={() => null} />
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

export function App({ backend }: { backend: Backend }) {
  // Roteador de dados: é o que permite segurar a saída da ficha de plantão com texto não salvo.
  const [roteador] = useState(() => createBrowserRouter(rotas(backend), { basename: simulacao ? BASE_SIMULACAO : undefined }));
  return (
    <ProvedorVisual>
      <RouterProvider router={roteador} />
    </ProvedorVisual>
  );
}
