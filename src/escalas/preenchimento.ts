import { calcularPontuacao, ehOpcoes, todosOsItens, type ResultadoPontuacao } from './pontuacao';
import type { DefinicaoEscala, ItemEscala, Respostas } from './tipos';

/*
 * Regras do preenchimento de uma escala na tela. Não mudam item, texto nem ponto.
 *
 * Nas escalas em que um item pode ficar em branco por não ser testável (NIHSS, Cornell), o app pede que a pessoa
 * diga isso: em branco sem marca é esquecimento e não deixa salvar. No banco, os dois casos são item sem resposta.
 */

/** O item pode ser marcado como "não foi possível testar". Medida opcional (mão não dominante) fica de fora. */
export function aceitaNaoTestado(item: ItemEscala): boolean {
  return !!item.opcional && ehOpcoes(item);
}

/** Resultado para a tela: só é completo quando todo item foi respondido ou marcado como não testado. */
export function resultadoNaTela(escala: DefinicaoEscala, respostas: Respostas, naoTestados: string[]): ResultadoPontuacao {
  const r = calcularPontuacao(escala, respostas);
  const itensPendentes = todosOsItens(escala)
    .filter((i) => respostas[i.id] === undefined && (aceitaNaoTestado(i) ? !naoTestados.includes(i.id) : !i.opcional))
    .map((i) => i.id);
  const completa = r.completa && itensPendentes.length === 0;
  return { ...r, itensPendentes, completa, faixa: completa ? r.faixa : undefined };
}

/** Itens de uma avaliação gravada que ficaram sem resposta e que contam para o escore. */
export function itensSemResposta(escala: DefinicaoEscala, respostas: Respostas): string[] {
  return todosOsItens(escala)
    .filter((i) => aceitaNaoTestado(i) && respostas[i.id] === undefined)
    .map((i) => i.id);
}

export function textoSemResposta(n: number): string {
  return n === 1 ? '1 item sem resposta' : `${n} itens sem resposta`;
}

/** Duas avaliações só se comparam como melhora ou piora quando os mesmos itens foram respondidos. */
export function comparaveis(escala: DefinicaoEscala, a: Respostas, b: Respostas): boolean {
  return itensSemResposta(escala, a).join() === itensSemResposta(escala, b).join();
}

export interface LinhaResposta {
  id: string;
  numero: string | null;
  enunciado: string;
  /** Texto da opção ou medida; nulo sem resposta. */
  resposta: string | null;
  pontos: number | null;
}

/**
 * Respostas de uma avaliação gravada, para leitura. Com a escala em outra versão (ou fora do app),
 * devolve só o que está gravado, sem texto que pode ter mudado.
 */
export function respostasPorItem(escala: DefinicaoEscala | undefined, versao: string, respostas: Respostas): { mesmaVersao: boolean; linhas: LinhaResposta[] } {
  if (!escala || escala.versao !== versao) {
    return { mesmaVersao: false, linhas: Object.entries(respostas).map(([id, pontos]) => ({ id, numero: null, enunciado: id, resposta: null, pontos })) };
  }
  const linhas = todosOsItens(escala).map((i): LinhaResposta => {
    const valor = respostas[i.id];
    const base = { id: i.id, numero: i.numero, enunciado: i.enunciado };
    if (valor === undefined) return { ...base, resposta: null, pontos: null };
    if (!ehOpcoes(i)) return { ...base, resposta: `${valor.toLocaleString('pt-BR')} ${i.unidade}`, pontos: null };
    const o = i.opcoes.find((x) => x.pontos === valor);
    // Na MRC e na CPAx o rótulo é só o número; o texto do grau está na descrição.
    return { ...base, resposta: (o?.rotulo === String(valor) ? o.descricao : o?.rotulo) ?? String(valor), pontos: valor };
  });
  return { mesmaVersao: true, linhas };
}

/** Texto de um número dentro de `<input type="number">`: com ponto. Com vírgula o navegador mostra o campo vazio. */
export function textoDoCampoNumerico(valor: number): string {
  return String(valor);
}
