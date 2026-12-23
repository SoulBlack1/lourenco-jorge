import { createContext, useContext, useMemo, type ReactNode } from 'react';
import { itensAConferir } from '../escalas/apresentacao';
import { versaoDoItem, type Edicao } from '../escalas/edicao';
import { usarEdicoes } from '../escalas/registro';
import type { DefinicaoEscala, ItemEscala } from '../escalas/tipos';
import { useCarregar } from './sessao';
import type { Conferencia } from './tipos-dados';

/*
 * Conferência dos textos com a ficha oficial, registrada pela coordenação.
 * O arquivo da escala continua dizendo o que foi conferido na implementação (`textoConferido`);
 * as conferências feitas no app se somam a isso e valem só para a versão do texto em que foram feitas.
 * Os textos editados pela coordenação entram em uso aqui, porque toda tela que mostra item lê este contexto.
 */

interface Valor {
  conferenciaDe(escala: DefinicaoEscala, itemId: string): Conferencia | undefined;
  /** Itens sem conferência ou com divergência em aberto. */
  pendentes(escala: DefinicaoEscala): ItemEscala[];
  erro: string | null;
  atualizar(): void;
  edicoes: Edicao[];
  /** Não deu para ler os textos editados: as telas mostram os originais, e a avaliação é gravada como feita com eles. */
  erroEdicoes: string | null;
  atualizarEdicoes(): void;
}

const chave = (escalaId: string, versao: string, itemId: string) => `${escalaId}|${versao}|${itemId}`;

export function montarConferencias(lista: Conferencia[]): Pick<Valor, 'conferenciaDe' | 'pendentes'> {
  const mapa = new Map(lista.map((c) => [chave(c.escalaId, c.escalaVersao, c.itemId), c]));
  const conferenciaDe = (escala: DefinicaoEscala, itemId: string) => mapa.get(chave(escala.id, versaoDoItem(escala, itemId), itemId));
  return {
    conferenciaDe,
    pendentes: (escala) => itensAConferir(escala).filter((i) => conferenciaDe(escala, i.id)?.situacao !== 'confere'),
  };
}

const Contexto = createContext<Valor>({ ...montarConferencias([]), erro: null, atualizar: () => {}, edicoes: [], erroEdicoes: null, atualizarEdicoes: () => {} });
const NENHUMA: Edicao[] = [];

export function ProvedorConferencias({ children }: { children: ReactNode }) {
  const lista = useCarregar((b) => b.listarConferencias(), []);
  const { dados, erro, atualizar } = lista;
  const textos = useCarregar((b) => b.listarEdicoes(), []);
  const edicoes = textos.dados ?? NENHUMA;
  const { erro: erroEdicoes, atualizar: atualizarEdicoes } = textos;
  const valor = useMemo(() => {
    usarEdicoes(edicoes);
    return { ...montarConferencias(dados ?? []), erro, atualizar, edicoes, erroEdicoes, atualizarEdicoes };
  }, [dados, erro, atualizar, edicoes, erroEdicoes, atualizarEdicoes]);
  return <Contexto.Provider value={valor}>{children}</Contexto.Provider>;
}

export function useConferencias(): Valor {
  return useContext(Contexto);
}
