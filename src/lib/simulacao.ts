/*
 * Demonstração dentro do site publicado: o mesmo app em outro endereço, com pacientes inventados e sem banco.
 * É decidido uma vez, ao abrir a página: uma página nunca passa de real a simulada, então os dados não se misturam.
 */
export const BASE_SIMULACAO = '/demonstracao';

export function ehSimulacao(caminho: string): boolean {
  return caminho === BASE_SIMULACAO || caminho.startsWith(`${BASE_SIMULACAO}/`);
}

export const simulacao = typeof window !== 'undefined' && ehSimulacao(window.location.pathname);
