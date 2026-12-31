import type { Pergunta } from './tipos';

type Op = [texto: string, porque: string];
const q = (codigo: string, ficha: string, enunciado: string, certa: number, opcoes: [Op, Op, Op, Op], fontes: string[]): Pergunta => ({
  codigo, ficha, enunciado, certa, fontes, opcoes: opcoes.map(([texto, porque]) => ({ texto, porque })),
});

export const perguntasParametros: Pergunta[] = [
  q('P01', 'vc', 'Mulher de 1,60 m e 98 kg, intubada, sem SDRA. Qual VC fica dentro de 6 a 8 mL/kg de peso predito?', 1, [
    ['250 mL', 'Dá 4,8 mL/kg: abaixo da faixa inicial.'],
    ['380 mL', 'Peso predito: 45,5 + 0,91 × 7,6 = 52,4 kg. 380 ÷ 52,4 = 7,3 mL/kg.'],
    ['590 mL', 'É 6 mL/kg do peso da balança. Pelo peso predito, são 11,3 mL/kg.'],
    ['780 mL', 'É 8 mL/kg do peso da balança. Pelo peso predito, quase 15 mL/kg.'],
  ], ['peso', 'amib']),
  q('P02', 'vc', 'Que dados entram na conta do peso predito?', 2, [
    ['Peso e altura', 'Peso e altura dão o IMC. O pulmão não cresce com o peso.'],
    ['Idade e peso', 'Nenhum dos dois entra na fórmula.'],
    ['Sexo e altura', 'Isso: 50 (homem) ou 45,5 (mulher) + 0,91 × (altura − 152,4).'],
    ['Superfície corporal', 'É usada em doses e índices cardíacos, não aqui.'],
  ], ['peso']),
  q('P03', 'fr', 'FR 24 e T ins de 1,0 s. Quanto tempo sobra para expirar?', 0, [
    ['1,5 s', '60 ÷ 24 = 2,5 s por ciclo. Tirando 1,0 s, sobra 1,5 s.'],
    ['2,5 s', 'Esse é o ciclo inteiro.'],
    ['1,0 s', 'Seria com FR 30.'],
    ['2,0 s', 'Seria com FR 20.'],
  ], ['fisiologia']),
  q('P04', 'fr', 'Paciente com DPOC. Você aumentou a FR de 14 para 26 e a pressão arterial caiu. Qual a primeira hipótese a verificar no ventilador?', 3, [
    ['FiO₂ insuficiente', 'Hipoxemia pode ocorrer, mas não explica melhor a queda logo após subir a FR.'],
    ['PEEP ajustada baixa', 'PEEP baixa não derruba a pressão arterial.'],
    ['Cuff com pouca pressão', 'Causa vazamento e aspiração, não hipotensão.'],
    ['Auto-PEEP', 'A expiração encurtou num pulmão que esvazia devagar. O ar preso reduz o retorno venoso.'],
  ], ['autopeep']),
  q('P05', 'vm', 'Qual destes ajustes leva mais ar aos alvéolos, com espaço morto de 150 mL?', 1, [
    ['VC 250 × FR 28', '(250 − 150) × 28 = 2,8 L/min.'],
    ['VC 450 × FR 16', '(450 − 150) × 16 = 4,8 L/min. O volume minuto total é parecido com o dos outros.'],
    ['VC 300 × FR 24', '(300 − 150) × 24 = 3,6 L/min.'],
    ['São iguais', 'O volume minuto total é parecido (7,0 a 7,2 L/min), mas a parte perdida no espaço morto muda.'],
  ], ['fisiologia']),
  q('P06', 'vm', 'FR 15 e PCO₂ 64, com pH 7,24. Mantendo o VC, que FR leva a PCO₂ para perto de 48?', 2, [
    ['11', 'Diminuir a FR aumentaria a PCO₂.'],
    ['17', '15 × 64 ÷ 17 ≈ 56: ainda longe.'],
    ['20', '15 × 64 ÷ 48 = 20. É estimativa: confira auto-PEEP e repita a gasometria.'],
    ['30', 'Levaria a PCO₂ para perto de 32, com risco de alcalose e de auto-PEEP.'],
  ], ['fisiologia']),
  q('P07', 'peep', 'VC 400 mL fixo. Com PEEP 8, P platô 24. Com PEEP 12, P platô 32. O que aconteceu?', 3, [
    ['A PEEP recrutou pulmão', 'Se tivesse recrutado, a DP cairia.'],
    ['Nada mudou no pulmão', 'A DP mudou, então a complacência mudou.'],
    ['A resistência aumentou', 'O platô é medido sem fluxo: a resistência não entra.'],
    ['A PEEP esticou demais', 'A DP foi de 16 para 20 com o mesmo VC. A complacência caiu de 25 para 20.'],
  ], ['fisiologia', 'amib']),
  q('P08', 'peep', 'Em pulmão sem doença, qual faixa de PEEP a orientação da AMIB/SBPT cita?', 0, [
    ['5 a 8 cmH₂O', 'É a faixa citada para pulmão normal.'],
    ['0 a 2 cmH₂O', 'Baixa demais: favorece colapso.'],
    ['10 a 14 cmH₂O', 'Valores assim aparecem em SDRA com FiO₂ alta.'],
    ['15 a 20 cmH₂O', 'Alta demais como ponto de partida em pulmão normal.'],
  ], ['amib']),
  q('P09', 'autopeep', 'Qual achado na tela sugere auto-PEEP?', 2, [
    ['Curva de pressão com platô reto', 'É o esperado numa pausa inspiratória.'],
    ['Pico menor que o habitual', 'Sugere vazamento, desconexão ou esforço do paciente.'],
    ['Fluxo expiratório que não volta a zero', 'O ar ainda está saindo quando a próxima respiração começa.'],
    ['Fluxo inspiratório quadrado', 'É só a forma de onda escolhida no VCV.'],
  ], ['basico', 'autopeep']),
  q('P10', 'autopeep', 'PEEP ajustada 6. Na pausa expiratória, com o paciente sem esforço, a pressão estabiliza em 14. A auto-PEEP é:', 1, [
    ['14 cmH₂O', 'Essa é a PEEP total.'],
    ['8 cmH₂O', 'PEEP total − PEEP ajustada = 14 − 6.'],
    ['20 cmH₂O', 'Aqui se subtrai, não se soma.'],
    ['Não dá para saber', 'Dá: a pausa expiratória existe para isso.'],
  ], ['autopeep']),
  q('P11', 'autopeep', 'Asma grave, auto-PEEP alta. Qual ajuste costuma ter mais efeito?', 0, [
    ['Diminuir a FR', 'Devolve segundos inteiros à expiração.'],
    ['Aumentar a pausa inspiratória', 'Alonga a inspiração e piora.'],
    ['Aumentar o VC', 'Mais ar para expirar no mesmo tempo.'],
    ['Diminuir o fluxo inspiratório', 'Alonga a inspiração e encurta a expiração.'],
  ], ['autopeep', 'asma']),
  q('P12', 'fio2', 'PO₂ 88 com FiO₂ 80%. Qual a leitura correta?', 3, [
    ['Troca normal, PO₂ dentro da faixa', 'A PO₂ está boa à custa de muito oxigênio.'],
    ['P/F 70', 'Conta trocada: 88 × 0,80 = 70. O P/F divide.'],
    ['P/F 88', 'Isso seria com FiO₂ de 100%.'],
    ['P/F 110: troca bastante comprometida', '88 ÷ 0,80 = 110.'],
  ], ['fisiologia']),
  q('P13', 'fio2', 'Paciente com SpO₂ de 99%, FiO₂ 60%, PEEP 8. Pela orientação da AMIB/SBPT, o que faz sentido?', 1, [
    ['Manter: quanto mais oxigênio, melhor', 'O alvo com suporte é de 92 a 96%.'],
    ['Reduzir a FiO₂, vigiando a SpO₂', 'Há folga acima do alvo. Reduza aos poucos e reavalie.'],
    ['Aumentar a PEEP', 'Não há hipoxemia para tratar.'],
    ['Aumentar a FR', 'A FR mexe com CO₂, não com esse excesso de O₂.'],
  ], ['amib']),
  q('P14', 'tins', 'VCV, VC 500 mL, fluxo 60 L/min, sem pausa. Qual o T ins?', 0, [
    ['0,5 s', '60 L/min = 1 L/s. Para 0,5 L, 0,5 s.'],
    ['1,0 s', 'Seria com 30 L/min.'],
    ['0,83 s', 'Seria com 36 L/min.'],
    ['Não dá para calcular', 'No VCV, T ins = VC ÷ fluxo + pausa.'],
  ], ['fisiologia']),
  q('P15', 'fluxo', 'No VCV, você aumenta o fluxo de 40 para 60 L/min e não muda mais nada. O que se espera?', 2, [
    ['Pico e platô sobem', 'O platô é medido com o ar parado: não depende do fluxo.'],
    ['Pico e platô caem', 'O pico sobe, porque mais fluxo gasta mais pressão na via aérea.'],
    ['Pico sobe, platô igual, expiração mais longa', 'Mais pressão no caminho, mesmo estiramento, inspiração mais curta.'],
    ['O VC aumenta', 'No VCV o VC está fixo.'],
  ], ['basico', 'fisiologia']),
  q('P16', 'ps', 'PCV com PC 16 e PEEP 8. O VC caiu de 440 para 290 mL, e a pressão não mudou. O que isso significa?', 1, [
    ['Nada: no PCV o VC varia mesmo', 'Varia, mas uma queda dessas tem causa e precisa ser procurada.'],
    ['A complacência caiu ou a resistência subiu', 'Com pressão fixa, o problema aparece no volume.'],
    ['A FiO₂ está baixa', 'A FiO₂ não muda o volume.'],
    ['O paciente está fazendo mais esforço', 'Esforço a favor aumentaria o VC.'],
  ], ['basico']),
  q('P17', 'ps', 'PSV com PS 18, FR 9, VC de 11 mL/kg. Qual a interpretação mais provável?', 3, [
    ['Suporte insuficiente', 'Nesse caso a FR seria alta e o VC, pequeno.'],
    ['Broncoespasmo', 'Reduziria o VC.'],
    ['Pulmão rígido', 'Também reduziria o VC.'],
    ['Suporte excessivo', 'VC grande e FR baixa: o ventilador faz quase tudo.'],
  ], ['fisiologia', 'p01']),
  q('P18', 'ppico', 'VCV com fluxo constante de 60 L/min. Pico 48, platô 19, PEEP 5. Qual a resistência e o que sugere?', 0, [
    ['29 cmH₂O/L/s: problema no caminho do ar', '(48 − 19) ÷ 1 L/s = 29. O esperado com tubo é até 15.'],
    ['14 cmH₂O/L/s: normal', '19 − 5 = 14 é a DP, não a resistência.'],
    ['43 cmH₂O/L/s: pulmão rígido', '48 − 5 mistura resistência com distensão.'],
    ['0,5 cmH₂O/L/s: normal', 'O fluxo precisa estar em L/s: 60 L/min = 1 L/s.'],
  ], ['grinnan', 'basico']),
  q('P19', 'ppico', 'Alarme de pressão. Pico 50, platô 22 (estava 21). Qual o próximo passo mais lógico?', 2, [
    ['Pedir radiografia para pneumotórax', 'Pneumotórax elevaria também o platô.'],
    ['Reduzir o VC', 'O platô está bom: o VC não é o problema.'],
    ['Checar circuito e tubo, passar a sonda e auscultar', 'Só o pico subiu: a causa está no caminho do ar.'],
    ['Aumentar o limite do alarme para 60', 'Cala o alarme e deixa a obstrução.'],
  ], ['basico']),
  q('P20', 'pplato', 'Em qual situação a P platô medida é confiável?', 1, [
    ['PSV, paciente acordado e puxando', 'O esforço do paciente altera a leitura.'],
    ['VCV, sem esforço, com pausa até a pressão estabilizar', 'Sem fluxo e sem esforço, a pressão da via aérea iguala a do alvéolo.'],
    ['VCV, lendo o topo da curva sem pausa', 'O topo é o pico.'],
    ['Qualquer modo, desde que a SpO₂ esteja boa', 'A SpO₂ não interfere na medida.'],
  ], ['basico', 'grinnan']),
  q('P21', 'dp', 'Quatro pacientes com P platô abaixo de 30. Qual tem a DP mais preocupante?', 3, [
    ['Platô 28, PEEP 14', 'DP 14: dentro do limite de 15.'],
    ['Platô 25, PEEP 12', 'DP 13.'],
    ['Platô 20, PEEP 8', 'DP 12.'],
    ['Platô 26, PEEP 6', 'DP 20: passa de 15, apesar do platô aceitável.'],
  ], ['amib']),
  q('P22', 'dp', 'O que o estudo de Amato e colaboradores (2015) permite afirmar sobre a DP na SDRA?', 0, [
    ['DP maior se associou a maior mortalidade', 'Risco relativo de 1,41 para cada aumento de cerca de 7 cmH₂O.'],
    ['Baixar a DP reduz a mortalidade, com certeza', 'Foi análise de dados de outros estudos: mostra associação forte, não prova causa.'],
    ['A DP só importa com platô acima de 30', 'A associação apareceu mesmo com platô e VC "protetores".'],
    ['A DP substitui a P platô', 'As duas se completam.'],
  ], ['amato']),
  q('P23', 'cest', 'VC 420 mL, P platô 26, PEEP 12. A complacência é:', 2, [
    ['16 mL/cmH₂O', '420 ÷ 26 esquece de subtrair a PEEP.'],
    ['14 mL/cmH₂O', '26 − 12 = 14 é a DP.'],
    ['30 mL/cmH₂O', '420 ÷ (26 − 12) = 30.'],
    ['35 mL/cmH₂O', '420 ÷ 12 usa a PEEP no lugar da DP.'],
  ], ['grinnan']),
  q('P24', 'po1', 'Paciente em PSV, FR 34, P0.1 de 5,4 cmH₂O. Qual a leitura?', 1, [
    ['Comando respiratório baixo', 'Seria até 1,0.'],
    ['Comando respiratório alto: procurar causa e rever o suporte', 'Acima de 3,5 sugere esforço alto. Pense em suporte baixo, dor, acidose, hipoxemia.'],
    ['Valor normal para quem está em PSV', 'Está acima do corte de 3,5.'],
    ['Pronto para extubar', 'Esforço alto fala contra, não a favor.'],
  ], ['p01']),
  q('P25', 'pcuff', 'Cuffômetro marca 12 cmH₂O. Qual o principal risco e a conduta?', 3, [
    ['Isquemia da traqueia; esvaziar um pouco', 'Isquemia é o risco da pressão alta.'],
    ['Nenhum; está na faixa', 'A faixa é de 20 a 30 cmH₂O.'],
    ['Barotrauma; reduzir o VC', 'A pressão do cuff não tem relação com o VC.'],
    ['Microaspiração; insuflar até 20 a 30', 'Cuff frouxo deixa passar secreção para o pulmão.'],
  ], ['amib', 'cuff']),
  q('P26', 'ps', 'Teste de respiração espontânea em PSV, segundo a orientação da AMIB/SBPT:', 0, [
    ['PS 5 a 7, PEEP 0 a 5, por 30 a 60 minutos', 'É a sugestão da orientação.'],
    ['PS 12 a 15, PEEP 10, por 2 horas', 'Suporte alto demais: o teste passaria sem testar.'],
    ['PS 0, PEEP 0, por 5 minutos', 'Curto demais para mostrar fadiga.'],
    ['PCV com PC 10, por 1 hora', 'No teste, o paciente precisa respirar por conta própria.'],
  ], ['amib']),
  q('P27', 'cest', 'De ontem para hoje: Cest de 38 para 24, resistência igual, murmúrio diminuído à esquerda, tubo marcando 26 cm nos lábios (ontem, 22). Qual a causa mais provável?', 2, [
    ['Broncoespasmo', 'Aumentaria a resistência, que está igual.'],
    ['Melhora da SDRA', 'Melhora aumentaria a complacência.'],
    ['Tubo desceu para o brônquio direito', 'O tubo entrou 4 cm e só um pulmão recebe ar. Avise a equipe para confirmar e reposicionar.'],
    ['Auto-PEEP por DPOC', 'Não explica o tubo 4 cm mais fundo nem a assimetria.'],
  ], ['grinnan']),
  q('P28', 'tins', 'Mesma relação I:E de 1:2. Em qual FR há mais tempo para o pulmão esvaziar?', 0, [
    ['FR 12', 'Ciclo de 5 s, expiração de 3,3 s.'],
    ['FR 20', 'Ciclo de 3 s, expiração de 2 s.'],
    ['FR 30', 'Ciclo de 2 s, expiração de 1,3 s.'],
    ['É igual, porque a I:E é a mesma', 'A proporção é igual, mas os segundos não.'],
  ], ['fisiologia']),
];
