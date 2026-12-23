import type { Backend, NovaFicha } from './tipos-dados';
import { ErroFichaMudou, ErroSemConexao, mensagemDe } from './erros';

/*
 * Fichas de plantão guardadas no aparelho quando a rede cai, para enviar quando ela voltar.
 *
 * A ideia (guardar primeiro no aparelho, repetir o envio, tratar conflito) vem do RxDB. A biblioteca não entrou:
 * a replicação dela espera editar e marcar linhas como apagadas, e aqui toda ficha é uma linha nova que aponta
 * para a anterior. Quem decide o conflito continua sendo o banco (`ErroFichaMudou`), e a pessoa, na tela.
 *
 * Contém dado de saúde. Por isso:
 *   - só guarda quando a pessoa toca no botão;
 *   - o conteúdo fica cifrado (AES-GCM) com uma chave que o navegador não deixa copiar;
 *   - some ao enviar, ao sair do app e depois de 48 horas. Da vencida fica só uma marca, sem conteúdo, para a pessoa saber.
 * Isso protege uma cópia do arquivo. Não protege de quem usa o aparelho desbloqueado com a sessão aberta.
 */

export const VALIDADE_MS = 48 * 60 * 60 * 1000;
/** Quanto tempo a marca de uma ficha vencida espera a pessoa voltar ao app. */
export const VALIDADE_MARCA_MS = 30 * 24 * 60 * 60 * 1000;
const TENTATIVAS = 3;

export type SituacaoNaFila = 'aguardando' | 'conflito' | 'recusada';
interface Etiqueta {
  id: string;
  usuarioId: string;
  internacaoId: string;
  guardadaEm: string;
  situacao: SituacaoNaFila;
  motivo: string | null;
  tentativas: number;
  /** Versões desta ficha já enviadas sem resposta: podem ter chegado ao banco. */
  tentados?: string[];
}
export interface RegistroCifrado extends Etiqueta {
  iv: Uint8Array<ArrayBuffer>;
  cifra: ArrayBuffer;
}
/** O que sobra de uma ficha que venceu sem ser enviada. Nada do que foi escrito, nem leito ou prontuário. */
export interface FichaVencida {
  id: string;
  usuarioId: string;
  internacaoId: string;
  pacienteId: string | null;
  guardadaEm: string;
  situacao: 'vencida';
}
export type Registro = RegistroCifrado | FichaVencida;
const viva = (r: Registro): r is RegistroCifrado => r.situacao !== 'vencida';

export interface FichaNaFila extends Etiqueta {
  ficha: NovaFicha;
  /** Leito ou prontuário, para a pessoa reconhecer. */
  rotulo: string;
}

/** Onde os registros ficam: IndexedDB no navegador, memória nos testes. */
export interface Cofre {
  chave(): Promise<CryptoKey>;
  todos(): Promise<Registro[]>;
  por(r: Registro): Promise<void>;
  tirar(id: string): Promise<void>;
}

