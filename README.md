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
cp .env.example .env.local   # já vem com a URL e a chave publicável do projeto Supabase do app
npm run dev
```

Com o `.env.local` copiado, o app usa o banco real e exige e-mail e senha. Sem `.env.local` o app abre no **modo de demonstração**: o login é um botão, e pacientes e avaliações ficam guardados só no navegador (localStorage). Serve para ver o fluxo e os gráficos antes de o banco existir. Não use dados reais de pacientes nesse modo. Com as variáveis do Supabase preenchidas, o modo de demonstração some e o app passa a exigir e-mail e senha.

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
src/escalas/evolucao.ts     séries, faixas, % da amplitude e resumos para os gráficos de evolução
src/componentes/GraficoEvolucao.tsx  gráfico de linha em SVG (faixas no fundo, mira, teclado, minigráfico)
src/componentes/PainelPaciente.tsx   página de evolução: resumo por escala, gráfico por escala, visão combinada, histórico
src/lib/tipos-dados.ts      tipos de profissional, paciente e avaliação + interface do back-end
src/lib/backend-supabase.ts back-end real (Supabase Auth + tabelas)
src/lib/backend-demo.ts     modo de demonstração (navegador, sem servidor)
src/lib/dados-exemplo.ts    3 pacientes fictícios com avaliações válidas, para a demonstração
src/lib/sessao.tsx          sessão do profissional (contexto React) e carregamento de dados
src/lib/validacao.ts        regras do cadastro de paciente (iguais às do banco)
src/lib/supabase.ts         cliente Supabase (só com variáveis de ambiente)
src/lib/avaliacoes.ts       montagem da avaliação para gravar
supabase/migrations/        SQL do banco (ainda não aplicado)
supabase/testes/            testes das regras de acesso num Postgres local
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

## Login, pacientes e evolução

- **Entrar** (`/entrar`): e-mail e senha do Supabase Auth, com “Esqueci minha senha” (link por e-mail que abre `/redefinir-senha`). Não há cadastro aberto: a coordenação cria o usuário e libera o acesso. Quem entrou mas ainda não foi liberado vê “Acesso aguardando liberação”. Todas as outras telas exigem login.
- **Pacientes** (`/pacientes`): lista com busca por prontuário, leito ou iniciais e filtro internados / com alta / todos. Cada cartão mostra dia de internação, última avaliação e quantas escalas foram aplicadas. O paciente é identificado pelo prontuário; o app não guarda nome (iniciais opcionais, até 4 letras).
- **Paciente** (`/pacientes/:id`): registrar ou desfazer alta; **resumo por escala** (último resultado, faixa, variação desde a anterior e desde a primeira, minigráfico); **evolução por escala** (gráfico com as faixas de interpretação no fundo quando a escala tem cortes, e tabela de valores); **visão combinada** (todas as escalas num eixo, em % da faixa de pontuação de cada uma, com legenda que liga e desliga as linhas); **histórico** completo.
- **Nova avaliação** (`/pacientes/:id/nova` → `/pacientes/:id/avaliar/:escala`): o formulário do catálogo com o paciente fixo e a data/hora do atendimento (pode ser anterior ao registro, nunca no futuro). Pelo catálogo (`/escalas/:id`) também dá para salvar, escolhendo o paciente.

Os gráficos mostram a variação com sinal (+5, −2), mas não dizem se é melhora ou piora: em algumas escalas subir é bom (Perme, MRC), em outras é ruim (dor, risco). Medidas sem pontuação máxima (preensão em kg) não entram na visão combinada. Resultados por regra (CAM-ICU) aparecem em degraus, com o significado nas faixas.

## Banco

Projeto Supabase: **lourenco-jorge** (`yvvlxazvbkjhazkuagxg`, região São Paulo). As três migrations abaixo já foram aplicadas nele em 21/12/2026, com os mesmos números de versão dos arquivos, e os avisos de segurança do Supabase ficaram sem pendências.

1. `20261221222051_avaliacoes.sql`: tabela `avaliacoes`.
2. `20261221222352_profissionais_pacientes.sql`: tabelas `profissionais` e `pacientes`, avaliação ligada ao paciente (`paciente_id`) e regras de acesso da equipe:
   - cada usuário novo do Supabase Auth ganha um cadastro em `profissionais` com `ativo = false`;
   - profissional ativo vê e cadastra todos os pacientes e avaliações da equipe (para acompanhar a evolução feita por colegas);
   - avaliação é gravada em nome de quem está logado e não é editada nem apagada pelo app; o prontuário não muda depois do cadastro;
   - avaliação com data no futuro é recusada.
3. `20261221222551_ajustes_seguranca.sql`: tira da API a função usada nas regras de acesso (fica no schema `privado`) e cria índices das chaves estrangeiras.

`supabase/testes/rodar.sh` aplica as migrations num Postgres local descartável (com um mínimo simulado do Supabase) e confere essas regras:

```bash
PGHOST=localhost PGUSER=postgres supabase/testes/rodar.sh
```

Para mudanças futuras no banco, crie uma migration nova em `supabase/migrations/` e aplique com `supabase db push` (a CLI reconhece as três já aplicadas pelo número de versão).

### O que falta fazer no Supabase

1. ~~Criar o projeto~~ (feito: lourenco-jorge, São Paulo).
2. ~~Rodar as migrations~~ (feito).
3. Em Authentication → Sign In / Providers → Email: desligar o cadastro aberto (“Allow new users to sign up”), para só a coordenação criar usuários.
4. Em Authentication → URL Configuration: colocar o endereço do app em Site URL e incluir `https://<endereço do app>/redefinir-senha` em Redirect URLs.
5. Criar cada profissional em Authentication → Users → Add user (ou Invite). O nome vem de `nome` nos metadados do usuário, se houver; senão, da parte do e-mail antes do @ (dá para corrigir na tabela `profissionais`).
6. Liberar o acesso na tabela `profissionais` (Table Editor) marcando `ativo = true`, ou pelo SQL Editor:
   ```sql
   update public.profissionais set ativo = true where email = 'fulana@hospital.org';
   -- O papel 'coordenador' fica registrado, mas ainda não muda nada no app.
   update public.profissionais set papel = 'coordenador' where email = 'coordenacao@hospital.org';
   ```
7. ~~Redirecionar qualquer caminho para `index.html`~~ (feito em `vercel.json`).
8. ~~Configurar as variáveis na hospedagem~~ (`.env.production` já traz a URL e a chave publicável). Nunca use a chave secreta ou `service_role` no front.

## Publicação (Vercel)

`vercel.json` define o build (roda os testes antes), as rotas e os cabeçalhos de segurança, e pede aos buscadores que não indexem o app. Para publicar: na Vercel, **Add New → Project**, importar `SoulBlack1/lourenco-jorge` e clicar em **Deploy**. O domínio próprio entra em **Settings → Domains**; os registros de DNS que a Vercel mostrar vão para o registrador. Depois, atualize o item 4 acima com o endereço final.
