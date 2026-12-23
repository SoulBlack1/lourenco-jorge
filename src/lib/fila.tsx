import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { cofreDoNavegador, criarFila, type FichaNaFila, type FichaVencida } from './fila-fichas';
import { useSessao } from './sessao';
import { simulacao } from './simulacao';
import type { NovaFicha } from './tipos-dados';

/** Fila de fichas da pessoa que entrou: guarda, envia sozinha quando dá e avisa as telas. */
export interface ValorFila {
  /** Falso quando o navegador não deixa guardar. */
  disponivel: boolean;
  itens: FichaNaFila[];
  /** Marcas das que passaram do prazo sem serem enviadas. */
  vencidas: FichaVencida[];
  /** Fichas enviadas nesta visita, por internação, com o id da versão gravada. */
  enviadas: Record<string, string>;
  /** `tentados`: ids de versões que a tela já tentou salvar sem ter resposta. */
  guardar(ficha: NovaFicha, rotulo: string, tentados?: string[]): Promise<void>;
  /** Tenta de novo, inclusive as recusadas. */
  tentar(): Promise<void>;
  tirarDaInternacao(internacaoId: string): Promise<void>;
  dispensarVencidas(): Promise<void>;
  apagarTudo(): Promise<void>;
}

const VAZIA: ValorFila = { disponivel: false, itens: [], vencidas: [], enviadas: {}, guardar: async () => {}, tentar: async () => {}, tirarDaInternacao: async () => {}, dispensarVencidas: async () => {}, apagarTudo: async () => {} };
const Contexto = createContext<ValorFila>(VAZIA);
export const useFila = () => useContext(Contexto);

const INTERVALO_MS = 30_000;

export function ProvedorFila({ children }: { children: ReactNode }) {
  const { backend, estado, tranca } = useSessao();
  const usuarioId = estado.tipo === 'ativo' ? estado.profissional.id : null;
  const [fila] = useState(() => {
    const cofre = simulacao ? null : cofreDoNavegador();
    return cofre && criarFila(cofre);
  });
  const [itens, setItens] = useState<FichaNaFila[]>([]);
  const [vencidas, setVencidas] = useState<FichaVencida[]>([]);
  const [enviadas, setEnviadas] = useState<Record<string, string>>({});
  const atual = useRef(usuarioId);
  atual.current = usuarioId;

  const reler = useCallback(async () => {
    const lidos = fila && usuarioId ? await fila.listar(usuarioId).catch((): FichaNaFila[] => []) : [];
    const passadas = fila && usuarioId ? await fila.vencidas(usuarioId).catch((): FichaVencida[] => []) : [];
    if (atual.current === usuarioId) {
      setItens(lidos);
      setVencidas(passadas);
    }
    return lidos;
  }, [fila, usuarioId]);

  const enviar = useCallback(
    async (insistir = false) => {
      if (!fila || !usuarioId || !backend) return;
      const antes = await reler();
      // Sem sessão, o banco recusaria e gastaria as tentativas. Ao destravar, este envio roda de novo.
      if (antes.length === 0 || tranca) return;
      const ids = await fila.enviar(backend, usuarioId, insistir).catch((): string[] => []);
      const gravadas = antes.filter((i) => ids.includes(i.id));
      if (gravadas.length > 0) setEnviadas((e) => ({ ...e, ...Object.fromEntries(gravadas.map((i) => [i.internacaoId, i.id])) }));
      await reler();
    },
    [fila, usuarioId, backend, reler, tranca],
  );

  // Ao entrar e quando a rede volta. Com algo parado, também de tempos em tempos: Wi-Fi ruim não dispara "online".
  useEffect(() => {
    void enviar();
    const aoVoltar = () => void enviar();
    window.addEventListener('online', aoVoltar);
    return () => window.removeEventListener('online', aoVoltar);
  }, [enviar]);
  const parado = itens.some((i) => i.situacao === 'aguardando');
  useEffect(() => {
    if (!parado) return;
    const t = setInterval(() => void enviar(), INTERVALO_MS);
    return () => clearInterval(t);
  }, [parado, enviar]);

  const valor = useMemo<ValorFila>(
    () => ({
      disponivel: fila !== null,
      itens,
      vencidas,
      enviadas,
      async guardar(ficha, rotulo, tentados) {
        if (!fila || !usuarioId) throw new Error('Este navegador não permite guardar a ficha.');
        await fila.guardar(usuarioId, ficha, rotulo, tentados);
        await reler();
      },
      tentar: () => enviar(true),
      async tirarDaInternacao(internacaoId) {
        if (fila && usuarioId) await fila.tirarDaInternacao(usuarioId, internacaoId);
        await reler();
      },
      async dispensarVencidas() {
        for (const v of vencidas) await fila?.tirar(v.id);
        await reler();
      },
      async apagarTudo() {
        if (fila && usuarioId) await fila.apagarDe(usuarioId);
        await reler();
      },
    }),
    [fila, itens, vencidas, enviadas, usuarioId, reler, enviar],
  );
  return <Contexto.Provider value={valor}>{children}</Contexto.Provider>;
}
