/*
 * Envio de arquivos para o Google Drive, só quando a pessoa pede.
 *
 * Uma janela do Google faz a entrada na conta e a escolha da pasta (parâmetro `trigger_onepick`,
 * developers.google.com/workspace/drive/picker/guides/desktop-mobile-picker). Nenhum código do Google roda dentro do app.
 * O escopo `drive.file` só alcança a pasta escolhida e os arquivos que o próprio app criar, não o resto do Drive.
 * A permissão vale cerca de uma hora e fica só na memória da página: nada é guardado no aparelho nem no banco.
 */

import { simulacao } from './simulacao';

export const CANAL = 'utifast-google-drive';
const ESCOPO = 'https://www.googleapis.com/auth/drive.file';
const PASTA = 'application/vnd.google-apps.folder';
const API = 'https://www.googleapis.com';

export interface PastaDrive {
  id: string;
  nome: string;
  token: string;
  /** Instante (ms) em que a permissão deixa de valer. */
  valeAte: number;
}

export interface ArquivoDrive {
  nome: string;
  conteudo: string;
  tipo: string;
}

export class ErroDrive extends Error {}

export function clienteGoogle(): string | null {
  if (simulacao) return null;
  return ((import.meta.env.VITE_GOOGLE_CLIENT_ID as string | undefined) ?? '').trim() || null;
}

export function enderecoDeEntrada(cliente: string, origem: string, estado: string): string {
  const p = new URLSearchParams({
    client_id: cliente,
    redirect_uri: `${origem}/google-drive.html`,
    response_type: 'token',
    scope: ESCOPO,
    state: estado,
    prompt: 'consent',
    trigger_onepick: 'true',
    allow_folder_selection: 'true',
    mimetypes: PASTA,
  });
  return `https://accounts.google.com/o/oauth2/v2/auth?${p}`;
}

/** Lê o que o Google devolveu. `null` quando a resposta não é deste pedido (outra aba, ou forjada). */
export function lerRetorno(dados: Record<string, string>, estado: string, agora = Date.now()): { token: string; pastaId: string; valeAte: number } | null {
  if (dados.state !== estado) return null;
  if (dados.error === 'access_denied') throw new ErroDrive('A permissão não foi dada no Google. Nada foi enviado.');
  if (dados.error) throw new ErroDrive(`O Google recusou a entrada (${dados.error}).`);
  const token = dados.access_token;
  if (!token) throw new ErroDrive('O Google não devolveu a permissão. Tente de novo.');
  const ids = (dados.picked_file_ids ?? '').split(',').filter(Boolean);
  if (ids.length === 0) throw new ErroDrive('Nenhuma pasta foi escolhida.');
  if (ids.length > 1) throw new ErroDrive('Escolha uma pasta só.');
  const segundos = Number(dados.expires_in) || 3600;
  return { token, pastaId: ids[0]!, valeAte: agora + (segundos - 60) * 1000 };
}

async function pedir(caminho: string, token: string, opcoes: RequestInit = {}): Promise<Record<string, unknown>> {
  let r: Response;
  try {
    r = await fetch(`${API}${caminho}`, { ...opcoes, headers: { ...opcoes.headers, Authorization: `Bearer ${token}` } });
  } catch {
    throw new ErroDrive('Sem conexão com o Google Drive. Verifique a rede e tente de novo.');
  }
  if (r.ok) return (await r.json()) as Record<string, unknown>;
  if (r.status === 401) throw new ErroDrive('A permissão do Google venceu. Escolha a pasta de novo.');
  if (r.status === 403 || r.status === 404) throw new ErroDrive('O Google não deixou gravar nessa pasta. Escolha uma pasta sua ou uma em que você possa editar.');
  throw new ErroDrive(`O Google Drive não respondeu como esperado (${r.status}). Tente de novo.`);
}

export async function conferirPasta(token: string, id: string): Promise<string> {
  const p = await pedir(`/drive/v3/files/${encodeURIComponent(id)}?fields=name,mimeType,capabilities(canAddChildren)&supportsAllDrives=true`, token);
  if (p.mimeType !== PASTA) throw new ErroDrive('O item escolhido não é uma pasta.');
  if ((p.capabilities as { canAddChildren?: boolean } | undefined)?.canAddChildren === false) throw new ErroDrive('Você não pode gravar nessa pasta. Escolha outra.');
  return String(p.name);
}

/** Corpo com os dados do arquivo e o conteúdo, no formato que a API do Drive pede. */
export function corpoDoEnvio(arquivo: ArquivoDrive, pastaId: string, limite: string): string {
  const metadados = JSON.stringify({ name: arquivo.nome, parents: [pastaId] });
  return [`--${limite}`, 'Content-Type: application/json; charset=UTF-8', '', metadados, `--${limite}`, `Content-Type: ${arquivo.tipo}`, '', arquivo.conteudo, `--${limite}--`, ''].join('\r\n');
}

/** Cria o arquivo na pasta e devolve o endereço dele no Drive. */
export async function enviarParaDrive(arquivo: ArquivoDrive, pasta: PastaDrive): Promise<string | null> {
  if (Date.now() >= pasta.valeAte) throw new ErroDrive('A permissão do Google venceu. Escolha a pasta de novo.');
  const limite = `utifast-${crypto.randomUUID()}`;
  const r = await pedir('/upload/drive/v3/files?uploadType=multipart&fields=id,webViewLink&supportsAllDrives=true', pasta.token, {
    method: 'POST',
    headers: { 'Content-Type': `multipart/related; boundary=${limite}` },
    body: corpoDoEnvio(arquivo, pasta.id, limite),
  });
  const link = r.webViewLink;
  return typeof link === 'string' && link.startsWith('https://') ? link : null;
}

/** Abre a janela do Google e espera a pasta. Precisa ser chamada direto do toque, senão o navegador bloqueia a janela. */
export function escolherPasta(cliente: string, cancelar: AbortSignal): Promise<PastaDrive> {
  const estado = crypto.randomUUID();
  const janela = window.open(enderecoDeEntrada(cliente, window.location.origin, estado), 'utifast-google', 'popup,width=520,height=680');
  if (!janela) return Promise.reject(new ErroDrive('O navegador bloqueou a janela do Google. Libere as janelas deste site e tente de novo.'));
  return new Promise((resolve, reject) => {
    const canal = new BroadcastChannel(CANAL);
    const fechar = () => canal.close();
    canal.onmessage = (e: MessageEvent<Record<string, string>>) => {
      try {
        const lido = lerRetorno(e.data, estado);
        if (!lido) return;
        fechar();
        conferirPasta(lido.token, lido.pastaId).then((nome) => resolve({ id: lido.pastaId, nome, token: lido.token, valeAte: lido.valeAte }), reject);
      } catch (erro) {
        fechar();
        reject(erro as Error);
      }
    };
    cancelar.addEventListener('abort', () => {
      fechar();
      reject(new ErroDrive('Entrada pelo Google cancelada.'));
    });
  });
}
