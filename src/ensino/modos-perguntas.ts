import type { Pergunta } from './tipos';

type Op = [texto: string, porque: string];
const q = (codigo: string, ficha: string, enunciado: string, certa: number, opcoes: [Op, Op, Op, Op], fontes: string[]): Pergunta => ({
  codigo, ficha, enunciado, certa, fontes, opcoes: opcoes.map(([texto, porque]) => ({ texto, porque })),
});

export const perguntasModos: Pergunta[] = [
  q('MP01', 'vcv', 'No VCV, uma rolha de secreção obstrui parte do tubo. O que muda primeiro na tela?', 1, [
    ['O VC cai', 'O volume é o que está garantido, enquanto o alarme de pressão não limitar o ciclo.'],
    ['A P pico sobe', 'O fluxo é fixo. Com mais resistência, a pressão aumenta.'],
    ['A FR ajustada cai', 'Ela não depende do pulmão.'],
    ['A PEEP cai', 'A PEEP é mantida pela válvula.'],
  ], ['fisiologia', 'amib2013']),
  q('MP02', 'pcv', 'No PCV, a mesma rolha aparece. Que alarme costuma avisar?', 3, [
    ['Pressão alta', 'A pressão é fixa: ele fica mudo.'],
    ['FiO₂ baixa', 'Não tem relação.'],
    ['PEEP alta', 'A PEEP ajustada não muda.'],
    ['VC ou volume minuto baixo', 'A pressão continua igual e entra menos ar.'],
  ], ['fisiologia', 'amib2013']),
  q('MP03', 'pcv', 'PCV com PC 10. A complacência cai pela metade. O que acontece com o VC?', 0, [
    ['Cai para perto da metade', 'O volume possível é PC × complacência. No modelo, vai de 430 para 245 mL.'],
    ['Não muda', 'Só no VCV o volume é fixo.'],
    ['Dobra', 'Seria o contrário: pulmão mais fácil de encher.'],
    ['Só muda se a FR mudar', 'A FR altera o tempo, mas o que caiu foi o volume por pressão.'],
  ], ['fisiologia']),
  q('MP04', 'assistido-controlado', 'A/C com FR ajustada de 14 e FR total de 28. Você reduz a FR ajustada para 10. A FR total:', 2, [
    ['Cai para 10', 'O paciente continua disparando.'],
    ['Cai para 24', 'Os ciclos não se somam.'],
    ['Continua perto de 28', 'Quem manda é o paciente. É preciso tratar a causa da taquipneia.'],
    ['Zera', 'Há disparo do paciente e FR mínima.'],
  ], ['fisiologia', 'taxonomia']),
  q('MP05', 'assistido-controlado', 'Como saber, na curva, que o paciente disparou o ciclo?', 1, [
    ['O fluxo é quadrado', 'Isso mostra o alvo, e não o disparo.'],
    ['Há uma pequena queda da pressão logo antes', 'É o esforço, que o ventilador reconhece como disparo.'],
    ['O platô é mais longo', 'Depende da pausa ajustada.'],
    ['A PEEP fica mais alta', 'Não tem relação com o disparo.'],
  ], ['taxonomia', 'fisiologia']),
  q('MP06', 'psv', 'O que encerra a inspiração na PSV?', 2, [
    ['O volume ajustado', 'Na PSV não se ajusta volume.'],
    ['O tempo ajustado', 'Só como limite de segurança.'],
    ['A queda do fluxo até uma fração do pico', 'O padrão é 25%, e em muitos aparelhos pode ser ajustado.'],
    ['O alarme de pressão', 'É proteção, e não ciclagem normal.'],
  ], ['amib2013', 'taxonomia']),
  q('MP07', 'psv', 'Paciente em PSV: PS 20, VC de 11 mL/kg, FR de 12 no monitor e 24 no tórax. Primeira conduta a discutir:', 0, [
    ['Reduzir a PS', 'Muito volume, pouco tempo para expirar e metade dos esforços perdidos.'],
    ['Aumentar a PS', 'Mais volume e mais ar preso.'],
    ['Aumentar a sensibilidade para 10 L/min', 'Número maior é menos sensível: pioraria.'],
    ['Extubar', 'Primeiro corrija o ajuste e avalie a prontidão.'],
  ], ['thille2008', 'assincronia']),
  q('MP08', 'psv', 'Qual paciente NÃO deve estar em PSV agora?', 3, [
    ['Acordado, disparando tudo, FiO₂ 35%', 'Bom candidato.'],
    ['RASS −1, FR 18, VC 7 mL/kg', 'Bom candidato.'],
    ['Traqueostomizado em desmame', 'É um uso comum.'],
    ['Em bloqueio neuromuscular', 'Não dispara: sem ciclo, sem ventilação.'],
  ], ['fisiologia', 'amib2013']),
  q('MP09', 'cpap', 'Edema agudo de pulmão cardiogênico, acordado, PCO₂ 38. Qual apoio não invasivo é aceito?', 1, [
    ['Nenhum: intubar todos', 'Acordado e com a PCO₂ normal, tenta-se antes o apoio não invasivo, junto com o tratamento da causa.'],
    ['CPAP ou dois níveis', 'As orientações brasileiras aceitam os dois.'],
    ['Só dois níveis', 'O CPAP também funciona, sobretudo sem hipercapnia.'],
    ['Só cateter nasal comum', 'Não oferece a pressão que ajuda o coração e recruta alvéolos.'],
  ], ['amib', 'amib2013']),
  q('MP10', 'cpap', 'DPOC em CPAP de 8, com PCO₂ subindo e sonolência. Por que o CPAP não basta?', 2, [
    ['Porque a FiO₂ está baixa', 'O problema é a ventilação.'],
    ['Porque a pressão é alta demais', 'O que falta é outra coisa.'],
    ['Porque não ajuda a inspirar', 'Pressão única não descansa o músculo nem aumenta o VC. Falta a diferença entre IPAP e EPAP.'],
    ['Porque o CPAP só serve intubado', 'Pode ser por máscara.'],
  ], ['fisiologia', 'btsVni']),
  q('MP11', 'simv', 'No estudo de Esteban (1995), qual a mediana de duração do desmame com SIMV?', 3, [
    ['2 dias', 'Nenhum grupo teve mediana tão curta.'],
    ['3 dias', 'Foi a dos testes de respiração espontânea.'],
    ['4 dias', 'Foi a da PSV.'],
    ['5 dias', 'Foi o método mais lento dos quatro.'],
  ], ['esteban']),
  q('MP12', 'simv', 'Num traçado, uns ciclos têm fluxo quadrado, e outros têm degrau baixo de pressão. O modo é:', 0, [
    ['SIMV com PS', 'Mandatórios a volume entre respirações apoiadas.'],
    ['PCV', 'Todos teriam degrau, do mesmo tamanho.'],
    ['VCV assistido', 'Todos teriam fluxo quadrado.'],
    ['CPAP', 'Não haveria degraus.'],
  ], ['taxonomia', 'fisiologia']),
  q('MP13', 'prvc', 'PRVC: a FR subiu de 18 para 32 e a pressão usada pelo ventilador caiu de 15 para 7. O mais provável:', 2, [
    ['O pulmão melhorou', 'A FR não teria subido tanto.'],
    ['Há vazamento da PEEP', 'Não explica o conjunto.'],
    ['O paciente está puxando muito, e o ventilador reduziu a ajuda', 'O VC passou do alvo pelo esforço, e o modo respondeu baixando a pressão.'],
    ['A complacência caiu', 'A pressão subiria.'],
  ], ['apc']),
  q('MP14', 'prvc', 'Como o PRVC se comporta, no fundo?', 1, [
    ['Fluxo constante, como o VCV', 'O fluxo é livre e desacelera.'],
    ['Ciclos a pressão, com a pressão corrigida pelo VC anterior', 'É pressão adaptativa: ele acerta o alvo ao longo dos ciclos.'],
    ['CPAP com liberações', 'Isso é APRV.'],
    ['Ajuda proporcional ao esforço', 'Isso é PAV ou NAVA. No PRVC, mais esforço leva a menos ajuda.'],
  ], ['apc', 'alternativos']),
  q('MP15', 'aprv', 'APRV com T alto de 5 s e T baixo de 0,5 s. Quantas liberações por minuto?', 3, [
    ['5', 'O ciclo dura 5,5 s, e não 12.'],
    ['8', 'Refaça: 60 ÷ 5,5.'],
    ['20', 'Seria com ciclo de 3 s.'],
    ['11', '60 ÷ (5 + 0,5) = 10,9.'],
  ], ['aprv', 'fisiologia']),
  q('MP16', 'proporcionais', 'O que PAV+ e NAVA exigem para funcionar?', 0, [
    ['Drive respiratório presente', 'A ajuda é uma proporção do esforço. Zero esforço, zero ajuda.'],
    ['Bloqueio neuromuscular', 'Sem esforço, não há o que amplificar.'],
    ['VC fixo de 6 mL/kg', 'O volume varia com o esforço.'],
    ['FR ajustada acima de 20', 'Quem define a FR é o paciente.'],
  ], ['amib2013', 'alternativos']),
  q('MP17', 'vni', 'Prescrição: IPAP 16, EPAP 6. No ventilador de UTI, com PS acima da PEEP, o ajuste equivalente é:', 1, [
    ['PS 16 e PEEP 6', 'A inspiração iria a 22.'],
    ['PS 10 e PEEP 6', '16 − 6 = 10.'],
    ['PS 6 e PEEP 16', 'Inverteu os papéis.'],
    ['PS 22 e PEEP 0', 'Somou em vez de subtrair.'],
  ], ['fisiologia', 'btsVni']),
  q('MP18', 'vni', 'Paciente extubado há 6 horas, FR 36, usando musculatura acessória, SpO₂ 86%. A VNI como resgate:', 2, [
    ['É a primeira escolha', 'A orientação brasileira é não usar com esse fim.'],
    ['Deve ser tentada por 24 horas', 'O atraso é justamente o risco.'],
    ['Não é recomendada: avise já, para avaliar reintubação', 'VNI depois da extubação serve para prevenir em alto risco, e não para resgatar quem já falhou.'],
    ['Só funciona com IPAP acima de 30', 'O problema não é a pressão.'],
  ], ['amib']),
  q('MP19', 'vni', 'VNI na DPOC agudizada. Quando reavaliar se está funcionando?', 0, [
    ['Entre 30 minutos e 2 horas', 'FR, consciência, pH e PCO₂ mostram cedo quem vai falhar.'],
    ['Só depois de 24 horas', 'Tarde demais para quem está piorando.'],
    ['No próximo plantão', 'A decisão é das primeiras horas.'],
    ['Quando a SpO₂ cair', 'A SpO₂ pode estar boa com a PCO₂ subindo.'],
  ], ['amib2013', 'btsVni']),
  q('MP20', 'disparo', 'Qual disparo é MAIS sensível?', 3, [
    ['Fluxo de 8 L/min', 'Exige mais esforço.'],
    ['Fluxo de 5 L/min', 'Ainda mais que o de 2.'],
    ['Pressão de −5 cmH₂O', 'O paciente teria de derrubar 5 cmH₂O.'],
    ['Fluxo de 2 L/min', 'Basta um fluxo pequeno.'],
  ], ['fisiologia', 'assincronia']),
  q('MP21', 'disparo', 'Auto-PEEP de 9 cmH₂O e disparo a pressão de −2. Que esforço é preciso para disparar?', 1, [
    ['2 cmH₂O', 'Só se não houvesse auto-PEEP.'],
    ['11 cmH₂O', 'Primeiro vence os 9, depois mais 2.'],
    ['7 cmH₂O', 'Soma-se, não se subtrai.'],
    ['18 cmH₂O', 'Não se multiplica.'],
  ], ['autopeep', 'fisiologia']),
  q('MP22', 'ciclagem', 'Pico de fluxo de 80 L/min e ciclagem de 25%. A inspiração termina quando o fluxo chega a:', 2, [
    ['60 L/min', 'Seria tirar 25%, e não cair a 25%.'],
    ['25 L/min', 'É porcentagem do pico, e não valor fixo.'],
    ['20 L/min', '25% de 80.'],
    ['Zero', 'Só se a ciclagem fosse 0%.'],
  ], ['fisiologia']),
  q('MP23', 'ciclagem', 'DPOC em PSV, com o abdome contraindo antes de o ciclo acabar. O ajuste de ciclagem mais lógico:', 0, [
    ['De 25% para 45%', 'Corta mais cedo e devolve tempo à expiração.'],
    ['De 25% para 10%', 'Alongaria ainda mais.'],
    ['Manter 25% e subir a PS', 'Aumenta o volume e o tempo.'],
    ['Trocar por pausa inspiratória', 'Não existe na PSV e pioraria.'],
  ], ['assincronia', 'amib2013']),
  q('MP24', 'rampa', 'Paciente em PSV com muita demanda e curva de pressão que sobe devagar. O que testar?', 3, [
    ['Alongar a rampa', 'O fluxo inicial cairia mais.'],
    ['Reduzir a PEEP a zero', 'Não muda a velocidade de subida.'],
    ['Reduzir a PS', 'Tira ajuda de quem precisa.'],
    ['Encurtar a rampa', 'O ar chega mais rápido no começo. Depois, confira a ciclagem.'],
  ], ['assincronia', 'assincronia2']),
  q('MP25', 'apneia', 'PSV com PS 18, à noite: apneias repetidas, com PCO₂ de 30. O que explica melhor?', 1, [
    ['Falta de PEEP', 'Não causa apneia.'],
    ['Ajuda demais: a PCO₂ baixa tira o estímulo para respirar', 'Reduzir a PS costuma resolver.'],
    ['FiO₂ alta', 'Não com PCO₂ de 30.'],
    ['Fadiga', 'A PCO₂ estaria alta.'],
  ], ['fisiologia']),
  q('MP26', 'ineficaz', 'FR no monitor: 14. FR contada no tórax: 28. Qual a assincronia?', 2, [
    ['Autodisparo', 'O monitor contaria mais que o tórax.'],
    ['Duplo disparo', 'O monitor contaria mais que o tórax.'],
    ['Esforço ineficaz', 'Metade dos esforços não gerou ciclo.'],
    ['Fome de fluxo', 'A contagem seria igual.'],
  ], ['assincronia', 'assincronia2']),
  q('MP27', 'duplo', 'SDRA, VCV com VC de 6 mL/kg e duplo disparo em quase todos os ciclos. Que volume o pulmão recebe?', 3, [
    ['3 mL/kg', 'Os ciclos somam, não dividem.'],
    ['6 mL/kg', 'Seria sem o segundo ciclo.'],
    ['8 mL/kg', 'O segundo ciclo traz o VC inteiro.'],
    ['Perto de 12 mL/kg', 'O segundo ciclo entra antes que o primeiro saia.'],
  ], ['assincronia2', 'assincronia']),
  q('MP28', 'fome', 'VCV: a pressão afunda no meio da inspiração e o pico caiu de 24 para 16. A leitura correta é:', 0, [
    ['O paciente está puxando mais do que o fluxo entrega', 'A queda do pico é o esforço, e não melhora do pulmão.'],
    ['A complacência melhorou', 'A curva subiria em rampa, sem afundar.'],
    ['Há vazamento', 'O volume exalado cairia; a concavidade não é típica.'],
    ['A resistência subiu', 'O pico subiria.'],
  ], ['assincronia2', 'fisiologia']),
  q('MP29', 'autodisparo', 'Paciente em bloqueio neuromuscular, FR ajustada 14, FR total 26. O que procurar primeiro?', 2, [
    ['Dor', 'Ele não consegue gerar esforço.'],
    ['Febre', 'Aumentaria a demanda, mas não o disparo de quem está bloqueado.'],
    ['Água no circuito ou vazamento', 'São as causas comuns de autodisparo.'],
    ['Ciclagem tardia', 'Não aumenta a FR.'],
  ], ['assincronia', 'assincronia2']),
  q('MP30', 'reverso', 'Paciente em sedação profunda, com ciclos do tempo seguidos, sempre no mesmo ponto, por um esforço. O que sugere?', 1, [
    ['Duplo disparo comum', 'Nele, o primeiro ciclo é disparado pelo paciente.'],
    ['Disparo reverso', 'O ciclo provoca o esforço, por reflexo.'],
    ['Autodisparo', 'Não haveria esforço.'],
    ['Fome de fluxo', 'O esforço seria antes e durante o ciclo, e variável.'],
  ], ['assincronia2', 'assincronia']),
  q('MP31', 'pcv', 'VCV ou PCV na SDRA: o que mostrou a revisão Cochrane de 2015?', 3, [
    ['PCV reduz a mortalidade, com certeza', 'O intervalo de confiança no hospital inclui ausência de efeito.'],
    ['VCV reduz a mortalidade', 'Não foi o achado.'],
    ['PCV aumenta a mortalidade', 'Não foi o achado.'],
    ['Dados insuficientes para dizer que um é melhor', 'Três estudos, 1.089 pessoas.'],
  ], ['cochrane']),
  q('MP32', 'ciclagem-errada', 'Fibrose pulmonar em PSV: o ciclo dura 0,3 s, e há um entalhe no começo da expiração. O que ajustar?', 0, [
    ['Diminuir a porcentagem de ciclagem', 'A inspiração passa a durar mais, perto do tempo do paciente.'],
    ['Aumentar a porcentagem de ciclagem', 'Cortaria ainda antes.'],
    ['Aumentar a sensibilidade do disparo', 'O problema está no fim do ciclo, não no começo.'],
    ['Reduzir a PEEP', 'Não muda a ciclagem.'],
  ], ['assincronia', 'amib2013']),
];
