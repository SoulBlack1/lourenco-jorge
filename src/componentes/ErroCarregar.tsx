/** Falha ao carregar uma página, com a opção de tentar de novo. */
export function ErroCarregar({ erro, onTentar }: { erro: string | null | undefined; onTentar: () => void }) {
  if (!erro) return null;
  return (
    <div className="aviso aviso-acao" role="alert">
      <span>{erro}</span>
      <button type="button" className="botao" onClick={onTentar}>
        Tentar de novo
      </button>
    </div>
  );
}
