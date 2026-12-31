import { cena, ciclosPorEsforco, ritmo, simular, type Cena, type Tracado } from './modos';

type Sorte = () => number;
export interface Passo {
  pergunta: string;
  opcoes: { texto: string; porque: string }[];
  certa: number;
}
export interface Leitura {
  codigo: string;
  nome: string;
  grupo: 'modo' | 'assincronia';
  /** O que se diz antes das curvas. */
  contexto: string;
  /** Curvas em palavras, sem dar a resposta. */
  descricao: string;
  passos: Passo[];
  licao: string;
  montar: (s: Sorte) => Cena;
  /** Garante que o sorteio mostra mesmo o que a pergunta pede. */
  confere: (t: Tracado, c: Cena) => boolean;
}

const entre = (s: Sorte, de: number, ate: number, passo = 1) => de + passo * Math.floor(s() * (Math.floor((ate - de) / passo + 1e-9) + 1));
const VARIA = [1, 1.35, 0.75, 1.15];
const soPaciente = (t: Tracado) => t.ciclos.length >= 3 && t.ciclos.every((c) => c.por === 'paciente');
const soTempo = (t: Tracado) => t.ciclos.length >= 2 && t.ciclos.every((c) => c.por === 'tempo');
const tinsVaria = (t: Tracado) => Math.max(...t.ciclos.map((c) => c.tins)) - Math.min(...t.ciclos.map((c) => c.tins));

const quem = (certa: 0 | 1, porque: string): Passo => ({
  pergunta: '1. Quem começa as respirações?',
  opcoes: [{ texto: 'O ventilador, pelo tempo', porque: certa === 0 ? porque : '' }, { texto: 'O paciente', porque: certa === 1 ? porque : '' }],
  certa,
});
const ALVOS = ['O fluxo', 'A pressão da inspiração', 'Alterna: fluxo em uns ciclos, pressão em outros', 'Só a PEEP'];
const alvo = (certa: number, porque: string): Passo => ({ pergunta: '2. O que o ventilador mantém igual?', opcoes: ALVOS.map((texto, i) => ({ texto, porque: i === certa ? porque : '' })), certa });
const MODOS = ['VCV', 'PCV', 'PSV', 'SIMV com PS', 'CPAP'];
const modo = (certa: number, porque: string): Passo => ({ pergunta: '3. Qual é o modo?', opcoes: MODOS.map((texto, i) => ({ texto, porque: i === certa ? porque : '' })), certa });

const PROBLEMAS = ['Esforço ineficaz', 'Duplo disparo', 'Fome de fluxo', 'Ciclagem tardia', 'Ciclagem precoce'];
const problema = (certa: number, porque: string): Passo => ({ pergunta: '1. O que está acontecendo?', opcoes: PROBLEMAS.map((texto, i) => ({ texto, porque: i === certa ? porque : '' })), certa });
const ajustar = (certa: number, opcoes: [string, string][]): Passo => ({ pergunta: '2. Que ajuste discutir primeiro?', opcoes: opcoes.map(([texto, porque]) => ({ texto, porque })), certa });

const SEM_ESFORCO = 'A pressão não cai antes dos ciclos, que chegam em intervalos iguais.';
const COM_ESFORCO = 'Há uma pequena queda na pressão antes de cada ciclo.';

