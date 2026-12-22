-- Equipe: a coordenação cadastra profissionais, muda papel e liga ou desliga o acesso pelo app.
-- Só acrescenta; o site anterior continua funcionando. A conta em si é criada pela Edge Function `equipe`.
--
-- As funções com poder de dono ficam em `privado`; as de `public`, chamadas pela API, só repassam.

create table public.mudancas_equipe (
  id              uuid primary key default gen_random_uuid(),
  profissional_id uuid        not null references public.profissionais (id) on delete cascade,
  autor_id        uuid        not null references public.profissionais (id),
  acao            text        not null check (acao in ('cadastro', 'link')),
  depois          jsonb       not null default '{}',
  criado_em       timestamptz not null default now()
);
comment on table public.mudancas_equipe is 'Quem mudou nome, papel ou acesso de um profissional, ou gerou link de acesso. Só inserção.';
create index mudancas_equipe_profissional_idx on public.mudancas_equipe (profissional_id, criado_em desc);
create index mudancas_equipe_autor_idx on public.mudancas_equipe (autor_id);
alter table public.mudancas_equipe enable row level security;
revoke all on public.mudancas_equipe from anon, authenticated;
grant select on public.mudancas_equipe to authenticated;
create policy "coordenação lê mudanças da equipe" on public.mudancas_equipe for select to authenticated
  using ((select privado.coordenador_ativo()));

create function privado.exigir_coordenacao()
returns void language plpgsql stable security definer set search_path = ''
as $$
begin
  if not privado.coordenador_ativo() then
    raise exception 'Só a coordenação, com a verificação em duas etapas, pode fazer isso.' using errcode = 'insufficient_privilege';
  end if;
end;
$$;

-- `criou_senha` é falso até a pessoa abrir o link e definir a senha dela.
create function privado.listar_equipe()
returns table (id uuid, nome text, email text, papel text, ativo boolean, criado_em timestamptz, criou_senha boolean, ultimo_acesso timestamptz)
language plpgsql stable security definer set search_path = ''
as $$
begin
  perform privado.exigir_coordenacao();
  return query
    select p.id, p.nome, p.email, p.papel, p.ativo, p.criado_em, coalesce(u.encrypted_password, '') <> '', u.last_sign_in_at
    from public.profissionais p join auth.users u on u.id = p.id
    order by p.nome, p.email;
end;
$$;

create function privado.salvar_profissional(p_id uuid, p_nome text, p_papel text, p_ativo boolean)
returns void language plpgsql security definer set search_path = ''
as $$
declare
  atual public.profissionais;
begin
  perform privado.exigir_coordenacao();
  select * into atual from public.profissionais p where p.id = p_id for update;
  if not found then raise exception 'Profissional não encontrado.' using errcode = 'no_data_found'; end if;
  if length(btrim(coalesce(p_nome, ''))) not between 2 and 120 then
    raise exception 'O nome precisa ter de 2 a 120 letras.' using errcode = 'check_violation';
  end if;
  -- Assim sempre sobra pelo menos uma pessoa na coordenação: quem está fazendo a mudança.
  if p_id = (select auth.uid()) and (p_papel is distinct from atual.papel or p_ativo is distinct from atual.ativo) then
    raise exception 'Você não pode mudar o próprio papel nem o próprio acesso.' using errcode = 'check_violation';
  end if;
  update public.profissionais set nome = btrim(p_nome), papel = p_papel, ativo = p_ativo where id = p_id;
  insert into public.mudancas_equipe (profissional_id, autor_id, acao, depois)
  values (p_id, (select auth.uid()), 'cadastro', jsonb_build_object('nome', btrim(p_nome), 'papel', p_papel, 'ativo', p_ativo));
end;
$$;

-- Devolve o e-mail de quem ainda não criou a senha e registra o pedido. Quem já tem senha não recebe link da
-- coordenação: com ele, seria possível entrar e assinar avaliações no lugar da pessoa.
create function privado.autorizar_link(p_id uuid)
returns text language plpgsql security definer set search_path = ''
as $$
declare
  v_email text;
  v_senha text;
begin
  perform privado.exigir_coordenacao();
  select u.email, coalesce(u.encrypted_password, '') into v_email, v_senha
  from public.profissionais p join auth.users u on u.id = p.id where p.id = p_id and p.ativo;
  if v_email is null then raise exception 'Libere o acesso antes de gerar o link.' using errcode = 'check_violation'; end if;
  if v_senha <> '' then
    raise exception 'Esta pessoa já criou a senha dela.' using errcode = 'check_violation';
  end if;
  insert into public.mudancas_equipe (profissional_id, autor_id, acao) values (p_id, (select auth.uid()), 'link');
  return v_email;
end;
$$;

create function public.sou_coordenacao() returns boolean language sql stable security invoker set search_path = ''
  as $$ select privado.coordenador_ativo() $$;
create function public.listar_equipe()
returns table (id uuid, nome text, email text, papel text, ativo boolean, criado_em timestamptz, criou_senha boolean, ultimo_acesso timestamptz)
language sql stable security invoker set search_path = ''
  as $$ select * from privado.listar_equipe() $$;
create function public.salvar_profissional(p_id uuid, p_nome text, p_papel text, p_ativo boolean)
returns void language sql security invoker set search_path = ''
  as $$ select privado.salvar_profissional(p_id, p_nome, p_papel, p_ativo) $$;
create function public.autorizar_link(p_id uuid) returns text language sql security invoker set search_path = ''
  as $$ select privado.autorizar_link(p_id) $$;

revoke all on function privado.exigir_coordenacao(), privado.listar_equipe(), privado.salvar_profissional(uuid, text, text, boolean), privado.autorizar_link(uuid),
  public.sou_coordenacao(), public.listar_equipe(), public.salvar_profissional(uuid, text, text, boolean), public.autorizar_link(uuid)
  from public, anon, authenticated;
grant execute on function privado.listar_equipe(), privado.salvar_profissional(uuid, text, text, boolean), privado.autorizar_link(uuid),
  public.sou_coordenacao(), public.listar_equipe(), public.salvar_profissional(uuid, text, text, boolean), public.autorizar_link(uuid)
  to authenticated;
