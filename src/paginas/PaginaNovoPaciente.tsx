import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useBackendAtivo } from '../lib/sessao';

function hojeISO(): string {
  const d = new Date();
  const p = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

export function PaginaNovoPaciente() {
  const backend = useBackendAtivo();
  const navegar = useNavigate();
  const [prontuario, setProntuario] = useState('');
  const [iniciais, setIniciais] = useState('');
  const [leito, setLeito] = useState('');
  const [dataInternacao, setDataInternacao] = useState(hojeISO);
  const [erro, setErro] = useState<string | null>(null);
  const [salvando, setSalvando] = useState(false);

  async function salvar(e: FormEvent) {
    e.preventDefault();
    const naFicha = (e.nativeEvent as SubmitEvent).submitter?.getAttribute('value') === 'ficha';
    if (!backend) return;
    setSalvando(true);
    setErro(null);
    try {
      const paciente = await backend.criarPaciente({ prontuario, iniciais, leito, dataInternacao });
      navegar(naFicha ? `/plantao/${paciente.id}` : `/pacientes/${paciente.id}`, { replace: true });
    } catch (e) {
      setErro(e instanceof Error ? e.message : 'Não foi possível cadastrar.');
    } finally {
      setSalvando(false);
    }
  }

  return (
    <main id="conteudo" className="pagina-estreita">
      <nav className="trilha" aria-label="Trilha">
        <Link to="/pacientes">Pacientes</Link>
      </nav>
      <h1>Cadastrar paciente</h1>
      <form className="salvar" onSubmit={salvar} noValidate>
        <p className="aviso">O app identifica o paciente pelo prontuário. Não escreva o nome do paciente em nenhum campo.</p>
        <label>
          Prontuário
          <input value={prontuario} onChange={(e) => setProntuario(e.target.value)} autoComplete="off" required maxLength={40} />
        </label>
        <div className="campos-linha">
          <label>
            Iniciais <small>(opcional, até 4 letras)</small>
            <input value={iniciais} onChange={(e) => setIniciais(e.target.value)} autoComplete="off" maxLength={8} />
          </label>
          <label>
            Leito <small>(opcional)</small>
            <input value={leito} onChange={(e) => setLeito(e.target.value)} autoComplete="off" />
          </label>
        </div>
        <label>
          Data de internação <small>(opcional)</small>
          <input type="date" value={dataInternacao} onChange={(e) => setDataInternacao(e.target.value)} max={hojeISO()} />
        </label>
        <div className="acoes-linha">
          <button type="submit" value="ficha" className="botao botao-primario" disabled={salvando || !backend}>
            {salvando ? 'Salvando…' : 'Cadastrar e abrir a ficha de plantão'}
          </button>
          <button type="submit" value="paciente" className="botao" disabled={salvando || !backend}>
            Só cadastrar
          </button>
        </div>
        {erro && (
          <p className="erro" role="alert">
            {erro}
          </p>
        )}
      </form>
    </main>
  );
}
