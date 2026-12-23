import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useBackendAtivo } from '../lib/sessao';
import { Aviso, Botao } from '../componentes/ui';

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
  const [vm, setVm] = useState('');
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
      navegar(naFicha || vm ? `/plantao/${paciente.id}` : `/pacientes/${paciente.id}`, { replace: true, state: vm ? { suporte: vm } : null });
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
        <Aviso>O app identifica o paciente pelo prontuário. Não escreva o nome do paciente em nenhum campo.</Aviso>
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
        <label>
          Em ventilação mecânica agora?
          <select value={vm} onChange={(e) => setVm(e.target.value)}>
            <option value="">Não</option>
            <option value="VM + TOT">Sim, com tubo orotraqueal</option>
            <option value="VM + TQT">Sim, com traqueostomia</option>
          </select>
        </label>
        {vm && <Aviso tipo="info">A ficha de plantão abre em seguida, já com a ventilação marcada. Salve a ficha: é ela que fixa o checklist de prevenção de PAV no paciente.</Aviso>}
        <div className="acoes-linha">
          <Botao tom="primario" type="submit" value="ficha" disabled={salvando || !backend}>
            {salvando ? 'Salvando…' : 'Cadastrar e abrir a ficha de plantão'}
          </Botao>
          {!vm && (
            <Botao type="submit" value="paciente" disabled={salvando || !backend}>
              Só cadastrar
            </Botao>
          )}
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
