-- ============================================================================
-- PharmaHome — script di installazione self-hosted
-- ============================================================================
-- Collaudato il 22/12/2026 su un progetto Supabase di staging/demo:
-- setup guidato, esecuzione di questo script, test di connessione,
-- registrazione, creazione casa, inserimento farmaco e invito funzionanti.
-- La sezione catalogo AIFA/barcode (tabella aifa_medicines, colonne
-- aic/gtin/lotto su medicines) è più recente: da ricollaudare su staging
-- (rieseguire lo script + import AIFA) prima di proporla agli utenti.
--
-- AGGIORNAMENTO di un'installazione esistente: rieseguire l'intero script
-- nel SQL Editor. È idempotente (create/alter ... if not exists, policy
-- ricreate) e aggiunge le nuove tabelle/colonne senza toccare i dati.
-- Vale anche per aggiornare il progetto demo.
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
--   * catalogo AIFA (aifa_medicines) in sola lettura per gli autenticati,
--     popolato solo dall'import ufficiale con service_role
--     (scripts/import-aifa.mjs); medicine_catalog resta per compatibilità
--     ma è deprecata e non più usata dal client;
--   * vincoli di base su lunghezze e quantità;
--   * nessun utente di test, nessun segreto.
-- ============================================================================

create extension if not exists pgcrypto;
-- Ricerca testuale parziale (ILIKE '%...%') su denominazione/principio
-- attivo del catalogo AIFA tramite indici trigram.
-- Su Supabase le estensioni vivono nello schema extensions: senza
-- qualifica l'indice trigram fallisce con errore 42704 (operator class
-- "gin_trgm_ops" does not exist), collaudato sul demo il 22 dic 2026.
-- Postgres non-Supabase: creare prima lo schema extensions oppure
-- rimuovere "with schema extensions" e il prefisso extensions. dagli
-- indici qui sotto.
create extension if not exists pg_trgm with schema extensions;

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
  house_id uuid not null references public.houses (id) on delete cascade,
  -- Codici da scansione barcode / catalogo AIFA (tutti facoltativi).
  -- aic: codice AIC a 9 cifre come testo (zero iniziale significativo).
  -- gtin: GTIN-14 da DataMatrix o EAN-13 retail. lotto: AI 10 o manuale.
  aic text check (aic ~ '^[0-9]{9}$'),
  gtin text check (gtin ~ '^[0-9]{13,14}$'),
  lotto text check (char_length(lotto) <= 50),
  -- Dal catalogo AIFA: codice ATC (classe terapeutica) e link al
  -- foglietto illustrativo ufficiale.
  codice_atc text check (char_length(codice_atc) <= 10),
  link_fi text check (char_length(link_fi) <= 500)
);

-- Upgrade per installazioni esistenti (medicines già creata senza le
-- colonne barcode): rieseguire lo script le aggiunge. Su installazioni
-- nuove questi alter sono no-op.
alter table public.medicines add column if not exists aic text check (aic ~ '^[0-9]{9}$');
alter table public.medicines add column if not exists gtin text check (gtin ~ '^[0-9]{12,14}$');
alter table public.medicines add column if not exists lotto text check (char_length(lotto) <= 50);
alter table public.medicines add column if not exists codice_atc text check (char_length(codice_atc) <= 10);
alter table public.medicines add column if not exists link_fi text check (char_length(link_fi) <= 500);
-- Origine catalogo/paese: farmaci di più paesi nella stessa casa.
alter table public.medicines add column if not exists catalog_id text check (char_length(catalog_id) <= 30);
alter table public.medicines add column if not exists country_code text check (char_length(country_code) <= 2);
alter table public.medicines add column if not exists national_code text check (char_length(national_code) <= 60);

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

