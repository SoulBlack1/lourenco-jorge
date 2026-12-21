# Escalas das fichas do site Calculadoras de Enfermagem

O André mandou 16 fichas do site (21/12/2026). O site bloqueou a leitura automática, então as fichas serviram só como lista. Cada escala foi implementada a partir da publicação original e, quando havia, da validação brasileira. PMIDs e DOIs foram conferidos no PubMed.

Onde o texto em português não foi lido na fonte, o item fica com `textoConferido: false` e a tela mostra o aviso "conferir na ficha oficial".

| Ficha | No app | Situação |
|---|---|---|
| CAM-ICU | `cam-icu` (já existia no PR #1) | Pulada. A ficha do site não foi usada como ficha oficial |
| SBAR | Formulário de passagem de plantão em `/formularios/sbar`, fora das escalas | Ver lote 3 |

## Lote 1

### Glasgow com pupilas (`glasgow`)
- Fontes: Teasdale e Jennett 1974 (PMID 4136544); Brennan, Murray e Teasdale 2018 (PMID 29631516, resumo lido: GCS-P = GCS − pupilas sem reação, 1 a 15).
- Conferido: regra do GCS-P e faixa de 1 a 15. Não conferido: rótulos em português (versão oficial em glasgowcomascale.org não lida).
- Diferença da ficha: a ficha aplica as faixas leve/moderado/grave (13–15, 9–12, ≤ 8) ao GCS-P. Essas faixas são do GCS e não vêm do artigo de 1974; o app não classifica e explica nas notas.

### BPS (`bps`)
- Fontes: Payen et al. 2001 (PMID 11801819); Morete et al. 2014 (PMID 25607266, texto integral em inglês, Tabela 1).
- Conferido: três itens de 1 a 4, total de 3 a 12, conteúdo dos descritores pela Tabela 1 em inglês. Não conferido: redação em português.
- Diferença da ficha: descritores diferentes da versão brasileira publicada (ex.: ficha "Luta ativamente / alarme do ventilador toca"; publicada "Briga com o ventilador").

### Braden (`braden`)
- Fontes: Bergstrom et al. 1987 (PMID 3299278, resumo lido: corte 16, sensibilidade 100%); Paranhos e Santos 1999 (sem PMID/DOI, não lido).
- Conferido: seis subescalas, fricção de 1 a 3, total 6 a 23, corte 16. Não conferido: títulos dos níveis em português.
- Diferença da ficha: a ficha usa quatro faixas (≤ 9, 10–12, 13–14, 15–23) que não vêm do estudo original; o app usa o corte de 16 e cita as quatro faixas só como nota.

### CURB-65 (`curb-65`)
- Fonte: Lim et al. 2003 (PMID 12728155, resumo lido com critérios e mortalidade por escore).
- Conferido: critérios e mortalidade por escore. Não relido: grupos de conduta (0–1, 2, 3–5) do texto integral.
- Diferença da ficha: a ficha usa ureia > 50 mg/dL; o original é > 7 mmol/L (cerca de 42 mg/dL de ureia, BUN 19,6 mg/dL).

### NIHSS (`nihss`)
- Fontes: Brott et al. 1989 (PMID 2749846); Cincura et al. 2009, validação brasileira (PMID 19039215).
- Conferido: 15 itens, total 0 a 42. Não conferido: enunciados em português.
- Diferenças da ficha: a ficha traz faixas 0–4, 5–14, ≥ 15 que não estão no original (o app não classifica); a ficha põe "intubado (NT)" como opção pontuada na disartria; no app, item não testável fica em branco e não soma.

### APACHE II (`apache-ii`)
- Fonte: Knaus et al. 1985 (PMID 3928249, resumo lido: 12 variáveis, idade e doença crônica, 0 a 71).
- Conferido: estrutura e intervalo. Não conferido: faixas de cada variável (tabela do artigo não lida).
- Diferenças da ficha: a ficha junta sódio/potássio, creatinina/hematócrito e leucócitos/Glasgow numa linha cada, o que impede somar 12 variáveis; não tem a regra da creatinina em dobro na insuficiência renal aguda; traz mortalidade por faixa que não vem do resumo. O app separa as variáveis, aplica a regra e não calcula mortalidade.

## Lote 2

### Escala Numérica de Dor (`dor-numerica`)
- Fonte: Downie et al. 1978 (PMID 686873, resumo lido).
- A ficha traz condutas de medicação por faixa (dipirona, tramadol, morfina...). Não entraram no app, por decisão do pedido. As faixas leve/moderada/intensa também não, porque variam entre protocolos.

### Ramsay (`ramsay`)
- Fonte: Ramsay et al. 1974 (PMID 4835444). Texto do app a partir das definições originais, não relidas.
- Diferenças da ficha: níveis 4 e 5 com "estímulo tátil ou doloroso" (original: batida leve na glabela ou som alto); "alvo ideal 2–3" e condutas de titulação não estão no original.

### Fugulin (`fugulin`)
- Fontes: Fugulin et al. 1994 (sem PMID/DOI, não está online); Fugulin et al. 2005 (PMID 15761583, texto lido: faixas da versão de 9 áreas; tabela do instrumento é imagem); Santos et al. 2007 (PMID 18157451, texto lido: descrição das 3 áreas novas; tabela é imagem).
- Não conferido: texto das 9 áreas originais e faixas de 12 a 48 (iguais às da ficha).
- Diferença da ficha: ficha põe controle de sinais vitais "6/6h ou 8/8h" no nível 1 e outras redações abreviadas.

### Perroca (`perroca`)
- Fonte: Perroca e Gaidzinski 1998 (PMID 9823228), texto integral lido; 13 indicadores e faixas copiados da proposta final (seção 4.3). Todos os itens conferidos.
- Diferenças da ficha: a ficha troca "Comunicação" por "Relações interpessoais", resume os níveis (ex.: sinais vitais "a cada 1 hora", "a cada 30 minutos") e traz horas de assistência por categoria que não estão no artigo.
- A versão de 2011 (9 áreas, PMID 21412630) não publica o instrumento.

### Barthel (`barthel`)
- Fontes: Mahoney e Barthel 1965 (PMID 14258950, sem resumo); Cincura et al. 2009 (validação brasileira, PMID 19039215).
- Não conferido: pesos e rótulos (forma de 10 itens de uso corrente).
- Diferença da ficha: faixas 0–20, 21–60, 61–90, 91–100 não vêm do original.

### Katz (`katz`)
- Fontes: Katz et al. 1963 (PMID 14044222); Lino et al. 2008 (PMID 18209838, texto lido; versão final está em tabelas-imagem).
- O app conta as atividades independentes (0 a 6) e explica a classificação original em letras nas notas.
- Diferença da ficha: faixas 6, 5, 3–4, 0–2 não vêm do original.

### Berg (`berg`)
- Fontes: Berg et al. 1989 (Physiother Can, DOI 10.3138/ptc.41.6.304, não conferido no PubMed); Berg et al. 1992 (PMID 1468055); Miyamoto et al. 2004 (PMID 15334208).
- Não conferido: descritores de cada nível (escritos pelo app).
- Diferença da ficha: faixas 0–20, 21–40, 41–56 não vêm dos resumos lidos.

### Tinetti (`tinetti`)
- Fonte: Tinetti 1986 (PMID 3944402, sem resumo). Forma de uso corrente com 16 pontos de equilíbrio e 12 de marcha.
- Diferenças da ficha: a ficha junta os 4 subitens de comprimento e altura do passo em 2, pula o valor 1 na trajetória e no tronco (0 ou 2), põe "girar 360°" num item só e pontua "equilíbrio em pé" de forma diferente. Os totais 16 e 12 fecham na ficha por outros pesos.

### MEEM (`meem`)
- Fontes: Folstein et al. 1975 (PMID 1202204); Bertolucci et al. 1994 (PMID 8002795, resumo lido: cortes 13/18/26); Brucki et al. 2003 (PMID 14595482, resumo lido: medianas por escolaridade).
- O app registra pontos por tarefa, sem o material do teste, e não classifica (cortes nas notas).
- Diferença da ficha: cortes ≤ 20, ≤ 24, ≤ 28 não coincidem com os estudos brasileiros.

### MoCA (`moca`)
- Fontes: Nasreddine et al. 2005 (PMID 15817019, resumo lido: corte 26); Memória et al. 2013, MoCA-BR (PMID 22368034, resumo lido: corte 25).
- O app registra pontos por tarefa, sem palavras nem figuras do teste. +1 ponto para escolaridade ≤ 12 anos, limitado a 30.
- Diferenças da ficha: faixa < 18 "síndrome demencial" não vem dos estudos; lista de palavras da ficha difere da versão original.

### Cornell (`cornell`)
- Fontes: Alexopoulos et al. 1988 (PMID 3337862, resumo lido); Carthery-Goulart et al. 2007 (PMID 17952308).
- Não conferido: redação brasileira dos itens. Itens "impossível avaliar" ficam em branco.
- Diferenças da ficha: a ficha junta anedonia e ansiedade, repete "falta de reatividade", não tem "pessimismo" e traz cortes > 8 e > 12 e diagnósticos NANDA que não estão no original.

### WIfI (`wifi`)
- Fonte: Mills et al. 2014 (PMID 24126108, resumo lido; texto pago).
- O app mostra o código W-I-fI. O estágio clínico de 1 a 4 depende de uma tabela de 64 combinações que não foi lida; o app não calcula.
- Diferença da ficha: infecção grau 1 descrita como "celulite < 2 cm" (critério publicado: eritema de mais de 0,5 a 2 cm). Só a página 1 da ficha foi enviada.

## Lote 3

### SBAR (`/formularios/sbar`)
- Fonte: Haig, Sutton e Whittington 2006 (PMID 16617948).
- Formulário de passagem de plantão separado das escalas: campos de texto em quatro seções (S, B, A, R) e um texto pronto para copiar. Não salva no banco e não gera pontuação.
- Diferença da ficha: a ficha do site traz listas fixas de antibióticos, dispositivos e checklist pré-operatório próprias do site; o app usa campos livres por seção.
