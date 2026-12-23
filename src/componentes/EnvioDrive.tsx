import { useEffect, useRef, useState } from 'react';
import { baixarTexto } from '../lib/csv';
import { mensagemDe } from '../lib/erros';
import { clienteGoogle, enviarParaDrive, escolherPasta, type ArquivoDrive, type PastaDrive } from '../lib/google-drive';
import { Botao } from './ui';

interface Props {
  /** Gera o arquivo e registra a exportação. Falhou, lança erro com a explicação. */
  gerar: () => Promise<ArquivoDrive>;
  desativado?: boolean;
}

/** Entrar pelo Google, escolher a pasta e exportar. A permissão some ao sair da tela. */
export function EnvioDrive({ gerar, desativado = false }: Props) {
  const cliente = clienteGoogle();
  const [pasta, setPasta] = useState<PastaDrive | null>(null);
  const [etapa, setEtapa] = useState<'parado' | 'google' | 'enviando'>('parado');
  const [mensagem, setMensagem] = useState<{ ok: boolean; texto: string; link?: string | null } | null>(null);
  /** Já gerado e registrado, mas que não chegou ao Drive: tentar de novo não registra outra exportação. */
  const [parado, setParado] = useState<ArquivoDrive | null>(null);
  const espera = useRef<AbortController | null>(null);
  useEffect(() => () => espera.current?.abort(), []);

  if (!cliente) return null;

  async function entrar() {
    setMensagem(null);
    setEtapa('google');
    const meu = new AbortController();
    espera.current = meu;
    try {
      setPasta(await escolherPasta(cliente!, meu.signal));
    } catch (e) {
      if (!meu.signal.aborted) setMensagem({ ok: false, texto: mensagemDe(e, 'Não foi possível entrar pelo Google.') });
    } finally {
      setEtapa('parado');
    }
  }

  async function exportar() {
    if (!pasta) return;
    setMensagem(null);
    setEtapa('enviando');
    let arquivo = parado;
    try {
      arquivo ??= await gerar();
      const link = await enviarParaDrive(arquivo, pasta);
      setParado(null);
      setMensagem({ ok: true, texto: `${arquivo.nome} está na pasta ${pasta.nome}.`, link });
    } catch (e) {
      setParado(arquivo);
      if (Date.now() >= pasta.valeAte) setPasta(null);
      setMensagem({ ok: false, texto: mensagemDe(e, 'Não foi possível exportar para o Drive.') });
    } finally {
      setEtapa('parado');
    }
  }

  return (
    <div className="envio-drive" role="group" aria-labelledby="titulo-drive">
      <h3 id="titulo-drive">Google Drive</h3>
      {pasta ? (
        <>
          <p>
            Pasta: <strong>{pasta.nome}</strong>
          </p>
          <div className="acoes-linha">
            <Botao tom="primario" onClick={() => void exportar()} disabled={desativado || etapa !== 'parado'}>
              {etapa === 'enviando' ? 'Enviando…' : parado ? 'Tentar enviar de novo' : 'Exportar para o Drive'}
            </Botao>
            <Botao onClick={() => void entrar()} disabled={etapa !== 'parado'}>
              Trocar pasta
            </Botao>
          </div>
        </>
      ) : (
        <>
          <p className="dica">O app só alcança a pasta que você escolher e os arquivos que ele criar. Use uma conta e uma pasta autorizadas pelo hospital.</p>
          <div className="acoes-linha">
            <Botao onClick={() => void entrar()} disabled={etapa !== 'parado'}>
              {etapa === 'google' ? 'Esperando o Google…' : 'Entrar pelo Google e escolher a pasta'}
            </Botao>
            {etapa === 'google' && <Botao onClick={() => espera.current?.abort()}>Cancelar</Botao>}
          </div>
        </>
      )}
      <div role="status">
        {mensagem && (
          <p className={mensagem.ok ? 'sucesso' : 'erro'}>
            {mensagem.texto}{' '}
            {mensagem.link && (
              <a href={mensagem.link} target="_blank" rel="noreferrer">
                Abrir no Drive
              </a>
            )}
          </p>
        )}
      </div>
      {parado && (
        <Botao onClick={() => baixarTexto(parado.nome, parado.conteudo, parado.tipo)}>Baixar o arquivo neste aparelho</Botao>
      )}
    </div>
  );
}
