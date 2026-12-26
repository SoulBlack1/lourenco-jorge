import { useId, type ReactNode } from 'react';
import { escolherTema, useEscolhaTema, type EscolhaTema } from '../lib/aparencia';

const OPCOES: { valor: EscolhaTema; nome: string; desenho: ReactNode }[] = [
  { valor: 'automatico', nome: 'Automático', desenho: <><circle cx="12" cy="12" r="8.5" /><path d="M12 3.500a8.500 8.500 0 0 1 0 17z" fill="currentColor" /></> },
  { valor: 'claro', nome: 'Claro', desenho: <><circle cx="12" cy="12" r="4" /><path d="M12 2.500v2.500M12 19v2.500M2.500 12H5M19 12h2.500M5.300 5.300l1.700 1.700M17 17l1.700 1.700M18.700 5.300 17 7M7 17l-1.700 1.700" /></> },
  { valor: 'escuro', nome: 'Escuro', desenho: <path d="M20 14.500A8.500 8.500 0 0 1 9.500 4a8.500 8.500 0 1 0 10.500 10.500z" /> },
];

/** Claro, escuro ou o do aparelho. Aparece no menu e em Minha conta (lá o título da seção já diz “Tema”). */
export function SeletorTema({ semTitulo = false }: { semTitulo?: boolean }) {
  const escolha = useEscolhaTema();
  const nome = useId();
  return (
    <fieldset className="seletor-tema">
      <legend className={semTitulo ? 'visualmente-oculto' : undefined}>Tema</legend>
      <div className="seletor-tema-opcoes">
        {OPCOES.map((o) => (
          <label key={o.valor} className={escolha === o.valor ? 'marcada' : undefined}>
            <input type="radio" name={nome} value={o.valor} checked={escolha === o.valor} onChange={() => escolherTema(o.valor)} />
            <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
              {o.desenho}
            </svg>
            {o.nome}
          </label>
        ))}
      </div>
    </fieldset>
  );
}