-- DEPRECATA: catalogo suggerimenti popolato in passato dal client.
-- Sostituita da aifa_medicines (catalogo ufficiale AIFA); resta solo per
-- compatibilità con le installazioni esistenti, il client non la usa più.
create table if not exists public.medicine_catalog (
  id uuid primary key default gen_random_uuid(),
  name text unique not null check (char_length(name) <= 200),
  description text check (char_length(description) <= 500),
  category text,
  "quantityType" text,
  tags text[] not null default '{}'
);
-- Catalogo ufficiale AIFA delle confezioni (chiave: codice AIC a 9 cifre).
-- Popolato SOLO da scripts/import-aifa.mjs con la service_role key dal
-- terminale dell'utente (mai dal browser): nessuna policy di scrittura.
-- Fonte: https://drive.aifa.gov.it/farmaci/confezioni_fornitura.csv
-- (~160.000 confezioni, aggiornamento quotidiano dichiarato).
-- Dati AIFA con licenza CC BY 4.0: attribuzione obbligatoria (README).
create table if not exists public.aifa_medicines (
  aic text primary key check (aic ~ '^[0-9]{9}$'),
  denominazione text not null,
  descrizione text,
  forma text,
  principio_attivo text,
  titolare text,
  codice_atc text,
  fornitura text,
  link_fi text,
  link_rcp text,
  stato text,
  updated_at timestamptz not null default now()
);

-- Autocomplete per nome commerciale e per principio attivo.
create index if not exists aifa_medicines_denominazione_trgm_idx
  on public.aifa_medicines using gin (denominazione extensions.gin_trgm_ops);
create index if not exists aifa_medicines_principio_attivo_trgm_idx
  on public.aifa_medicines using gin (principio_attivo extensions.gin_trgm_ops);

-- ----------------------------------------------------------------------------
-- Multi-catalogo internazionale
-- ----------------------------------------------------------------------------
-- Più cataloghi attivi insieme (IT-AIFA, EU-EMA, US-FDA, ...), aggiungibili
-- in un secondo momento: rieseguire questo script (idempotente) e lanciare
-- lo script di import del catalogo dal terminale. Nessuna reinstallazione.
-- aifa_medicines resta per compatibilità/rollback; la fonte di lettura del
-- client è catalog_medicines.
create table if not exists public.installed_catalogs (
  catalog_id text primary key check (char_length(catalog_id) <= 30),
  country_code text not null check (char_length(country_code) <= 2),
  name text not null,
  source_url text,
  license text,
  row_count integer,
  imported_at timestamptz not null default now()
);

create table if not exists public.catalog_medicines (
  catalog_id text not null references public.installed_catalogs (catalog_id) on delete cascade,
  country_code text not null check (char_length(country_code) <= 2),
  national_code text not null check (char_length(national_code) <= 60),
  name text not null,
  description text,
  form text,
  active_ingredient text,
  holder text,
  codice_atc text,
  supply text,
  leaflet_url text,
  info_url text,
  status text,
  gtin text,
  extra jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now(),
  primary key (catalog_id, national_code)
);
create index if not exists catalog_medicines_name_trgm_idx
  on public.catalog_medicines using gin (name extensions.gin_trgm_ops);
create index if not exists catalog_medicines_ingredient_trgm_idx
  on public.catalog_medicines using gin (active_ingredient extensions.gin_trgm_ops);
create index if not exists catalog_medicines_gtin_idx
  on public.catalog_medicines (gtin) where gtin is not null;

