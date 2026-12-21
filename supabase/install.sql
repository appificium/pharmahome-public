-- ============================================================================
-- PharmaHome — script di installazione self-hosted (BOZZA, Fase 1 sicurezza)
-- ============================================================================
-- ATTENZIONE: bozza di lavoro, NON ancora applicata né verificata su un
-- database reale. Da collaudare su un progetto Supabase di staging nuovo,
-- con test di accesso anonimo e incrociato tra utenti di case diverse,
-- prima di proporla agli utenti.
--
-- Modello: ogni utente crea il proprio progetto Supabase e esegue questo
-- script nel SQL Editor. I dati restano sul suo progetto.
--
-- Basato sullo schema noto dagli script storici del repository
-- (supabase_schema.sql, setup_triggers.sql) e dalle colonne usate da
-- services/storage.ts. Dove la struttura reale è sconosciuta ci sono TODO
-- espliciti: non inventare, verificare prima sul progetto esistente.
--
-- Differenze rispetto agli script storici:
--   * niente policy "public using (true)": accesso solo a utenti
--     autenticati e, per i dati di casa, solo ai membri della casa;
--   * app_users senza colonna password (l'autenticazione è Supabase Auth)
--     e senza tier modificabile dal client;
--   * medicine_catalog in sola lettura per gli autenticati (in futuro
--     sostituito dal catalogo AIFA; la scrittura dal client è chiusa
--     perché permetteva di avvelenare i suggerimenti per tutti);
--   * vincoli di base su lunghezze e quantità;
--   * nessun utente di test, nessun segreto.
-- ============================================================================

create extension if not exists pgcrypto;

-- ----------------------------------------------------------------------------
-- Tabelle
-- ----------------------------------------------------------------------------

-- Profilo applicativo collegato a auth.users. Niente password: la gestisce
-- Supabase Auth. Niente subscription_tier modificabile dal client: nel
-- modello self-hosted i tier non servono; se un domani servisse un piano,
-- la colonna andrà aggiunta con protezione lato server (trigger/webhook).
create table if not exists public.app_users (
  id uuid primary key references auth.users (id) on delete cascade,
  username text unique not null check (char_length(username) between 3 and 50),
  created_at timestamptz not null default now()
);

create table if not exists public.houses (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 1 and 100),
  owner_id uuid not null references public.app_users (id),
  created_at bigint not null default (extract(epoch from now()) * 1000)::bigint
);

create table if not exists public.house_members (
  id uuid primary key default gen_random_uuid(),
  house_id uuid not null references public.houses (id) on delete cascade,
  user_id uuid not null references public.app_users (id) on delete cascade,
  unique (house_id, user_id)
);

-- Colonne camelCase tra virgolette come nello schema storico, perché il
-- client (services/storage.ts) le usa così. TODO: valutare in una fase
-- successiva la rinomina in snake_case con migrazione dedicata.
create table if not exists public.medicines (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 1 and 200),
  description text check (char_length(description) <= 500),
  "expiryDate" date,
  tags text[] not null default '{}',
  "addedAt" bigint,
  quantity integer not null default 0 check (quantity between 0 and 10000),
  "quantityType" text,
  category text,
  "isPediatric" boolean not null default false,
  -- TODO: foto base64 nel DB solo come transizione; obiettivo Storage
  -- privato con URL firmati e limite di dimensione.
  image text,
  location text check (char_length(location) <= 100),
  house_id uuid not null references public.houses (id) on delete cascade
  -- TODO (Fase AIFA/barcode): aggiungere colonne nullable aic, lotto, gtin.
);

-- TODO: waste_records e medicine_catalog esistono sul progetto attuale ma
-- non hanno script nel repository. Le definizioni qui sotto sono dedotte
-- dalle colonne usate in services/storage.ts e types.ts e VANNO verificate
-- contro la struttura reale prima dell'uso:
--   select table_name, column_name, data_type
--   from information_schema.columns
--   where table_schema = 'public' order by table_name, ordinal_position;
create table if not exists public.waste_records (
  id uuid primary key default gen_random_uuid(),
  "medicineName" text not null check (char_length("medicineName") <= 200),
  category text,
  quantity integer not null default 0 check (quantity between 0 and 10000),
  "quantityType" text,
  "removedAt" bigint not null,
  reason text not null check (reason in ('FINISHED', 'WASTED')),
  "houseId" uuid not null references public.houses (id) on delete cascade
);