export const novaChave = () => crypto.subtle.generateKey({ name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);

export function criarFila(cofre: Cofre, agora: () => number = Date.now) {
  let enviando: Promise<string[]> | null = null;

  async function abrir({ iv, cifra, ...etiqueta }: RegistroCifrado): Promise<FichaNaFila | null> {
    try {
      const claro = await crypto.subtle.decrypt({ name: 'AES-GCM', iv }, await cofre.chave(), cifra);
      return { ...etiqueta, ...(JSON.parse(new TextDecoder().decode(claro)) as Pick<FichaNaFila, 'ficha' | 'rotulo'>) };
    } catch {
      return null;
    }
  }

  /** Tira o conteúdo das que passaram do prazo, de quem forem, e deixa a marca no lugar. */
  async function vencer(): Promise<void> {
    for (const r of await cofre.todos()) {
      const idade = agora() - Date.parse(r.guardadaEm);
      if (!viva(r)) {
        if (idade >= VALIDADE_MARCA_MS) await cofre.tirar(r.id);
      } else if (idade >= VALIDADE_MS) {
        const pacienteId = (await abrir(r))?.ficha.pacienteId ?? null;
        await cofre.por({ id: r.id, usuarioId: r.usuarioId, internacaoId: r.internacaoId, pacienteId, guardadaEm: r.guardadaEm, situacao: 'vencida' });
      }
    }
  }

  /** Só as da pessoa. */
  async function listar(usuarioId: string): Promise<FichaNaFila[]> {
    await vencer();
    const vivas = (await cofre.todos()).filter(viva).filter((r) => r.usuarioId === usuarioId);
    const abertas = await Promise.all(vivas.sort((a, b) => a.guardadaEm.localeCompare(b.guardadaEm)).map(abrir));
    return abertas.filter((x) => x !== null);
  }

  async function vencidas(usuarioId: string): Promise<FichaVencida[]> {
    await vencer();
    return (await cofre.todos()).filter((r) => !viva(r)).filter((r) => r.usuarioId === usuarioId);
  }

  /**
   * Uma por internação: guardar de novo troca a anterior.
   * `tentados`: versões que a tela já tentou salvar sem saber se chegaram ao banco.
   */
  async function guardar(usuarioId: string, ficha: NovaFicha, rotulo: string, tentados: string[] = []): Promise<void> {
    const iv = crypto.getRandomValues(new Uint8Array(12));
    const cifra = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, await cofre.chave(), new TextEncoder().encode(JSON.stringify({ ficha, rotulo })));
    const antigas = (await cofre.todos()).filter(viva).filter((r) => r.usuarioId === usuarioId && r.internacaoId === ficha.internacaoId && r.id !== ficha.id);
    const jaTentados = [...new Set([...antigas.flatMap((r) => [...(r.tentados ?? []), r.id]), ...tentados])].filter((id) => id !== ficha.id);
    // Primeiro a nova, depois sai a antiga: se faltar espaço, nada se perde.
    await cofre.por({ id: ficha.id, usuarioId, internacaoId: ficha.internacaoId, guardadaEm: new Date(agora()).toISOString(), situacao: 'aguardando', motivo: null, tentativas: 0, tentados: jaTentados, iv, cifra });
    for (const r of antigas) await cofre.tirar(r.id);
  }

  async function marcar(id: string, mudanca: Partial<Etiqueta>): Promise<void> {
    const r = (await cofre.todos()).find((x) => x.id === id);
    if (r && viva(r)) await cofre.por({ ...r, ...mudanca });
  }

  /**
   * Conflito com uma versão da própria pessoa, que chegou ao banco sem a resposta voltar, não é conflito: a nova entra
   * depois dela. O banco continua decidindo: ele só aceita se essa versão existir e for a última.
   */
  async function gravar(backend: Pick<Backend, 'salvarFicha'>, f: FichaNaFila): Promise<void> {
    try {
      await backend.salvarFicha(f.ficha);
    } catch (e) {
      if (!(e instanceof ErroFichaMudou)) throw e;
      for (const anteriorId of [...(f.tentados ?? [])].reverse()) {
        try {
          return await backend.salvarFicha({ ...f.ficha, anteriorId });
        } catch (outro) {
          if (outro instanceof ErroSemConexao) throw outro;
        }
      }
      throw e;
    }
  }

  async function passar(backend: Pick<Backend, 'salvarFicha'>, usuarioId: string, insistir: boolean): Promise<string[]> {
    const enviadas: string[] = [];
    for (const f of await listar(usuarioId)) {
      if (f.situacao === 'conflito' || (f.situacao === 'recusada' && !insistir)) continue;
      try {
        await gravar(backend, f);
      } catch (e) {
        if (e instanceof ErroSemConexao) break;
        if (e instanceof ErroFichaMudou) await marcar(f.id, { situacao: 'conflito', motivo: null });
        else {
          // Pode ser passageiro (a sessão sendo renovada logo que a rede volta): só desiste depois de algumas vezes.
          const tentativas = f.tentativas + 1;
          await marcar(f.id, { tentativas, motivo: mensagemDe(e, 'O banco recusou a ficha.'), situacao: tentativas >= TENTATIVAS ? 'recusada' : 'aguardando' });
        }
        continue;
      }
      await cofre.tirar(f.id);
      enviadas.push(f.id);
    }
    return enviadas;
  }

  return {
    listar,
    vencidas,
    guardar,
    tirar: (id: string) => cofre.tirar(id),
    async tirarDaInternacao(usuarioId: string, internacaoId: string) {
      for (const r of await cofre.todos()) if (viva(r) && r.usuarioId === usuarioId && r.internacaoId === internacaoId) await cofre.tirar(r.id);
    },
    async apagarDe(usuarioId: string) {
      for (const r of await cofre.todos()) if (r.usuarioId === usuarioId) await cofre.tirar(r.id);
    },
    /** Tenta enviar o que está parado, em ordem. Devolve os ids gravados. Duas chamadas juntas viram uma. */
    enviar(backend: Pick<Backend, 'salvarFicha'>, usuarioId: string, insistir = false): Promise<string[]> {
      enviando ??= passar(backend, usuarioId, insistir).finally(() => {
        enviando = null;
      });
      return enviando;
    },
  };
}
export type Fila = ReturnType<typeof criarFila>;

