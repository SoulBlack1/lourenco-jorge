import { mostraEnsino } from '../ensino/liberado';
import { AREAS } from '../paginas/coordenacao/areas';

export interface ItemMenu {
  para: string;
  nome: string;
}
export type IconeMenu = 'pacientes' | 'plantao' | 'unidade' | 'escalas' | 'ensino' | 'coordenacao' | 'conta';
export interface SecaoMenu extends ItemMenu {
  icone: IconeMenu;
  /** Começos de endereço que pertencem à seção. */
  de: RegExp;
  filhos: ItemMenu[];
}

export function secoesDoMenu(coordena: boolean): SecaoMenu[] {
  const secoes: SecaoMenu[] = [
    { para: '/pacientes', nome: 'Pacientes', icone: 'pacientes', de: /^\/pacientes(\/|$)/, filhos: [{ para: '/pacientes/novo', nome: 'Cadastrar paciente' }, { para: '/pacientes?filtro=alta', nome: 'Desfechos por mês' }] },
    { para: '/plantao', nome: 'Plantão', icone: 'plantao', de: /^\/plantao(\/|$)/, filhos: [{ para: '/plantao/imprimir', nome: 'Imprimir as fichas' }] },
    { para: '/unidade', nome: 'Unidade', icone: 'unidade', de: /^\/unidade$/, filhos: [] },
    { para: '/', nome: 'Escalas', icone: 'escalas', de: /^\/$|^\/escalas\/|^\/formularios\//, filhos: [{ para: '/formularios/sbar', nome: 'SBAR em branco' }] },
  ];
  if (mostraEnsino(coordena)) secoes.push({ para: '/ensino', nome: 'Ensino', icone: 'ensino', de: /^\/ensino(\/|$)/, filhos: [] });
  if (coordena) {
    secoes.push({ para: '/coordenacao', nome: 'Coordenação', icone: 'coordenacao', de: /^\/coordenacao$/, filhos: AREAS.map((a) => ({ para: `/coordenacao?aba=${a.id}`, nome: a.nome })) });
  }
  secoes.push({ para: '/conta', nome: 'Minha conta', icone: 'conta', de: /^\/conta$/, filhos: [] });
  return secoes;
}

/** Página atual entre os filhos. Sem `aba` no endereço, a coordenação mostra a primeira área. */
export function filhoAtual(secao: SecaoMenu, caminho: string, busca: string): string | null {
  const aqui = secao.icone === 'coordenacao' ? `${caminho}?aba=${new URLSearchParams(busca).get('aba') ?? AREAS[0].id}` : caminho === '/pacientes' && new URLSearchParams(busca).get('filtro') === 'alta' ? '/pacientes?filtro=alta' : caminho;
  return secao.filhos.find((f) => f.para === aqui)?.para ?? null;
}
