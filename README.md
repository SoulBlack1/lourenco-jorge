# Lourenço Jorge · Escalas de fisioterapia

App para aplicar e registrar escalas fisioterapêuticas na UTI.

Escalas disponíveis: Perme Escore, Escala de Mobilidade em UTI (IMS), FSS-ICU, CPAx, MRC sum score, dinamometria de preensão palmar, RASS e CAM-ICU. A situação de licença de cada uma está em `docs/escalas/licencas.md`.

## Stack

- Front: React + TypeScript + Vite
- Back: Supabase (Postgres + Auth), configurado por variáveis de ambiente
- Testes: Vitest

## Rodar localmente

```bash
npm install
cp .env.example .env.local   # preencha com a URL e a chave pública do projeto Supabase
npm run dev
```

Sem `.env.local` o app abre e calcula as escalas, mas não salva avaliações.

```bash
npm test          # testes da pontuação
npm run build     # checagem de tipos + build
```

## Estrutura

```
src/escalas/tipos.ts        formato único de definição de escala
src/escalas/pontuacao.ts    cálculo, validação de respostas e checagem da definição
src/escalas/perme.ts        Perme Escore
src/escalas/ims.ts          Escala de Mobilidade em UTI
src/escalas/mrc.ts          MRC sum score
src/escalas/preensao.ts     preensão palmar (item numérico, em kg)
src/escalas/fssicu.ts       FSS-ICU
src/escalas/cpax.ts         CPAx
src/escalas/rass.ts         RASS (escore negativo a positivo)
src/escalas/camicu.ts       CAM-ICU (resultado por regra)
src/escalas/registro.ts     lista de escalas do app
src/escalas/categorias.ts   agrupamento das escalas no catálogo da tela inicial
src/escalas/apresentacao.ts funções de exibição (progresso, régua de faixas, layout das opções, busca)
src/componentes/            formulário de lançamento, campos dos itens, painel de resultado, citação
src/paginas/                catálogo, tela da escala e SBAR
src/lib/supabase.ts         cliente Supabase (só com variáveis de ambiente)
src/lib/avaliacoes.ts       montagem e envio da avaliação para o banco
supabase/migrations/        SQL do banco (ainda não aplicado)
docs/escalas/               fontes e conferência de cada escala
```

## Interface de lançamento

- **Catálogo** (`/`): escalas agrupadas por categoria, com busca por nome ou sigla (ignora acento) e filtro por categoria (`/?categoria=dor`). Cada cartão mostra quantos itens têm texto a conferir.
- **Tela da escala** (`/escalas/:id`): citação dos autores e avisos no topo; itens com o controle adequado ao tipo de resposta (controle segmentado, cartões com descrição, régua de 0 a 10 ou campo numérico com − / + e deslizante, preso aos limites do item). O painel lateral mostra escore, faixa de interpretação, progresso e o botão que leva ao próximo item obrigatório sem resposta. Em telas estreitas o resultado fica fixo no rodapé.
- Itens com `textoConferido: false` continuam com o selo “conferir na ficha oficial”, e a tela repete a contagem no topo e no painel.
- Tema claro e escuro conforme o sistema, foco visível, navegação por teclado (setas entre as opções de um item) e alvos de toque de 44 px ou mais.

A pontuação continua toda em `pontuacao.ts` e nas definições; a interface só lê o resultado.

## Como adicionar uma escala

1. Crie `src/escalas/<id>.ts` exportando um `DefinicaoEscala` (domínios, itens de opções ou numéricos, interpretação, referências com PMID/DOI, direitos). Use `pontuacao: { modo: 'item', itemId }` quando o resultado é um único item medido, e `{ modo: 'regra', ... }` quando sai de um algoritmo.
2. Registre em `src/escalas/registro.ts` e inclua o id numa categoria de `src/escalas/categorias.ts` (o teste falha se faltar).
3. Escreva `src/escalas/<id>.test.ts` conferindo mínimo, máximo e faixas por item contra a publicação.
4. Documente fontes e o que foi conferido em `docs/escalas/<id>.md`.

Itens cujo texto ainda não foi conferido na fonte levam `textoConferido: false`, e a tela mostra um aviso no item.

## Banco

A migration `supabase/migrations/20261221000000_avaliacoes.sql` cria a tabela `avaliacoes` com RLS (cada avaliador vê e cria só as próprias). Ela ainda não foi aplicada: falta criar o projeto Supabase do app.