create table if not exists public.medicine_catalog (
  id uuid primary key default gen_random_uuid(),
  name text unique not null check (char_length(name) <= 200),
  description text check (char_length(description) <= 500),
  category text,
  "quantityType" text,
  tags text[] not null default '{}'
);
-- TODO (Fase AIFA): sostituire medicine_catalog con una tabella
-- aifa_medicines alimentata dall'import ufficiale AIFA (chiave: codice
-- AIC), sola lettura per gli autenticati, scrittura solo da import.

-- ----------------------------------------------------------------------------
-- Funzioni di supporto per le policy
-- ----------------------------------------------------------------------------

-- True se l'utente corrente è membro della casa indicata.
-- security definer per evitare ricorsione RLS su house_members.
create or replace function public.is_house_member(p_house_id uuid)
returns boolean
language sql
security definer
set search_path = public
stable
as $$
  select exists (
    select 1
    from public.house_members hm
    where hm.house_id = p_house_id
      and hm.user_id = auth.uid()
  );
$$;

-- True se l'utente corrente è proprietario della casa indicata.
create or replace function public.is_house_owner(p_house_id uuid)
returns boolean
language sql
security definer
set search_path = public
stable
as $$
  select exists (
    select 1
    from public.houses h
    where h.id = p_house_id
      and h.owner_id = auth.uid()
  );
$$;

