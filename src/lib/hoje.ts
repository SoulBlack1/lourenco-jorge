import { useEffect, useState } from 'react';
import { diaLocal } from './validacao';

/** Dia de hoje no fuso do hospital. Muda sozinho à meia-noite, mesmo com a tela aberta ou voltando de segundo plano. */
export function useHoje(): string {
  const [hoje, setHoje] = useState(() => diaLocal(new Date()));
  useEffect(() => {
    const conferir = () => setHoje(diaLocal(new Date()));
    const relogio = setInterval(conferir, 30_000);
    document.addEventListener('visibilitychange', conferir);
    window.addEventListener('focus', conferir);
    return () => {
      clearInterval(relogio);
      document.removeEventListener('visibilitychange', conferir);
      window.removeEventListener('focus', conferir);
    };
  }, []);
  return hoje;
}
