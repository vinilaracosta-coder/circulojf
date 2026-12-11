-- =====================================================================
-- Area de alunos do Circulo de Estudos Psicanaliticos de Juiz de Fora
-- Cole este arquivo inteiro no Supabase: SQL Editor  New query  Run.
-- =====================================================================
-- Turmas: cada uma tem um codigo que os alunos usam para se cadastrar.
create table if not exists public.turmas (
  id uuid primary key default gen_random_uuid(),
  nome text not null,
  codigo text not null unique,
  criada_em timestamptz not null default now()
);
-- Perfil de cada pessoa cadastrada (aluno ou coordenacao).
create table if not exists public.perfis (
  id uuid primary key references auth.users on delete cascade,
  nome text not null default '',
  email text,
  turma_id uuid references public.turmas on delete set null,
  papel text not null default 'aluno' check (papel in ('aluno','coordenacao')),
  ativo boolean not null default true,
  criado_em timestamptz not null default now()
);
-- Modulos de cada turma (cada turma percorre os 6 modulos com seu proprio calendario).
create table if not exists public.modulos (
  id uuid primary key default gen_random_uuid(),
  turma_id uuid not null references public.turmas on delete cascade,
  numero int not null check (numero between 1 and 6),
  titulo text not null,
  descricao text,
  playlist text,              -- link ou id da playlist nao listada do YouTube
  unique (turma_id, numero)
);
-- Cronograma: um registro por encontro.
create table if not exists public.encontros (
  id uuid primary key default gen_random_uuid(),
  modulo_id uuid not null references public.modulos on delete cascade,
  data date not null,
  tema text,
  professor text,
  leitura text,
  video text
);
-- Textos do modulo: arquivo enviado (PDF) ou link externo.
create table if not exists public.textos (
  id uuid primary key default gen_random_uuid(),
  modulo_id uuid not null references public.modulos on delete cascade,
  encontro_id uuid references public.encontros on delete set null,
  titulo text not null,
  arquivo text,               -- caminho no Storage (bucket "textos")
  url text,                   -- ou um link externo
  ordem int not null default 0
);
-- Ajuste: professor(a) e video por encontro; arquivos por aula (pode rodar mais de uma vez)
alter table public.encontros add column if not exists professor text;
alter table public.encontros add column if not exists video text;
alter table public.textos add column if not exists encontro_id uuid references public.encontros on delete set null;
create index if not exists textos_encontro_idx on public.textos (encontro_id);
-- Funcoes de apoio as regras de acesso
create or replace function public.eh_coordenacao() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from perfis where id = auth.uid() and papel = 'coordenacao' and ativo)
$$;
create or replace function public.minha_turma() returns uuid
language sql stable security definer set search_path = public as $$
  select turma_id from perfis where id = auth.uid() and ativo
$$;
-- Ao criar uma conta, o codigo informado define a turma. Codigo errado = cadastro recusado.
create or replace function public.novo_usuario() returns trigger
language plpgsql security definer set search_path = public as $$
declare t uuid;
begin
  select id into t from turmas
   where upper(codigo) = upper(trim(new.raw_user_meta_data->>'codigo'));
  if t is null then
    raise exception 'codigo_invalido';
  end if;
  insert into perfis (id, nome, email, turma_id)
  values (new.id, coalesce(new.raw_user_meta_data->>'nome', ''), new.email, t);
  return new;
end $$;
drop trigger if exists ao_criar_usuario on auth.users;
create trigger ao_criar_usuario after insert on auth.users
for each row execute function public.novo_usuario();
-- Regras de acesso (Row Level Security)
alter table public.turmas    enable row level security;
alter table public.perfis    enable row level security;
alter table public.modulos   enable row level security;
alter table public.encontros enable row level security;
alter table public.textos    enable row level security;
drop policy if exists ver_a_propria_turma on public.turmas;
create policy ver_a_propria_turma on public.turmas for select to authenticated
  using (id = public.minha_turma() or public.eh_coordenacao());
drop policy if exists coordenacao_edita_turmas on public.turmas;
create policy coordenacao_edita_turmas on public.turmas for all to authenticated
  using (public.eh_coordenacao()) with check (public.eh_coordenacao());
drop policy if exists ver_o_proprio_perfil on public.perfis;
create policy ver_o_proprio_perfil on public.perfis for select to authenticated
  using (id = auth.uid() or public.eh_coordenacao());
