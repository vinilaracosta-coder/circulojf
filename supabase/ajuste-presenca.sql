-- =====================================================================
-- Presenca nas aulas: cada aluno marca a propria presenca
-- so no dia da aula e durante o horario dela (horario de Brasilia).
-- Cole este arquivo inteiro no Supabase: SQL Editor > New query > Run.
-- Pode rodar mais de uma vez sem problema.
-- =====================================================================

-- 1) Horario de cada aula (padrao: 19h as 22h; a coordenacao pode mudar por aula)
alter table public.encontros add column if not exists hora_inicio time not null default '19:00';
alter table public.encontros add column if not exists hora_fim    time not null default '22:00';
alter table public.encontros drop constraint if exists encontros_horario_check;
alter table public.encontros add constraint encontros_horario_check check (hora_fim > hora_inicio);

-- 2) Presencas (uma por aluno por aula)
create table if not exists public.presencas (
  id uuid primary key default gen_random_uuid(),
  encontro_id uuid not null references public.encontros on delete cascade,
  aluno_id uuid not null default auth.uid() references public.perfis on delete cascade,
  marcada_em timestamptz not null default now(),       -- hora do servidor, o aluno nao escolhe
  registrada_por uuid default auth.uid() references public.perfis on delete set null,
  unique (encontro_id, aluno_id)
);
create index if not exists presencas_aluno_idx on public.presencas (aluno_id);

-- 3) A marcacao esta aberta? (aula da turma do aluno, hoje, dentro do horario, nao e feriado)
create or replace function public.presenca_aberta(eid uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1
      from encontros e
      join modulos m on m.id = e.modulo_id
     where e.id = eid
       and m.turma_id = public.minha_turma()          -- minha_turma() ja exige cadastro ativo
       and coalesce(e.tema, '') not ilike 'feriado%'
       and (now() at time zone 'America/Sao_Paulo') >= (e.data + e.hora_inicio)
       and (now() at time zone 'America/Sao_Paulo') <  (e.data + e.hora_fim)
  )
$$;

-- Hora oficial do servidor, para a tela nao depender do relogio do celular do aluno
create or replace function public.hora_servidor() returns timestamptz
language sql stable as $$ select now() $$;

-- 4) Regras de acesso (Row Level Security)
alter table public.presencas enable row level security;

drop policy if exists aluno_ve_suas_presencas on public.presencas;
create policy aluno_ve_suas_presencas on public.presencas for select to authenticated
  using (aluno_id = auth.uid() or public.eh_coordenacao());

-- O aluno so consegue gravar a propria presenca, e so com a aula aberta.
-- A coordenacao pode lancar presenca a qualquer momento (ex.: aluno que esqueceu de marcar).
drop policy if exists marcar_presenca on public.presencas;
create policy marcar_presenca on public.presencas for insert to authenticated
  with check (
    public.eh_coordenacao()
    or (aluno_id = auth.uid() and registrada_por = auth.uid() and public.presenca_aberta(encontro_id))
  );

-- So a coordenacao apaga (corrigir um lancamento). Ninguem edita: apaga e lanca de novo.
drop policy if exists coordenacao_apaga_presenca on public.presencas;
create policy coordenacao_apaga_presenca on public.presencas for delete to authenticated
  using (public.eh_coordenacao());

-- 5) Permissoes: so as colunas encontro_id e aluno_id podem ser enviadas;
--    marcada_em e registrada_por sao sempre preenchidas pelo servidor.
revoke all on public.presencas from anon, authenticated;
grant select, delete on public.presencas to authenticated;
grant insert (encontro_id, aluno_id) on public.presencas to authenticated;
grant execute on function public.presenca_aberta(uuid), public.hora_servidor() to authenticated;

notify pgrst, 'reload schema';
