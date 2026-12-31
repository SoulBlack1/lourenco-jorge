import { useCallback, useState } from 'react';

/** Fica só neste aparelho e só a própria pessoa vê. Nada vai para o banco. */
export interface Progresso {
  /** Fichas, aulas e casos concluídos, pelo código. */
  feitos: string[];
  /** Última resposta de cada pergunta: acertou ou não. */
  respostas: Record<string, boolean>;
  desafios: string[];
}

const VAZIO: Progresso = { feitos: [], respostas: {}, desafios: [] };
const chave = (pessoa: string) => `lourenco-jorge:ensino:v1:${pessoa}`;

const textos = (x: unknown) => (Array.isArray(x) ? x.filter((i): i is string => typeof i === 'string') : []);

export function lerProgresso(pessoa: string, onde: Pick<Storage, 'getItem'>): Progresso {
  try {
    const d = JSON.parse(onde.getItem(chave(pessoa)) ?? 'null') as Partial<Progresso> | null;
    if (!d || typeof d !== 'object') return VAZIO;
    const respostas = Object.fromEntries(Object.entries(d.respostas ?? {}).filter((r): r is [string, boolean] => typeof r[1] === 'boolean'));
    return { feitos: textos(d.feitos), respostas, desafios: textos(d.desafios) };
  } catch {
    return VAZIO;
  }
}

const mais = (lista: string[], codigo: string) => (lista.includes(codigo) ? lista : [...lista, codigo]);

export function useProgresso(pessoa: string) {
  const [progresso, setProgresso] = useState(() => lerProgresso(pessoa, window.localStorage));
  const mudar = useCallback(
    (como: (p: Progresso) => Progresso) =>
      setProgresso((p) => {
        const novo = como(p);
        try {
          if (novo === VAZIO) window.localStorage.removeItem(chave(pessoa));
          else window.localStorage.setItem(chave(pessoa), JSON.stringify(novo));
        } catch {
          // Sem armazenamento, vale só nesta visita.
        }
        return novo;
      }),
    [pessoa],
  );
  return {
    progresso,
    concluir: useCallback((codigo: string) => mudar((p) => ({ ...p, feitos: mais(p.feitos, codigo) })), [mudar]),
    desfazer: useCallback((codigo: string) => mudar((p) => ({ ...p, feitos: p.feitos.filter((c) => c !== codigo) })), [mudar]),
    responder: useCallback((codigo: string, certo: boolean) => mudar((p) => ({ ...p, respostas: { ...p.respostas, [codigo]: certo } })), [mudar]),
    vencer: useCallback((codigo: string) => mudar((p) => ({ ...p, desafios: mais(p.desafios, codigo) })), [mudar]),
    apagar: useCallback(() => mudar(() => VAZIO), [mudar]),
  };
}
export type UsoProgresso = ReturnType<typeof useProgresso>;
