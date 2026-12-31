import { DESAFIOS } from './desafios';
import { TIPOS } from './gasometria';
import { aulasGasometria } from './gasometria-aulas';
import { casosGasometria } from './gasometria-casos';
import { fichasGasometria } from './gasometria-fichas';
import { perguntasGasometria } from './gasometria-perguntas';
import { LEITURAS } from './leitor';
import { aulasModos } from './modos-aulas';
import { casosModos } from './modos-casos';
import { fichasModos } from './modos-fichas';
import { perguntasModos } from './modos-perguntas';
import { aulasParametros } from './parametros-aulas';
import { casosParametros } from './parametros-casos';
import { fichasParametros } from './parametros-fichas';
import { perguntasParametros } from './parametros-perguntas';
import type { Trilha } from './tipos';

export const TRILHAS: Trilha[] = [
  { id: 'parametros', nome: 'Parâmetros do ventilador', resumo: 'O que cada número quer dizer, quando preocupa e o que muda quando você mexe nele.', fichas: fichasParametros, aulas: aulasParametros, perguntas: perguntasParametros, casos: casosParametros, pratica: { id: 'simulador', nome: 'Simulador', itens: DESAFIOS.map((d) => d.codigo) } },
  { id: 'gasometria', nome: 'Gasometria', resumo: 'Ler uma gasometria na mesma ordem, achar o distúrbio e saber o que ela pede do ventilador.', fichas: fichasGasometria, aulas: aulasGasometria, perguntas: perguntasGasometria, casos: casosGasometria, pratica: { id: 'treinador', nome: 'Treinador', itens: TIPOS.map((t) => t.codigo) } },
  { id: 'modos', nome: 'Modos ventilatórios', resumo: 'Quem começa, o que fica fixo e o que termina cada ciclo. E o que fazer quando paciente e ventilador não combinam.', fichas: fichasModos, aulas: aulasModos, perguntas: perguntasModos, casos: casosModos, pratica: { id: 'leitor', nome: 'Curvas', itens: LEITURAS.map((l) => l.codigo) } },
];

/** Combinadas, ainda não escritas. */
export const PROXIMAS_TRILHAS = ['Desmame e TRE', 'Escalas e mobilização'];

export const buscarTrilha = (id: string | undefined) => TRILHAS.find((t) => t.id === id);
