# UTIfast · Escalas e plantão da fisioterapia

Antes chamado Lourenço Jorge. O repositório, o projeto Supabase e as chaves guardadas no aparelho (`lourenco-jorge:…`) mantêm o nome antigo de propósito: trocar as chaves apagaria rascunhos e fichas ainda não enviadas.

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
src/lib/rascunho.ts         rascunho das respostas não salvas (sessionStorage)
src/lib/erros.ts            falha de rede x erro do banco x sessão encerrada
supabase/migrations/        SQL do banco (ver em "Banco" o que já foi aplicado)
supabase/pendentes/         SQL que não deve ser aplicado ainda
supabase/testes/            testes das regras de acesso e da migração num Postgres local, e do app contra o banco
docs/escalas/               fontes e conferência de cada escala
```

## Interface de lançamento

- **Catálogo** (`/`): escalas agrupadas por categoria, com busca por nome ou sigla (ignora acento) e filtro por categoria (`/?categoria=dor`). Cada cartão mostra quantos itens têm texto a conferir.
- **Tela da escala** (`/escalas/:id`): citação dos autores e avisos no topo; itens com o controle adequado ao tipo de resposta (controle segmentado, cartões com descrição, régua de 0 a 10 ou campo numérico com − / + e deslizante, preso aos limites do item). O painel lateral mostra escore, faixa de interpretação, progresso e o botão que leva ao próximo item obrigatório sem resposta. Em telas estreitas o resultado fica fixo no rodapé.
- Itens com `textoConferido: false` continuam com o selo “conferir na ficha oficial”, e a tela repete a contagem no topo e no painel.
- Tema claro e escuro conforme o sistema, foco visível, navegação por teclado (setas entre as opções de um item) e alvos de toque de 44 px ou mais.

A pontuação continua toda em `pontuacao.ts` e nas definições; a interface só lê o resultado.

## Dados reaproveitados

`src/formularios/reaproveitar.ts` reúne o que é preenchido uma vez e serve em outro lugar. Tudo aparece com a origem na tela e pode ser trocado.

- **Cadastro e internação anterior → primeira ficha:** data da IH e HPP.
- **Ficha → escalas:** idade (APACHE II, CURB-65) e ventilação do mesmo dia (Perme, item 3).
- **RASS → CAM-ICU:** característica 3, com RASS de até 2 horas antes.
- **Ficha → SBAR:** diagnóstico, suporte, via aérea, infusões, condutas e pendências.
- **Plantão anterior → ficha:** ventilação, drogas e condutas voltam com um toque em “Repetir”, nunca sozinhas.

Respostas de uma avaliação anterior não são copiadas para a nova. Regra nova: inclua o teste em `reaproveitar.test.ts`.

## Alertas da passagem de plantão

`src/formularios/alertas.ts` compara a ficha com valores de referência de adulto e sugere distúrbios pela gasometria. É apoio: não diagnostica, não indica conduta e não impede salvar.

- Cada faixa e cada limite crítico tem fonte, com link em “Valores de referência e fontes”, na própria ficha. **As faixas ainda precisam ser validadas com o laboratório e a equipe médica do hospital.**
- Ácido-base: só sugere com pH, PCO₂ e HCO₃ da mesma coluna, e pede conferência quando os três não fecham entre si. Com Na e Cl, calcula o ânion gap.
- Abaixo de 18 anos (campo Idade), os alertas ficam desligados. Sem idade, valem as faixas de adulto.
- Nada disso é gravado: é recalculado do que foi digitado. Mudar uma faixa muda também as setas das fichas antigas.

### Faixas por sexo, gestação e unidade

- O campo **Sexo** da ficha (Feminino, Gestante, Masculino) ajusta Hb, HTC e creatinina; na gestação, também pH, PCO₂ e HCO₃. Sem o campo, valem as faixas gerais.
- Para gestante, o app não sugere distúrbio ácido-base: as regras de compensação partem de PCO₂ 40 e HCO₃ 24.
- **Coordenação → Faixas dos alertas** troca a faixa por grupo e idade, com fonte obrigatória. O banco guarda todas as mudanças (`faixas_referencia`, só inserção). Sem a migration ou sem mudança, valem as do app.
- Os gráficos de evolução desenham a faixa do paciente no fundo.

## Ventilação e primeiro dia de CTI

`src/formularios/ventilacao.ts` agrupa as fichas em períodos de suporte e mostra, no APACHE II, o pior valor registrado no dia da entrada no CTI e no seguinte. A ficha não tem hora: por isso os valores só entram quando a pessoa toca em “Usar”.

## Ficha sem internet

Se salvar a ficha falhar por falta de rede, a pessoa pode guardá-la no aparelho (`src/lib/fila-fichas.ts`). O envio é automático quando a rede volta, **com o app aberto**. O conteúdo fica cifrado no IndexedDB e some ao enviar, ao sair e depois de 48 horas; da vencida fica só uma marca sem conteúdo, para o app avisar que ela não foi enviada. Se outra pessoa salvou antes, a fila não envia: quem escreveu decide na ficha.

Limites: abrir ou recarregar o app sem rede ainda não funciona, e as avaliações por escala não entram na fila. A cifra não protege um aparelho desbloqueado com a sessão aberta.

## Exportar em FHIR

Na página do paciente, a coordenação baixa uma internação em FHIR R4. Ver `docs/fhir.md`.

## Projetos de referência

O que foi adaptado, de onde e com que licença: `docs/creditos.md`.

## Pacientes de teste

No modo de demonstração (`npm run dev` sem `.env.local`), a entrada oferece 15 pacientes inventados com fichas de plantão, e a faixa do topo leva ao **Roteiro de teste**. Os casos ficam em `src/lib/pacientes-teste.ts`, e o teste confere que cada ficha mostra o que o roteiro promete. Eles não entram no banco real.

## Como adicionar uma escala

1. Crie `src/escalas/<id>.ts` exportando um `DefinicaoEscala` (domínios, itens de opções ou numéricos, interpretação, referências com PMID/DOI, direitos). Use `pontuacao: { modo: 'item', itemId }` quando o resultado é um único item medido, e `{ modo: 'regra', ... }` quando sai de um algoritmo.
2. Registre em `src/escalas/registro.ts` e inclua o id numa categoria de `src/escalas/categorias.ts` (o teste falha se faltar).
3. Escreva `src/escalas/<id>.test.ts` conferindo mínimo, máximo e faixas por item contra a publicação.
4. Documente fontes e o que foi conferido em `docs/escalas/<id>.md`.

Itens cujo texto ainda não foi conferido na fonte levam `textoConferido: false`, e a tela mostra um aviso no item.

## Login, pacientes e evolução

- **Entrar** (`/entrar`): e-mail e senha do Supabase Auth, com “Esqueci minha senha” (link por e-mail que abre `/redefinir-senha`; quem tem duas etapas digita o código antes). Não há cadastro aberto: a coordenação cria o usuário e libera o acesso. Quem entrou mas ainda não foi liberado vê “Acesso aguardando liberação”. Todas as outras telas exigem login.
- **Movimento** (`src/lib/movimento.ts`): entrada das telas, cartões, gaveta, janela da escala e linhas dos gráficos, com `motion/mini` (MIT, cerca de 4 kB comprimidos). Nenhum número clínico é animado de 0 até o valor, e nada disso roda com "menos movimento" ligado no aparelho (o letreiro é a exceção, a pedido da equipe).
- **Navegação**: no computador, menu lateral; no celular, as áreas ficam numa barra no pé da tela, que sai de cena enquanto se preenche escala ou ficha (o pé é do resultado e do salvar).
- **Carregamento** (`src/App.tsx`): entrada, Plantão, Pacientes e Escalas vêm no primeiro arquivo; as outras telas baixam em seguida, com o aparelho parado, e abrem mesmo se a rede cair depois.
- **Tema** (`src/lib/aparencia.ts`): automático (o do aparelho), claro ou escuro, no menu e em Minha conta. A escolha fica só no aparelho. `public/tema.js` aplica o tema antes da primeira pintura; a impressão sai sempre clara.
- **Pacientes** (`/pacientes`): lista de 50 em 50, da avaliação mais recente para a mais antiga, com busca por prontuário, leito ou iniciais e filtro internados / desfechos / todos, feitos no banco (view `resumo_pacientes`). O filtro Desfechos mostra um mês por vez, com resumo (internações, altas, transferências, óbitos, permanência média) e lista por tipo. O paciente é identificado pelo prontuário; o app não guarda nome (iniciais opcionais, até 4 letras).
- **Paciente** (`/pacientes/:id`): mostra uma internação por vez, abrindo na última; com mais de uma, há um seletor. Traz **resumo por escala**, **evolução por escala**, **visão combinada** (em % da faixa de cada escala) e **histórico**. Variações são calculadas dentro da internação.
- **Alta e reinternação**: “Registrar alta”, “Nova internação” (se o paciente voltou) e “Desfazer alta” (só na última, para alta registrada por engano; a data anterior e o autor ficam registrados).
- **Nova avaliação** (`/pacientes/:id/nova` → `/pacientes/:id/avaliar/:escala`): a data do atendimento pode ser anterior ao registro, mas tem de cair dentro de uma internação. No dia em que houve alta e reinternação, a avaliação vai para a internação mais nova.
- **Anulação**: no histórico, quem avaliou ou a coordenação anula uma avaliação errada, com motivo. Ela sai de gráficos, resumos e variações, continua no histórico e não pode ser “desanulada”.

### Rotina da equipe

- **Unidade** (`/unidade`): internados, avaliados hoje, reavaliações atrasadas, média semanal de IMS e Perme e mobilidade na alta. Não identifica pacientes.
- **Passagem de plantão** (`/plantao`): internados por leito, com uma ficha por paciente (`/plantao/:pacienteId`) na ordem da ficha em papel e impressão em A4 deitado (`/plantao/imprimir`).
  - Cada salvamento é uma versão nova; as anteriores ficam no histórico. Se já houver versão mais nova, o app avisa em vez de sobrescrever.
  - Em outro dia ou turno, ventilação e condutas começam vazias, com o valor anterior ao lado. Diagnóstico, história, datas do tubo e pendências seguem.
  - **Gráficos de evolução** (na página do paciente e na própria ficha): ventilação, P/F, mecânica, IMS e exames, um painel por medida na mesma linha do tempo, com suporte ventilatório e datas de TOT, TQT e extubação. Valores como foram digitados, com tabela; texto que não é número fica só na tabela. Leucócitos são levados a mil/mm³.
  - Sair da ficha com texto não salvo (link, menu ou “voltar”) abre uma janela: salvar e sair, continuar ou descartar. O texto não vai para o armazenamento do aparelho, então ainda se perde se o sistema encerrar a aba.
  - O dia do plantão, as colunas de exames e os dias de tubo e de internação mudam sozinhos à meia-noite (fuso de São Paulo). Com texto não salvo, o app pergunta antes de trocar o dia.
  - As escalas são lançadas numa janela por cima da ficha, sem sair dela; “Adicionar outra escala” abre a lista completa.
  - RASS, GCS-P, dor, MRC e IMS vêm das avaliações. DP, Cest e P/F são contas diretas, sem interpretação.
  - O nome do paciente não é guardado: sai uma linha em branco para preencher à mão.
- **Texto SBAR** (`/pacientes/:id/sbar`): SBAR já com leito, dia de internação, últimos resultados e o que está atrasado, para revisar e copiar.
- **Melhora ou piora**: `src/escalas/sentido.ts` diz se subir é bom ou ruim em cada escala, a partir do resumo de interpretação dela. RASS, Ramsay e WIfI ficam neutras. A diferença mínima aparece só onde a escala já cita a fonte (Perme e FSS-ICU).
- **Coordenação** (`/coordenacao`, exige verificação em duas etapas): cadastrar profissionais por e-mail e controlar papel e acesso (aba Equipe), conferir textos com a ficha oficial, editar o texto de cada item e opção das escalas (com motivo e histórico; pontos, faixas e número de itens não mudam), definir prazos de reavaliação, montar pacotes de escalas, ver o tempo de preenchimento e exportar para pesquisa.
- **Minha conta** (`/conta`): verificação em duas etapas por aplicativo autenticador. Quem ativa só acessa os dados com o código, e isso é garantido no banco. Celular perdido: um administrador remove o fator em Authentication → Users no painel do Supabase. Na mesma tela dá para trocar a senha (pede a atual) e sair dos outros aparelhos.
- **Sair** vale só para o aparelho em uso e funciona sem rede. Nesse caso o servidor não é avisado, mas a sessão some do aparelho.
- **Piloto**: roteiro em `docs/piloto.md`.

### Rede instável

- Falha ao verificar a sessão não tira ninguém da tela: o app avisa e tenta de novo quando a rede volta. Só vai para o login quem está mesmo sem sessão.
- Se a sessão for encerrada com o app aberto, a tela fica coberta e o app pede a senha (ou o código) da mesma pessoa; o que estava preenchido continua. Nada disso é gravado no aparelho. Sair em uma aba fecha as outras.
- As respostas ainda não salvas ficam num rascunho em `sessionStorage`, por profissional, paciente e escala, sem as observações. Some ao salvar, ao sair e quando outra pessoa entra na mesma aba.
- Cada avaliação nasce com um id no aparelho. Reenviar com o mesmo id confirma a gravação em vez de duplicar; se as respostas mudaram depois da primeira tentativa, o app avisa.

Os gráficos mostram a variação com sinal (+5, −2), mas não dizem se é melhora ou piora: em algumas escalas subir é bom (Perme, MRC), em outras é ruim (dor, risco). Medidas sem pontuação máxima (preensão em kg) não entram na visão combinada. Resultados por regra (CAM-ICU) aparecem em degraus, com o significado nas faixas.

## Banco

Projeto Supabase: **lourenco-jorge** (`yvvlxazvbkjhazkuagxg`, região São Paulo). As nove migrations abaixo já foram aplicadas nele em 21/12/2026, com os mesmos números de versão dos arquivos, e os avisos de segurança do Supabase ficaram sem pendências.

1. `20261221222051_avaliacoes.sql`: tabela `avaliacoes`.
2. `20261221222352_profissionais_pacientes.sql`: tabelas `profissionais` e `pacientes`, avaliação ligada ao paciente (`paciente_id`) e regras de acesso da equipe:
   - cada usuário novo do Supabase Auth ganha um cadastro em `profissionais` com `ativo = false`;
   - profissional ativo vê e cadastra todos os pacientes e avaliações da equipe (para acompanhar a evolução feita por colegas);
   - avaliação é gravada em nome de quem está logado e não é editada nem apagada pelo app; o prontuário não muda depois do cadastro;
   - avaliação com data no futuro é recusada.
3. `20261221222551_ajustes_seguranca.sql`: tira da API a função usada nas regras de acesso (fica no schema `privado`) e cria índices das chaves estrangeiras.

Da fase 1 (o site anterior também funciona com elas):

4. `20261221233054_seguranca_registro.sql`: a data de registro passa a ser só a do servidor; saem permissões que o app não usa.
5. `20261221233124_internacoes.sql`: tabelas `internacoes` e `altas_desfeitas`; cria uma internação para cada paciente existente e liga as avaliações a ela. As colunas antigas de `pacientes` ficam sincronizadas.
6. `20261221233132_resumo_pacientes.sql`: view `resumo_pacientes`, que respeita o RLS.
7. `20261221233148_anulacoes.sql`: tabela `anulacoes`, só de inserção.

Depois da fase 1:

8. `20261222000108_sugestoes.sql`: duas etapas, conferências, pacotes, prazos, painel da unidade, tempo de preenchimento e exportação. As ações da coordenação exigem o segundo fator.
9. `20261222001915_fichas_plantao.sql`: tabela `fichas_plantao`, só de inserção, e view `plantao_atual`.

`20261222233134_equipe.sql`, aplicada em 22/12/2026: aba Equipe e registro `mudancas_equipe`. Ela anda junto com a Edge Function `supabase/functions/equipe`, publicada com `verify_jwt = false`, porque quem confere o acesso é o banco. A chave secreta só existe dentro da função e só gera links. O link é pessoal, de uso único, e só sai para quem ainda não criou a senha.

`20261223131857_painel_rapido.sql`, aplicada em 23/12/2026: a tela Unidade responde rápido com muitas avaliações, com o mesmo resultado.

Antes da fase 1, os dados foram copiados para o schema `copia_antes_fase1`, que a API não expõe; apague-o quando a fase 1 estiver estável.

**Ainda não aplicada**, para alguns dias depois, com backup feito: `supabase/pendentes/etapa2_remover_colunas_antigas.sql`.

`supabase/testes/rodar.sh` aplica as migrations num Postgres local descartável (com um mínimo simulado do Supabase) e confere essas regras:

```bash
PGHOST=localhost PGUSER=postgres supabase/testes/rodar.sh
```

`supabase/testes/integracao.sh` roda o código do app contra PostgREST + Postgres locais, com o corte de 1.000 linhas da API (precisa do [PostgREST](https://github.com/PostgREST/postgrest/releases)):

```bash
PGHOST=127.0.0.1 PGPORT=5432 PGUSER=postgres POSTGREST=/caminho/postgrest supabase/testes/integracao.sh
```

### Backup

O plano gratuito do Supabase não tem backup automático. Em `supabase/backup/`:

- `fazer_backup.sh`: copia os dados para um arquivo cifrado. Não leva senhas nem segredos do autenticador.
- `testar_restauracao.sh`: restaura o arquivo num Postgres vazio e confere, tabela por tabela, se voltou tudo.
- `backup.yml.modelo`: rotina diária do GitHub Actions que faz os dois, guarda a cópia por 90 dias e abre um aviso se falhar.
- `LEIA-ME-repositorio.md`: passo a passo para ligar, acompanhar e abrir uma cópia.
- `montar_repositorio.sh <pasta>`: junta tudo na forma do repositório **privado** onde a rotina roda. Não use neste, que é público.

Para mudanças futuras no banco, crie uma migration nova em `supabase/migrations/` e aplique com `supabase db push` (a CLI reconhece as já aplicadas pelo número de versão).

### O que falta fazer no Supabase

1. ~~Criar o projeto~~ (feito: lourenco-jorge, São Paulo).
2. ~~Rodar as migrations~~ (feito).
3. Em Authentication → Sign In / Providers → Email: desligar o cadastro aberto (“Allow new users to sign up”), para só a coordenação criar usuários.
4. Em Authentication → URL Configuration: colocar o endereço do app em Site URL e incluir `https://<endereço do app>/redefinir-senha` em Redirect URLs.
5. Cadastrar cada profissional no app, em **Coordenação → Equipe**: escrever os e-mails, copiar a mensagem com o link e mandar a cada pessoa. O app não envia e-mail.
6. Para “Esqueci minha senha” funcionar para a equipe, configurar um servidor de e-mail próprio em Authentication → SMTP: o padrão do Supabase só entrega a membros da organização do projeto.
7. ~~Redirecionar qualquer caminho para `index.html`~~ (feito em `vercel.json`).
8. ~~Configurar as variáveis na hospedagem~~ (`.env.production` já traz a URL e a chave publicável). Nunca use a chave secreta ou `service_role` no front.

