import { ehOpcoes, todosOsItens } from './pontuacao';
import type { DefinicaoEscala, ItemEscala } from './tipos';

/*
 * Edição dos textos dos itens pela coordenação.
 *
 * Só muda redação: enunciado, instrução, e rótulo e descrição de cada opção. Pontos, opções, número de itens, limites
 * e faixas são do arquivo da escala, porque deles saem o escore e a interpretação publicada.
 *
 * Cada edição é uma linha nova, com número de ordem. A versão da escala ganha esse número ("1.0.0+t12"), e a avaliação
 * grava a versão: dá para mostrar, meses depois, o texto que estava na tela quando ela foi feita.
 */

export interface TextosOpcao {
  rotulo?: string;
  descricao?: string;
}
/** Só o que foi trocado. Instrução ou descrição vazia quer dizer "sem esse texto". Tudo ausente: texto original. */
export interface TextosItem {
  enunciado?: string;
  instrucao?: string;
  /** Por pontos da opção, que não se repetem no item. */
  opcoes?: Record<string, TextosOpcao>;
}
export interface NovaEdicao {
  escalaId: string;
  itemId: string;
  textos: TextosItem;
  motivo: string;
}
export interface Edicao extends NovaEdicao {
  ordem: number;
  editadoPor: string;
  editadoEm: string;
}

const MARCA = '+t';
export const versaoBase = (versao: string): string => versao.split(MARCA)[0]!;

const LIMITES = { enunciado: 600, instrucao: 1000, rotulo: 200, descricao: 1000 } as const;

function aplicarNoItem(item: ItemEscala, e: Edicao): ItemEscala {
  const t = e.textos;
  const novo: ItemEscala = { ...item, enunciado: t.enunciado ?? item.enunciado, instrucao: (t.instrucao ?? item.instrucao) || undefined, textoConferido: false, edicao: e.ordem };
  if (ehOpcoes(novo)) {
    novo.opcoes = novo.opcoes.map((o) => {
      const x = t.opcoes?.[String(o.pontos)];
      return x ? { ...o, rotulo: x.rotulo ?? o.rotulo, descricao: (x.descricao ?? o.descricao) || undefined } : o;
    });
  }
  return novo;
}

export const semTroca = (t: TextosItem): boolean => t.enunciado === undefined && t.instrucao === undefined && Object.keys(t.opcoes ?? {}).length === 0;

/** A escala com a última edição de cada item. Com `ate`, como estava naquela edição. */
export function escalaEditada(original: DefinicaoEscala, edicoes: Edicao[], ate = Infinity): DefinicaoEscala {
  const daEscala = edicoes.filter((e) => e.escalaId === original.id && e.ordem <= ate);
  if (daEscala.length === 0) return original;
  const ultima = new Map<string, Edicao>();
  for (const e of [...daEscala].sort((a, b) => a.ordem - b.ordem)) ultima.set(e.itemId, e);
  return {
    ...original,
    versao: `${original.versao}${MARCA}${Math.max(...daEscala.map((e) => e.ordem))}`,
    dominios: original.dominios.map((d) => ({
      ...d,
      itens: d.itens.map((i) => {
        const e = ultima.get(i.id);
        return e && !semTroca(e.textos) ? aplicarNoItem(i, e) : i;
      }),
    })),
  };
}

/** Versão do texto de um item, para a conferência valer só para a redação conferida. Editar um item não desfaz a dos outros. */
export function versaoDoItem(escala: DefinicaoEscala, itemId: string): string {
  const edicao = todosOsItens(escala).find((i) => i.id === itemId)?.edicao;
  return versaoBase(escala.versao) + (edicao ? `${MARCA}${edicao}` : '');
}

/** A escala como estava na versão gravada com a avaliação; `undefined` se o arquivo da escala mudou desde então. */
export function escalaNaVersao(original: DefinicaoEscala | undefined, edicoes: Edicao[], versao: string): DefinicaoEscala | undefined {
  if (!original || versaoBase(versao) !== original.versao) return undefined;
  const ordem = Number(versao.split(MARCA)[1] ?? 0);
  return { ...escalaEditada(original, edicoes, ordem), versao };
}