const pedir = <T,>(r: IDBRequest<T>) =>
  new Promise<T>((ok, falha) => {
    r.onsuccess = () => ok(r.result);
    r.onerror = () => falha(r.error);
  });

/** `null` quando o navegador não oferece (aba privada antiga, página sem HTTPS). */
export function cofreDoNavegador(nome = 'lourenco-jorge-fila'): Cofre | null {
  if (typeof indexedDB === 'undefined' || typeof crypto === 'undefined' || !crypto.subtle) return null;
  let banco: Promise<IDBDatabase> | null = null;
  const abrir = () => {
    banco ??= new Promise<IDBDatabase>((ok, falha) => {
      const r = indexedDB.open(nome, 1);
      r.onupgradeneeded = () => {
        r.result.createObjectStore('chaves');
        r.result.createObjectStore('fichas', { keyPath: 'id' });
      };
      r.onsuccess = () => ok(r.result);
      r.onerror = () => falha(r.error);
    }).catch((e: unknown) => {
      banco = null;
      throw e;
    });
    return banco;
  };
  /** Espera a transação terminar, e não só o pedido: antes disso a gravação ainda pode falhar por falta de espaço. */
  const gravar = async (fazer: (loja: IDBObjectStore) => void) => {
    const t = (await abrir()).transaction('fichas', 'readwrite');
    fazer(t.objectStore('fichas'));
    await new Promise<void>((ok, falha) => {
      t.oncomplete = () => ok();
      t.onerror = t.onabort = () => falha(t.error);
    });
  };
  return {
    async chave() {
      const db = await abrir();
      const ler = () => pedir(db.transaction('chaves').objectStore('chaves').get('v1') as IDBRequest<CryptoKey | undefined>);
      const existente = await ler();
      if (existente) return existente;
      const nova = await novaChave();
      // `add` falha se outra aba criou a chave antes: aí vale a dela.
      await pedir(db.transaction('chaves', 'readwrite').objectStore('chaves').add(nova, 'v1')).catch(() => undefined);
      return (await ler())!;
    },
    todos: async () => pedir((await abrir()).transaction('fichas').objectStore('fichas').getAll() as IDBRequest<Registro[]>),
    por: (r) => gravar((loja) => loja.put(r)),
    tirar: (id) => gravar((loja) => loja.delete(id)),
  };
}
