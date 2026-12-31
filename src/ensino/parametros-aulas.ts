import { ajuste } from './pulmao';
import type { Aula } from './tipos';

export const aulasParametros: Aula[] = [
  {
    codigo: 'A1', id: 'equacao-do-movimento', titulo: 'O que o ventilador precisa vencer',
    resumo: 'A equação do movimento, sem susto: de onde vem cada pressão que aparece na tela.',
    partes: [
      { titulo: 'Três pressões somadas', texto: ['Para pôr ar no pulmão, o ventilador vence duas coisas: o caminho estreito por onde o ar passa e o elástico do pulmão e do tórax, que querem voltar ao tamanho de repouso. A isso se soma a PEEP, que já estava lá.', 'Em palavras: pressão na via aérea = PEEP + pressão para esticar + pressão para empurrar o ar.'], destaque: 'P = PEEP + (volume ÷ complacência) + (resistência × fluxo)' },
      { titulo: 'O elástico: volume e complacência', texto: ['Quanto mais ar entra, mais o elástico puxa de volta. Um pulmão com complacência de 50 mL/cmH₂O recebe 50 mL para cada 1 cmH₂O. Para 420 mL, são 420 ÷ 50 = 8,4 cmH₂O.', 'Se o pulmão fica rígido e a complacência cai para 25, os mesmos 420 mL custam 16,8 cmH₂O. Essa parcela é a pressão de distensão, a DP.'], curva: { antes: ajuste({ c: 50 }), depois: ajuste({ c: 25 }), nomes: ['C 50', 'C 25'], mostra: ['pressao'], legenda: 'Só mudou a complacência. A P platô sobe de 13 para 22 cmH₂O.' } },
      { titulo: 'O caminho: fluxo e resistência', texto: ['O ar perde pressão ao passar pelo tubo e pelos brônquios. Com resistência de 10 cmH₂O/L/s e fluxo de 50 L/min (0,83 L/s), a perda é de 8,3 cmH₂O.', 'Essa parcela só existe enquanto o ar se move. Parou o fluxo, ela some. É por isso que a pausa inspiratória separa o pico do platô.'], curva: { antes: ajuste({ r: 10 }), depois: ajuste({ r: 30 }), nomes: ['R 10', 'R 30'], mostra: ['pressao', 'fluxo'], legenda: 'Só mudou a resistência. O pico sobe muito, a P platô quase nada, e a expiração fica lenta.' } },
      { titulo: 'Lendo a curva de pressão', texto: ['No VCV com fluxo constante, a curva conta a história inteira:'], lista: ['O salto do início é a resistência: o fluxo começou.', 'A rampa é o pulmão enchendo.', 'O topo é o pico.', 'A queda logo depois é o fluxo parando.', 'O trecho reto é a P platô.', 'A volta até a PEEP é a expiração.'] },
      { titulo: 'E quando o paciente faz força?', texto: ['O esforço entra na conta como uma pressão a mais, para dentro. Parte do trabalho é dele, e o ventilador mostra uma pressão menor. A curva pode afundar no meio.', 'Por isso platô, DP, complacência e resistência só valem com o paciente sem esforço. Com esforço, os números saem, mas não querem dizer a mesma coisa.'] },
    ],
    paraLevar: ['Pico = PEEP + elástico + caminho.', 'Platô = PEEP + elástico.', 'Pico menos platô = caminho.', 'Platô menos PEEP = elástico (DP).'],
    fontes: ['hess', 'grinnan', 'basico'],
  },
  {
    codigo: 'A2', id: 'ventilacao-protetora', titulo: 'Ventilação protetora, passo a passo',
    resumo: 'Como montar os ajustes iniciais e o que conferir depois de cada mudança.',
    partes: [
      { titulo: 'Por que proteger', texto: ['O ventilador mantém o paciente vivo e também pode ferir o pulmão: por esticar demais, por abrir e fechar alvéolos a cada ciclo e pela inflamação que isso provoca.', 'No estudo da ARDS Network (2000), usar 6 em vez de 12 mL/kg de peso predito na SDRA reduziu a mortalidade de 39,8% para 31,0%. O tratamento era só um ajuste do ventilador.'] },
      { titulo: 'Passo 1: o tamanho do pulmão', texto: ['Meça a altura. Com ela e o sexo, calcule o peso predito.'], destaque: 'Homem: 50 + 0,91 × (altura − 152,4)\nMulher: 45,5 + 0,91 × (altura − 152,4)', lista: ['Sem régua, a altura pode ser estimada pela altura do joelho ou pela envergadura, conforme a rotina da unidade.', 'Não use o peso da balança.'] },
      { titulo: 'Passo 2: o VC', texto: ['Comece entre 6 e 8 mL/kg. Na SDRA, comece em 6 e ajuste entre 4 e 8 conforme platô, pH e PCO₂.', 'Isso vale também para quem não tem SDRA mas pode desenvolver.'] },
      { titulo: 'Passo 3: PEEP e FiO₂', texto: ['Pulmão sem doença: PEEP de 5 a 8. Na SDRA, não menos de 5, com ajuste individual.', 'FiO₂: a menor que mantenha a SpO₂ entre 92 e 96%.'] },
      { titulo: 'Passo 4: a FR', texto: ['Escolha a FR para o volume minuto que o paciente precisa. Se você reduziu o VC, a FR sobe para compensar.', 'Exemplo: 560 mL × 16 = 9,0 L/min. Com 400 mL, para chegar perto, FR 22: 8,8 L/min.'] },
      { titulo: 'Passo 5: meça o que o ajuste causou', texto: ['Os passos anteriores são a intenção. Agora veja a resposta do pulmão:'], lista: ['P platô até 30 cmH₂O.', 'DP até 15 cmH₂O.', 'Fluxo expiratório voltando a zero.', 'Pressão arterial estável.', 'Gasometria depois de um tempo no novo ajuste.'] },
      { titulo: 'Quando os alvos brigam entre si', texto: ['É comum: o VC que protege o pulmão deixa a PCO₂ subir. Em SDRA, costuma-se aceitar alguma hipercapnia para não esticar o pulmão. Isso tem um nome, hipercapnia permissiva, e tem limites: hipertensão intracraniana é o exemplo clássico em que não se faz.', 'No paciente neurológico, a AMIB/SBPT orienta manter a PCO₂ entre 35 e 45. Quem decide até onde ir é a equipe, caso a caso.'], curva: { antes: ajuste({ vc: 560, fr: 16, peep: 8, c: 21.5 }), depois: ajuste({ vc: 400, fr: 22, peep: 8, c: 21.5 }), nomes: ['560 mL × 16', '400 mL × 22'], mostra: ['pressao', 'volume'], legenda: 'Pulmão rígido. O volume minuto é quase o mesmo; a P platô cai de 34 para 27 cmH₂O e a DP, de 26 para 19.' } },
    ],
    paraLevar: ['Altura e sexo primeiro, VC depois.', 'Ajustar não basta: meça platô e DP.', 'Platô bom com DP ruim ainda é problema.', 'Mudou o VC, reveja a FR. Mudou a FR, reveja a expiração.'],
    fontes: ['amib', 'arma', 'peso', 'ardsnet'],
  },
  {
    codigo: 'A3', id: 'tempo-para-expirar', titulo: 'Tempo para expirar',
    resumo: 'Auto-PEEP e pulmão obstruído: por que a parte mais importante do ciclo é a que o ventilador não empurra.',
    partes: [
      { titulo: 'A expiração é passiva', texto: ['O ventilador empurra o ar para dentro, mas não puxa para fora. Quem esvazia é o elástico do pulmão, e ele leva tempo.', 'Se a próxima respiração chega antes do fim, sobra ar. No ciclo seguinte sobra mais, até que o pulmão, mais cheio, puxa com força suficiente para igualar entrada e saída. O preço é um pulmão sempre inflado.'] },
      { titulo: 'Constante de tempo', texto: ['Quanto tempo o pulmão precisa? Multiplique resistência por complacência.'], destaque: 'Constante de tempo (s) = R × C ÷ 1000\nQuase vazio (95%) depois de 3 constantes', lista: ['Pulmão sem doença, R 10 e C 50: 0,5 s. Bastam 1,5 s.', 'SDRA, R 10 e C 25: 0,25 s. Menos de 1 s.', 'DPOC, R 22 e C 60: 1,3 s. Perto de 4 s.', 'Asma grave, R 40 e C 60: 2,4 s. Mais de 7 s.'] },
      { titulo: 'O que isso muda na prática', texto: ['No pulmão rígido, a FR alta é bem tolerada. No obstruído, a mesma FR prende ar.', 'Asma grave com FR 26 tem ciclo de 2,3 s: não há como esvaziar.'], curva: { antes: ajuste({ vc: 500, fr: 14, fluxo: 40, pausa: 0, c: 60, r: 40 }), depois: ajuste({ vc: 500, fr: 26, fluxo: 40, pausa: 0, c: 60, r: 40 }), nomes: ['FR 14', 'FR 26'], mostra: ['pressao', 'fluxo', 'volume'], legenda: 'Mesmo pulmão, mesmo VC. Com FR 26, o fluxo não zera e o volume não volta à base.' } },
      { titulo: 'O que a auto-PEEP faz com o paciente', texto: ['A pressão dentro do tórax sobe e o sangue volta menos ao coração: a pressão arterial cai.', 'Para disparar, o paciente precisa primeiro vencer a auto-PEEP. Com 9 cmH₂O de auto-PEEP e sensibilidade de 2, são 11 cmH₂O de esforço só para começar a respirar. Muitos esforços não disparam.'] },
      { titulo: 'Como corrigir', texto: ['Na ordem em que costuma render mais:'], lista: ['Tratar a obstrução: broncodilatador, aspiração, tubo desobstruído.', 'Diminuir a FR.', 'Diminuir o VC.', 'Encurtar a inspiração, com fluxo maior e sem pausa.', 'Avaliar sedação e analgesia, se a FR alta é do paciente.'], destaque: 'O ganho de baixar a FR costuma ser maior que o de aumentar o fluxo.' },
      { titulo: 'Queda súbita da pressão arterial', texto: ['Num paciente obstruído que acabou de ser intubado ou teve a FR aumentada, pense em ar preso. Chame a equipe. A manobra descrita na literatura é interromper por instantes a ventilação e deixar o tórax esvaziar. Se a pressão se recupera, a causa era essa. Pneumotórax é o outro diagnóstico a descartar.'] },
    ],
    paraLevar: ['Fluxo expiratório que não zera é ar preso.', 'Tempo expiratório em segundos importa mais que a relação I:E.', 'Na obstrução: FR baixa, VC controlado, inspiração curta.', 'Hipotensão no obstruído: procure auto-PEEP antes de só dar volume.'],
    fontes: ['autopeep', 'asma', 'basico', 'modelo', 'fisiologia'],
  },
  {
    codigo: 'A4', id: 'pressao-alta', titulo: 'O alarme de pressão tocou',
    resumo: 'Um caminho para investigar pico alto sem pular etapas.',
    partes: [
      { titulo: 'Primeiro o paciente, depois a tela', texto: ['Olhe o tórax, a SpO₂, a pressão arterial e a cor. Se o paciente está instável, chame ajuda e ventile com bolsa e oxigênio a 100%, conforme a rotina. Isso também ajuda no diagnóstico: se fica fácil ventilar na bolsa, o problema estava no ventilador ou no circuito.'] },
      { titulo: 'A pergunta que separa tudo', texto: ['Faça a pausa inspiratória. A P platô também subiu?'], destaque: 'Pico alto, platô normal → caminho do ar\nPico alto, platô alto → pulmão ou o que o cerca' },
      { titulo: 'Só o pico subiu', texto: ['Siga do ventilador para o paciente:'], lista: ['Circuito dobrado ou com água.', 'Filtro ou trocador de calor encharcado.', 'Tubo mordido ou dobrado.', 'Secreção ou rolha: a sonda passa com dificuldade.', 'Broncoespasmo: sibilos e expiração lenta na curva de fluxo.'], curva: { antes: ajuste({ vc: 420, peep: 8, fluxo: 45, c: 35, r: 11 }), depois: ajuste({ vc: 420, peep: 8, fluxo: 45, c: 35, r: 33 }), nomes: ['Antes', 'Obstruído'], mostra: ['pressao'], legenda: 'Resistência três vezes maior: pico de 28 para 46, platô de 20 para 21.' } },
      { titulo: 'Os dois subiram', texto: ['O pulmão ficou mais difícil de encher:'], lista: ['Intubação seletiva: confira a marca do tubo nos lábios e a ausculta dos dois lados.', 'Pneumotórax: murmúrio ausente de um lado, hipotensão, queda da SpO₂. É emergência.', 'Atelectasia, edema, piora da SDRA.', 'Auto-PEEP.', 'Distensão abdominal.'], curva: { antes: ajuste({ vc: 420, peep: 8, fluxo: 45, c: 35, r: 11 }), depois: ajuste({ vc: 420, peep: 8, fluxo: 45, c: 14, r: 11 }), nomes: ['Antes', 'Pulmão rígido'], mostra: ['pressao'], legenda: 'A complacência caiu: pico e platô sobem juntos.' } },
      { titulo: 'E no modo pressão?', texto: ['No PCV e no PSV, a pressão é fixa, e o alarme de pico quase não toca. O mesmo problema aparece como queda do VC. Por isso, nesses modos, o alarme de VC e de volume minuto baixo é o que protege o paciente.'] },
    ],
    paraLevar: ['Paciente antes do ventilador.', 'A pausa inspiratória decide para que lado ir.', 'Aumentar o limite do alarme não é tratamento.', 'No modo pressão, vigie o VC.'],
    fontes: ['basico', 'grinnan'],
  },
  {
    codigo: 'A5', id: 'oxigenar-e-ventilar', titulo: 'Oxigenar e ventilar são contas diferentes',
    resumo: 'Qual botão mexe em qual número da gasometria.',
    partes: [
      { titulo: 'Duas tarefas', texto: ['Oxigenar é passar O₂ para o sangue. Ventilar é tirar CO₂. Um paciente pode ter uma boa e a outra ruim.'], destaque: 'PO₂ e SpO₂ baixas → FiO₂ e PEEP\nPCO₂ alta → VC e FR' },
      { titulo: 'Oxigenação', texto: ['A FiO₂ aumenta o O₂ que chega ao alvéolo aberto. A PEEP aumenta o número de alvéolos abertos.', 'O P/F resume a troca: divida a PO₂ pela FiO₂ em fração. PO₂ 74 com FiO₂ 70% dá 106.', 'Como a hipoxemia por shunt responde pouco à FiO₂, um paciente que continua hipoxêmico com FiO₂ alta precisa de outra solução: abrir pulmão, mudar de posição, tratar a causa.'] },
      { titulo: 'Ventilação', texto: ['A PCO₂ depende do volume minuto que chega ao alvéolo. Cada respiração perde uma parte no espaço morto: traqueia, brônquios, tubo e filtro.', 'VC de 250 mL com 150 mL de espaço morto: só 100 mL trocam gás. VC de 420 mL com o mesmo espaço morto: 270 mL.'] },
      { titulo: 'Uma conta para a FR', texto: ['Mantendo o VC, dá para estimar a FR que leva a PCO₂ ao alvo.'], destaque: 'FR nova = FR atual × PCO₂ atual ÷ PCO₂ desejada', lista: ['FR 16 e PCO₂ 60, querendo 45: 16 × 60 ÷ 45 ≈ 21.', 'Confira a auto-PEEP antes e depois.', 'Repita a gasometria: é estimativa.'] },
      { titulo: 'Juntando com a gasometria', texto: ['Antes de mexer, pergunte se precisa. PCO₂ alta com pH normal pode ser o habitual de quem retém CO₂; "corrigir" para 40 cria uma alcalose. Olhe o pH, e não só a PCO₂.', 'E procure a causa: PCO₂ subindo pode ser febre, vazamento, auto-PEEP ou obstrução, e não falta de FR.'] },
    ],
    paraLevar: ['FiO₂ e PEEP para o O₂; VC e FR para o CO₂.', 'P/F sem a FiO₂ da hora da coleta não vale.', 'Respiração rápida e curta ventila espaço morto.', 'Trate o pH, não o número da PCO₂.'],
    fontes: ['amib', 'fisiologia'],
  },
];