-- Migrazione dati esistenti: catalogo AIFA già importato -> modello generico
-- (idempotente, non cancella aifa_medicines né i farmaci dell'utente).
insert into public.installed_catalogs (catalog_id, country_code, name, source_url, license, row_count)
select 'IT-AIFA', 'IT', 'AIFA — confezioni farmaci',
       'https://drive.aifa.gov.it/farmaci/confezioni_fornitura.csv',
       'CC BY 4.0 (attribuzione AIFA)', count(*) from public.aifa_medicines
having count(*) > 0
on conflict (catalog_id) do update set row_count = excluded.row_count, imported_at = now();

insert into public.catalog_medicines
  (catalog_id, country_code, national_code, name, description, form,
   active_ingredient, holder, codice_atc, supply, leaflet_url, info_url, status, updated_at)
select 'IT-AIFA', 'IT', aic, denominazione, descrizione, forma,
       principio_attivo, titolare, codice_atc, fornitura, link_fi, link_rcp, stato, updated_at
from public.aifa_medicines
on conflict (catalog_id, national_code) do update set
  name = excluded.name, description = excluded.description, form = excluded.form,
  active_ingredient = excluded.active_ingredient, holder = excluded.holder,
  codice_atc = excluded.codice_atc, supply = excluded.supply,
  leaflet_url = excluded.leaflet_url, info_url = excluded.info_url,
  status = excluded.status, updated_at = excluded.updated_at;

update public.medicines
set catalog_id = 'IT-AIFA', country_code = 'IT', national_code = aic
where aic is not null and catalog_id is null;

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

-- Lookup minimo username -> id per aggiungere membri a una casa.
-- security definer perché le RLS su app_users espongono solo sé stessi e
-- i co-membri: senza questa funzione un invitato non ancora membro sarebbe
-- invisibile. Espone SOLO id e username, mai email o altri dati, ed è
-- eseguibile solo da utenti autenticati.
-- TODO (fase successiva): inviti con accettazione (tabella house_invites
-- + RPC accetta/rifiuta) invece dell'aggiunta diretta per username, anche
-- per ridurre l'enumerazione degli username.
create or replace function public.lookup_user_by_username(p_username text)
returns table (id uuid, username text)
language sql
security definer
set search_path = public
stable
as $$
  select u.id, u.username
  from public.app_users u
  where u.username = p_username
  limit 1;
$$;

revoke all on function public.lookup_user_by_username(text) from public;
revoke all on function public.lookup_user_by_username(text) from anon;
grant execute on function public.lookup_user_by_username(text) to authenticated;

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
alter table public.aifa_medicines enable row level security;
alter table public.installed_catalogs enable row level security;
alter table public.catalog_medicines enable row level security;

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

-- medicine_catalog (deprecata): sola lettura per autenticati, nessuna
-- policy di scrittura. Il client non la usa più (suggerimenti da AIFA).
drop policy if exists "medicine_catalog_select_authenticated" on public.medicine_catalog;
create policy "medicine_catalog_select_authenticated"
  on public.medicine_catalog for select to authenticated
  using (true);

-- aifa_medicines: sola lettura per autenticati. Nessuna policy di
-- scrittura: scrive solo l'import con service_role (che bypassa le RLS),
-- eseguito dal terminale, mai dal browser.
drop policy if exists "aifa_medicines_select_authenticated" on public.aifa_medicines;
create policy "aifa_medicines_select_authenticated"
  on public.aifa_medicines for select to authenticated
  using (true);

-- Cataloghi generici: sola lettura per autenticati, scrive solo l'import
-- con service_role dal terminale.
drop policy if exists "installed_catalogs_select_authenticated" on public.installed_catalogs;
create policy "installed_catalogs_select_authenticated"
  on public.installed_catalogs for select to authenticated using (true);
drop policy if exists "catalog_medicines_select_authenticated" on public.catalog_medicines;
create policy "catalog_medicines_select_authenticated"
  on public.catalog_medicines for select to authenticated using (true);

-- ----------------------------------------------------------------------------
-- Privilegi (GRANT)
-- ----------------------------------------------------------------------------
-- Le RLS decidono quali righe sono visibili, ma servono anche i privilegi
-- di tabella: li dichiariamo esplicitamente invece di affidarsi ai default
-- del progetto. L'anonimo non ha alcun privilegio sui dati: il test di
-- connessione del setup guidato lo rileva come "tabelle presenti".
revoke all on all tables in schema public from anon;
revoke all on function public.is_house_member(uuid) from public;
revoke all on function public.is_house_owner(uuid) from public;
grant execute on function public.is_house_member(uuid) to authenticated;
grant execute on function public.is_house_owner(uuid) to authenticated;

grant select, insert, update on public.app_users to authenticated;
grant select, insert, update, delete on public.houses to authenticated;
grant select, insert, delete on public.house_members to authenticated;
grant select, insert, update, delete on public.medicines to authenticated;
grant select, insert, delete on public.waste_records to authenticated;
grant select on public.medicine_catalog to authenticated;
-- Difesa in profondità: anche se i privilegi di default del progetto
-- concedessero scritture ad authenticated/anon, qui le togliamo esplicite.
-- Sui cataloghi scrive solo service_role (import AIFA dal terminale).
revoke insert, update, delete, truncate, references, trigger
  on public.medicine_catalog from authenticated;
revoke all on public.aifa_medicines from anon;
revoke insert, update, delete, truncate, references, trigger
  on public.aifa_medicines from authenticated;
grant select on public.aifa_medicines to authenticated;
revoke all on public.installed_catalogs from anon;
revoke all on public.catalog_medicines from anon;
revoke insert, update, delete, truncate, references, trigger
  on public.installed_catalogs from authenticated;
revoke insert, update, delete, truncate, references, trigger
  on public.catalog_medicines from authenticated;
grant select on public.installed_catalogs to authenticated;
grant select on public.catalog_medicines to authenticated;
-- Nota: nessun grant DELETE su app_users (cancellazione account via Edge
-- Function con service_role, fase successiva) e nessun grant di scrittura
-- sui cataloghi (medicine_catalog deprecata, aifa_medicines da import).

-- ----------------------------------------------------------------------------
-- Verifica post-installazione (query di controllo, da eseguire a mano)
-- ----------------------------------------------------------------------------
-- 1) Le 7 tabelle esistono e hanno RLS attiva (atteso: 7 righe, true;
--    app_users, houses, house_members, medicines, waste_records,
--    medicine_catalog, aifa_medicines):
--    select relname, relrowsecurity from pg_class
--    where relnamespace = 'public'::regnamespace and relkind = 'r'
--    order by relname;
-- 2) Le policy sono solo per authenticated (atteso: nessuna riga con
--    roles contenente anon o public):
--    select tablename, policyname, roles, cmd from pg_policies
--    where schemaname = 'public' order by tablename, cmd;
-- 3) La RPC di lookup esiste ed è eseguibile solo da authenticated:
--    select proname from pg_proc
--    where pronamespace = 'public'::regnamespace
--      and proname = 'lookup_user_by_username';
-- 4) Colonne barcode su medicines e catalogo AIFA:
--    select column_name from information_schema.columns
--    where table_schema = 'public' and table_name = 'medicines'
--      and column_name in ('aic', 'gtin', 'lotto');  -- atteso: 3 righe
--    select count(*) from public.aifa_medicines;
--    -- atteso: 0 prima dell'import, ~160000 dopo scripts/import-aifa.mjs
-- 5) Test funzionale: registra un utente dall'app, crea una casa,
--    aggiungi un farmaco; registra un secondo utente e verifica che non
--    veda la casa del primo finché non viene aggiunto come membro.
-- 6) Impostazioni Auth consigliate (dashboard > Authentication):
--    Site URL e Redirect URLs sul dominio dell'app, conferma email
--    attiva, lunghezza minima password adeguata. Il login Google non è
--    mostrato dall'app: va configurato sul proprio progetto prima di
--    riabilitarlo nel codice.

-- ----------------------------------------------------------------------------
-- TODO aperti
-- ----------------------------------------------------------------------------
-- [ ] Ricollaudo su staging/demo della sezione AIFA/barcode: rieseguire
--     questo script, eseguire l'import AIFA e provare scansione/lookup.
-- [ ] Verificare struttura reale di waste_records e medicine_catalog.
-- [ ] Test RLS con tre attori: anonimo, utente A (casa 1), utente B
--     (casa 2): CRUD incrociati devono essere rifiutati; aifa_medicines
--     leggibile solo da autenticati e non scrivibile dal client.
-- [ ] Impostazioni Auth da verificare sul progetto di staging
--     (vedi sezione Verifica qui sopra), eventuale captcha.
-- [ ] Refresh periodico del catalogo AIFA (l'import è manuale e
--     idempotente: rieseguirlo aggiorna le confezioni).
-- [ ] Inviti con accettazione; cancellazione account via Edge Function;
--     foto su Storage privato.
