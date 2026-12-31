import { aulasParametros } from './parametros-aulas';
import { casosParametros } from './parametros-casos';
import { fichasParametros } from './parametros-fichas';
import { perguntasParametros } from './parametros-perguntas';
import type { Trilha } from './tipos';

export const TRILHAS: Trilha[] = [
  { id: 'parametros', nome: 'Parâmetros do ventilador', resumo: 'O que cada número quer dizer, quando preocupa e o que muda quando você mexe nele.', fichas: fichasParametros, aulas: aulasParametros, perguntas: perguntasParametros, casos: casosParametros },
];

/** Combinadas, ainda não escritas. */
export const PROXIMAS_TRILHAS = ['Gasometria', 'Modos ventilatórios', 'Desmame e TRE', 'Escalas e mobilização'];

export const buscarTrilha = (id: string | undefined) => TRILHAS.find((t) => t.id === id);
