import { createContext, useContext, useMemo, type ReactNode } from 'react';
import { itensAConferir } from '../escalas/apresentacao';
import type { DefinicaoEscala, ItemEscala } from '../escalas/tipos';
import { useCarregar } from './sessao';
import type { Conferencia } from './tipos-dados';

/*
 * Conferência dos textos com a ficha oficial, registrada pela coordenação.
 * O arquivo da escala continua dizendo o que foi conferido na implementação (`textoConferido`);
 * as conferências feitas no app se somam a isso e valem só para a versão da escala em que foram feitas.
 */

interface Valor {
  conferenciaDe(escala: DefinicaoEscala, itemId: string): Conferencia | undefined;
  /** Itens sem conferência ou com divergência em aberto. */
  pendentes(escala: DefinicaoEscala): ItemEscala[];
  erro: string | null;
  atualizar(): void;
}

const chave = (escalaId: string, versao: string, itemId: string) => `${escalaId}|${versao}|${itemId}`;

export function montarConferencias(lista: Conferencia[]): Pick<Valor, 'conferenciaDe' | 'pendentes'> {
  const mapa = new Map(lista.map((c) => [chave(c.escalaId, c.escalaVersao, c.itemId), c]));
  const conferenciaDe = (escala: DefinicaoEscala, itemId: string) => mapa.get(chave(escala.id, escala.versao, itemId));
  return {
    conferenciaDe,
    pendentes: (escala) => itensAConferir(escala).filter((i) => conferenciaDe(escala, i.id)?.situacao !== 'confere'),
  };
}

const Contexto = createContext<Valor>({ ...montarConferencias([]), erro: null, atualizar: () => {} });

export function ProvedorConferencias({ children }: { children: ReactNode }) {
  const lista = useCarregar((b) => b.listarConferencias(), []);
  const { dados, erro, atualizar } = lista;
  const valor = useMemo(() => ({ ...montarConferencias(dados ?? []), erro, atualizar }), [dados, erro, atualizar]);
  return <Contexto.Provider value={valor}>{children}</Contexto.Provider>;
}

export function useConferencias(): Valor {
  return useContext(Contexto);
}