drop policy if exists coordenacao_edita_perfis on public.perfis;
create policy coordenacao_edita_perfis on public.perfis for update to authenticated
  using (public.eh_coordenacao()) with check (public.eh_coordenacao());
drop policy if exists ver_modulos_da_turma on public.modulos;
create policy ver_modulos_da_turma on public.modulos for select to authenticated
  using (turma_id = public.minha_turma() or public.eh_coordenacao());
drop policy if exists coordenacao_edita_modulos on public.modulos;
create policy coordenacao_edita_modulos on public.modulos for all to authenticated
  using (public.eh_coordenacao()) with check (public.eh_coordenacao());
drop policy if exists ver_encontros_da_turma on public.encontros;
create policy ver_encontros_da_turma on public.encontros for select to authenticated
  using (public.eh_coordenacao() or exists (
    select 1 from public.modulos m where m.id = modulo_id and m.turma_id = public.minha_turma()));
drop policy if exists coordenacao_edita_encontros on public.encontros;
create policy coordenacao_edita_encontros on public.encontros for all to authenticated
  using (public.eh_coordenacao()) with check (public.eh_coordenacao());
drop policy if exists ver_textos_da_turma on public.textos;
create policy ver_textos_da_turma on public.textos for select to authenticated
  using (public.eh_coordenacao() or exists (
    select 1 from public.modulos m where m.id = modulo_id and m.turma_id = public.minha_turma()));
drop policy if exists coordenacao_edita_textos on public.textos;
create policy coordenacao_edita_textos on public.textos for all to authenticated
  using (public.eh_coordenacao()) with check (public.eh_coordenacao());
-- Arquivos (PDFs): bucket privado; pasta = id da turma
insert into storage.buckets (id, name, public) values ('textos', 'textos', false)
on conflict (id) do nothing;
drop policy if exists alunos_leem_pdfs_da_turma on storage.objects;
create policy alunos_leem_pdfs_da_turma on storage.objects for select to authenticated
  using (bucket_id = 'textos' and (
    public.eh_coordenacao() or (storage.foldername(name))[1] = public.minha_turma()::text));
drop policy if exists coordenacao_envia_pdfs on storage.objects;
create policy coordenacao_envia_pdfs on storage.objects for insert to authenticated
  with check (bucket_id = 'textos' and public.eh_coordenacao());
drop policy if exists coordenacao_apaga_pdfs on storage.objects;
create policy coordenacao_apaga_pdfs on storage.objects for delete to authenticated
  using (bucket_id = 'textos' and public.eh_coordenacao());
-- Permissoes de acesso as tabelas (as regras por turma continuam valendo)
grant usage on schema public to authenticated;
grant select on public.turmas, public.perfis, public.modulos, public.encontros, public.textos to authenticated;
grant insert, update, delete on public.turmas, public.modulos, public.encontros, public.textos to authenticated;
grant update on public.perfis to authenticated;
grant execute on function public.eh_coordenacao(), public.minha_turma() to authenticated;
-- Turmas iniciais (troque os codigos se quiser)
insert into public.turmas (nome, codigo) values
  ('Turma 2024', 'FREUD24'),
  ('Turma 2025', 'FREUD25'),
  ('Turma 2026', 'FREUD26')
on conflict (codigo) do nothing;
-- Cria os 6 modulos para cada turma que ainda nao os tem
insert into public.modulos (turma_id, numero, titulo)
select t.id, m.n, m.titulo from public.turmas t
cross join (values
  (1, U&'O surgimento da psican\00E1lise e a metapsicologia freudiana'),
  (2, U&'Psicopatologia psicanal\00EDtica'),
  (3, U&'Teoria da t\00E9cnica'),
  (4, U&'Psican\00E1lise e cultura'),
  (5, U&'Metapsicologias p\00F3s-freudianas'),
  (6, U&'T\00F3picos de aprofundamento em psican\00E1lise')
) as m(n, titulo)
on conflict (turma_id, numero) do nothing;
-- Depois de criar a sua propria conta no site, torne-a coordenacao:
-- update public.perfis set papel = 'coordenacao' where email = 'SEU-EMAIL-AQUI';

-- =====================================================================
-- Clinica escola (o mesmo conteudo de ajuste-clinica.sql)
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