## Publicação (Vercel)

`vercel.json` define o build (roda os testes antes), as rotas e os cabeçalhos de segurança, e pede aos buscadores que não indexem o app. Para publicar: na Vercel, **Add New → Project**, importar `SoulBlack1/lourenco-jorge` e clicar em **Deploy**. O domínio próprio entra em **Settings → Domains**; os registros de DNS que a Vercel mostrar vão para o registrador. Depois, atualize o item 4 acima com o endereço final.

## Design

O app usa o [Astryx](https://astryx.atmeta.com), o design system aberto da Meta (em beta, por isso com versão fixa no `package.json`).

- `src/componentes/ui.tsx`: `Botao`, `Selo`, `Aviso`, `Filtro`, `Trilha`, `Vazio` e `Progresso`. As telas usam estas peças, e não o pacote direto.
- `src/tema/tema.ts`: liga cada papel do Astryx a uma cor de `src/estilos.css`. Depois de mudar: `npx @astryxdesign/cli@0.7.33 theme build src/tema/tema.ts`.
- `vite.podar-css.ts`: no build, tira do CSS do Astryx as regras de componentes que o app não usa.
- Continuam próprios: a régua das escalas, o resultado, a tabela de exames, os gráficos, a ficha impressa e os campos de formulário, todos com as mesmas cores e medidas.

## Checklist de prevenção de PAV

Fica preso a todo paciente em ventilação mecânica invasiva, sem botão para ligar ou desligar (`src/formularios/pav.ts`). Entra pela Ventilação da ficha (ou pelo tubo com data) e pelo cadastro; com tubo, só sai com a Data da EOT e a ventilação fora da VM; com traqueostomia, sai quando a ficha registra a ventilação fora da VM. A situação é calculada das fichas e gravada em `dados.pav`, sem migration. Vale um checklist por dia.

## Cartões do Plantão

Cada leito mostra oito números sempre na mesma posição (FR, FiO₂, PEEP, P/F, pH, lactato, RASS, IMS), da última ficha. Amarelo é fora da faixa, vermelho é crítico, e a seta repete isso sem depender da cor. Outros críticos aparecem abaixo. Valor de outro dia leva a data. As cores saem da mesma conta dos alertas da ficha (`src/lib/cartao-plantao.ts`). Não é monitor em tempo real.

## Gráficos: tudo junto

A aba **Tudo junto** cruza ventilação e exames na mesma linha do tempo, com combinações prontas (oxigenação, ácido-base, mecânica, perfusão e rim) ou medidas à escolha. Tocar num dia mostra todos os valores dele. Só dividem um quadro medidas de mesma unidade (PEEP, platô e DP; PCO₂ e PO₂): dois eixos no mesmo quadro criariam cruzamentos sem significado.

## Letreiro dos internados

Abaixo do topo, em todas as telas, passa uma fita com cada leito: dia de internação, suporte, RASS, IMS, valores críticos da última ficha e o que falta hoje. Tocar no leito abre a ficha. Roda sempre sozinho, mesmo com um paciente só ou com as animações desligadas no aparelho. Para com o mouse, com o teclado e no botão, e volta a andar ao recarregar. Atualiza a cada minuto e ao trocar de tela. Não leva iniciais, diagnóstico nem texto livre (`src/lib/letreiro.ts`), porque a tela fica à vista de quem passa.

## Ensino

Área de estudo em `/ensino`: fichas, aulas, perguntas, casos fictícios e uma prática por trilha (simulador do ventilador, treinador de gasometria, leitura de curvas). O conteúdo fica em `src/ensino/`, e todo item tem código (F01, GP12) e fonte. O progresso é guardado pelo código: ele não pode se repetir entre trilhas.

- **Liberação:** a trilha só aparece para a equipe depois que a coordenação confere o conteúdo e o id dela entra em `src/ensino/liberado.ts`. Antes disso, só quem coordena vê, com a marca "em revisão". Não libere por conta própria.
- **Contas:** curvas e simulador usam o modelo de `pulmao.ts` (um compartimento, paciente passivo). O treinador (`gasometria.ts`) sorteia os valores e só aceita os que combinam com o alerta da ficha de plantão. `conteudo.test.ts` confere os números citados no texto; ao mudar um exemplo, mude o teste.
- **Modos:** `modos.ts` simula os modos com esforço do paciente; `leitor.ts` sorteia traçados e só aceita os que mostram o que a pergunta pede.
- **Progresso:** só no aparelho, por pessoa. Nada vai para o banco.

## Demonstração no site

`/demonstracao` abre o mesmo app com pacientes inventados, em outra aba e sem banco: usa o back-end de demonstração, guarda só na aba (`sessionStorage`) e tem chaves próprias de rascunho e de saída. É decidido uma vez, ao abrir a página (`src/lib/simulacao.ts`), então uma página real nunca vira simulada. A moldura amarela e a tarja na impressão evitam confusão com pacientes reais.

## Migration à espera de autorização

- `20261222230000_faixas_e_exportacao.sql`: faixas da unidade e exportação FHIR. O site funciona sem ela; só essas duas funções avisam que falta aplicar.

Aplicadas em 23/12/2026: `20261223131854_ficha_atual.sql` (ficha atual é a do dia mais recente) e `20261223131857_painel_rapido.sql` (tela Unidade mais rápida, mesmo resultado), `20261223162749_edicoes_escala.sql` (textos das escalas editados pela coordenação, só inserção; cada edição muda a versão gravada nas avaliações, como `1.0.0+t12`, e o histórico mostra o texto da época) e `20261223162752_desfechos.sql` (tipo de desfecho de cada internação).
