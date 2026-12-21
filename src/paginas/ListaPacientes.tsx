import { useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { normalizarBusca } from '../escalas/apresentacao';
import { diaDeInternacao, formatarData } from '../escalas/evolucao';
import { useCarregar } from '../lib/sessao';
import type { AvaliacaoSalva, Paciente } from '../lib/tipos-dados';

type Filtro = 'internados' | 'alta' | 'todos';

interface ResumoPaciente {
  paciente: Paciente;
  ultima: string | null;
  escalas: number;
  avaliacoes: number;
}

export function resumirPacientes(pacientes: Paciente[], avaliacoes: AvaliacaoSalva[]): ResumoPaciente[] {
  const porPaciente = new Map<string, AvaliacaoSalva[]>();
  for (const a of avaliacoes) porPaciente.set(a.pacienteId, [...(porPaciente.get(a.pacienteId) ?? []), a]);
  return pacientes.map((paciente) => {
    const lista = porPaciente.get(paciente.id) ?? [];
    const ultima = lista.reduce<string | null>((m, a) => (m === null || a.avaliadoEm > m ? a.avaliadoEm : m), null);
    return { paciente, ultima, escalas: new Set(lista.map((a) => a.escalaId)).size, avaliacoes: lista.length };
  });
}

export function filtrarPacientes(resumos: ResumoPaciente[], filtro: Filtro, busca: string): ResumoPaciente[] {
  const alvo = normalizarBusca(busca);
  return resumos
    .filter((r) => (filtro === 'todos' ? true : filtro === 'alta' ? r.paciente.dataAlta !== null : r.paciente.dataAlta === null))
    .filter((r) =>
      !alvo
        ? true
        : [r.paciente.prontuario, r.paciente.leito, r.paciente.iniciais].some((t) => t && normalizarBusca(t).includes(alvo)),
    )
    .sort((a, b) => (b.ultima ?? '').localeCompare(a.ultima ?? '') || a.paciente.prontuario.localeCompare(b.paciente.prontuario));
}

const ROTULOS: Record<Filtro, string> = { internados: 'Internados', alta: 'Com alta', todos: 'Todos' };

export function ConteudoListaPacientes({ pacientes, avaliacoes, hoje = new Date() }: { pacientes: Paciente[]; avaliacoes: AvaliacaoSalva[]; hoje?: Date }) {
  const [parametros, setParametros] = useSearchParams();
  const [busca, setBusca] = useState('');
  const filtro = (['internados', 'alta', 'todos'] as const).find((f) => f === parametros.get('filtro')) ?? 'internados';
  const resumos = useMemo(() => resumirPacientes(pacientes, avaliacoes), [pacientes, avaliacoes]);
  const visiveis = useMemo(() => filtrarPacientes(resumos, filtro, busca), [resumos, filtro, busca]);
  const contagem = (f: Filtro) => filtrarPacientes(resumos, f, '').length;

  return (
    <>
      <div className="catalogo-filtros">
        <label className="busca">
          <span className="visualmente-oculto">Buscar paciente</span>
          <svg viewBox="0 0 20 20" width="18" height="18" aria-hidden="true" focusable="false">
            <circle cx="8.5" cy="8.5" r="5.5" fill="none" stroke="currentColor" strokeWidth="2" />
            <path d="M13 13l4.5 4.5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
          </svg>
          <input type="search" placeholder="Buscar por prontuário, leito ou iniciais" value={busca} onChange={(e) => setBusca(e.target.value)} />
        </label>
        <div className="chips" role="group" aria-label="Filtrar pacientes">
          {(Object.keys(ROTULOS) as Filtro[]).map((f) => (
            <button
              key={f}
              type="button"
              className="chip"
              aria-pressed={filtro === f}
              onClick={() => setParametros(f === 'internados' ? {} : { filtro: f }, { replace: true })}
            >
              {ROTULOS[f]} <span className="chip-contagem">{contagem(f)}</span>
            </button>
          ))}
        </div>
      </div>

      {visiveis.length === 0 ? (
        <p className="vazio">
          {pacientes.length === 0 ? 'Nenhum paciente cadastrado ainda.' : 'Nenhum paciente encontrado com esse filtro.'}
        </p>
      ) : (
        <ul className="grade-pacientes">
          {visiveis.map(({ paciente: p, ultima, escalas, avaliacoes: n }) => {
            const dia = diaDeInternacao(p.dataInternacao, hoje, p.dataAlta);
            return (
              <li key={p.id}>
                <Link to={`/pacientes/${p.id}`} className="cartao-paciente">
                  <span className="cartao-topo">
                    <span className="prontuario">{p.prontuario}</span>
                    {p.dataAlta ? (
                      <span className="selo selo-alta">Alta em {formatarData(new Date(`${p.dataAlta}T12:00`).getTime())}</span>
                    ) : (
                      p.leito && <span className="selo selo-leito">{p.leito}</span>
                    )}
                  </span>
                  <span className="cartao-meta-linha">
                    {p.iniciais && <span>{p.iniciais}</span>}
                    {dia !== null && <span>{p.dataAlta ? `${dia} dias de internação` : `D${dia} de internação`}</span>}
                  </span>
                  <span className="cartao-meta">
                    {ultima
                      ? `Última avaliação ${formatarData(new Date(ultima).getTime())} · ${escalas === 1 ? '1 escala' : `${escalas} escalas`} · ${n === 1 ? '1 avaliação' : `${n} avaliações`}`
                      : 'Sem avaliações'}
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </>
  );
}

export function ListaPacientes() {
  const pacientes = useCarregar((b) => b.listarPacientes(), []);
  const avaliacoes = useCarregar((b) => b.listarAvaliacoes(), []);
  const erro = pacientes.erro ?? avaliacoes.erro;
  return (
    <main id="conteudo" className="catalogo">
      <header className="catalogo-cabecalho cabecalho-com-acao">
        <div>
          <h1>Pacientes</h1>
          <p>Escolha o paciente para ver a evolução nas escalas ou lançar uma nova avaliação.</p>
        </div>
        <Link to="/pacientes/novo" className="botao botao-primario">
          Cadastrar paciente
        </Link>
      </header>
      {erro && <p className="erro" role="alert">{erro}</p>}
      {pacientes.dados && avaliacoes.dados ? (
        <ConteudoListaPacientes pacientes={pacientes.dados} avaliacoes={avaliacoes.dados} />
      ) : (
        !erro && <p className="dica" role="status">Carregando pacientes…</p>
      )}
    </main>
  );
}