-- Profilo automatico alla registrazione (Supabase Auth).
-- TODO: gestire username già preso con messaggio chiaro invece di far
-- fallire la registrazione; valutare inviti via email/link al posto
-- dello username per evitare enumerazione utenti.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer set search_path = public
as $$
begin
  insert into public.app_users (id, username)
  values (
    new.id,
    coalesce(new.raw_user_meta_data ->> 'username',
             'user_' || substr(new.id::text, 1, 8))
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

-- ----------------------------------------------------------------------------
-- Row Level Security
-- ----------------------------------------------------------------------------
-- Principio: anonimo = nessun accesso ai dati. Autenticato = solo le
-- proprie case e quelle di cui è membro.

alter table public.app_users enable row level security;
alter table public.houses enable row level security;
alter table public.house_members enable row level security;
alter table public.medicines enable row level security;
alter table public.waste_records enable row level security;
alter table public.medicine_catalog enable row level security;

-- app_users: leggo il mio profilo e quelli dei co-membri delle mie case
-- (serve per mostrare i nomi dei membri). Nessuna lettura pubblica.
-- TODO: valutare una vista/RPC che esponga solo id e username.
drop policy if exists "app_users_select_self_or_comember" on public.app_users;
create policy "app_users_select_self_or_comember"
  on public.app_users for select to authenticated
  using (
    id = auth.uid()
    or exists (
      select 1
      from public.house_members mine
      join public.house_members theirs
        on theirs.house_id = mine.house_id
      where mine.user_id = auth.uid()
        and theirs.user_id = public.app_users.id
    )
  );

drop policy if exists "app_users_insert_own" on public.app_users;
create policy "app_users_insert_own"
  on public.app_users for insert to authenticated
  with check (id = auth.uid());

drop policy if exists "app_users_update_own" on public.app_users;
create policy "app_users_update_own"
  on public.app_users for update to authenticated
  using (id = auth.uid())
  with check (id = auth.uid());
-- Nessuna policy DELETE: la cancellazione account andrà fatta da una
-- Edge Function con service_role che rimuove anche auth.users.

-- houses: vedo le case di cui sono membro; creo case come owner;
-- modifico/cancello solo le mie.
drop policy if exists "houses_select_member" on public.houses;
create policy "houses_select_member"
  on public.houses for select to authenticated
  using (public.is_house_member(id) or owner_id = auth.uid());

drop policy if exists "houses_insert_own" on public.houses;
create policy "houses_insert_own"
  on public.houses for insert to authenticated
  with check (owner_id = auth.uid());

drop policy if exists "houses_update_owner" on public.houses;
create policy "houses_update_owner"
  on public.houses for update to authenticated
  using (owner_id = auth.uid())
  with check (owner_id = auth.uid());

drop policy if exists "houses_delete_owner" on public.houses;
create policy "houses_delete_owner"
  on public.houses for delete to authenticated
  using (owner_id = auth.uid());

-- house_members: vedo i membri delle mie case; aggiungo/rimuovo membri
-- solo se sono owner della casa; posso sempre rimuovere me stesso.
-- TODO (fase successiva): inviti con accettazione (tabella house_invites
-- + RPC accetta/rifiuta) invece dell'aggiunta diretta per username.
-- Nota: alla creazione di una casa, l'owner deve potersi inserire come
-- membro: la policy insert lo consente perché is_house_owner è vera.
drop policy if exists "house_members_select_member" on public.house_members;
create policy "house_members_select_member"
  on public.house_members for select to authenticated
  using (public.is_house_member(house_id) or user_id = auth.uid());

drop policy if exists "house_members_insert_owner" on public.house_members;
create policy "house_members_insert_owner"
  on public.house_members for insert to authenticated
  with check (public.is_house_owner(house_id));

drop policy if exists "house_members_delete_owner_or_self" on public.house_members;
create policy "house_members_delete_owner_or_self"
  on public.house_members for delete to authenticated
  using (public.is_house_owner(house_id) or user_id = auth.uid());

-- medicines: CRUD solo dentro le case di cui sono membro.
drop policy if exists "medicines_select_member" on public.medicines;
create policy "medicines_select_member"
  on public.medicines for select to authenticated
  using (public.is_house_member(house_id));

drop policy if exists "medicines_insert_member" on public.medicines;
create policy "medicines_insert_member"
  on public.medicines for insert to authenticated
  with check (public.is_house_member(house_id));

drop policy if exists "medicines_update_member" on public.medicines;
create policy "medicines_update_member"
  on public.medicines for update to authenticated
  using (public.is_house_member(house_id))
  with check (public.is_house_member(house_id));

drop policy if exists "medicines_delete_member" on public.medicines;
create policy "medicines_delete_member"
  on public.medicines for delete to authenticated
  using (public.is_house_member(house_id));

-- waste_records: come medicines, chiave casa in "houseId".
drop policy if exists "waste_records_select_member" on public.waste_records;
create policy "waste_records_select_member"
  on public.waste_records for select to authenticated
  using (public.is_house_member("houseId"));

drop policy if exists "waste_records_insert_member" on public.waste_records;
create policy "waste_records_insert_member"
  on public.waste_records for insert to authenticated
  with check (public.is_house_member("houseId"));

drop policy if exists "waste_records_delete_member" on public.waste_records;
create policy "waste_records_delete_member"
  on public.waste_records for delete to authenticated
  using (public.is_house_member("houseId"));

-- medicine_catalog: sola lettura per autenticati. Nessuna policy di
-- scrittura: scrive solo service_role (import AIFA in futuro). Il client
-- attuale chiama ancora addToCatalog: quella chiamata fallirà in modo
-- silenzioso (già gestita con console.warn) e andrà rimossa quando
-- arriverà il catalogo AIFA.
drop policy if exists "medicine_catalog_select_authenticated" on public.medicine_catalog;
create policy "medicine_catalog_select_authenticated"
  on public.medicine_catalog for select to authenticated
  using (true);

-- ----------------------------------------------------------------------------
-- TODO aperti prima di considerarlo lo script di installazione definitivo
-- ----------------------------------------------------------------------------
-- [ ] Verificare struttura reale di waste_records e medicine_catalog.
-- [ ] Test RLS con tre attori: anonimo, utente A (casa 1), utente B
--     (casa 2): CRUD incrociati devono essere rifiutati.
-- [ ] Impostazioni Auth consigliate da documentare nella guida:
--     conferma email attiva, lunghezza minima password, redirect URL
--     ristretti, eventuale captcha.
-- [ ] Tabella aifa_medicines + import catalogo AIFA.
-- [ ] Inviti con accettazione; cancellazione account via Edge Function;
--     foto su Storage privato.
