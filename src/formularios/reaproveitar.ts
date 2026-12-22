/*
 * Dados que já foram preenchidos num lugar do app e servem em outro, para ninguém digitar duas vezes.
 *
 * Regra geral: só entra sozinho o que é o mesmo dado (idade, data de internação) ou uma consequência direta do
 * texto do item (RASS diferente de zero na CAM-ICU). Tudo aparece marcado com a origem e pode ser trocado.
 * Resposta de avaliação clínica anterior nunca é copiada para a nova.
 */
import type { Respostas } from '../escalas/tipos';
import { diaLocal } from '../lib/validacao';
import { camposPlantao, diasDesde, lerNumero, type EscalaNoPlantao, type FichaPlantao, type SecaoPlantao } from './plantao';

export interface FonteEscala {
  /** Valores da ficha de plantão e o dia dela. */
  valores: Record<string, string>;
  dia: string | null;
  escalas: Record<string, EscalaNoPlantao>;
}

export interface Sugestao {
  itemId: string;
  pontos: number;
  origem: string;
}

/** Escalas com algum item que o app sabe preencher. As outras nem consultam o banco. */
export const ESCALAS_COM_REAPROVEITAMENTO = ['apache-ii', 'curb-65', 'cam-icu', 'perme'];

/** A CAM-ICU pede a RASS atual: vale a que foi feita até 2 horas antes. */
const RASS_ATUAL_MS = 2 * 60 * 60 * 1000;

/** Só os suportes sem dúvida. Máscara e TQT em macronebulização ficam para o profissional decidir. */
const VENTILACAO: Record<string, boolean> = {
  'VM + TOT': true,
  'VM + TQT': true,
  VNI: true,
  'Ar ambiente': false,
  'Cateter nasal': false,
};

function pontosDaIdade(idade: number): number {
  if (idade <= 44) return 0;
  if (idade <= 54) return 2;
  if (idade <= 64) return 3;
  return idade <= 74 ? 5 : 6;
}

/** O que dá para preencher na escala, para uma avaliação feita em `quando`. */
export function sugestoesParaEscala(escalaId: string, fonte: FonteEscala, quando: Date): Sugestao[] {
  if (Number.isNaN(quando.getTime())) return [];
  const idade = lerNumero(fonte.valores.idade);
  if (idade !== null && Number.isInteger(idade) && idade >= 0 && idade <= 120) {
    const origem = `Da ficha de plantão: ${idade} anos`;
    if (escalaId === 'apache-ii') return [{ itemId: 'idade', pontos: pontosDaIdade(idade), origem }];
    if (escalaId === 'curb-65') return [{ itemId: 'idade', pontos: idade >= 65 ? 1 : 0, origem }];
  }
  if (escalaId === 'cam-icu') {
    const rass = fonte.escalas.rass;
    const passou = rass ? quando.getTime() - Date.parse(rass.em) : -1;
    if (rass && passou >= 0 && passou <= RASS_ATUAL_MS) {
      const hora = new Date(rass.em).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
      const valor = rass.valor > 0 ? `+${rass.valor}` : String(rass.valor).replace('-', '−');
      return [{ itemId: 'c3_consciencia', pontos: rass.valor === 0 ? 0 : 1, origem: `Da RASS das ${hora}: ${valor}` }];
    }
  }
  if (escalaId === 'perme' && fonte.dia === diaLocal(quando)) {
    const suporte = fonte.valores.suporte ?? '';
    const ventilado = VENTILACAO[suporte];
    // Na Perme, estar em ventilação vale 0 ponto.
    if (ventilado !== undefined) return [{ itemId: 'item03_ventilacao', pontos: ventilado ? 0 : 1, origem: `Da ficha de hoje: ${suporte}` }];
  }
  return [];
}

/**
 * Troca as respostas automáticas antigas pelas novas, sem tocar no que o profissional respondeu.
 * `automaticos` guarda a origem de cada item preenchido pelo app.
 */
export function aplicarSugestoes(respostas: Respostas, automaticos: Record<string, string>, sugestoes: Sugestao[]) {
  const novas = Object.fromEntries(Object.entries(respostas).filter(([id]) => !(id in automaticos)));
  const origens: Record<string, string> = {};
  for (const s of sugestoes) {
    if (s.itemId in novas) continue;
    novas[s.itemId] = s.pontos;
    origens[s.itemId] = s.origem;
  }
  return { respostas: novas, automaticos: origens };
}

