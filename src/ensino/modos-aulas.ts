import { CENAS as C } from './modos-cenas';
import type { Aula } from './tipos';

export const aulasModos: Aula[] = [
  {
    codigo: 'MA1', id: 'tres-perguntas', titulo: 'Três perguntas que explicam qualquer modo',
    resumo: 'Os nomes mudam de marca para marca. As perguntas, não.',
    partes: [
      { titulo: 'Esqueça a sigla por um minuto', texto: ['O mesmo modo pode ter cinco nomes, e o mesmo nome pode querer dizer coisas diferentes. Em vez de decorar siglas, responda a três perguntas olhando a tela.'], destaque: '1. Quem começa?\n2. O que fica fixo?\n3. O que termina?' },
      { titulo: 'Quem começa: o disparo', texto: ['O tempo ou o paciente. Se foi o paciente, há uma pequena queda da pressão antes do ciclo.'], cena: { antes: C.vcvAssistido, mostra: ['pressao', 'esforco'], legenda: 'O esforço vem um instante antes do ciclo.' } },
      { titulo: 'O que fica fixo: o alvo', texto: ['Só há duas opções: o fluxo (e com ele o volume) ou a pressão. O ventilador não consegue fixar os dois ao mesmo tempo. O que não é fixo é o resultado, e é o que você precisa vigiar.'], lista: ['Fluxo quadrado, pressão em rampa: alvo de volume. Vigie a pressão.', 'Pressão em degrau, fluxo que desce: alvo de pressão. Vigie o volume.'] },
      { titulo: 'O que termina: a ciclagem', texto: ['Volume entregue, tempo decorrido ou fluxo que caiu.'], lista: ['VCV: volume.', 'PCV: tempo. A inspiração dura o mesmo em todos os ciclos.', 'PSV: fluxo. A inspiração muda de um ciclo para outro.'] },
      { titulo: 'A ordem das respirações', texto: ['Falta só ver como os ciclos se combinam:'], lista: ['Todos mandatórios: assistido-controlado.', 'Todos do paciente: PSV e CPAP.', 'Misturados: SIMV.'] },
      { titulo: 'Juntando tudo', texto: ['Paciente começa, pressão fixa, termina por fluxo: PSV. Tempo ou paciente começa, fluxo fixo, termina por volume: VCV assistido-controlado. Use a mesma receita num ventilador que você nunca viu.'] },
    ],
    paraLevar: ['Disparo, alvo, ciclagem.', 'O que você fixa está garantido; o que não fixa precisa de alarme.', 'Leia os ajustes, não a sigla.'],
    fontes: ['taxonomia', 'fisiologia'],
  },
  {
    codigo: 'MA2', id: 'vcv-ou-pcv', titulo: 'VCV ou PCV?',
    resumo: 'Nenhum é melhor em geral. A escolha depende do que você precisa garantir.',
    partes: [
      { titulo: 'O mesmo pulmão, dois jeitos de encher', texto: ['VC de 420 mL pode ser entregue nos dois modos. No VCV, com fluxo constante. No PCV, com fluxo alto no começo, que vai diminuindo.'], cena: { antes: C.vcv, depois: C.pcv, nomes: ['VCV', 'PCV'], mostra: ['pressao', 'fluxo', 'volume'], legenda: 'O volume é quase igual. O pico do VCV é maior porque inclui a resistência; a pressão no alvéolo é parecida.' } },
      { titulo: 'Por que o pico menor do PCV não prova proteção', texto: ['A lesão depende da pressão que estica o alvéolo, e não do pico. Para o mesmo VC no mesmo pulmão sem esforço, a P platô é a mesma nos dois modos.', 'Compare sempre VC e P platô.'] },
      { titulo: 'O que acontece quando o pulmão piora', texto: ['Rolha, edema, pneumotórax: a complacência cai ou a resistência sobe.'], lista: ['VCV: o volume continua, e a pressão sobe. O alarme de pressão avisa.', 'PCV: a pressão continua, e o volume cai. O alarme de pressão fica mudo; quem avisa é o de VC ou de volume minuto.'], cena: { antes: C.pcv, depois: C.pcvRigido, nomes: ['Antes', 'Depois da piora'], mostra: ['pressao', 'volume'], legenda: 'PCV: na curva de pressão, nada mudou.' } },
      { titulo: 'O que acontece quando o paciente puxa', texto: ['No VCV, o fluxo é fixo: ele puxa contra uma parede. No PCV, o fluxo aumenta, e o conforto costuma ser maior.', 'O preço é o VC, que pode passar do alvo sem ninguém ter mexido em nada.'] },
      { titulo: 'E a evidência?', texto: ['Uma revisão Cochrane reuniu três estudos, com 1.089 pessoas com lesão pulmonar aguda ou SDRA. A diferença de mortalidade no hospital foi incerta. Fazer bem feito importa mais que a escolha do modo.'] },
      { titulo: 'Um jeito prático de escolher', texto: ['Pergunte o que seria pior neste paciente.'], lista: ['Perder o controle da PCO₂ (neurocrítico): VCV costuma ser mais previsível.', 'Paciente com demanda alta brigando com o fluxo: PCV ou PSV.', 'Precisa medir mecânica: VCV, com fluxo constante e pausa.', 'Equipe pouco familiar com um dos dois: use o que ela domina.'] },
    ],
    paraLevar: ['VCV garante volume; PCV garante pressão.', 'O alarme importante é o da grandeza que não está fixa.', 'Proteção é VC, P platô e DP, em qualquer modo.'],
    fontes: ['cochrane', 'amib2013', 'fisiologia'],
  },
  {
    codigo: 'MA3', id: 'ajustar-psv', titulo: 'Como ajustar a PSV à beira do leito',
    resumo: 'Quatro ajustes, uma ordem e o que observar em cada um.',
    partes: [
      { titulo: 'Antes: ele pode ir para PSV?', texto: ['Precisa disparar todos os ciclos, estar estável e com a causa da intubação controlada. Em sedação profunda ou bloqueio, não.'] },
      { titulo: 'Ajuste 1: o nível de PS', texto: ['Comece com uma PS que dê VC perto do que ele já recebia e ajuste olhando o paciente.'], lista: ['FR alta, VC pequeno, musculatura acessória: PS baixa.', 'VC acima de 8 mL/kg, FR muito baixa, apneia ou esforços perdidos: PS alta.', 'Mude 2 cmH₂O por vez e observe alguns minutos.'] },
      { titulo: 'Ajuste 2: o disparo', texto: ['O mais sensível que não cause autodisparo. Conte a FR no tórax e na tela: precisam bater.'] },
      { titulo: 'Ajuste 3: a rampa', texto: ['O paciente está ávido por ar? Rampa mais curta. Incomodado com o tranco? Um pouco mais longa.'] },
      { titulo: 'Ajuste 4: a ciclagem', texto: ['Comece em 25% e corrija pela doença e pela curva. Obstrução pede mais; pulmão rígido pede menos.'], cena: { antes: C.precoce, depois: C.precoceCorrigida, nomes: ['Rígido, 60%: corta cedo', 'Rígido, 10%: acompanha o esforço'], mostra: ['pressao', 'esforco'], legenda: 'O degrau deve durar o mesmo que o esforço.' } },
      { titulo: 'Quando mais ajuda atrapalha', texto: ['Num estudo com 12 pacientes que perdiam muitos esforços, a PS mediana de 20 foi reduzida para 13. O VC caiu de 10,2 para 5,9 mL/kg, e os esforços ineficazes praticamente sumiram, sem mudança no esforço nem na PCO₂.'], cena: { antes: C.ineficaz, depois: C.ineficazCorrigido, nomes: ['PS 18: 26 esforços, 13 ciclos', 'PS 10 e ciclagem 50%: 26 esforços, 26 ciclos'], mostra: ['fluxo', 'esforco'], legenda: 'DPOC. Menos ajuda, melhor sincronia.' } },
      { titulo: 'O caminho até o teste', texto: ['Se ele fica confortável com PS baixa, não é preciso descer degrau por degrau: avalie a prontidão e faça o teste de respiração espontânea. A AMIB/SBPT (2025) descreve PS de 5 a 7 e PEEP de 0 a 5, por 30 a 60 minutos.'] },
    ],
    paraLevar: ['PS, disparo, rampa, ciclagem, nesta ordem.', 'Conte a FR no tórax.', 'PS demais também é problema.', 'Backup de apneia sempre ligado.'],
    fontes: ['thille2008', 'amib', 'amib2013', 'assincronia', 'fisiologia'],
  },
  {
    codigo: 'MA4', id: 'ler-assincronias', titulo: 'Assincronias: um roteiro para achar e corrigir',
    resumo: 'Paciente "brigando com o ventilador" é um achado, não um diagnóstico.',
    partes: [
      { titulo: 'Por que importa', texto: ['Assincronia dá falta de ar, aumenta o trabalho respiratório e pode levar a volumes maiores que os ajustados. Índice acima de 10% se associa a mais tempo de ventilação. A associação não prova causa, mas o desconforto já justifica corrigir.'] },
      { titulo: 'Passo 1: segurança', texto: ['Agitação súbita com queda da SpO₂ é emergência até prova em contrário: tubo fora do lugar ou obstruído, pneumotórax, falha do aparelho. Examine e chame ajuda antes de pensar em ciclagem.'] },
      { titulo: 'Passo 2: conte', texto: ['Conte os esforços no tórax por 1 minuto.'], destaque: 'Tórax > monitor → esforço ineficaz\nTórax < monitor → duplo disparo, autodisparo ou disparo reverso\nTórax = monitor → olhe o meio e o fim do ciclo' },
      { titulo: 'Passo 3: olhe a pressão no meio do ciclo', texto: ['No VCV, a curva deveria subir em rampa. Afundou? Fome de fluxo.'], cena: { antes: C.fome, mostra: ['pressao', 'esforco'], legenda: 'A concavidade é o esforço do paciente.' } },
      { titulo: 'Passo 4: olhe o fim do ciclo', texto: ['Abdome contraindo com o ventilador ainda soprando: tardia. Entalhe logo no começo da expiração: precoce.'] },
      { titulo: 'Passo 5: procure a causa no paciente', texto: ['Dor, febre, acidose, ansiedade, bexiga cheia, posição ruim, secreção, auto-PEEP. Muitas assincronias se resolvem aí.'] },
      { titulo: 'Passo 6: ajuste uma coisa por vez', texto: ['E confira a mesma curva depois.'], lista: ['Ineficaz: menos PS ou VC, inspiração mais curta, sensibilidade, PEEP se há auto-PEEP.', 'Duplo disparo: tratar a demanda, alongar a inspiração.', 'Fome de fluxo: mais fluxo ou modo a pressão.', 'Tardia: ciclagem mais alta, T ins menor.', 'Precoce: ciclagem mais baixa, T ins maior.', 'Autodisparo: água, vazamento, sensibilidade.'] },
      { titulo: 'E a sedação?', texto: ['Tem lugar, sobretudo na SDRA grave com volumes empilhados. Mas sedar para calar a curva, sem procurar a causa, prolonga a ventilação e pode piorar o esforço ineficaz e o disparo reverso.'] },
    ],
    paraLevar: ['Primeiro segurança, depois sincronia.', 'Contar no tórax resolve metade do diagnóstico.', 'A causa pode estar no paciente, no circuito ou no ajuste.', 'Uma mudança por vez.'],
    fontes: ['assincronia', 'assincronia2', 'thille2006', 'fisiologia'],
  },
  {
    codigo: 'MA5', id: 'trocar-de-modo', titulo: 'Qual modo em cada fase',
    resumo: 'Da intubação ao teste de respiração espontânea, e o que conferir a cada troca.',
    partes: [
      { titulo: 'Fase aguda', texto: ['Assistido-controlado, em VCV ou PCV, com VC de 6 a 8 mL/kg de peso predito. A FR ajustada garante o mínimo.'] },
      { titulo: 'Situações que mudam a conta', texto: ['O modo é o mesmo; o ajuste é que muda.'], lista: ['SDRA: VC a partir de 6, P platô até 30, DP até 15.', 'Asma e DPOC: FR baixa, expiração longa. VCV ou PCV.', 'Neurocrítico: PCO₂ estável. Cuidado com modos em que o volume flutua.', 'Doença neuromuscular: drive presente, músculo fraco. PSV exige vigilância, porque o cansaço vem sem muito sinal externo.'] },
      { titulo: 'Quando o paciente acorda', texto: ['Dispara tudo, está estável e com FiO₂ e PEEP em queda? Experimente PSV. Se cansar, volte ao assistido-controlado: não é fracasso.'] },
      { titulo: 'O que conferir depois de trocar', texto: ['Troca de modo é o momento em que os alarmes ficam errados.'], lista: ['VC e volume minuto nos primeiros minutos.', 'Alarme da grandeza que deixou de ser fixa.', 'Backup de apneia, se foi para PSV ou CPAP.', 'FR, SpO₂, pressão arterial e conforto.', 'Registro na ficha: modo, ajustes e hora.'] },
      { titulo: 'E os modos avançados?', texto: ['PRVC, PAV+, NAVA, ASV e APRV têm lugar em casos escolhidos. A AMIB/SBPT (2025) recomenda uso individualizado, por quem conhece os ajustes. Nenhum substitui VC certo, P platô medida e sedação bem dosada.'] },
      { titulo: 'SIMV no caminho do desmame', texto: ['Durante anos foi a ponte habitual. Nos estudos comparativos, foi o caminho mais lento: mediana de 5 dias, contra 3 com testes de respiração espontânea.'] },
      { titulo: 'VNI: antes e depois do tubo', texto: ['Antes: DPOC agudizada com acidose e edema cardiogênico são as indicações mais firmes. Depois: preventiva, em quem tem alto risco de falhar. Como resgate de quem já falhou, atrasa a reintubação.'] },
    ],
    paraLevar: ['Fase aguda: assistido-controlado protetor.', 'Dispara e está estável: PSV e teste de respiração espontânea.', 'Trocou o modo? Refaça os alarmes.', 'Modo avançado é para quem domina o básico.'],
    fontes: ['amib', 'amib2013', 'esteban', 'btsVni', 'fisiologia'],
  },
];
