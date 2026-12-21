import { Link, useParams } from 'react-router-dom';
import { Citacao } from '../componentes/Citacao';
import { FormularioEscala } from '../componentes/FormularioEscala';
import { buscarEscala } from '../escalas/registro';

export function PaginaEscala() {
  const { id = '' } = useParams();
  const escala = buscarEscala(id);
  if (!escala) {
    return (
      <main>
        <p>Escala não encontrada.</p>
        <Link to="/">Voltar</Link>
      </main>
    );
  }
  return (
    <main>
      <Link to="/">← Escalas</Link>
      <h1>{escala.nome}</h1>
      {escala.nomeOriginal && <p className="nome-original">{escala.nomeOriginal}</p>}
      <p>{escala.descricao}</p>
      {/* A citação fica no topo para estar sempre visível na tela da escala. */}
      <Citacao escala={escala} />
      {escala.avisos?.map((a) => (
        <p key={a} className="aviso">
          {a}
        </p>
      ))}
      <FormularioEscala key={escala.id} escala={escala} />
    </main>
  );
}
