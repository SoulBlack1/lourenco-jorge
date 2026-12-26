# Projetos de referência

Nenhum destes projetos foi embutido no app. A coluna do meio diz o que foi aproveitado.

| Projeto | O que veio dele | Licença |
|---|---|---|
| [ohcnetwork/care_fe](https://github.com/ohcnetwork/care_fe) | A ideia de faixa por sexo e idade, com limites crítico e normal, desenhada no gráfico. Código próprio. | MIT, © 2024 Open Healthcare Network |
| [MIT-LCP/mimic-code](https://github.com/MIT-LCP/mimic-code) | Regra dos períodos de ventilação (14 h), pior valor do primeiro dia e gradiente A-a, reescritos em `src/formularios/ventilacao.ts`. | MIT, © 2019 MIT Laboratory for Computational Physiology |
| [pubkey/rxdb](https://github.com/pubkey/rxdb) | A ideia de guardar primeiro no aparelho e tratar conflito. A biblioteca não entrou: a replicação dela espera editar linhas, e aqui toda ficha é linha nova. | Apache-2.0 |
| [usebasejump/supabase-test-helpers](https://github.com/usebasejump/supabase-test-helpers) | A checagem de RLS em todas as tabelas, ampliada em `supabase/testes/90_varredura.sql`. | MIT, © 2023 usebasejump.com |
| [medplum/medplum](https://github.com/medplum/medplum) | Tipos FHIR R4 (`@medplum/fhirtypes`), só na compilação. | Apache-2.0 |

## Design

Os botões, selos, avisos, filtros, abas, trilhas, listas vazias e a barra de progresso são do [Astryx](https://astryx.atmeta.com) (`@astryxdesign/core` 0.7.33, MIT, © Meta Platforms, com `@stylexjs/stylex`, MIT). O tema com as cores do hospital está em `src/tema`, e as telas usam as peças por `src/componentes/ui.tsx`.

As ideias abaixo vieram de outros projetos. Nenhum código deles, fonte, ícone ou cor foi copiado; as cores são as do hospital e a letra é a Atkinson Hyperlegible Next (Braille Institute, licença OFL).

| Projeto | O que foi aproveitado | Licença |
|---|---|---|
| [ohcnetwork/care_fe](https://github.com/ohcnetwork/care_fe) (`DESIGN.md`) | O comum fica quieto e só o que pede ação ganha cor: no plantão, "Ficha de hoje" virou texto e o valor crítico marca o cartão. | MIT |
| [openmrs/openmrs-esm-core](https://github.com/openmrs/openmrs-esm-core) (`patient-banner`) | Quem é o paciente, sempre à vista: leito e iniciais presos no alto da ficha e da escala. | MPL-2.0 |
| [nhsuk/nhsuk-frontend](https://github.com/nhsuk/nhsuk-frontend) | Título e espaço menores no celular e maiores no computador, em passos fixos. | MIT |
| [alphagov/govuk-frontend](https://github.com/alphagov/govuk-frontend) (`summary-list`) | Dados do paciente separados por traço, que quebram de linha sem se misturar. | MIT |
| [laboratoriobridge/bold](https://github.com/laboratoriobridge/bold) | Escala curta de títulos para telas de prontuário em português. | MIT |
| [carbon-design-system/carbon](https://github.com/carbon-design-system/carbon) (`packages/type`) | Papéis de texto: apoio, corpo, título e resultado, em vez de tamanho escolhido tela a tela. | Apache-2.0 |
| [primer/primitives](https://github.com/primer/primitives) (`size-coarse`) | Alvo de 44 px só onde se usa o dedo. | MIT |
| [radix-ui/themes](https://github.com/radix-ui/themes) | Um passo de cor para cada estado do botão: normal, com o cursor, apertado. | MIT |
| [shadcn-ui/ui](https://github.com/shadcn-ui/ui) (`empty`) | Lista vazia com contorno tracejado e texto centrado. | MIT |
| [argyleink/open-props](https://github.com/argyleink/open-props) | Medidas em variáveis CSS e sombra em camadas. | MIT |
