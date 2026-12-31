import { ajuste } from './pulmao';
import type { Caso } from './tipos';

export const casosParametros: Caso[] = [
  {
    codigo: 'C1', id: 'pulmao-rigido', titulo: 'O pulmão que não aceita o volume', resumo: 'SDRA por pneumonia, recém-intubado, com o VC "de sempre".',
    etapas: [
      {
        texto: 'Homem fictício, 1,70 m, 82 kg, pneumonia grave, intubado há 2 horas. Está sedado, sem esforço, em VCV.',
        dados: [['VC', '560 mL'], ['FR', '16'], ['PEEP', '8'], ['FiO₂', '80%'], ['P platô', '34'], ['pH', '7,38'], ['PCO₂', '38'], ['PO₂', '64']],
        curva: { antes: ajuste({ vc: 560, fr: 16, peep: 8, c: 21.5 }), mostra: ['pressao'], legenda: 'Pausa inspiratória com P platô de 34 cmH₂O.' },
        pergunta: 'O que chama mais atenção?',
        certa: 2,
        opcoes: [
          { texto: 'A PCO₂, que está no limite de baixo', comentario: 'PCO₂ 38 com pH 7,38 está normal. O problema é o preço que o pulmão paga por essa gasometria.' },
          { texto: 'A FR, que está baixa', comentario: 'FR 16 não é problema em si. Ela pode subir quando o VC baixar.' },
          { texto: 'O pulmão está sendo muito esticado', comentario: 'Peso predito de 66 kg: 560 mL são 8,5 mL/kg. Platô 34 (limite 30) e DP 26 (limite 15). A complacência é de 21,5 mL/cmH₂O.' },
          { texto: 'A PEEP, que é a causa do platô alto', comentario: 'A PEEP contribui com 8 dos 34. O que pesa é a DP de 26.' },
        ],
      },
      {
        texto: 'A equipe decide reduzir o VC para 400 mL (6,1 mL/kg). Você está ao lado do ventilador.',
        dados: [['Volume minuto antes', '9,0 L/min'], ['VC novo', '400 mL'], ['FR', '16']],
        pergunta: 'O que fazer com a FR?',
        certa: 1,
        opcoes: [
          { texto: 'Deixar em 16', comentario: 'O volume minuto cairia de 9,0 para 6,4 L/min, e a PCO₂ subiria bastante.' },
          { texto: 'Subir para perto de 22 e conferir a curva de fluxo', comentario: '400 × 22 = 8,8 L/min, perto do anterior. O pulmão rígido esvazia rápido, então costuma tolerar. Mesmo assim, veja se o fluxo zera.' },
          { texto: 'Baixar para 12', comentario: 'Pioraria a hipercapnia, sem ganho de proteção.' },
          { texto: 'Subir para 40', comentario: 'Passa do limite de 35 do protocolo ARDSNet e do necessário para manter o volume minuto.' },
        ],
      },
      {
        texto: 'Uma hora depois, com 400 × 22:',
        dados: [['P platô', '27'], ['PEEP', '8'], ['pH', '7,31'], ['PCO₂', '47'], ['SpO₂', '92%'], ['FiO₂', '80%']],
        curva: { antes: ajuste({ vc: 560, fr: 16, peep: 8, c: 21.5 }), depois: ajuste({ vc: 400, fr: 22, peep: 8, c: 21.5 }), nomes: ['560 × 16', '400 × 22'], mostra: ['pressao'], legenda: 'A P platô caiu de 34 para 27.' },
        pergunta: 'Os alvos foram atingidos?',
        certa: 3,
        opcoes: [
          { texto: 'Sim, a platô está abaixo de 30', comentario: 'Só um dos dois alvos. Falta olhar a DP.' },
          { texto: 'Não: o pH está baixo, é preciso voltar ao VC anterior', comentario: 'pH 7,31 costuma ser tolerado na SDRA. Voltar ao VC anterior devolve a lesão.' },
          { texto: 'Não: a SpO₂ de 92% está baixa', comentario: 'Está dentro do alvo de 92 a 96%.' },
          { texto: 'Em parte: a DP é 19 e ainda passa de 15', comentario: '27 − 8 = 19. Vale discutir com a equipe um VC menor, se o pH permitir, e rever a PEEP, medindo a DP a cada mudança.' },
        ],
      },
    ],
    fecho: ['Uma gasometria bonita pode esconder uma ventilação que machuca.', 'P/F de 80 com FiO₂ de 80% e PEEP 8: pela orientação da AMIB/SBPT (P/F até 150, FiO₂ acima de 60%, PEEP de 5 ou mais), é hora de a equipe avaliar a posição prona.'],
    fontes: ['amib', 'peso', 'protocolo'],
  },
  {
    codigo: 'C2', id: 'ar-preso', titulo: 'A pressão arterial que caiu depois do ajuste', resumo: 'Asma grave, FR aumentada para "lavar" CO₂.',
    etapas: [
      {
        texto: 'Mulher fictícia, 1,72 m, asma grave, intubada há 1 hora, sedada, em VCV. Como a PCO₂ estava em 68, a FR foi aumentada de 14 para 26. Dez minutos depois:',
        dados: [['VC', '500 mL'], ['FR', '26'], ['PEEP', '5'], ['Pico', '49'], ['PA', '78 × 46'], ['SpO₂', '94%']],
        curva: { antes: ajuste({ vc: 500, fr: 26, fluxo: 40, pausa: 0, c: 60, r: 40 }), mostra: ['pressao', 'fluxo'], legenda: 'Observe o fluxo no fim da expiração.' },
        pergunta: 'O que a curva mostra?',
        certa: 0,
        opcoes: [
          { texto: 'O fluxo expiratório não chega a zero: há ar preso', comentario: 'Cada respiração começa com o pulmão ainda cheio. A auto-PEEP está perto de 9 cmH₂O e reduz o retorno venoso.' },
          { texto: 'Vazamento no circuito', comentario: 'No vazamento, o volume expirado fica menor que o inspirado e a pressão não se sustenta.' },
          { texto: 'O paciente está brigando com o ventilador', comentario: 'As curvas são regulares, e ela está sedada.' },
          { texto: 'Está tudo normal para asma', comentario: 'É comum na asma, mas não é aceitável com pressão arterial de 78 × 46.' },
        ],
      },
      {
        texto: 'Você avisa o médico, que já está vindo.',
        pergunta: 'Que ajuste do ventilador ataca a causa?',
        certa: 3,
        opcoes: [
          { texto: 'Aumentar a PEEP para 10', comentario: 'Não esvazia o pulmão e pode aumentar ainda mais a pressão no tórax.' },
          { texto: 'Aumentar a FiO₂ para 100%', comentario: 'A SpO₂ está em 94%. Não resolve o ar preso.' },
          { texto: 'Trocar para PCV e manter a FR', comentario: 'O tempo de expiração continuaria curto.' },
          { texto: 'Voltar a FR para 14 ou menos', comentario: 'A expiração passa de 1,6 para 3,5 s. A auto-PEEP cai de 9 para 2,5 cmH₂O. Se a pressão está muito baixa, a equipe pode interromper a ventilação por instantes para o tórax esvaziar.' },
        ],
      },
      {
        texto: 'Com FR 14, a pressão arterial subiu para 112 × 68. A gasometria mostra pH 7,24 e PCO₂ 66.',
        curva: { antes: ajuste({ vc: 500, fr: 26, fluxo: 40, pausa: 0, c: 60, r: 40 }), depois: ajuste({ vc: 500, fr: 14, fluxo: 40, pausa: 0, c: 60, r: 40 }), nomes: ['FR 26', 'FR 14'], mostra: ['fluxo', 'volume'], legenda: 'Com FR 14, o volume quase volta à base.' },
        pergunta: 'Alguém sugere subir a FR de novo por causa da PCO₂. Qual a melhor resposta?',
        certa: 1,
        opcoes: [
          { texto: 'Subir para 22: o pH está baixo', comentario: 'Repete o erro. Na asma, mais FR pode até piorar a PCO₂, porque o pulmão hiperinsuflado troca mal.' },
          { texto: 'Manter a FR baixa, tratar o broncoespasmo e aceitar a hipercapnia com a equipe', comentario: 'Na asma grave, evitar ar preso vem antes de normalizar a PCO₂. O limite de pH é decisão da equipe.' },
          { texto: 'Dobrar o VC para compensar', comentario: 'Mais ar para expirar: volta o ar preso e sobe a P platô.' },
          { texto: 'Reduzir o fluxo inspiratório', comentario: 'Alonga a inspiração e rouba tempo da expiração.' },
        ],
      },
    ],
    fecho: ['No pulmão obstruído, a FR é o botão mais perigoso.', 'Hipotensão depois de aumentar a FR: olhe o fluxo expiratório.', 'Se a pressão arterial não melhora com o esvaziamento, pense em pneumotórax.'],
    fontes: ['autopeep', 'asma', 'basico'],
  },
  {
    codigo: 'C3', id: 'alarme-de-pico', titulo: 'Dois alarmes, duas causas', resumo: 'O mesmo alarme de pressão toca duas vezes no plantão, por motivos diferentes.',
    etapas: [
      {
        texto: 'Homem fictício, 1,75 m, 6º dia de ventilação, VCV com fluxo constante de 45 L/min, sem esforço. O alarme de pressão toca. Você faz a pausa.',
        dados: [['VC', '420 mL'], ['PEEP', '8'], ['Pico', '46 (era 28)'], ['P platô', '21 (era 20)'], ['SpO₂', '94%']],
        curva: { antes: ajuste({ vc: 420, peep: 8, fluxo: 45, c: 35, r: 11 }), depois: ajuste({ vc: 420, peep: 8, fluxo: 45, c: 35, r: 33 }), nomes: ['Antes', 'Agora'], mostra: ['pressao', 'fluxo'], legenda: 'O pico disparou, o platô não.' },
        pergunta: 'Onde está o problema?',
        certa: 1,
        opcoes: [
          { texto: 'No pulmão, que ficou rígido', comentario: 'O platô subiria. A DP continua perto de 12.' },
          { texto: 'No caminho do ar', comentario: 'Resistência: (46 − 21) ÷ 0,75 L/s = 33 cmH₂O/L/s. O esperado é até 15.' },
          { texto: 'No VC, que está alto', comentario: 'Homem de 1,75 m: peso predito de 70,6 kg, ou 6 mL/kg.' },
          { texto: 'Na PEEP', comentario: 'Não mudou.' },
        ],
      },
      {
        texto: 'O circuito está livre e sem água, o paciente não morde o tubo e não há sibilos. A sonda de aspiração desce com dificuldade.',
        pergunta: 'O que é mais provável e o que fazer?',
        certa: 2,
        opcoes: [
          { texto: 'Broncoespasmo; broncodilatador', comentario: 'Não há sibilos, e a sonda encontra resistência dentro do tubo.' },
          { texto: 'Pneumotórax; drenar', comentario: 'O platô teria subido.' },
          { texto: 'Secreção estreitando o tubo; aspirar, rever a umidificação e avisar a equipe', comentario: 'Se a resistência continua alta depois de aspirar, a troca do tubo entra na conversa: ele pode obstruir de vez.' },
          { texto: 'Nada; aumentar o limite do alarme', comentario: 'Um tubo parcialmente obstruído pode fechar por completo.' },
        ],
      },
      {
        texto: 'Resolvido, o pico volta a 28. Quatro horas depois, logo após mudar o paciente de decúbito, o alarme toca outra vez.',
        dados: [['Pico', '47'], ['P platô', '39'], ['SpO₂', '84%'], ['PA', '82 × 50'], ['Ausculta', 'murmúrio ausente à esquerda']],
        curva: { antes: ajuste({ vc: 420, peep: 8, fluxo: 45, c: 35, r: 11 }), depois: ajuste({ vc: 420, peep: 8, fluxo: 45, c: 13.5, r: 11 }), nomes: ['Antes', 'Agora'], mostra: ['pressao'], legenda: 'Agora os dois subiram juntos.' },
        pergunta: 'E agora?',
        certa: 0,
        opcoes: [
          { texto: 'Emergência: chamar o médico já, pensar em pneumotórax e em tubo seletivo', comentario: 'Platô alto, hipotensão e murmúrio ausente de um lado. Peça ajuda, ofereça O₂ a 100% e confira a marca do tubo enquanto ela chega.' },
          { texto: 'Aspirar de novo, porque da outra vez resolveu', comentario: 'Da outra vez o platô estava normal. Aspirar agora atrasa o que importa.' },
          { texto: 'Pedir radiografia e esperar o resultado', comentario: 'Com o paciente instável, a suspeita de pneumotórax hipertensivo não espera imagem.' },
          { texto: 'Aumentar a PEEP para melhorar a SpO₂', comentario: 'Se for pneumotórax, piora a pressão no tórax e a hipotensão.' },
        ],
      },
    ],
    fecho: ['O mesmo alarme, duas causas. A pausa inspiratória separou uma da outra em segundos.', 'Pico menos platô fala do caminho; platô menos PEEP fala do pulmão.'],
    fontes: ['basico', 'grinnan'],
  },
  {
    codigo: 'C4', id: 'peso-da-balanca', titulo: 'O peso da balança', resumo: 'Pós-operatório com pulmão sadio e VC calculado pelo peso errado.',
    etapas: [
      {
        texto: 'Mulher fictícia, 1,60 m, 110 kg, pós-operatório imediato de cirurgia abdominal. Pulmão sem doença. O VC foi calculado como "5,5 mL/kg".',
        dados: [['VC', '600 mL'], ['FR', '14'], ['PEEP', '5'], ['P platô', '26'], ['FiO₂', '40%'], ['SpO₂', '97%']],
        pergunta: 'O VC está adequado?',
        certa: 3,
        opcoes: [
          { texto: 'Sim, 5,5 mL/kg é protetor', comentario: 'A conta usou o peso da balança.' },
          { texto: 'Sim, porque o pulmão é sadio', comentario: 'Pulmão sadio também pode ser lesado por volume alto.' },
          { texto: 'Sim, porque o platô está abaixo de 30', comentario: 'O platô está aceitável, mas a DP é 21 e o volume é muito alto.' },
          { texto: 'Não: são 11,5 mL/kg de peso predito', comentario: 'Peso predito de 52,4 kg. 600 ÷ 52,4 = 11,5.' },
        ],
      },
      {
        texto: 'Você sugere recalcular.',
        pergunta: 'Qual conjunto faz mais sentido?',
        certa: 2,
        opcoes: [
          { texto: 'VC 370 mL, FR 14', comentario: 'O VC está certo (7,1 mL/kg), mas o volume minuto cairia de 8,4 para 5,2 L/min.' },
          { texto: 'VC 210 mL, FR 40', comentario: '4 mL/kg num pulmão sem SDRA, com muito espaço morto e FR excessiva.' },
          { texto: 'VC 370 mL, FR 20 a 22, com gasometria depois', comentario: '370 × 22 = 8,1 L/min, perto dos 8,4 de antes, com 7,1 mL/kg.' },
          { texto: 'VC 480 mL, FR 18', comentario: '9,2 mL/kg: acima de 8.' },
        ],
      },
      {
        texto: 'Com VC 370, a P platô é 19 e a PEEP continua 5. A SpO₂ cai para 91% com FiO₂ de 40%. Ela está em decúbito a zero grau.',
        dados: [['DP', '14'], ['Ausculta', 'reduzida nas bases']],
        pergunta: 'O que considerar primeiro?',
        certa: 0,
        opcoes: [
          { texto: 'Atelectasia: elevar a cabeceira e discutir uma PEEP maior', comentario: 'O peso do abdome fecha as bases. A orientação cita PEEP de 5 a 8 em pulmão normal; na obesidade, o ajuste é individual. Meça a DP antes e depois.' },
          { texto: 'Voltar ao VC de 600 mL', comentario: 'Abrir pulmão com volume alto é o que se quer evitar.' },
          { texto: 'Subir a FiO₂ para 100%', comentario: 'Mascara o problema e pode aumentar a atelectasia de absorção.' },
          { texto: 'Extubar', comentario: 'Hipoxemia com bases reduzidas, sem avaliação de desmame: ainda não.' },
        ],
      },
    ],
    fecho: ['Altura na ficha vale mais que peso.', 'Pulmão sadio também merece ventilação protetora.'],
    fontes: ['amib', 'peso'],
  },
  {
    codigo: 'C5', id: 'suporte-na-medida', titulo: 'Suporte demais, suporte de menos', resumo: 'Encontrar a pressão de suporte que deixa o paciente trabalhar sem fadigar.',
    etapas: [
      {
        texto: 'Mulher fictícia, 1,65 m, 5º dia de ventilação, pneumonia melhorando. Em PSV, tranquila.',
        dados: [['PS', '16'], ['PEEP', '6'], ['FR', '10'], ['VC', '620 mL'], ['P0.1', '0,6'], ['SpO₂', '96%'], ['FiO₂', '35%']],
        pergunta: 'Como você lê esses números?',
        certa: 1,
        opcoes: [
          { texto: 'Ótimo: calma e com VC grande', comentario: 'A calma vem de o ventilador fazer quase tudo.' },
          { texto: 'Suporte excessivo', comentario: 'Peso predito de 57 kg: 10,9 mL/kg. FR baixa e P0.1 de 0,6 (até 1,0 sugere esforço baixo). O diafragma quase não trabalha.' },
          { texto: 'Suporte insuficiente', comentario: 'A FR e a P0.1 estariam altas.' },
          { texto: 'Auto-PEEP', comentario: 'Com FR 10, há bastante tempo para expirar.' },
        ],
      },
      {
        texto: 'A PS é reduzida para 10. Após 20 minutos:',
        dados: [['FR', '17'], ['VC', '430 mL'], ['P0.1', '2,1'], ['SpO₂', '95%'], ['Esforço', 'sem musculatura acessória']],
        pergunta: 'E agora?',
        certa: 2,
        opcoes: [
          { texto: 'Voltar a PS para 16, a FR subiu', comentario: 'FR 17 é normal. Subir porque ela voltou a trabalhar desfaz o ganho.' },
          { texto: 'Reduzir o VC com sedação', comentario: 'Não há motivo: 430 mL são 7,5 mL/kg.' },
          { texto: 'Bom ajuste: manter e avaliar se já dá para o teste de respiração espontânea', comentario: 'VC de 7,5 mL/kg, FR 17 e P0.1 entre 1,1 e 3,5. A decisão do teste segue os critérios da unidade.' },
          { texto: 'Trocar para VCV', comentario: 'Tiraria o esforço que acabou de voltar.' },
        ],
      },
      {
        texto: 'No teste, com PS 5 e PEEP 5, após 25 minutos:',
        dados: [['FR', '34'], ['VC', '240 mL'], ['P0.1', '5,2'], ['SpO₂', '91%'], ['Sinais', 'suor, uso de esternocleidomastóideo']],
        pergunta: 'O que fazer?',
        certa: 3,
        opcoes: [
          { texto: 'Insistir até completar 60 minutos', comentario: 'Já há sinais de falha. Insistir leva à fadiga.' },
          { texto: 'Extubar: ela está acordada', comentario: 'FR/VC = 34 ÷ 0,24 = 142, acima de 105, com esforço alto.' },
          { texto: 'Sedar para ela aguentar o teste', comentario: 'Esconde a falha.' },
          { texto: 'Interromper, voltar ao suporte confortável e procurar a causa', comentario: 'O teste falhou hoje. Secreção, sobrecarga de líquido, fraqueza, dor e ansiedade são causas para rever antes de tentar de novo.' },
        ],
      },
    ],
    fecho: ['O suporte certo deixa o paciente trabalhar, sem fadigar.', 'O FR/VC ajuda, mas sozinho decide pouco: numa metanálise, a sensibilidade foi de 83% e a especificidade, só de 58%.'],
    fontes: ['amib', 'p01', 'rsbi', 'peso'],
  },
];
