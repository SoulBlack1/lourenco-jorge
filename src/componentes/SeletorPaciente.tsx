import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useCarregar, useEspera } from '../lib/sessao';
import { ErroCarregar } from './ErroCarregar';

const LIMITE = 50;

/** Escolha do paciente internado, com busca no banco (a lista completa pode ser grande). */
export function SeletorPaciente({ valor, onEscolher }: { valor: string; onEscolher: (id: string) => void }) {
  const [busca, setBusca] = useState('');
  const termo = useEspera(busca, 300);
  const lista = useCarregar((b) => b.listarPacientes({ busca: termo, filtro: 'internados', limite: LIMITE }), [termo]);
  // O escolhido continua na lista mesmo quando a busca muda.
  const escolhido = useCarregar(valor ? (b) => b.buscarPaciente(valor) : null, [valor]);
  const achados = (lista.dados?.itens ?? []).map((r) => r.paciente);
  const opcoes = escolhido.dados && !achados.some((p) => p.id === valor) ? [escolhido.dados, ...achados] : achados;
  const total = lista.dados?.total ?? 0;
  return (
    <div className="seletor-paciente">
      <label>
        Buscar paciente internado
        <input type="search" value={busca} onChange={(e) => setBusca(e.target.value)} placeholder="Prontuário, leito ou iniciais" autoComplete="off" />
      </label>
      <label>
        Paciente
        <select value={valor} onChange={(e) => onEscolher(e.target.value)}>
          <option value="">{lista.dados && total === 0 ? 'Nenhum paciente encontrado' : 'Escolha o paciente'}</option>
          {opcoes.map((p) => (
            <option key={p.id} value={p.id}>
              {p.prontuario}
              {p.leito ? ` · leito ${p.leito}` : ''}
            </option>
          ))}
        </select>
        <small>
          {total > LIMITE && `Mostrando ${LIMITE} de ${total}; use a busca para achar os outros. `}
          Não está na lista? <Link to="/pacientes/novo">Cadastre o paciente</Link>.
        </small>
      </label>
      <ErroCarregar erro={lista.erro} onTentar={lista.atualizar} />
    </div>
  );
}
