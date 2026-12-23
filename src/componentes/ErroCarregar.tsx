import { Aviso, Botao } from './ui';

/** Falha ao carregar uma página, com a opção de tentar de novo. */
export function ErroCarregar({ erro, onTentar }: { erro: string | null | undefined; onTentar: () => void }) {
  if (!erro) return null;
  return (
    <Aviso className="aviso-acao" role="alert">
      <span>{erro}</span>
      <Botao onClick={onTentar}>
        Tentar de novo
      </Botao>
    </Aviso>
  );
}