/** O que está no formulário, comparado com o original: guarda só o que difere. */
export function textosTrocados(original: ItemEscala, atual: { enunciado: string; instrucao: string; opcoes: Record<string, { rotulo: string; descricao: string }> }): TextosItem {
  const t: TextosItem = {};
  const enunciado = atual.enunciado.trim();
  const instrucao = atual.instrucao.trim();
  if (enunciado !== original.enunciado) t.enunciado = enunciado;
  if (instrucao !== (original.instrucao ?? '')) t.instrucao = instrucao;
  if (ehOpcoes(original)) {
    const opcoes: Record<string, TextosOpcao> = {};
    for (const o of original.opcoes) {
      const x = atual.opcoes[String(o.pontos)];
      if (!x) continue;
      const troca: TextosOpcao = {};
      if (x.rotulo.trim() !== o.rotulo) troca.rotulo = x.rotulo.trim();
      if (x.descricao.trim() !== (o.descricao ?? '')) troca.descricao = x.descricao.trim();
      if (Object.keys(troca).length > 0) opcoes[String(o.pontos)] = troca;
    }
    if (Object.keys(opcoes).length > 0) t.opcoes = opcoes;
  }
  return t;
}

/** Confere a edição contra a escala do app. As telas e os dois back-ends passam por aqui. */
export function validarEdicao(original: DefinicaoEscala | undefined, nova: NovaEdicao): NovaEdicao {
  const item = original && todosOsItens(original).find((i) => i.id === nova.itemId);
  if (!item) throw new Error('Este item não existe no app.');
  const motivo = nova.motivo.trim();
  if (motivo.length < 5 || motivo.length > 300) throw new Error('Explique o motivo da mudança ou a fonte do texto (5 a 300 letras).');
  const t = nova.textos;
  if (t.enunciado !== undefined && t.enunciado.trim() === '') throw new Error('O enunciado do item não pode ficar vazio.');
  const conferir = (texto: string | undefined, limite: number, nome: string) => {
    if (texto !== undefined && texto.length > limite) throw new Error(`${nome}: use até ${limite} letras.`);
  };
  conferir(t.enunciado, LIMITES.enunciado, 'Enunciado');
  conferir(t.instrucao, LIMITES.instrucao, 'Instrução');
  const pontos = ehOpcoes(item) ? new Set(item.opcoes.map((o) => String(o.pontos))) : new Set<string>();
  const rotulos: string[] = ehOpcoes(item) ? item.opcoes.map((o) => (t.opcoes?.[String(o.pontos)]?.rotulo ?? o.rotulo).trim().toLowerCase()) : [];
  for (const [p, o] of Object.entries(t.opcoes ?? {})) {
    if (!pontos.has(p)) throw new Error('A edição não pode criar opção de resposta.');
    if (o.rotulo !== undefined && o.rotulo.trim() === '') throw new Error(`O texto da opção de ${p} não pode ficar vazio.`);
    conferir(o.rotulo, LIMITES.rotulo, `Opção de ${p}`);
    conferir(o.descricao, LIMITES.descricao, `Descrição da opção de ${p}`);
  }
  if (t.opcoes && new Set(rotulos).size !== rotulos.length) throw new Error('Duas opções ficaram com o mesmo texto. Quem avalia não saberia qual marcar.');
  return { ...nova, motivo };
}

export interface MudancaDeTexto {
  campo: string;
  antes: string;
  depois: string;
}

/** Diferença entre dois momentos do mesmo item, campo a campo. */
export function mudancasDoItem(antes: ItemEscala, depois: ItemEscala): MudancaDeTexto[] {
  const lista: MudancaDeTexto[] = [];
  const comparar = (campo: string, a = '', d = '') => a !== d && lista.push({ campo, antes: a, depois: d });
  comparar('Enunciado', antes.enunciado, depois.enunciado);
  comparar('Instrução', antes.instrucao, depois.instrucao);
  if (ehOpcoes(antes) && ehOpcoes(depois)) {
    antes.opcoes.forEach((o, i) => {
      comparar(`Opção ${o.pontos}`, o.rotulo, depois.opcoes[i]?.rotulo);
      comparar(`Descrição da opção ${o.pontos}`, o.descricao, depois.opcoes[i]?.descricao);
    });
  }
  return lista;
}
