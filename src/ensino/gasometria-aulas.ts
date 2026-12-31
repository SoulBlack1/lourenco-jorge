import type { Aula } from './tipos';

export const aulasGasometria: Aula[] = [
  {
    codigo: 'GA1', id: 'cinco-passos', titulo: 'Gasometria em 5 passos',
    resumo: 'Sempre na mesma ordem, para não pular nada nem de madrugada.',
    partes: [
      { titulo: 'Passo 0: a amostra é confiável?', texto: ['Arterial ou venosa? Qual a FiO₂? O valor combina com o paciente e com o oxímetro?'] },
      { titulo: 'Passo 1: o pH', texto: ['Abaixo de 7,35, acidemia. Acima de 7,45, alcalemia. Entre os dois, siga em frente mesmo assim: pode haver distúrbio escondido.'] },
      { titulo: 'Passo 2: quem explica o pH?', texto: ['Olhe para que lado cada um puxa.'], destaque: 'PCO₂ alta acidifica · PCO₂ baixa alcaliniza\nHCO₃ baixo acidifica · HCO₃ alto alcaliniza', lista: ['Só um puxa para o lado do pH: ele é o principal.', 'Os dois puxam para o lado do pH: distúrbio misto.'], mapa: { pontos: [{ nome: 'A', pco2: 60, hco3: 26 }, { nome: 'B', pco2: 26, hco3: 12 }, { nome: 'C', pco2: 48, hco3: 40 }, { nome: 'D', pco2: 28, hco3: 22 }], legenda: 'A: acidose respiratória. B: acidose metabólica. C: alcalose metabólica. D: alcalose respiratória.' } },
      { titulo: 'Passo 3: a compensação está do tamanho certo?', texto: ['Faça a conta do distúrbio principal. Fora do esperado, há outro distúrbio junto.', 'Nos distúrbios respiratórios, a mesma conta diz se é agudo ou crônico.'] },
      { titulo: 'Passo 4: HCO₃ baixo? Calcule o ânion gap', texto: ['Ele divide a acidose metabólica em "entrou ácido" e "perdeu bicarbonato". Corrija pela albumina.'] },
      { titulo: 'Passo 5: e o oxigênio?', texto: ['Só agora olhe a PO₂. Calcule o P/F. Se o paciente está em ar ambiente, o gradiente A-a diz se o problema é do pulmão ou da ventilação.'] },
      { titulo: 'Um exemplo inteiro', texto: ['pH 7,18, PCO₂ 38, HCO₃ 14, Na 140, Cl 102, PO₂ 70 com FiO₂ 50%.'], lista: ['Passo 1: acidemia.', 'Passo 2: HCO₃ baixo explica; PCO₂ "normal". Acidose metabólica.', 'Passo 3: PCO₂ esperada = 1,5 × 14 + 8 = 29. A medida é 38: o paciente não compensa. Acidose respiratória junto.', 'Passo 4: 140 − (102 + 14) = 24. Ânion gap alto: procure lactato, cetonas, função renal.', 'Passo 5: P/F 140. Troca ruim.', 'Leitura: acidose metabólica com ânion gap alto num paciente que está entrando em fadiga.'] },
    ],
    paraLevar: ['Amostra, pH, culpado, compensação, ânion gap, oxigênio.', 'PCO₂ normal numa acidose metabólica não é boa notícia.', 'O pH normal não encerra a leitura.'],
    fontes: ['msd', 'compensacao', 'gradiente'],
  },
  {
    codigo: 'GA2', id: 'quatro-disturbios', titulo: 'Os quatro distúrbios básicos',
    resumo: 'O que causa cada um, como aparece e o que cabe ao fisioterapeuta observar.',
    partes: [
      { titulo: 'Acidose respiratória', texto: ['O paciente não elimina CO₂. pH 7,25, PCO₂ 60, HCO₃ 26.'], lista: ['Causas: sedação, fadiga, broncoespasmo, fraqueza, volume minuto baixo, tubo obstruído.', 'Sinais: sonolência, tremor de mãos, pele quente, sudorese.', 'O que olhar: FR, VC, ausculta, tubo, auto-PEEP, nível de sedação.', 'O tratamento é ventilar melhor. Só oxigênio não resolve.'] },
      { titulo: 'Alcalose respiratória', texto: ['Ventila demais. pH 7,51, PCO₂ 28, HCO₃ 22.'], lista: ['Causas: dor, ansiedade, febre, sepse no início, hipoxemia, embolia pulmonar, ventilador com ajuste alto.', 'Sinais: formigamento em volta da boca e nas mãos, tontura.', 'Antes de chamar de ansiedade, exclua hipoxemia, dor e sepse.'] },
      { titulo: 'Acidose metabólica', texto: ['Sobra ácido ou falta bicarbonato. pH 7,28, PCO₂ 26, HCO₃ 12.'], lista: ['Causas: lactato, cetoacidose, insuficiência renal, diarreia, muito soro fisiológico.', 'Sinal típico: respiração funda e rápida, sem esforço aparente (Kussmaul). É compensação, e não doença do pulmão.', 'Cuidado: não reduza a FR de quem está compensando, nem sede sem garantir a ventilação.'] },
      { titulo: 'Alcalose metabólica', texto: ['Perdeu ácido ou reteve bicarbonato. pH 7,53, PCO₂ 48, HCO₃ 40.'], lista: ['Causas: vômito, sonda gástrica aberta, diurético, potássio baixo.', 'O paciente respira menos para compensar.', 'Atenção no desmame: alcalose metabólica deprime o estímulo para respirar e pode atrasar a extubação.'] },
    ],
    paraLevar: ['Respiratório: pH e PCO₂ em sentidos opostos.', 'Metabólico: pH, PCO₂ e HCO₃ no mesmo sentido.', 'Taquipneia pode ser compensação: trate a causa, não a FR.'],
    fontes: ['msd', 'fisiologia'],
  },
  {
    codigo: 'GA3', id: 'disturbios-mistos', titulo: 'Quando há mais de um problema',
    resumo: 'Distúrbios mistos são comuns na UTI, e o pH sozinho os esconde.',
    partes: [
      { titulo: 'Três jeitos de descobrir', texto: ['Suspeite de distúrbio misto quando:'], lista: ['PCO₂ e HCO₃ puxam o pH para o mesmo lado.', 'A compensação não bate com a conta.', 'O pH está normal, mas PCO₂ e HCO₃ não.'] },
      { titulo: 'Os que somam', texto: ['Parada cardíaca: não ventila e produz lactato. pH 6,98, PCO₂ 60, HCO₃ 14. Os dois acidificam.', 'O outro extremo: paciente com sonda gástrica aberta e dor, hiperventilando. pH 7,61, PCO₂ 30, HCO₃ 30. Os dois alcalinizam.', 'São os mais perigosos, porque um não protege contra o outro.'], mapa: { pontos: [{ nome: 'parada', pco2: 60, hco3: 14 }, { nome: 'sonda e dor', pco2: 30, hco3: 30 }], legenda: 'Quanto mais longe da faixa verde, pior o pH.' } },
      { titulo: 'Os que se escondem', texto: ['DPOC com PCO₂ habitual de 60 que começa a usar muito diurético: a alcalose metabólica sobe mais o HCO₃ e o pH fica normal.', 'Sepse no início: pH 7,35, PCO₂ 24, HCO₃ 13. O pH está no limite do normal, mas há acidose metabólica (HCO₃ 13) com hiperventilação além da compensação (esperado de 25 a 30).'] },
      { titulo: 'O falso normal', texto: ['pH 7,39, PCO₂ 40, HCO₃ 24, com Na 140 e Cl 92. Parece perfeita. Ânion gap: 140 − (92 + 24) = 24.', 'Um ânion gap de 24 só existe com ácido a mais. O HCO₃ não caiu porque havia uma alcalose metabólica antes, como em quem vomita e depois faz cetoacidose.'] },
      { titulo: 'O que não existe', texto: ['Acidose e alcalose respiratórias não acontecem juntas: o paciente ventila demais ou de menos, não os dois. Já duas acidoses metabólicas podem coexistir, como lactato e diarreia.'] },
    ],
    paraLevar: ['pH normal com PCO₂ e HCO₃ alterados: distúrbio misto até prova em contrário.', 'Calcule o ânion gap mesmo com gasometria "normal" num paciente grave.', 'Compensação não passa do ponto: se passou, é outro distúrbio.'],
    fontes: ['msd', 'compensacao'],
  },
  {
    codigo: 'GA4', id: 'quem-retem-co2', titulo: 'Quem retém CO₂',
    resumo: 'DPOC e hipoventilação crônica: por que o alvo é diferente.',
    partes: [
      { titulo: 'O normal dele não é o seu', texto: ['Com anos de retenção, o rim guarda bicarbonato. pH 7,33, PCO₂ 60, HCO₃ 31 pode ser quase o dia a dia dele.', 'A gasometria antiga vale ouro. Sem ela, o HCO₃ dá a pista: acima de 30 sugere retenção antiga.'] },
      { titulo: 'Agudizou: como saber?', texto: ['pH 7,24, PCO₂ 80, HCO₃ 34. O HCO₃ alto mostra a retenção antiga. O pH baixo mostra que ela piorou agora.'], destaque: 'Pergunte pelo pH, e não pela PCO₂:\npH normal ou quase → estável\npH abaixo de 7,35 → agudizado', mapa: { pontos: [{ nome: 'habitual', pco2: 60, hco3: 31 }, { nome: 'agudizado', pco2: 80, hco3: 34 }], legenda: 'O CO₂ subiu depressa e o rim não teve tempo de acompanhar.' } },
      { titulo: 'Oxigênio com alvo', texto: ['A orientação britânica recomenda SaO₂ de 88 a 92% para quem tem risco de hipercapnia, e ajuste para 94 a 98% se a PCO₂ vier normal, com nova gasometria em 30 a 60 minutos.', 'Oxigênio demais piora a retenção por três caminhos: abre vasos em áreas mal ventiladas (o principal), faz a hemoglobina soltar CO₂ e reduz um pouco o estímulo para respirar.', 'Hipoxemia grave mata mais rápido que hipercapnia: não negue oxigênio, dose.'] },
      { titulo: 'Quando pensar em VNI', texto: ['pH abaixo de 7,35 com PCO₂ alta, apesar do tratamento inicial, é a situação clássica para a equipe discutir VNI na DPOC agudizada. O alvo de SaO₂ durante a VNI continua 88 a 92%.', 'Repita a gasometria depois de iniciar. pH subindo e FR caindo são bons sinais.'] },
      { titulo: 'O erro no ventilador', texto: ['Intubado, com PCO₂ habitual de 60, alguém ajusta para PCO₂ 40. O HCO₃ continua 33: pH 7,53, PCO₂ 40, HCO₃ 33. Alcalose.', 'Em poucos dias o rim joga fora o bicarbonato. Na hora do desmame, ele volta a reter CO₂, agora sem proteção, e o pH cai. Mire no pH e na PCO₂ habitual dele.'] },
    ],
    paraLevar: ['Trate o pH, não a PCO₂.', 'SaO₂ de 88 a 92% para quem tem risco de reter.', 'No ventilador, respeite a PCO₂ habitual.'],
    fontes: ['btsO2', 'btsVni', 'msd', 'fisiologia'],
  },
  {
    codigo: 'GA5', id: 'gasometria-e-ventilador', titulo: 'Da gasometria ao ventilador',
    resumo: 'O que a gasometria pede, o que ela não pede e quando repetir.',
    partes: [
      { titulo: 'Quatro situações', texto: ['Antes de girar um botão, encaixe o paciente em uma delas:'], lista: ['PCO₂ alta e pH baixo: aumentar a ventilação, se o pulmão permitir.', 'PCO₂ alta e pH normal: provavelmente crônico. Não corrigir.', 'PCO₂ baixa e pH alto: ventilação demais, dor ou ansiedade.', 'PCO₂ baixa e pH baixo: compensação. Não reduzir a ventilação.'] },
      { titulo: 'O perigo da intubação na acidose metabólica', texto: ['Paciente em cetoacidose, FR 36, PCO₂ 18. pH 7,20, HCO₃ 7. Ele se mantém vivo pela hiperventilação.', 'Se for intubado e deixado em FR 14, a PCO₂ sobe para 40, e o pH cai para perto de 6,86. O ajuste inicial precisa manter o volume minuto alto que ele vinha fazendo, vigiando a auto-PEEP.'], destaque: 'HCO₃ 7 com PCO₂ 18 → pH 7,20\nHCO₃ 7 com PCO₂ 40 → pH 6,86' },
      { titulo: 'Quando aceitar PCO₂ alta', texto: ['Na SDRA e na asma grave, forçar a ventilação para normalizar a PCO₂ pode lesar o pulmão ou prender ar. A equipe pode aceitar uma acidose respiratória moderada. Hipertensão intracraniana é o exemplo clássico em que isso não se faz.'] },
      { titulo: 'Quando repetir', texto: ['Repita quando a resposta puder mudar a conduta:'], lista: ['20 a 30 minutos depois de um ajuste importante do ventilador.', 'Depois de iniciar VNI.', 'Piora clínica sem explicação.', 'Resultado que não combina com o paciente.'] },
      { titulo: 'Quando não precisa', texto: ['Para acompanhar oxigenação num paciente estável, o oxímetro basta. Cada coleta tira sangue, dói e pode lesar a artéria. Gasometria "de rotina", sem pergunta, raramente ajuda.'] },
    ],
    paraLevar: ['O pH decide se você mexe.', 'PCO₂ baixa com pH baixo é defesa: não tire.', 'Só colha se o resultado puder mudar algo.'],
    fontes: ['msd', 'amib', 'btsVni', 'fisiologia'],
  },
];
