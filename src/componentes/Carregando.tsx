/** Lugar guardado enquanto os dados chegam: a tela já nasce com o tamanho certo e não pula quando eles aparecem. */
export function Carregando({ texto = 'Carregando…', linhas = 4, className = 'esqueleto' }: { texto?: string; linhas?: number; className?: string }) {
  return (
    <div className={className} role="status">
      <span className="visualmente-oculto">{texto}</span>
      {Array.from({ length: linhas }, (_, i) => (
        <span key={i} className="esqueleto-bloco" aria-hidden="true" />
      ))}
    </div>
  );
}
