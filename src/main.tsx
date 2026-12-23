import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './App';
import { carregarBackend } from './lib/carregar-backend';
import { simulacao } from './lib/simulacao';
import '@astryxdesign/core/astryx.css';
import './tema/lourenco-jorge.css';
import './estilos.css';
import './componentes/menu.css';

if (simulacao) document.body.classList.add('em-simulacao');

carregarBackend().then(
  (backend) =>
    createRoot(document.getElementById('root')!).render(
      <StrictMode>
        <App backend={backend} />
      </StrictMode>,
    ),
  () => {
    const aviso = document.querySelector('#root [role="status"]');
    if (aviso) aviso.textContent = 'Não foi possível abrir. Verifique a rede e recarregue a página.';
  },
);
