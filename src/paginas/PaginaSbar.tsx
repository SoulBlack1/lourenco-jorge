import { useState } from 'react';
import { Link } from 'react-router-dom';
import { formatarReferencia } from '../escalas/citacao';
import { referenciaSbar, secoesSbar, textoSbar } from '../formularios/sbar';

/** Formulário SBAR de passagem de plantão. Não salva no banco; gera um texto para copiar. */
export function PaginaSbar() {
  const [valores, setValores] = useState<Record<string, string>>({});
  const [copiado, setCopiado] = useState(false);
  const texto = textoSbar(valores);

  async function copiar() {
    await navigator.clipboard.writeText(texto);
    setCopiado(true);
  }

  return (
    <main id="conteudo">
      <nav className="trilha" aria-label="Trilha">
        <Link to="/">Escalas</Link>
      </nav>
      <h1>SBAR: passagem de plantão</h1>
      <p>Situação, breve histórico, avaliação e recomendação. Não é escala e não gera pontuação.</p>
      <p className="citacao">{formatarReferencia(referenciaSbar)}</p>
      <p className="aviso">Não escreva o nome do paciente. O texto não é salvo no app.</p>
      {secoesSbar.map((secao) => (
        <fieldset key={secao.letra}>
          <legend>
            {secao.letra} · {secao.titulo}
          </legend>
          {secao.campos.map((campo) => (
            <label key={campo.id} className="campo-sbar">
              {campo.rotulo}
              {campo.ajuda && <small> {campo.ajuda}</small>}
              <textarea
                rows={2}
                value={valores[campo.id] ?? ''}
                onChange={(e) => {
                  setCopiado(false);
                  setValores({ ...valores, [campo.id]: e.target.value });
                }}
              />
            </label>
          ))}
        </fieldset>
      ))}
      <div className="resultado">
        <pre className="texto-sbar">{texto || 'Preencha ao menos um campo.'}</pre>
        <button type="button" onClick={copiar} disabled={!texto}>
          {copiado ? 'Copiado' : 'Copiar texto'}
        </button>
      </div>
    </main>
  );
}