/** Primeira ficha da internação: o que o cadastro e a internação anterior já dizem. */
export function primeiraFicha(entrada: string | null, internacaoAnterior: FichaPlantao | null): { valores: Record<string, string>; origens: Record<string, string> } {
  const valores: Record<string, string> = {};
  const origens: Record<string, string> = {};
  if (entrada) {
    valores.dataHospital = entrada;
    origens.dataHospital = 'Do cadastro. Confira.';
  }
  const hpp = internacaoAnterior?.dados.valores.hpp;
  if (hpp) {
    valores.hpp = hpp;
    origens.hpp = 'Da internação anterior. Confira.';
  }
  return { valores, origens };
}

/** Campos da seção que recomeçaram vazios e têm valor no plantão anterior. */
export function camposParaRepetir(secao: SecaoPlantao, valores: Record<string, string>, anterior: Record<string, string>): string[] {
  return secao.campos.filter((c) => c.renova && !valores[c.id]?.trim() && anterior[c.id]).map((c) => c.id);
}

/** Próximo paciente sem ficha do dia, na ordem dos leitos, voltando ao começo da lista. */
export function proximoSemFicha<T extends { internacaoId: string; ficha: { dia: string } | null }>(lista: T[], internacaoId: string, dia: string): T | null {
  const i = lista.findIndex((p) => p.internacaoId === internacaoId);
  return [...lista.slice(i + 1), ...lista.slice(0, Math.max(i, 0))].find((p) => p.ficha?.dia !== dia) ?? null;
}

/** Escalas da ficha ainda sem resultado no dia, a partir de `depoisDe`. */
export function escalasQueFaltam(ids: string[], escalas: Record<string, EscalaNoPlantao>, hoje: string, depoisDe?: string): string[] {
  const resto = depoisDe ? ids.slice(ids.indexOf(depoisDe) + 1) : ids;
  return resto.filter((id) => !escalas[id] || diaLocal(escalas[id].em) !== hoje);
}

const rotulo = (id: string) => camposPlantao.find((c) => c.id === id)!;

function medida(valores: Record<string, string>, id: string): string | null {
  const c = rotulo(id);
  const v = valores[id];
  return v ? `${c.rotulo} ${v}${c.tipo === 'numero' && c.unidade ? (c.unidade === '%' ? '%' : ` ${c.unidade}`) : ''}` : null;
}

function data(valores: Record<string, string>, id: string, nome: string, dia: string): string | null {
  const v = valores[id];
  if (!v) return null;
  const dias = diasDesde(v, dia);
  return `${nome} em ${v.split('-').reverse().slice(0, 2).join('/')}${dias === null || id === 'dataEot' ? '' : ` (há ${dias === 1 ? '1 dia' : `${dias} dias`})`}`;
}

/** Campos do SBAR que a última ficha de plantão já responde. O que muda a cada plantão leva a data da ficha. */
export function sbarDaFicha(ficha: FichaPlantao): Record<string, string> {
  const v = ficha.dados.valores;
  const de = ` (ficha de ${ficha.dia.split('-').reverse().slice(0, 2).join('/')})`;
  const juntar = (partes: (string | null | undefined | false)[], entre = '\n') => partes.filter(Boolean).join(entre);
  const parametros = juntar([v.modo && `modo ${v.modo}`, ...['fluxo', 'ps', 'peep', 'fr', 'fio2', 'vt'].map((id) => medida(v, id))], ', ');
  const suporte = juntar([v.suporte, parametros], ': ');
  const viaAerea = juntar(
    [data(v, 'dataTot', 'TOT', ficha.dia), data(v, 'dataReiot', 'Re-IOT', ficha.dia), data(v, 'dataTqt', 'TQT', ficha.dia), data(v, 'dataEot', 'Extubação', ficha.dia)],
    ', ',
  );
  const campos: Record<string, string> = {
    diagnostico: juntar([v.diagnostico, v.hpp && `HPP: ${v.hpp}`]),
    dispositivos: juntar([suporte && suporte + de, viaAerea]),
    medicacoes: v.dripping ? `Em infusão${de}: ${v.dripping}` : '',
    avaliacao: v.evolucao ? `Evolução e condutas${de}: ${v.evolucao}` : '',
    pendencias: v.pendencias ?? '',
  };
  return Object.fromEntries(Object.entries(campos).filter(([, t]) => t));
}
