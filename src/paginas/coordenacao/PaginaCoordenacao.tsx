import { Link, useSearchParams } from 'react-router-dom';
import { useSessao } from '../../lib/sessao';
import { AbaConferencia } from './AbaConferencia';
import { AbaEquipe } from './AbaEquipe';
import { AbaFaixas } from './AbaFaixas';
import { AbaPacotes } from './AbaPacotes';
import { AbaPesquisa } from './AbaPesquisa';
import { AbaReavaliacao } from './AbaReavaliacao';
import { AbaTempos } from './AbaTempos';

const ABAS = [
  { id: 'equipe', nome: 'Equipe', Conteudo: AbaEquipe },
  { id: 'conferencia', nome: 'Conferir textos', Conteudo: AbaConferencia },
  { id: 'reavaliacao', nome: 'Reavaliação', Conteudo: AbaReavaliacao },
  { id: 'faixas', nome: 'Faixas dos alertas', Conteudo: AbaFaixas },
  { id: 'pacotes', nome: 'Pacotes', Conteudo: AbaPacotes },
  { id: 'tempos', nome: 'Tempo por escala', Conteudo: AbaTempos },
  { id: 'pesquisa', nome: 'Pesquisa', Conteudo: AbaPesquisa },
] as const;

export function PaginaCoordenacao() {
  const { estado } = useSessao();
  const [parametros] = useSearchParams();
  const aba = ABAS.find((a) => a.id === parametros.get('aba')) ?? ABAS[0];
  const coordena = estado.tipo === 'ativo' && estado.profissional.papel === 'coordenador';
  const { Conteudo } = aba;
  return (
    <main id="conteudo" className="catalogo">
      <header className="catalogo-cabecalho">
        <h1>Coordenação</h1>
      </header>
      {!coordena ? (
        <p>Esta área é da coordenação da fisioterapia.</p>
      ) : estado.duasEtapas === false ? (
        <div className="aviso">
          <p>Para usar a área da coordenação, ative a verificação em duas etapas e entre de novo com o código.</p>
          <Link to="/conta" className="botao botao-primario">
            Ativar em Minha conta
          </Link>
        </div>
      ) : (
        <>
          <nav className="chips abas" aria-label="Áreas da coordenação">
            {ABAS.map((a) => (
              <Link key={a.id} to={`?aba=${a.id}`} replace className={a.id === aba.id ? 'chip chip-ativo' : 'chip'} aria-current={a.id === aba.id ? 'page' : undefined}>
                {a.nome}
              </Link>
            ))}
          </nav>
          <Conteudo />
        </>
      )}
    </main>
  );
}
