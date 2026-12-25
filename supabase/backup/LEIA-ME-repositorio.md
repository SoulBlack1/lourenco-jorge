# Backup do UTIfast

Todo dia, às 3h17 (o GitHub pode atrasar), a rotina copia o banco, cifra o arquivo, restaura num banco vazio, confere tabela por tabela e guarda a cópia por 90 dias. Ela só lê o banco do app.

**Este repositório precisa continuar privado.** Se virar público, a rotina para.

## Ligar (uma vez)

1. **Senha do banco.** No Supabase, projeto `lourenco-jorge`: Database → Settings → **Reset database password**. Crie uma só com letras e números e guarde num gerenciador de senhas. O app não usa essa senha, então nada sai do ar. Se você ligou outro programa direto ao banco, atualize a senha nele.
2. **Endereço do banco.** No topo do projeto, botão **Connect** → **Session pooler**. Copie o endereço (termina em `pooler.supabase.com:5432/postgres`) e troque `[YOUR-PASSWORD]` pela senha.
3. **Senha do backup.** Invente outra, com 16 letras ou mais, e guarde no gerenciador. **Sem ela, nenhuma cópia abre, e ninguém consegue recuperá-la.**
4. **Segredos.** Neste repositório: Settings → Secrets and variables → Actions → **New repository secret**. Crie dois:
   - `BANCO_URL`: o endereço do passo 2
   - `BACKUP_SENHA`: a senha do passo 3
5. **Primeira execução.** Actions → **Backup do banco** → **Run workflow**. Tem que terminar verde e com um arquivo em *Artifacts*.

Não cole essas senhas em conversa, e-mail ou arquivo do repositório.

## Acompanhar

- **Falhou:** a rotina abre um aviso em *Issues* com o link da execução. Procure a linha que começa com `ERRO`.
- **Uma vez por mês:** confira em Actions se há execução verde de hoje e baixe a cópia mais recente para outro lugar seguro. Se a rotina nem começar, ninguém é avisado.
- **`backup-NAO-CONFERIDO`:** a cópia foi feita, mas não passou na conferência. Não conte com ela.

## Abrir uma cópia

Baixe o artefato, extraia o `.zip` e, num computador com `gpg` (no Windows, Gpg4win):

```bash
gpg -o backup.tar -d utifast-AAAAMMDDTHHMMSSZ.tar.gpg
```

Dentro: `dados.dump` (tabelas, regras e funções), `usuarios.csv`, `gatilhos_auth.sql` e `contagens.csv`. O arquivo aberto tem dados de pacientes: apague depois de usar.

Para conferir num Postgres 17 vazio, que **não** seja o do Supabase:

```bash
PGHOST=localhost PGUSER=postgres BACKUP_SENHA='...' bash supabase/backup/testar_restauracao.sh arquivo.tar.gpg
```

## O que fica fora

- Senhas de login e autenticador: depois de uma restauração, cada pessoa redefine a senha.
- Configurações do painel do Supabase e a função `equipe` (o código dela está no repositório do app).
- O schema `copia_antes_fase1`, que é uma cópia antiga.

A restauração é testada todo dia num Postgres comum. Voltar os dados para um **projeto Supabase novo** ainda não foi ensaiado: faça esse ensaio antes de depender do app no hospital.
