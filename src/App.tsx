import { useEffect, useState, type ComponentType } from 'react';
import { createBrowserRouter, createRoutesFromElements, Outlet, Route, RouterProvider } from 'react-router-dom';
import { Carregando } from './componentes/Carregando';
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
import { mostraEnsino } from './ensino/liberado';
import type { Backend } from './lib/tipos-dados';
import { ListaEscalas } from './paginas/ListaEscalas';
import { ListaPacientes } from './paginas/ListaPacientes';
import { PaginaEntrar, PaginaRedefinirSenha } from './paginas/PaginaEntrar';
import { PaginaErro } from './paginas/PaginaErro';
import { PaginaPlantao } from './paginas/plantao/PaginaPlantao';

/*
 * Entrada, Plantão, Pacientes e Escalas vêm no primeiro arquivo; o resto baixa em seguida, com o app já na tela.
 * Assim a primeira abertura é mais leve, e na beira do leito a tela já está no aparelho quando se toca nela.
 */
const TELAS = {
  convite: () => import('./paginas/PaginaConvite').then((m) => m.PaginaConvite),
  escala: () => import('./paginas/PaginaEscala').then((m) => m.PaginaEscala),
  novaAvaliacao: () => import('./paginas/PaginaNovaAvaliacao').then((m) => m.PaginaNovaAvaliacao),
  novoPaciente: () => import('./paginas/PaginaNovoPaciente').then((m) => m.PaginaNovoPaciente),
  paciente: () => import('./paginas/PaginaPaciente').then((m) => m.PaginaPaciente),
  conta: () => import('./paginas/PaginaConta').then((m) => m.PaginaConta),
  sbar: () => import('./paginas/PaginaSbar').then((m) => m.PaginaSbar),
  sbarPaciente: () => import('./paginas/PaginaSbar').then((m) => m.PaginaSbarPaciente),
  ficha: () => import('./paginas/plantao/PaginaFichaPlantao').then((m) => m.PaginaFichaPlantao),
  imprimir: () => import('./paginas/plantao/PaginaImprimirPlantao').then((m) => m.PaginaImprimirPlantao),
  unidade: () => import('./paginas/PaginaUnidade').then((m) => m.PaginaUnidade),
  coordenacao: () => import('./paginas/coordenacao/PaginaCoordenacao').then((m) => m.PaginaCoordenacao),
  ensino: () => import('./paginas/ensino/PaginaEnsino').then((m) => m.PaginaEnsino),
  roteiro: () => import('./paginas/PaginaRoteiroTeste').then((m) => m.PaginaRoteiroTeste),
} satisfies Record<string, () => Promise<ComponentType>>;

function TelaChegando() {
  return (
    <main id="conteudo">
      <Carregando />
    </main>
  );
}

const sobDemanda = (tela: keyof typeof TELAS) => ({ lazy: async () => ({ Component: await TELAS[tela]() }), HydrateFallback: TelaChegando });

/** Baixa as outras telas com o aparelho parado. Se a rede falhar, a tela tenta de novo quando for aberta. */
function useAdiantarTelas(entrou: boolean, coordena: boolean) {
  useEffect(() => {
    if (!entrou) return;
    const espera = window.setTimeout(() => {
      for (const [nome, baixar] of Object.entries(TELAS)) {
        if (nome === 'convite' || nome === 'roteiro' || (nome === 'ensino' && !mostraEnsino(coordena)) || (nome === 'coordenacao' && !coordena)) continue;
        void baixar().catch(() => undefined);
      }
    }, 1200);
    return () => window.clearTimeout(espera);
  }, [entrou, coordena]);
}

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
  useAdiantarTelas(ativo, coordena);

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
    <Route path="/convite" {...sobDemanda('convite')} />
    <Route path="/redefinir-senha" element={<PaginaRedefinirSenha />} />
    <Route element={<RotaProtegida />}>
      <Route path="/" element={<ListaEscalas />} />
      <Route path="/escalas/:id" {...sobDemanda('escala')} />
      <Route path="/formularios/sbar" {...sobDemanda('sbar')} />
      <Route path="/plantao" element={<PaginaPlantao />} />
      <Route path="/plantao/imprimir" {...sobDemanda('imprimir')} />
      <Route path="/plantao/:pacienteId" {...sobDemanda('ficha')} />
      <Route path="/roteiro-teste" {...sobDemanda('roteiro')} />
      <Route path="/unidade" {...sobDemanda('unidade')} />
      <Route path="/coordenacao" {...sobDemanda('coordenacao')} />
      <Route path="/ensino" {...sobDemanda('ensino')} />
      <Route path="/ensino/:trilha" {...sobDemanda('ensino')} />
      <Route path="/ensino/:trilha/:parte" {...sobDemanda('ensino')} />
      <Route path="/ensino/:trilha/:parte/:id" {...sobDemanda('ensino')} />
      <Route path="/conta" {...sobDemanda('conta')} />
      <Route path="/pacientes" element={<ListaPacientes />} />
      <Route path="/pacientes/novo" {...sobDemanda('novoPaciente')} />
      <Route path="/pacientes/:pacienteId" {...sobDemanda('paciente')} />
      <Route path="/pacientes/:pacienteId/sbar" {...sobDemanda('sbarPaciente')} />
      <Route path="/pacientes/:pacienteId/nova" {...sobDemanda('novaAvaliacao')} />
      <Route path="/pacientes/:pacienteId/avaliar/:id" {...sobDemanda('escala')} />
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