export const LEITURAS: Leitura[] = [
  {
    codigo: 'ML1', nome: 'VCV, sem esforço do paciente', grupo: 'modo', contexto: 'Paciente sedado.',
    descricao: 'Pressão: salta, sobe em rampa e cai. Fluxo da inspiração: quadrado, sempre na mesma altura. Ciclos em intervalos iguais, sem queda da pressão antes deles.',
    passos: [quem(0, SEM_ESFORCO), alvo(0, 'O fluxo inspiratório é um quadrado, igual em todos os ciclos. A pressão sobe em rampa: ela é o resultado.'), modo(0, 'Fluxo fixo até entregar o volume ajustado.')],
    licao: 'No VCV você garante o volume e vigia a pressão.',
    montar: (s) => cena({ fr: entre(s, 12, 18), vc: entre(s, 340, 480, 10), fluxo: entre(s, 40, 60, 5), pausa: entre(s, 0, 0.3, 0.3), c: entre(s, 30, 55, 5), r: entre(s, 8, 14) }),
    confere: soTempo,
  },
  {
    codigo: 'ML2', nome: 'VCV, com o paciente disparando', grupo: 'modo', contexto: 'Paciente acordando da sedação.',
    descricao: 'Pressão: pequena queda, depois salta e sobe em rampa. Fluxo da inspiração: quadrado, sempre na mesma altura.',
    passos: [quem(1, COM_ESFORCO), alvo(0, 'O fluxo continua quadrado, mesmo com o paciente puxando.'), modo(0, 'VCV assistido: o paciente começa, o ventilador entrega o volume ajustado.')],
    licao: 'Assistido-controlado: o disparo muda, o ciclo entregue é o mesmo.',
    montar: (s) => cena({ fr: 10, vc: entre(s, 360, 480, 10), fluxo: entre(s, 55, 70, 5), c: entre(s, 40, 55, 5), esforcos: ritmo(entre(s, 16, 20), entre(s, 4, 5, 0.5), 0.8) }),
    confere: soPaciente,
  },
  {
    codigo: 'ML3', nome: 'PCV, sem esforço do paciente', grupo: 'modo', contexto: 'Paciente sedado.',
    descricao: 'Pressão: sobe rápido e fica reta, como um degrau. Fluxo da inspiração: começa alto e desce. Ciclos em intervalos iguais, sem queda da pressão antes deles.',
    passos: [quem(0, SEM_ESFORCO), alvo(1, 'A pressão é um degrau reto. O fluxo começa alto e desce à medida que o pulmão enche.'), modo(1, 'Pressão fixa por um tempo fixo, sem o paciente. No PSV não haveria ciclo sem esforço.')],
    licao: 'No PCV você garante a pressão e vigia o volume.',
    montar: (s) => cena({ modo: 'PCV', fr: entre(s, 12, 18), pressao: entre(s, 10, 16), tins: entre(s, 0.8, 1.2, 0.1), c: entre(s, 28, 50, 2), r: entre(s, 8, 14) }),
    confere: soTempo,
  },
  {
    codigo: 'ML4', nome: 'PCV, com o paciente disparando', grupo: 'modo', contexto: 'O esforço do paciente varia de uma respiração para outra.',
    descricao: 'Pressão: pequena queda, depois um degrau reto. Fluxo da inspiração: começa alto e desce; a altura muda de ciclo para ciclo. A inspiração dura o mesmo tempo em todos.',
    passos: [quem(1, COM_ESFORCO), alvo(1, 'A pressão é um degrau; o fluxo varia com o esforço.'), modo(1, 'O esforço muda, mas o T ins é igual em todos: quem encerra é o tempo. No PSV ele mudaria.')],
    licao: 'PCV e PSV se parecem. A diferença está no fim da inspiração: tempo fixo no PCV, fluxo no PSV.',
    montar: (s) => cena({ modo: 'PCV', fr: 10, pressao: entre(s, 8, 12), tins: entre(s, 0.9, 1.1, 0.1), c: entre(s, 40, 55, 5), esforcos: ritmo(entre(s, 16, 19), entre(s, 4, 5, 0.5), 0.8, { varia: VARIA }) }),
    confere: (t) => soPaciente(t) && tinsVaria(t) < 0.02,
  },
  {
    codigo: 'ML5', nome: 'PSV', grupo: 'modo', contexto: 'O esforço do paciente varia de uma respiração para outra.',
    descricao: 'Pressão: pequena queda, depois um degrau reto, mais longo em uns ciclos e mais curto em outros. Fluxo da inspiração: começa alto, desce e é interrompido antes de zerar.',
    passos: [quem(1, COM_ESFORCO), alvo(1, 'A pressão é um degrau; o fluxo varia com o esforço.'), modo(2, 'O T ins muda de um ciclo para outro: a inspiração acaba quando o fluxo cai a uma fração do pico.')],
    licao: 'No PSV o paciente decide quando começa e influencia quando termina.',
    montar: (s) => cena({ modo: 'PSV', fr: 0, pressao: entre(s, 8, 12), c: entre(s, 40, 55, 5), r: entre(s, 9, 12), esforcos: ritmo(entre(s, 16, 19), entre(s, 4.5, 6, 0.5), 0.9, { varia: VARIA }) }),
    confere: (t) => soPaciente(t) && tinsVaria(t) > 0.18,
  },
  {
    codigo: 'ML6', nome: 'SIMV com PS', grupo: 'modo', contexto: 'O paciente respira mais vezes que a FR ajustada.',
    descricao: 'Dois tipos de ciclo misturados. Em um, a pressão sobe em rampa e o fluxo é quadrado. No outro, a pressão é um degrau baixo e o fluxo desce.',
    passos: [quem(1, COM_ESFORCO), alvo(2, 'Uns ciclos têm fluxo quadrado (volume), outros têm pressão em degrau (suporte).'), modo(3, 'Ciclos mandatórios em número fixo, com respirações do paciente apoiadas por PS entre eles.')],
    licao: 'Dois tipos de ciclo no mesmo traçado: pense em SIMV.',
    montar: (s) => cena({ modo: 'SIMV', fr: entre(s, 7, 9), vc: entre(s, 400, 480, 10), fluxo: 55, pressao: entre(s, 6, 8), esforcos: ritmo(entre(s, 18, 21), 4.5, 0.85, { varia: [1, 1.2, 0.85] }) }),
    confere: (t) => soPaciente(t) && new Set(t.ciclos.map((c) => c.tipo)).size === 2 && t.ciclos.filter((c) => c.tipo === 'mandatorio').length >= 1,
  },
  {
    codigo: 'ML7', nome: 'CPAP', grupo: 'modo', contexto: 'Paciente acordado e confortável.',
    descricao: 'Pressão: quase reta, com pequenas quedas quando o paciente puxa. Fluxo e volume: ondas arredondadas, que mudam de tamanho.',
    passos: [quem(1, 'Só há fluxo quando o paciente puxa.'), alvo(3, 'A pressão fica na PEEP o tempo todo. Não há degrau de ajuda na inspiração.'), modo(4, 'Uma pressão só, contínua. Todo o trabalho de inspirar é do paciente.')],
    licao: 'CPAP mantém o pulmão aberto, mas não ajuda a puxar o ar.',
    montar: (s) => cena({ modo: 'CPAP', fr: 0, peep: entre(s, 5, 8), c: entre(s, 45, 60, 5), r: 8, esforcos: ritmo(entre(s, 15, 19), entre(s, 8, 11), 1.1, { varia: [1, 1.2, 0.85] }) }),
    confere: (t) => t.ciclos.length === 0,
  },
  {
    codigo: 'ML8', nome: 'Esforço ineficaz', grupo: 'assincronia', contexto: 'PSV em paciente com DPOC.',
    descricao: 'Entre dois ciclos, durante a expiração, aparece um entalhe: o fluxo expiratório recua em direção ao zero e a pressão cede um pouco, mas nenhum ciclo começa. O fluxo não chega a zero antes do ciclo seguinte.',
    passos: [
      problema(0, 'O paciente puxa durante a expiração, e o ventilador não responde. Por isso a FR do monitor é menor que a contada no tórax.'),
      ajustar(1, [['Aumentar a PS', 'Mais volume e mais ar preso: tende a piorar.'], ['Reduzir a PS ou encurtar a inspiração', 'Menos volume e mais tempo para expirar: a auto-PEEP cai e o esforço passa a disparar.'], ['Aumentar a FR ajustada', 'No PSV não há FR a ajustar, e mais ciclos prenderiam mais ar.'], ['Aprofundar a sedação de rotina', 'Enfraquece o esforço, que dispara ainda menos.']]),
    ],
    licao: 'Conte a FR no tórax e compare com o monitor. A diferença são os esforços perdidos.',
    montar: (s) => cena({ modo: 'PSV', fr: 0, pressao: entre(s, 16, 20), c: 60, r: entre(s, 20, 24), esforcos: ritmo(entre(s, 24, 28), entre(s, 5.5, 6.5, 0.5), 0.7) }),
    confere: (t) => { const n = ciclosPorEsforco(t); return n.includes(0) && n.filter(Boolean).length >= 1 && !n.some((x) => x > 1); },
  },
  {
    codigo: 'ML9', nome: 'Duplo disparo', grupo: 'assincronia', contexto: 'VCV com VC baixo, por SDRA.',
    descricao: 'Os ciclos vêm em pares: um segundo ciclo começa logo depois do primeiro, antes que o ar saia. O volume do segundo se soma ao do primeiro.',
    passos: [
      problema(1, 'O paciente ainda puxava quando o primeiro ciclo acabou, e disparou outro. O pulmão recebe quase o dobro do VC ajustado.'),
      ajustar(2, [['Deixar o disparo menos sensível', 'O esforço é forte e real: esconder o disparo não diminui a demanda.'], ['Reduzir mais o VC', 'O ciclo ficaria ainda mais curto que o esforço.'], ['Tratar a demanda e alongar a inspiração, sem perder a proteção', 'Dor, febre e acidose aumentam o esforço. Alongar o T ins aproxima o ciclo do tempo do paciente. Se não bastar, a equipe discute sedação ou bloqueio.'], ['Nada: o VC ajustado é protetor', 'O que chega ao pulmão é a soma dos dois.']]),
    ],
    licao: 'VC ajustado de 6 mL/kg com duplo disparo pode virar quase 12.',
    montar: (s) => cena({ fr: 10, vc: entre(s, 300, 340, 10), fluxo: 60, c: entre(s, 36, 42), esforcos: ritmo(entre(s, 15, 18), entre(s, 16, 18), 1.3) }),
    confere: (t) => { const n = ciclosPorEsforco(t); return n.length >= 1 && n.every((x) => x === 2); },
  },
  {
    codigo: 'ML10', nome: 'Fome de fluxo', grupo: 'assincronia', contexto: 'VCV, com o paciente inquieto.',
    descricao: 'O fluxo é quadrado e baixo. A curva de pressão, que deveria subir em rampa, afunda no meio da inspiração.',
    passos: [
      problema(2, 'O paciente quer mais ar do que o fluxo ajustado entrega. A pressão afunda porque ele puxa contra um fluxo que não aumenta.'),
      ajustar(0, [['Aumentar o fluxo ou passar para um modo a pressão', 'Dá ao paciente o ar que ele pede. Procure também dor, febre, ansiedade e acidose.'], ['Reduzir o fluxo', 'Aumenta a fome de ar.'], ['Reduzir a PEEP', 'Não muda o fluxo da inspiração.'], ['Reduzir a FR ajustada', 'O paciente já dispara: a FR total não mudaria.']]),
    ],
    licao: 'Curva de pressão côncava no VCV é sinal de esforço, não de pulmão melhor.',
    montar: (s) => cena({ fr: 10, vc: entre(s, 400, 460, 10), fluxo: entre(s, 28, 32, 2), c: entre(s, 45, 55, 5), esforcos: ritmo(entre(s, 15, 18), entre(s, 9, 11), 0.85) }),
    confere: (t) => soPaciente(t) && ciclosPorEsforco(t).every((x) => x === 1),
  },
  {
    codigo: 'ML11', nome: 'Ciclagem tardia', grupo: 'assincronia', contexto: 'PSV em paciente com DPOC, ciclagem ajustada em 10% do pico de fluxo.',
    descricao: 'O degrau de pressão é longo. O fluxo da inspiração começa alto e desce devagar, com uma cauda comprida, até o ciclo acabar.',
    passos: [
      problema(3, 'O paciente já parou de puxar, e o ventilador continua soprando. No pulmão obstruído o fluxo cai devagar e demora a chegar ao ponto de corte.'),
      ajustar(3, [['Diminuir a porcentagem de ciclagem', 'O ciclo ficaria ainda mais longo.'], ['Aumentar a PS', 'Mais volume e inspiração mais longa.'], ['Aumentar a PEEP', 'Não encurta a inspiração.'], ['Aumentar a porcentagem de ciclagem', 'O corte chega antes. Em obstrução, usa-se acima de 25%; 40 a 50% foram estudados.']]),
    ],
    licao: 'Obstrução: ciclagem mais alta. Pulmão rígido: ciclagem mais baixa.',
    montar: (s) => cena({ modo: 'PSV', fr: 0, pressao: entre(s, 12, 15), c: entre(s, 60, 70, 5), r: entre(s, 18, 22), ciclagem: 0.1, esforcos: ritmo(entre(s, 11, 12), entre(s, 6, 7, 0.5), 0.75) }),
    confere: (t, c) => t.ciclos.length >= 2 && ciclosPorEsforco(t).every((x) => x === 1) && t.ciclos.every((x) => x.tins > 2 * c.esforcos[0]!.dura),
  },
  {
    codigo: 'ML12', nome: 'Ciclagem precoce', grupo: 'assincronia', contexto: 'PSV em paciente com fibrose pulmonar, ciclagem ajustada em 60% do pico de fluxo.',
    descricao: 'O degrau de pressão é muito curto. Logo depois que ele acaba, o fluxo expiratório recua em direção ao zero e só então o ar sai de vez.',
    passos: [
      problema(4, 'O ventilador encerra, e o paciente ainda puxa: o entalhe no começo da expiração é o esforço dele. No pulmão rígido o fluxo cai rápido.'),
      ajustar(1, [['Aumentar a porcentagem de ciclagem', 'O corte viria ainda mais cedo.'], ['Diminuir a porcentagem de ciclagem', 'A inspiração dura mais e acompanha o esforço. Se não corrigir, o paciente pode fazer duplo disparo.'], ['Encurtar a rampa ao máximo', 'O pico de fluxo sobe, e o corte por porcentagem chega mais cedo.'], ['Reduzir a PS', 'Diminui o volume, que já é pouco.']]),
    ],
    licao: 'O ciclo tem que durar o que dura o esforço do paciente.',
    montar: (s) => cena({ modo: 'PSV', fr: 0, pressao: entre(s, 8, 10), c: entre(s, 22, 27), r: entre(s, 7, 9), ciclagem: 0.6, esforcos: ritmo(entre(s, 15, 18), entre(s, 6, 7, 0.5), 1.3) }),
    confere: (t, c) => t.ciclos.length >= 2 && ciclosPorEsforco(t).every((x) => x === 1) && t.ciclos.every((x) => x.tins < 0.5 * c.esforcos[0]!.dura),
  },
];

