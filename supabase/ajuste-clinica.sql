-- =====================================================================
-- Clinica escola: prontuarios dos casos atendidos pelos alunos
-- Cole este arquivo inteiro no Supabase: SQL Editor > New query > Run.
-- Pode rodar mais de uma vez sem problema.
--
-- Quem ve o que (regras de acesso, conferidas pelo proprio banco):
--   * o aluno marcado na clinica escola ve, cria e edita SO os proprios casos;
--   * a coordenacao ve todos os casos (so leitura), para o relatorio;
--   * ninguem mais ve nada (nem outros alunos, nem visitantes do site).
--   * se a coordenacao desmarcar o aluno, ele deixa de ver os casos,
--     mas os registros ficam guardados para a coordenacao.
-- =====================================================================

-- 1) Marca "atende na clinica escola" no cadastro do aluno
alter table public.perfis add column if not exists clinica boolean not null default false;

create or replace function public.atende_clinica() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from perfis where id = auth.uid() and clinica and ativo)
$$;

-- 2) Casos (um por paciente)
create table if not exists public.casos (
  id uuid primary key default gen_random_uuid(),
  aluno_id uuid not null default auth.uid() references public.perfis on delete cascade,
  paciente text not null,
  idade int check (idade between 0 and 120),
  inicio date,
  encerrado boolean not null default false,
  criado_em timestamptz not null default now()
);
create index if not exists casos_aluno_idx on public.casos (aluno_id);

-- 3) Sessoes realizadas (uma por data marcada no calendario)
create table if not exists public.sessoes (
  id uuid primary key default gen_random_uuid(),
  caso_id uuid not null references public.casos on delete cascade,
  data date not null,
  sintese text,
  assunto text,     -- assunto central
  escuta text,      -- como tenho escutado o caso (nosografia psicanalitica)
  leituras text,
  criado_em timestamptz not null default now()
);
create index if not exists sessoes_caso_idx on public.sessoes (caso_id, data);

-- 4) Regras de acesso (Row Level Security)
alter table public.casos   enable row level security;
alter table public.sessoes enable row level security;

drop policy if exists aluno_gerencia_seus_casos on public.casos;
create policy aluno_gerencia_seus_casos on public.casos for all to authenticated
  using (aluno_id = auth.uid() and public.atende_clinica())
  with check (aluno_id = auth.uid() and public.atende_clinica());

drop policy if exists coordenacao_le_casos on public.casos;
create policy coordenacao_le_casos on public.casos for select to authenticated
  using (public.eh_coordenacao());

drop policy if exists aluno_gerencia_suas_sessoes on public.sessoes;
create policy aluno_gerencia_suas_sessoes on public.sessoes for all to authenticated
  using (public.atende_clinica() and exists (
    select 1 from public.casos c where c.id = caso_id and c.aluno_id = auth.uid()))
  with check (public.atende_clinica() and exists (
    select 1 from public.casos c where c.id = caso_id and c.aluno_id = auth.uid()));

drop policy if exists coordenacao_le_sessoes on public.sessoes;
create policy coordenacao_le_sessoes on public.sessoes for select to authenticated
  using (public.eh_coordenacao());

-- 5) Permissoes: visitantes sem login nao tocam nessas tabelas
revoke all on public.casos, public.sessoes from anon;
grant select, insert, update, delete on public.casos, public.sessoes to authenticated;
grant execute on function public.atende_clinica() to authenticated;
