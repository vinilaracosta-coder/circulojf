-- Ajuste: professor(a) e video por encontro; arquivos por aula (pode rodar mais de uma vez)
alter table public.encontros add column if not exists professor text;
alter table public.encontros add column if not exists video text;
alter table public.textos add column if not exists encontro_id uuid references public.encontros on delete set null;
create index if not exists textos_encontro_idx on public.textos (encontro_id);