export const SEGUNDOS = 10;
export function sortearLeitura(l: Leitura, sorte: Sorte = Math.random): { cena: Cena; tracado: Tracado } | null {
  for (let i = 0; i < 80; i++) {
    const c = l.montar(sorte);
    const t = simular(c, SEGUNDOS);
    if (l.confere(t, c)) return { cena: c, tracado: t };
  }
  return null;
}

const br = (n: number, casas: number) => n.toFixed(casas).replace('.', ',');
/** O que o monitor mostraria. A FR contada no tórax só entra nas assincronias, onde é a pista. */
export function monitor(l: Leitura, tracado: Tracado): [string, string][] {
  const { ciclos, esforcos } = tracado;
  const linhas: [string, string][] = [];
  const intervalo = (x: number[]) => (x.length > 1 ? (60 * (x.length - 1)) / (x.at(-1)! - x[0]!) : null);
  const contada = intervalo(esforcos.map((e) => e.t));
  // Com esforço, conta quantos ciclos cada um gerou: dois no duplo disparo, menos de um no esforço ineficaz.
  const porEsforco = ciclosPorEsforco(tracado);
  const media = porEsforco.reduce((a, b) => a + b, 0) / (porEsforco.length || 1);
  const fr = contada ? contada * (ciclos.length > 0 ? media : 1) : intervalo(ciclos.map((c) => c.inicio));
  if (fr) linhas.push(['FR no monitor', `${Math.round(fr)}`]);
  if (l.grupo === 'assincronia' && contada) linhas.push(['FR contada no tórax', `${Math.round(contada)}`]);
  const t = ciclos.map((c) => c.tins);
  if (t.length > 0) {
    const [a, b] = [br(Math.min(...t), 1), br(Math.max(...t), 1)];
    linhas.push(['T ins', a === b ? `${a} s` : `${a} a ${b} s`]);
  }
  return linhas;
}
