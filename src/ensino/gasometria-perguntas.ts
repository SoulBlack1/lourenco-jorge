import type { Pergunta } from './tipos';

type Op = [texto: string, porque: string];
const q = (codigo: string, ficha: string, enunciado: string, certa: number, opcoes: [Op, Op, Op, Op], fontes: string[]): Pergunta => ({
  codigo, ficha, enunciado, certa, fontes, opcoes: opcoes.map(([texto, porque]) => ({ texto, porque })),
});

export const perguntasGasometria: Pergunta[] = [
  q('GP01', 'ph', 'pH 7,25, PCO₂ 60, HCO₃ 26. Qual o distúrbio principal?', 0, [
    ['Acidose respiratória', 'pH baixo com PCO₂ alta. O HCO₃ quase não mudou.'],
    ['Acidose metabólica', 'O HCO₃ estaria baixo.'],
    ['Alcalose metabólica', 'O pH estaria alto.'],
    ['Alcalose respiratória', 'O pH estaria alto e a PCO₂, baixa.'],
  ], ['msd']),
  q('GP02', 'compensacao', 'Na gasometria pH 7,25, PCO₂ 60, HCO₃ 26, a retenção de CO₂ é:', 1, [
    ['Crônica', 'O HCO₃ estaria perto de 30 a 32.'],
    ['Aguda', 'PCO₂ 20 acima de 40: HCO₃ esperado de 26 a 28 se aguda.'],
    ['Crônica agudizada', 'O HCO₃ estaria mais alto que o de um quadro agudo.'],
    ['Não dá para saber sem o lactato', 'O HCO₃ responde.'],
  ], ['msd']),
  q('GP03', 'compensacao', 'pH 7,33, PCO₂ 60, HCO₃ 31. O que mais explica?', 2, [
    ['Acidose respiratória aguda', 'Em quadro agudo, o HCO₃ seria de 26 a 28.'],
    ['Alcalose metabólica pura', 'O pH estaria alto.'],
    ['Acidose respiratória crônica', 'HCO₃ esperado de 30 a 32: o rim teve dias para compensar.'],
    ['Acidose mista', 'O HCO₃ estaria baixo.'],
  ], ['msd']),
  q('GP04', 'compensacao', 'HCO₃ 12 numa acidose metabólica. Qual PCO₂ indica compensação adequada?', 3, [
    ['40', 'Seria "normal", mas insuficiente: há acidose respiratória junto.'],
    ['34', 'Ainda acima do esperado (24 a 28).'],
    ['18', 'Abaixo do esperado: alcalose respiratória junto.'],
    ['26', '1,5 × 12 + 8 = 26, com margem de 2.'],
  ], ['msd']),
  q('GP05', 'compensacao', 'pH 7,18, PCO₂ 38, HCO₃ 14. Qual a leitura completa?', 1, [
    ['Acidose metabólica compensada', 'A PCO₂ esperada é de 27 a 31.'],
    ['Acidose metabólica com acidose respiratória', 'A PCO₂ deveria estar perto de 29. Em 38, o paciente não acompanha: pense em fadiga.'],
    ['Acidose respiratória aguda', 'A PCO₂ não está alta.'],
    ['Acidose metabólica com alcalose respiratória', 'A PCO₂ estaria abaixo de 27.'],
  ], ['msd', 'compensacao']),
  q('GP06', 'ph', 'pH 7,39, PCO₂ 40, HCO₃ 24, Na 140, Cl 92. O que chama atenção?', 3, [
    ['Nada: gasometria normal', 'Faltou o ânion gap.'],
    ['Alcalose respiratória', 'A PCO₂ está normal.'],
    ['Acidose hiperclorêmica', 'O cloro está baixo, não alto.'],
    ['Ânion gap de 24: acidose e alcalose metabólicas se escondendo', '140 − (92 + 24) = 24. Há ácido a mais, e uma alcalose manteve o HCO₃ normal.'],
  ], ['msd']),
  q('GP07', 'pco2', 'Em qual gasometria a PCO₂ baixa é uma compensação que você não deve tirar?', 0, [
    ['pH 7,22, PCO₂ 22, HCO₃ 9', 'pH baixo com PCO₂ baixa: o paciente hiperventila para se defender da acidose.'],
    ['pH 7,51, PCO₂ 28, HCO₃ 22', 'pH alto: a hiperventilação é o próprio problema.'],
    ['pH 7,61, PCO₂ 30, HCO₃ 30', 'Os dois alcalinizam.'],
    ['pH 7,54, PCO₂ 25, HCO₃ 21', 'Alcalose respiratória aguda.'],
  ], ['msd']),
  q('GP08', 'hco3', 'Vômitos há 4 dias. pH 7,51, PCO₂ 46, HCO₃ 36. Qual a interpretação?', 2, [
    ['Acidose respiratória', 'O pH está alto.'],
    ['Alcalose mista', 'A PCO₂ estaria baixa.'],
    ['Alcalose metabólica com compensação esperada', 'PCO₂ esperada: 0,7 × 36 + 20 = 45, com margem de 5.'],
    ['Alcalose metabólica com acidose respiratória', 'A PCO₂ teria de passar de 50.'],
  ], ['msd', 'compensacao']),
  q('GP09', 'hco3', 'DPOC estável. pH 7,34, PCO₂ 60, HCO₃ 32. O HCO₃ alto significa:', 1, [
    ['Alcalose metabólica associada', 'O valor cabe na compensação crônica (30 a 32).'],
    ['Compensação renal da retenção crônica', 'A cada 10 de PCO₂ acima de 40, o HCO₃ sobe 3 a 4.'],
    ['Erro de coleta', 'Os três valores combinam entre si.'],
    ['Uso excessivo de bicarbonato', 'Não é preciso essa hipótese para explicar.'],
  ], ['msd']),
  q('GP10', 'be', 'PCO₂ 62 com BE +1. O que o BE sugere?', 0, [
    ['Retenção recente de CO₂', 'O rim ainda não reteve bicarbonato.'],
    ['Retenção antiga de CO₂', 'O BE estaria bem positivo.'],
    ['Acidose metabólica', 'O BE estaria negativo.'],
    ['Alcalose metabólica', 'O BE estaria bem positivo, sem PCO₂ tão alta.'],
  ], ['fisiologia', 'resus']),
  q('GP11', 'po2', 'PO₂ 78 com FiO₂ 60%. Qual a melhor leitura?', 3, [
    ['Oxigenação normal', 'Só parece: depende de muito oxigênio.'],
    ['Hiperóxia', 'A PO₂ não está alta.'],
    ['Insuficiência respiratória hipercápnica', 'Hipercapnia se vê na PCO₂.'],
    ['Troca comprometida: P/F 130', '78 ÷ 0,60 = 130.'],
  ], ['sdra']),
  q('GP12', 'sao2', 'SaO₂ de 90% corresponde, em condições habituais, a uma PO₂ de cerca de:', 1, [
    ['40 mmHg', 'Aí a saturação é perto de 75%.'],
    ['60 mmHg', 'É o "joelho" da curva: abaixo dele a saturação despenca.'],
    ['80 mmHg', 'Perto de 96%.'],
    ['90 mmHg', 'Perto de 97%.'],
  ], ['fisiologia']),
  q('GP13', 'sao2', 'Paciente em máscara com reservatório, SpO₂ 100%. O que se pode afirmar sobre a PO₂?', 2, [
    ['É 100 mmHg', 'Saturação e PO₂ não são o mesmo número.'],
    ['Está baixa', 'Com 100% de saturação, não.'],
    ['Pode ser qualquer valor alto, inclusive excessivo', 'No topo a curva é plana: a SpO₂ não avisa excesso.'],
    ['É igual à PCO₂', 'Não há essa relação.'],
  ], ['fisiologia']),
  q('GP14', 'pf', 'Qual conjunto permite chamar de SDRA moderada?', 0, [
    ['P/F 160, início há 3 dias, opacidades bilaterais, sem sobrecarga cardíaca que explique', 'P/F de 101 a 200, com os outros critérios.'],
    ['P/F 160, isolado', 'O P/F sozinho não define SDRA.'],
    ['P/F 260, opacidades bilaterais', 'P/F de 201 a 300 é a faixa leve.'],
    ['P/F 160, edema por infarto', 'A causa é cardíaca.'],
  ], ['sdra']),
  q('GP15', 'gradiente', 'Ar ambiente, ao nível do mar. PCO₂ 68, PO₂ 58. Homem de 30 anos encontrado sonolento. Qual a causa mais provável da hipoxemia?', 3, [
    ['Embolia pulmonar', 'O gradiente seria alto e a PCO₂, em geral, baixa.'],
    ['Pneumonia extensa', 'O gradiente seria alto.'],
    ['Shunt', 'O gradiente seria alto.'],
    ['Hipoventilação', 'Alvéolo: 150 − 85 = 65. Gradiente 7, normal para a idade. O pulmão está bom; falta ventilar.'],
  ], ['gradiente']),
  q('GP16', 'gradiente', 'Ar ambiente. PCO₂ 30, PO₂ 62, mulher de 40 anos com falta de ar súbita. O gradiente A-a é de cerca de:', 2, [
    ['8, normal', 'Refaça: alvéolo = 150 − 30 ÷ 0,8.'],
    ['20, no limite', 'É maior.'],
    ['50, alto: problema de troca', '150 − 37 = 112; 112 − 62 = 50. O esperado para 40 anos é perto de 12. Embolia entra na lista.'],
    ['112, muito alto', 'Esse é o valor do alvéolo.'],
  ], ['gradiente', 'gradienteMsd']),
  q('GP17', 'lactato', 'Asma grave, muito salbutamol, broncoespasmo melhorando, pele quente, pressão boa. Lactato 4,2. O que considerar?', 1, [
    ['É sempre choque: volume imediato', 'Pode ser, mas o quadro não sugere má perfusão.'],
    ['Pode ser efeito do salbutamol; avaliar perfusão e repetir', 'Agonistas beta elevam o lactato sem hipóxia. Mesmo assim, comunique a equipe.'],
    ['É erro de laboratório', 'Há explicação plausível.'],
    ['Não tem importância', 'Lactato de 4 ou mais sempre pede avaliação.'],
  ], ['lactato']),
  q('GP18', 'lactato', 'O laudo traz lactato de 36 mg/dL. Em mmol/L:', 0, [
    ['4,0', '36 ÷ 9 = 4.'],
    ['36', 'Mudaria só o nome da unidade.'],
    ['0,4', 'Divida por 9, e não por 90.'],
    ['12', 'Divida por 9, e não por 3.'],
  ], ['fisiologia']),
  q('GP19', 'anion-gap', 'Na 140, Cl 104, HCO₃ 10. Ânion gap e grupo:', 2, [
    ['36, alto', '104 + 10 = 114; 140 − 114 = 26.'],
    ['26, normal', 'O valor está certo, mas é alto: a referência fica perto de 12.'],
    ['26, alto: entrou um ácido', 'Pense em lactato, cetonas, rim e intoxicação.'],
    ['16, hiperclorêmica', 'Refaça a conta.'],
  ], ['msd']),
  q('GP20', 'anion-gap', 'Diarreia intensa. Na 138, Cl 116, HCO₃ 12. O esperado é:', 3, [
    ['Ânion gap alto por cetonas', '138 − 128 = 10: normal.'],
    ['Alcalose metabólica', 'O HCO₃ está baixo.'],
    ['Acidose láctica', 'Elevaria o ânion gap.'],
    ['Acidose com ânion gap normal', '138 − (116 + 12) = 10. Perdeu bicarbonato, e o cloro subiu.'],
  ], ['msd']),
  q('GP21', 'anion-gap', 'Ânion gap de 13 com albumina de 2,0 g/dL (normal 4,0). Corrigido, fica perto de:', 1, [
    ['8', 'Albumina baixa esconde ácido: a correção aumenta o valor.'],
    ['18', 'Faltam 2 g/dL × 2,5 = 5. 13 + 5 = 18: alto.'],
    ['13', 'A albumina interfere.'],
    ['26', 'A correção é de 2,5 por g/dL.'],
  ], ['msd']),
  q('GP22', 'venosa', 'Para qual pergunta a gasometria venosa NÃO serve?', 0, [
    ['Qual o P/F?', 'A PO₂ venosa não mede a troca no pulmão.'],
    ['O pH está muito baixo na cetoacidose?', 'O pH venoso é só cerca de 0,03 menor.'],
    ['O HCO₃ está subindo?', 'O HCO₃ venoso acompanha bem o arterial.'],
    ['A hipercapnia é improvável?', 'PCO₂ venosa normal torna hipercapnia arterial improvável.'],
  ], ['venosa', 'venosa2']),
  q('GP23', 'venosa', 'SpO₂ 96%. A gasometria traz pH 7,36, PCO₂ 47, PO₂ 38. O mais provável:', 2, [
    ['Hipoxemia grave: FiO₂ a 100%', 'O oxímetro não combina com PO₂ de 38.'],
    ['Bolha de ar', 'A PO₂ subiria.'],
    ['Amostra venosa', 'PO₂ perto de 40 com SpO₂ boa é típica de veia.'],
    ['Intoxicação por monóxido de carbono', 'A PO₂ arterial seria normal.'],
  ], ['venosa2']),
  q('GP24', 'coleta', 'Bolha de ar na seringa de um paciente em ar ambiente com PO₂ real de 58. O resultado tende a mostrar:', 1, [
    ['PO₂ menor e PCO₂ maior', 'É o efeito da demora, e não do ar.'],
    ['PO₂ maior e PCO₂ menor', 'O sangue se equilibra com o ar, que tem muito O₂ e quase nenhum CO₂.'],
    ['Só o pH muda', 'Os gases mudam primeiro.'],
    ['Nada, se a bolha for pequena', 'O tamanho influi pouco; o tempo de contato importa.'],
  ], ['bolha', 'coleta']),
  q('GP25', 'coleta', 'A seringa ficou 2 horas na bancada. Que mudança se espera?', 0, [
    ['PCO₂ e lactato sobem, pH cai', 'As células continuam consumindo O₂ e produzindo CO₂ e ácido.'],
    ['PCO₂ cai e pH sobe', 'É o contrário.'],
    ['Só o HCO₃ muda', 'É o mais estável.'],
    ['Nenhuma em temperatura ambiente', 'No estudo citado, PCO₂ e lactato ficaram estáveis por até 60 minutos.'],
  ], ['coleta']),
  q('GP26', 'gestante', 'Gestante de 34 semanas em crise de asma, cansada. pH 7,38, PCO₂ 40, HCO₃ 23. Como interpretar?', 3, [
    ['Normal: tranquilizar', 'As faixas da gestante são outras.'],
    ['Alcalose respiratória da gestação', 'Aí a PCO₂ estaria de 28 a 32.'],
    ['Acidose metabólica', 'O HCO₃ não está baixo para ela.'],
    ['Retenção de CO₂: sinal de fadiga, avisar já', 'O esperado seria 28 a 32. PCO₂ de 40 está cerca de 10 acima.'],
  ], ['gestacao']),
  q('GP27', 'pco2', 'Cetoacidose, FR 34, PCO₂ 18, HCO₃ 7, pH 7,20. Intubado e deixado em FR 14. O risco imediato é:', 2, [
    ['Alcalose', 'A PCO₂ vai subir, e não cair.'],
    ['Hipoxemia por FiO₂ baixa', 'Não é o risco específico daqui.'],
    ['Queda grave do pH', 'Se a PCO₂ for a 40 com HCO₃ 7, o pH fica perto de 6,86.'],
    ['Nenhum: o ventilador faz o trabalho', 'Só se o ajuste mantiver o volume minuto que ele fazia.'],
  ], ['msd', 'fisiologia']),
  q('GP28', 'pco2', 'DPOC com PCO₂ habitual de 60, intubado. O ajuste levou a pH 7,53, PCO₂ 40, HCO₃ 33. O que fazer?', 1, [
    ['Manter: PCO₂ normal é o alvo', 'Para ele, 40 é hiperventilação.'],
    ['Reduzir a ventilação e mirar no pH e na PCO₂ habitual', 'Normalizar a PCO₂ cria alcalose e dificulta o desmame.'],
    ['Dar bicarbonato', 'O pH já está alto.'],
    ['Aumentar a FR', 'Pioraria a alcalose.'],
  ], ['msd', 'fisiologia']),
  q('GP29', 'sao2', 'DPOC agudizada, PCO₂ 70, pH 7,28, SpO₂ 98% com 6 L/min. Pela orientação britânica, o alvo de SaO₂ é:', 0, [
    ['88 a 92%', 'Vale para quem tem risco de insuficiência respiratória hipercápnica.'],
    ['94 a 98%', 'É o alvo de quem não tem esse risco.'],
    ['100%', 'Oxigênio demais piora a retenção.'],
    ['80 a 85%', 'Baixo demais: hipoxemia é perigosa.'],
  ], ['btsO2']),
  q('GP30', 'compensacao', 'Sepse no início. pH 7,35, PCO₂ 24, HCO₃ 13. Qual a leitura?', 3, [
    ['Normal, porque o pH está na faixa', 'PCO₂ e HCO₃ estão bem alterados.'],
    ['Alcalose respiratória pura', 'O pH estaria alto.'],
    ['Acidose metabólica com fadiga', 'A PCO₂ estaria acima do esperado (25 a 30).'],
    ['Acidose metabólica com alcalose respiratória', 'Esperado de 25 a 30; 24 está abaixo. Avise a equipe e peça o lactato.'],
  ], ['msd']),
];
