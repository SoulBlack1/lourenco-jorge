# Escalas das fichas do site Calculadoras de Enfermagem

O André mandou 16 fichas do site (21/12/2026). O site bloqueou a leitura automática, então as fichas serviram só como lista. Cada escala foi implementada a partir da publicação original e, quando havia, da validação brasileira. PMIDs e DOIs foram conferidos no PubMed.

Onde o texto em português não foi lido na fonte, o item fica com `textoConferido: false` e a tela mostra o aviso "conferir na ficha oficial".

| Ficha | No app | Situação |
|---|---|---|
| CAM-ICU | `cam-icu` (já existia no PR #1) | Pulada. A ficha do site não foi usada como ficha oficial |
| SBAR | Formulário de passagem de plantão, fora das escalas | Ver lote 3 |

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
