-- PLAY 01: Lernstände online. Ein Familienkonto, je Bereich eine Zeile (z. B. pianova.caro).
-- Lesen und Schreiben kann nur das angemeldete Konto selbst, und immer nur seine eigenen Zeilen.
create table public.staende (
  konto uuid not null default auth.uid() references auth.users (id) on delete cascade,
  bereich text not null check (bereich ~ '^[a-z0-9.]{1,40}$'),
  daten jsonb not null check (jsonb_typeof(daten) = 'object' and octet_length(daten::text) < 1000000),
  fassung bigint not null default 1,
  schub text check (length(schub) <= 60),
  geaendert timestamptz not null default now(),
  primary key (konto, bereich)
);
-- Frühere Fassungen: eine je Stunde, dazu jede, nach der der Stand kleiner wurde. Die letzten 100 je Bereich
create table public.verlauf (
  id bigint generated always as identity primary key,
  konto uuid not null references auth.users (id) on delete cascade,
  bereich text not null,
  daten jsonb not null,
  fassung bigint not null,
  stand_von timestamptz not null,
  abgelegt timestamptz not null default now()
);
create index verlauf_konto_bereich on public.verlauf (konto, bereich, id desc);

alter table public.staende enable row level security;
alter table public.verlauf enable row level security;
revoke all on public.staende, public.verlauf from anon, authenticated;
grant select on public.staende, public.verlauf to authenticated;
grant insert (bereich, daten, schub), update (daten, schub) on public.staende to authenticated;
create policy "eigene lesen" on public.staende for select to authenticated using (konto = (select auth.uid()));
create policy "eigene anlegen" on public.staende for insert to authenticated with check (konto = (select auth.uid()));
create policy "eigene aendern" on public.staende for update to authenticated using (konto = (select auth.uid())) with check (konto = (select auth.uid()));
create policy "eigenen verlauf lesen" on public.verlauf for select to authenticated using (konto = (select auth.uid()));

-- Zählt die Fassung hoch und legt den alten Stand ab. Ein Neubeginn (neu ändert sich) wird immer abgelegt.
create function public.staende_ablegen() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  new.fassung := old.fassung + 1;
  new.geaendert := now();
  if old.daten is distinct from new.daten and (old.daten -> 'neu' is distinct from new.daten -> 'neu' or octet_length(new.daten::text) < octet_length(old.daten::text) or not exists (
    select 1 from public.verlauf v where v.konto = old.konto and v.bereich = old.bereich and v.abgelegt > now() - interval '1 hour')) then
    insert into public.verlauf (konto, bereich, daten, fassung, stand_von) values (old.konto, old.bereich, old.daten, old.fassung, old.geaendert);
    delete from public.verlauf v where v.konto = old.konto and v.bereich = old.bereich and v.id not in (
      select x.id from public.verlauf x where x.konto = old.konto and x.bereich = old.bereich order by x.id desc limit 100);
  end if;
  return new;
end $$;
revoke all on function public.staende_ablegen() from public, anon, authenticated;
create trigger staende_ablegen before update on public.staende for each row execute function public.staende_ablegen();
