import type { Caso } from './tipos';

export const casosGasometria: Caso[] = [
  {
    codigo: 'GC1', id: 'dpoc-agudizada', titulo: 'Saturando 98%, e piorando', resumo: 'DPOC agudizada que recebeu oxigênio demais.',
    etapas: [
      {
        texto: 'Homem fictício, 68 anos, DPOC, com piora da falta de ar há 2 dias. Recebeu máscara com 10 L/min. Está mais sonolento.',
        dados: [['SpO₂', '98%'], ['FR', '14'], ['pH', '7,24'], ['PCO₂', '80'], ['HCO₃', '34'], ['PO₂', '132']],
        mapa: { pontos: [{ nome: 'agora', pco2: 80, hco3: 34 }], legenda: 'PCO₂ e HCO₃ altos, pH abaixo da faixa.' },
        pergunta: 'Como ler esta gasometria?', certa: 2,
        opcoes: [
          { texto: 'Oxigenação ótima; a sonolência é cansaço', comentario: 'A sonolência é do CO₂. A SpO₂ de 98% esconde a hipoventilação.' },
          { texto: 'Acidose respiratória aguda, sem doença prévia', comentario: 'Se fosse só aguda, o HCO₃ estaria entre 28 e 32.' },
          { texto: 'Retenção crônica de CO₂ que agudizou', comentario: 'HCO₃ 34 mostra adaptação antiga; pH 7,24 mostra piora recente.' },
          { texto: 'Alcalose metabólica', comentario: 'O pH está baixo.' },
        ],
      },
      {
        texto: 'Você avisa a equipe.', pergunta: 'O que fazer com o oxigênio enquanto isso?', certa: 1,
        opcoes: [
          { texto: 'Retirar todo o oxigênio', comentario: 'Pode causar hipoxemia grave rapidamente. A redução é controlada.' },
          { texto: 'Reduzir de forma controlada para SpO₂ de 88 a 92%', comentario: 'É o alvo da orientação britânica para risco de hipercapnia. Máscara de Venturi ou cateter com baixo fluxo permitem dosar.' },
          { texto: 'Manter: hipóxia é pior', comentario: 'Não há hipóxia. A PO₂ é 132, e o excesso piora a retenção.' },
          { texto: 'Aumentar para despertar o paciente', comentario: 'Aprofunda a retenção.' },
        ],
      },
      {
        texto: 'Com SpO₂ de 90%, 40 minutos depois, o paciente segue sonolento, mas responde ao chamado e protege a via aérea.',
        dados: [['pH', '7,24'], ['PCO₂', '78'], ['HCO₃', '33'], ['FR', '26']],
        pergunta: 'Qual o próximo passo a discutir com a equipe?', certa: 0,
        opcoes: [
          { texto: 'VNI, com nova gasometria depois de iniciar', comentario: 'Acidose respiratória que persiste na DPOC agudizada é a indicação clássica. Acompanhe pH, FR e consciência; se piorar, reavaliar intubação.' },
          { texto: 'Esperar mais 6 horas', comentario: 'pH de 7,24 sem melhora pede decisão agora.' },
          { texto: 'Bicarbonato para corrigir o pH', comentario: 'O problema é ventilação. O bicarbonato vira mais CO₂.' },
          { texto: 'Sedar para reduzir a FR', comentario: 'Tira o esforço que ainda o mantém ventilando.' },
        ],
      },
    ],
    fecho: ['Saturação boa não garante ventilação boa.', 'O HCO₃ conta o passado; o pH conta o presente.'],
    fontes: ['btsO2', 'btsVni', 'msd'],
  },
  {
    codigo: 'GC2', id: 'respiracao-funda', titulo: 'Taquipneia sem doença no pulmão', resumo: 'Chamaram a fisioterapia por "desconforto respiratório".',
    etapas: [
      {
        texto: 'Mulher fictícia, 24 anos, vômitos, dor abdominal e sede há 2 dias. Respira fundo e rápido. Ausculta limpa.',
        dados: [['FR', '34'], ['SpO₂', '99% em ar ambiente'], ['pH', '7,22'], ['PCO₂', '22'], ['HCO₃', '9'], ['Na', '134'], ['Cl', '98']],
        mapa: { pontos: [{ nome: 'agora', pco2: 22, hco3: 9 }], legenda: 'PCO₂ e HCO₃ muito baixos.' },
        pergunta: 'Por que ela respira assim?', certa: 1,
        opcoes: [
          { texto: 'Ansiedade', comentario: 'Na ansiedade o pH estaria alto.' },
          { texto: 'Está compensando uma acidose metabólica', comentario: 'PCO₂ esperada: 1,5 × 9 + 8 = 21,5. A medida é 22: compensação perfeita.' },
          { texto: 'Broncoespasmo', comentario: 'Ausculta limpa e PCO₂ baixa.' },
          { texto: 'Hipoxemia', comentario: 'SpO₂ de 99%.' },
        ],
      },
      {
        texto: 'Você calcula o ânion gap.', pergunta: 'Qual o valor e o que sugere?', certa: 3,
        opcoes: [
          { texto: '27, normal', comentario: 'O valor está certo, mas é alto.' },
          { texto: '11, perda de bicarbonato pela diarreia', comentario: 'Refaça: 134 − (98 + 9).' },
          { texto: '36, erro de laboratório', comentario: 'Faltou incluir o HCO₃ na conta.' },
          { texto: '27, alto: ácido a mais, como na cetoacidose', comentario: '134 − 107 = 27. Com sede e vômito, a glicemia e as cetonas são prioridade da equipe.' },
        ],
      },
      {
        texto: 'Glicemia de 480. Alguém pede VNI "para descansar a musculatura" e sugere reduzir a FR dela.',
        pergunta: 'O que você responde?', certa: 0,
        opcoes: [
          { texto: 'A respiração é a defesa dela: o tratamento é da causa, e a ventilação não deve ser reduzida', comentario: 'Se a PCO₂ subisse de 22 para 40 com HCO₃ 9, o pH cairia para perto de 6,97. Vigie sinais de fadiga: PCO₂ subindo é alarme.' },
          { texto: 'Concordo: ela precisa descansar', comentario: 'Reduzir a ventilação derruba o pH.' },
          { texto: 'Melhor sedar', comentario: 'Mesmo risco, e ainda maior.' },
          { texto: 'Melhor respirar em saco para reter CO₂', comentario: 'Seria perigoso: ela perderia a compensação.' },
        ],
      },
    ],
    fecho: ['Nem toda taquipneia é problema do pulmão.', 'Na acidose metabólica, PCO₂ "melhorando" para o normal é sinal de fadiga.'],
    fontes: ['msd', 'compensacao', 'fisiologia'],
  },
  {
    codigo: 'GC3', id: 'ph-quase-normal', titulo: 'O pH quase normal', resumo: 'Uma gasometria que passa despercebida.',
    etapas: [
      {
        texto: 'Homem fictício, 59 anos, 2º dia de internação por infecção urinária. Está um pouco confuso.',
        dados: [['FR', '28'], ['PA', '102 × 58'], ['pH', '7,35'], ['PCO₂', '24'], ['HCO₃', '13']],
        mapa: { pontos: [{ nome: 'agora', pco2: 24, hco3: 13 }], legenda: 'O ponto está na borda da faixa, mas longe do normal.' },
        pergunta: 'O que a gasometria mostra?', certa: 3,
        opcoes: [
          { texto: 'Está normal', comentario: 'Só o pH está no limite. PCO₂ e HCO₃ estão bem alterados.' },
          { texto: 'Alcalose respiratória por ansiedade', comentario: 'HCO₃ de 13 é baixo demais para isso em quadro agudo.' },
          { texto: 'Acidose respiratória', comentario: 'A PCO₂ está baixa.' },
          { texto: 'Acidose metabólica com alcalose respiratória', comentario: 'Esperado para HCO₃ 13: PCO₂ de 25 a 30. Ele ventila um pouco além. A combinação é típica de sepse.' },
        ],
      },
      {
        texto: 'Você avisa a equipe.', pergunta: 'Qual exame da própria gasometria ajuda mais agora?', certa: 2,
        opcoes: [
          { texto: 'PO₂', comentario: 'Útil, mas não responde à pergunta principal.' },
          { texto: 'BE', comentario: 'Repete o que o HCO₃ já mostrou.' },
          { texto: 'Lactato', comentario: 'Mostra se há má perfusão. Na sepse, deve ser medido logo e repetido se passar de 2.' },
          { texto: 'Temperatura da amostra', comentario: 'Não muda a decisão.' },
        ],
      },
      {
        texto: 'Lactato 4,4. A equipe inicia o tratamento. Estava prevista sessão de fisioterapia com ortostatismo.',
        pergunta: 'O que fazer com a sessão?', certa: 1,
        opcoes: [
          { texto: 'Manter como planejado', comentario: 'Com hipotensão e lactato alto, o esforço aumenta o consumo de oxigênio que já falta.' },
          { texto: 'Adiar a parte ativa, posicionar, vigiar a respiração e reavaliar com a equipe', comentario: 'Na instabilidade, a prioridade é ressuscitar. Reveja quando o lactato e a pressão melhorarem.' },
          { texto: 'Trocar por exercício ativo no leito', comentario: 'Ainda aumenta o consumo de oxigênio.' },
          { texto: 'Dar alta da fisioterapia', comentario: 'Ele vai precisar, só não agora.' },
        ],
      },
    ],
    fecho: ['pH perto do normal com PCO₂ e HCO₃ muito alterados é distúrbio misto.', 'FR de 28 com ausculta limpa merece uma gasometria com lactato.'],
    fontes: ['msd', 'ssc', 'lactato'],
  },
  {
    codigo: 'GC4', id: 'desmame-que-nao-anda', titulo: 'O desmame que não anda', resumo: 'Paciente acordado que respira pouco, sem sedação.',
    etapas: [
      {
        texto: 'Mulher fictícia, 61 anos, 8º dia de ventilação, sem sedação há 2 dias. Usa furosemida em dose alta e tem sonda gástrica aberta. Em PSV com PS 8, faz apneias.',
        dados: [['FR', '8'], ['pH', '7,53'], ['PCO₂', '48'], ['HCO₃', '40'], ['K', '2,9'], ['Cl', '88']],
        mapa: { pontos: [{ nome: 'agora', pco2: 48, hco3: 40 }], legenda: 'HCO₃ muito alto, com pH acima da faixa.' },
        pergunta: 'Qual o distúrbio?', certa: 0,
        opcoes: [
          { texto: 'Alcalose metabólica com compensação esperada', comentario: 'PCO₂ esperada: 0,7 × 40 + 20 = 48.' },
          { texto: 'Acidose respiratória', comentario: 'O pH está alto. A PCO₂ subiu como resposta.' },
          { texto: 'Alcalose respiratória', comentario: 'A PCO₂ estaria baixa.' },
          { texto: 'Distúrbio misto', comentario: 'A compensação bate com a conta.' },
        ],
      },
      {
        texto: 'Alguém sugere aumentar a FR do ventilador para "lavar" o CO₂.', pergunta: 'O que aconteceria?', certa: 2,
        opcoes: [
          { texto: 'O pH normalizaria', comentario: 'Ele subiria ainda mais.' },
          { texto: 'Nada', comentario: 'A PCO₂ cairia, com efeito direto no pH.' },
          { texto: 'O pH subiria mais, com risco de arritmia', comentario: 'Com PCO₂ 36 e HCO₃ 40, o pH iria para perto de 7,66, e o potássio já está em 2,9.' },
          { texto: 'Ela acordaria', comentario: 'Já está acordada; o que falta é estímulo para respirar.' },
        ],
      },
      {
        texto: 'Você leva o caso para a visita.', pergunta: 'O que mais ajuda o desmame aqui?', certa: 3,
        opcoes: [
          { texto: 'Aumentar a PS para 18', comentario: 'Ventilaria mais e reduziria ainda mais o estímulo.' },
          { texto: 'Extubar já, porque a PCO₂ é "dela"', comentario: 'Não há história de retenção, e ela faz apneia.' },
          { texto: 'Voltar para ventilação controlada por uma semana', comentario: 'Enfraquece o diafragma e não trata a causa.' },
          { texto: 'A equipe tratar a causa: potássio, cloro, diurético e perda gástrica', comentario: 'Corrigida a alcalose, o estímulo respiratório volta. É um motivo de falha de desmame que se resolve sem mexer no ventilador.' },
        ],
      },
    ],
    fecho: ['Alcalose metabólica faz o paciente respirar menos.', 'Diurético, sonda aberta e potássio baixo: pense nela em todo desmame parado.'],
    fontes: ['msd', 'compensacao', 'fisiologia'],
  },
  {
    codigo: 'GC5', id: 'numero-que-nao-combina', titulo: 'O número que não combina', resumo: 'Antes de tratar, conferir se o resultado é verdadeiro.',
    etapas: [
      {
        texto: 'Homem fictício, 45 anos, pós-operatório, conversando, corado, em ar ambiente. SpO₂ de 97% com boa curva no monitor.',
        dados: [['pH', '7,36'], ['PCO₂', '47'], ['HCO₃', '26'], ['PO₂', '37'], ['SatO₂', '66%']],
        pergunta: 'O que fazer primeiro?', certa: 1,
        opcoes: [
          { texto: 'Máscara com reservatório e avisar da hipoxemia grave', comentario: 'O paciente e o oxímetro dizem outra coisa. Olhe para ele antes.' },
          { texto: 'Desconfiar de amostra venosa e confirmar', comentario: 'PO₂ perto de 40 com SpO₂ boa é o padrão da veia.' },
          { texto: 'Intubar', comentario: 'Ele está conversando e corado.' },
          { texto: 'Ignorar e arquivar', comentario: 'Um resultado assim no prontuário pode levar outra pessoa a agir. Registre que a amostra era venosa.' },
        ],
      },
      {
        texto: 'Em outro leito, paciente com pneumonia em ar ambiente, SpO₂ 89%. A seringa chegou com espuma.',
        dados: [['pH', '7,50'], ['PCO₂', '28'], ['HCO₃', '22'], ['PO₂', '104']],
        pergunta: 'Você confia nesta PO₂?', certa: 3,
        opcoes: [
          { texto: 'Sim: o oxímetro é que erra', comentario: 'O oxímetro pode errar, mas a espuma explica melhor.' },
          { texto: 'Sim: a pneumonia melhorou', comentario: 'SpO₂ de 89% diz que não.' },
          { texto: 'Sim, porque o pH está coerente', comentario: 'O ar também altera a PCO₂ e, com ela, o pH.' },
          { texto: 'Não: o ar aumentou a PO₂ e pode ter baixado a PCO₂', comentario: 'Com SpO₂ de 89%, a PO₂ real deve estar abaixo de 60. Colha de novo.' },
        ],
      },
      {
        texto: 'Terceiro caso: paciente ventilado, aspirado há 3 minutos, FiO₂ a 100% para o procedimento. O colega quer colher a gasometria agora.',
        pergunta: 'Qual a melhor orientação?', certa: 0,
        opcoes: [
          { texto: 'Esperar estabilizar com a FiO₂ habitual e então colher, anotando os ajustes', comentario: '20 a 30 minutos no ajuste habitual deixam a gasometria representar o paciente, e não o procedimento.' },
          { texto: 'Colher agora, para ganhar tempo', comentario: 'O P/F sairia errado e a PCO₂ também.' },
          { texto: 'Colher agora e anotar a FiO₂ habitual', comentario: 'Pior: o P/F calculado seria falso.' },
          { texto: 'Não colher mais hoje', comentario: 'Só é preciso escolher o momento.' },
        ],
      },
    ],
    fecho: ['Resultado estranho: olhe o paciente, o oxímetro e a amostra.', 'Repetir custa menos que tratar um número falso.'],
    fontes: ['coleta', 'bolha', 'venosa2', 'fisiologia'],
  },
];
