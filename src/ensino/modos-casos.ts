import { CENAS as C } from './modos-cenas';
import type { Caso } from './tipos';

export const casosModos: Caso[] = [
  {
    codigo: 'MC1', id: 'calmo-demais', titulo: 'Calmo demais no monitor', resumo: 'DPOC em PSV, com FR baixa na tela e cara de cansado.',
    etapas: [
      {
        texto: 'Homem fictício, 70 anos, DPOC, em PSV há 1 dia. O plantão anterior passou: "confortável, FR 13". Você o encontra suado.',
        dados: [['PS', '18'], ['PEEP', '5'], ['Ciclagem', '25%'], ['FR monitor', '13'], ['VC', '11 mL/kg']],
        cena: { antes: C.ineficaz, mostra: ['pressao', 'fluxo'], legenda: 'Traçado de 10 segundos.' },
        pergunta: 'O que fazer antes de mexer no ventilador?', certa: 2,
        opcoes: [
          { texto: 'Aumentar a PS, porque ele está suado', comentario: 'Você ainda não sabe a causa, e a PS já é alta.' },
          { texto: 'Pedir sedação', comentario: 'Pode piorar o que você ainda não identificou.' },
          { texto: 'Contar a FR no tórax e olhar o fluxo expiratório', comentario: 'Leva 1 minuto. O tórax mostra 26, e há entalhes na expiração.' },
          { texto: 'Nada: FR 13 é ótima', comentario: 'O suor e o VC de 11 mL/kg dizem o contrário.' },
        ],
      },
      {
        texto: 'Tórax: 26 por minuto. Monitor: 13. O fluxo expiratório não zera.', pergunta: 'Qual a explicação?', certa: 0,
        opcoes: [
          { texto: 'Esforço ineficaz por ar preso', comentario: 'Volume alto e expiração lenta: sobra ar, e metade dos esforços não vence a auto-PEEP.' },
          { texto: 'Autodisparo', comentario: 'O monitor contaria mais que o tórax.' },
          { texto: 'Duplo disparo', comentario: 'O monitor contaria mais que o tórax.' },
          { texto: 'Fome de fluxo', comentario: 'A contagem seria igual nas duas.' },
        ],
      },
      {
        texto: 'Você discute o ajuste com a equipe.',
        pergunta: 'Qual proposta faz mais sentido?', certa: 3,
        opcoes: [
          { texto: 'PS 22 e ciclagem 10%', comentario: 'Mais volume e inspiração mais longa: mais ar preso.' },
          { texto: 'Trocar para CPAP de 5', comentario: 'Tira toda a ajuda de uma vez de quem está cansado.' },
          { texto: 'Deixar o disparo menos sensível', comentario: 'Mais esforços se perderiam.' },
          { texto: 'Reduzir a PS em etapas e subir a ciclagem para perto de 50%', comentario: 'Menos volume, mais tempo para expirar. No modelo, com PS 10 e ciclagem 50%, os 26 esforços passam a gerar 26 ciclos.' },
        ],
      },
    ],
    fecho: ['O monitor conta ciclos, não esforços.', 'Na DPOC, mais ajuda pode ser menos conforto.', 'Se a FR "subiu" de 13 para 26 depois do ajuste, a FR do paciente é a mesma: agora o ventilador o enxerga.'],
    fontes: ['thille2008', 'assincronia', 'amib2013'],
  },
  {
    codigo: 'MC2', id: 'alarme-que-nao-tocou', titulo: 'O alarme que não tocou', resumo: 'SDRA em PCV, com a pressão perfeita e a SpO₂ caindo.',
    etapas: [
      {
        texto: 'Mulher fictícia, 48 anos, SDRA, passou de VCV para PCV à tarde. À noite, a SpO₂ cai devagar. Nenhum alarme.',
        dados: [['PC', '14'], ['PEEP', '10'], ['P pico', '24, igual à da tarde'], ['VC à tarde', '360 mL'], ['VC agora', '210 mL'], ['SpO₂', '87%']],
        pergunta: 'Por que o ventilador ficou quieto?', certa: 1,
        opcoes: [
          { texto: 'Porque não há problema', comentario: 'O VC caiu mais de 40%.' },
          { texto: 'Porque no PCV a pressão é fixa e os alarmes de volume não foram refeitos na troca', comentario: 'O alarme de pressão, útil no VCV, não serve aqui.' },
          { texto: 'Porque a FiO₂ está alta', comentario: 'Não silencia alarmes.' },
          { texto: 'Porque o PCV não tem alarmes', comentario: 'Tem: de VC e de volume minuto, entre outros.' },
        ],
      },
      {
        texto: 'Você examina: murmúrio diminuído à esquerda, roncos, tórax pouco móvel desse lado. A pressão arterial está estável.',
        pergunta: 'O que verificar primeiro?', certa: 0,
        opcoes: [
          { texto: 'Posição e permeabilidade do tubo, e secreção', comentario: 'Tubo seletivo e rolha são comuns e têm solução rápida. Pneumotórax também entra na lista: avise a equipe já.' },
          { texto: 'Aumentar a PC para 25 e aguardar', comentario: 'Esconde a causa e pode ferir o outro pulmão.' },
          { texto: 'Trocar o modo e reavaliar de manhã', comentario: 'A causa continua lá.' },
          { texto: 'Aumentar a FR para 40', comentario: 'Não resolve um pulmão que não recebe ar.' },
        ],
      },
      {
        texto: 'Saiu uma rolha. O VC vai a 420 mL, com a mesma PC de 14. O peso predito é 55 kg.',
        pergunta: 'E agora?', certa: 2,
        opcoes: [
          { texto: 'Ótimo: quanto mais volume, melhor', comentario: 'São 7,6 mL/kg numa SDRA que estava em 6,5.' },
          { texto: 'Aumentar a PC, aproveitando a melhora', comentario: 'O VC subiria ainda mais.' },
          { texto: 'Rever a PC para baixo e ajustar os alarmes de VC', comentario: 'O pulmão melhorou, e a pressão que servia agora entrega demais. É a outra face do PCV.' },
          { texto: 'Desligar os alarmes de volume', comentario: 'São os que faltaram.' },
        ],
      },
    ],
    fecho: ['Trocou o modo? Refaça os alarmes.', 'No PCV, piora e melhora do pulmão aparecem no VC.', 'Leia o VC depois de cada aspiração.'],
    fontes: ['fisiologia', 'amib', 'amib2013'],
  },
  {
    codigo: 'MC3', id: 'seis-que-viram-doze', titulo: 'Seis que viram doze', resumo: 'SDRA protegida no papel e desprotegida no pulmão.',
    etapas: [
      {
        texto: 'Homem fictício, 35 anos, pneumonia e SDRA, em VCV. VC ajustado de 6 mL/kg. Está com febre de 39 °C e RASS −1.',
        dados: [['VC ajustado', '320 mL'], ['FR ajustada', '10'], ['FR monitor', '32'], ['FR no tórax', '16'], ['P/F', '130']],
        cena: { antes: C.duplo, mostra: ['pressao', 'volume'], legenda: 'Traçado de 10 segundos.' },
        pergunta: 'O que as curvas mostram?', certa: 3,
        opcoes: [
          { texto: 'Taquipneia de 32', comentario: 'No tórax são 16. Cada esforço vale dois ciclos.' },
          { texto: 'Esforço ineficaz', comentario: 'O monitor contaria menos que o tórax.' },
          { texto: 'Autodisparo', comentario: 'Há esforço visível, e os ciclos vêm em pares.' },
          { texto: 'Duplo disparo', comentario: 'Os volumes se somam: 640 mL ou mais.' },
        ],
      },
      {
        texto: 'O VC real passa de 12 mL/kg.', pergunta: 'Qual a primeira medida?', certa: 1,
        opcoes: [
          { texto: 'Reduzir o VC para 4 mL/kg', comentario: 'O ciclo ficaria ainda mais curto que o esforço, e o empilhamento continuaria.' },
          { texto: 'Tratar febre e dor e alongar a inspiração, com a equipe avisada', comentario: 'Diminui a demanda e aproxima o ciclo do tempo do paciente.' },
          { texto: 'Disparo menos sensível', comentario: 'Esconde o esforço, não o diminui.' },
          { texto: 'Desligar o alarme de FR', comentario: 'Não muda o que chega ao pulmão.' },
        ],
      },
      {
        texto: 'Febre tratada e T ins ajustado, mas os pares continuam em metade dos ciclos. P/F agora em 95.',
        pergunta: 'O que levar à discussão médica?', certa: 0,
        opcoes: [
          { texto: 'Sedação mais profunda, com ou sem bloqueio, e avaliação de prona', comentario: 'Na SDRA grave inicial, garantir a proteção justifica. É decisão médica, com reavaliação diária.' },
          { texto: 'PSV para dar conforto', comentario: 'Com demanda alta e P/F de 95, o volume pode escapar ainda mais.' },
          { texto: 'Extubar', comentario: 'Longe disso.' },
          { texto: 'Aceitar: a FR ajustada está certa', comentario: 'O dano vem do volume somado.' },
        ],
      },
    ],
    fecho: ['O VC que importa é o que entra, e não o ajustado.', 'Duplo disparo na SDRA é achado para avisar na hora.', 'Causa primeiro, ajuste depois, sedação quando for preciso.'],
    fontes: ['assincronia', 'assincronia2', 'amib', 'sdra'],
  },
  {
    codigo: 'MC4', id: 'pressao-caiu', titulo: 'A pressão caiu. Melhorou?', resumo: 'PRVC no pós-operatório, com números cada vez mais bonitos.',
    etapas: [
      {
        texto: 'Mulher fictícia, 60 anos, pós-operatório de cirurgia abdominal, em PRVC com alvo de 400 mL.',
        dados: [['Pressão usada, 8h', '16'], ['Pressão usada, 14h', '7'], ['FR, 8h', '16'], ['FR, 14h', '33'], ['VC às 14h', '490 mL']],
        pergunta: 'Alguém comenta: "o pulmão está ótimo, a pressão caiu pela metade". Você:', certa: 1,
        opcoes: [
          { texto: 'Concorda', comentario: 'A FR dobrou e o VC passou do alvo: não é o pulmão.' },
          { texto: 'Desconfia: ela pode estar fazendo o trabalho que o ventilador deixou de fazer', comentario: 'VC acima do alvo faz o PRVC baixar a pressão.' },
          { texto: 'Pede extubação imediata', comentario: 'FR de 33 pede investigação.' },
          { texto: 'Reduz o VC-alvo para 300', comentario: 'O ventilador baixaria ainda mais a ajuda.' },
        ],
      },
      {
        texto: 'Ela está pálida, com musculatura acessória e a mão sobre o abdome.', pergunta: 'O que procurar primeiro?', certa: 2,
        opcoes: [
          { texto: 'Um modo mais moderno', comentario: 'O problema está na paciente.' },
          { texto: 'O manual do ventilador', comentario: 'Agora não.' },
          { texto: 'Dor, sangramento, infecção, distensão', comentario: 'São causas de demanda alta no pós-operatório. Avise a equipe.' },
          { texto: 'Um VC de 10 mL/kg', comentario: 'Não trata a causa.' },
        ],
      },
      {
        texto: 'A dor estava sem tratamento adequado. A analgesia foi iniciada.', pergunta: 'E o ventilador, enquanto ela melhora?', certa: 3,
        opcoes: [
          { texto: 'Manter tudo: o modo se ajusta', comentario: 'Ele se ajusta na direção errada quando o esforço é alto.' },
          { texto: 'Baixar mais o alvo', comentario: 'Tira ajuda.' },
          { texto: 'CPAP', comentario: 'Tira toda a ajuda.' },
          { texto: 'Discutir um modo com ajuda fixa, como PSV ou PCV, vigiando o VC', comentario: 'A pressão não some quando ela puxa.' },
        ],
      },
    ],
    fecho: ['No PRVC, a pressão é um resultado. Leia junto com FR e esforço.', 'Pressão em queda com FR em alta é sinal de alerta.', 'Dor é causa de assincronia.'],
    fontes: ['apc', 'alternativos', 'fisiologia'],
  },
  {
    codigo: 'MC5', id: 'mascara', titulo: 'Duas horas de máscara', resumo: 'VNI na DPOC agudizada: ajustar, reavaliar e saber parar.',
    etapas: [
      {
        texto: 'Homem fictício, 66 anos, DPOC agudizada, acordado e colaborativo. A equipe indicou VNI. Prescrição: IPAP 14, EPAP 4. Só há ventilador de UTI, com PS acima da PEEP.',
        dados: [['pH', '7,28'], ['PCO₂', '70'], ['HCO₃', '32'], ['FR', '30'], ['SpO₂', '89%']],
        pergunta: 'Como ajustar?', certa: 0,
        opcoes: [
          { texto: 'PS 10 e PEEP 4', comentario: '14 − 4 = 10. Confirme no seu aparelho se a PS soma à PEEP.' },
          { texto: 'PS 14 e PEEP 4', comentario: 'A inspiração iria a 18.' },
          { texto: 'PS 4 e PEEP 14', comentario: 'Ajuda pequena e PEEP alta demais.' },
          { texto: 'CPAP de 14', comentario: 'Não ajuda a inspirar.' },
        ],
      },
      {
        texto: 'Com 20 minutos, a máscara vaza muito. O ciclo só acaba depois de 2 segundos, e ele empurra o ar contra a máquina.',
        pergunta: 'O que está acontecendo, e o que fazer primeiro?', certa: 2,
        opcoes: [
          { texto: 'Fome de fluxo: aumentar a IPAP', comentario: 'Mais pressão, mais vazamento.' },
          { texto: 'Esforço ineficaz: reduzir a EPAP a zero', comentario: 'Não é o problema principal.' },
          { texto: 'Ciclagem tardia por vazamento: ajustar a máscara e, se preciso, a ciclagem ou o T ins máximo', comentario: 'Com vazamento, o fluxo não cai até o ponto de corte.' },
          { texto: 'Falha da VNI: intubar já', comentario: 'Há uma causa corrigível. Corrija e reavalie logo.' },
        ],
      },
      {
        texto: 'Máscara ajustada, boa sincronia. Com 2 horas:',
        dados: [['pH', '7,22'], ['PCO₂', '82'], ['HCO₃', '33'], ['FR', '34'], ['Consciência', 'sonolento']],
        pergunta: 'Qual a conduta?', certa: 3,
        opcoes: [
          { texto: 'Esperar até completar 12 horas', comentario: 'Todos os sinais pioraram.' },
          { texto: 'Sedar para tolerar melhor', comentario: 'Ele já está sonolento.' },
          { texto: 'Trocar para CPAP', comentario: 'Menos ajuda para quem retém mais CO₂.' },
          { texto: 'Avisar a equipe agora: a VNI está falhando, avaliar intubação', comentario: 'pH, PCO₂, FR e consciência piores depois de ajuste adequado.' },
        ],
      },
    ],
    fecho: ['IPAP não é PS: faça a conta.', 'Assincronia na VNI: procure vazamento antes de mexer nos ajustes.', 'VNI que não melhora em 1 a 2 horas pede decisão, não paciência.'],
    fontes: ['btsVni', 'amib2013', 'amib', 'assincronia', 'fisiologia'],
  },
];
