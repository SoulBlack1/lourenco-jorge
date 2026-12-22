# Exportação FHIR R4

`src/lib/fhir.ts` monta um `Bundle` do tipo `collection` com `Patient`, `Encounter` e `Observation`.

- **Não saem:** prontuário, iniciais, leito, nome de profissional e textos livres. Os identificadores são sorteados a cada exportação.
- **Saem:** datas, sexo, medidas, exames, suporte ventilatório e resultado das escalas válidas. Continua sendo dado pessoal de saúde.
- Valor que não é número ou parece erro de digitação fica de fora, e a tela diz quantos foram.
- Só a coordenação exporta. O banco registra quem, quando e para quê (`exportacoes_paciente`) antes do download. O registro é feito pelo app, e não impede quem já pode ler os dados de copiá-los de outro jeito.

## Códigos LOINC

Usados só onde foram conferidos. Os outros campos vão com o nome por extenso, sem código.

| Conferidos em | Códigos |
|---|---|
| [AHRQ, HI9](https://hcup-us.ahrq.gov/datainnovations/clinicalcontentenhancementtoolkit/hi9.jsp) | 718-7, 4544-3, 2951-2, 2823-3, 2075-0, 2160-0, 6690-2, 2744-1, 2019-8, 2703-7, 1960-4, 1925-7 |
| [AHRQ, apêndice K](https://hcup-us.ahrq.gov/datainnovations/clinicaldata/AppendixK_2LOINCCodesMap.jsp) | 764-1 |
| [LOINC](https://loinc.org/3091-6) | 3091-6 |
| `docs/examples/observation-charts.json` do CARE | 9279-1, 76248-4, 76222-9, 3151-8, 3150-0, 2708-6, 2518-9 |

O sistema que vai receber o arquivo precisa confirmar se aceita estes códigos. Não há perfil da RNDS aqui.

## Validar de novo

Em 22/12/2026, 1.050 recursos dos pacientes fictícios passaram no `validateResource` do `@medplum/core` 5.3.1, sem erro. O único aviso é o do endereço `urn:uuid`, usado de propósito dentro do pacote. `@medplum/definitions` tem 97 MB, por isso não é dependência do projeto: instale numa pasta à parte para repetir.
