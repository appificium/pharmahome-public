# PharmaHome

Gestione dell'armadietto dei medicinali di casa: inventario condiviso con la
famiglia, scadenze, storico smaltimento, multilingua (IT/RU/EN).
I farmaci si aggiungono anche scansionando il codice sulla confezione
(DataMatrix GS1, bollino Code 32, EAN-13/UPC-A) con riconoscimento dai
cataloghi ufficiali importati (Italia AIFA, Europa EMA, USA openFDA),
anche di più paesi insieme nella stessa casa: famiglie internazionali ed
expat hanno spesso farmaci di paesi diversi in armadietto.

PharmaHome è pensata per il **self-hosting con modello ibrido**: chi
scarica la repo la mette sulla propria VPS (es. Hostinger), configura una
volta il proprio progetto [Supabase](https://supabase.com) **lato server** e
invita i familiari con il link del sito: loro si registrano e vedono le case
condivise, senza configurare nessun database sul telefono. La stessa
istanza può ospitare più famiglie (hosted multi-tenant, isolamento per casa
via Row Level Security) per chi non vuole crearsi un proprio Supabase:
vedi [docs/HOSTED.md](docs/HOSTED.md). Nessun pagamento è integrato.
Nessuna chiave API di terze parti è richiesta e nessuna foto viene inviata a
servizi di intelligenza artificiale.

## Configurazione lato server (consigliata)

1. Crea un progetto Supabase e nel **SQL Editor** esegui
   `supabase/install.sql`.
2. Copia `.env.example` in `.env` accanto a `docker-compose.yml` e compila
   `SUPABASE_URL` (Settings > Data API, senza `/rest/v1/`) e
   `SUPABASE_PUBLISHABLE_KEY` (Settings > API Keys: Publishable key
   `sb_publishable_...` o legacy anon public). Mai `service_role` o
   `sb_secret_...`: il container rifiuta di pubblicare una chiave segreta.
3. Facoltativo: `PHARMAHOME_INSTANCE_NAME` (nome istanza),
   `PHARMAHOME_ALLOW_SIGNUPS` (`true`/`false`),
   `PHARMAHOME_HOSTED_MODE` (`true` se ospiti altre famiglie).
4. `docker compose up -d --build`: all'avvio il container genera la
   configurazione pubblica del browser dalle variabili d'ambiente, quindi
   ogni browser, anche in incognito, apre la stessa istanza e va diretto
   al login. Per cambiare database basta modificare `.env` e riavviare il
   container, senza rebuild.

Precedenza della configurazione: **server > setup guidato nel browser >
variabili build-time** `VITE_SUPABASE_URL` / `VITE_SUPABASE_ANON_KEY`.

### Invitare i familiari

Con la configurazione lato server il flusso è: invii ai familiari il link
del sito (in app: gestione membri > **Copia link del sito**), loro si
registrano scegliendo uno username, te lo comunicano e tu li aggiungi alla
casa dalla gestione membri. Da quel momento vedono gli stessi farmaci.

## Primo avvio senza server: setup guidato (fallback)

Se il server non è configurato, al primo avvio l'app mostra una schermata
di setup guidata per collegare un Supabase nel browser:

1. Crea un progetto Supabase gratuito su [database.new](https://database.new).
2. Nel **SQL Editor** del progetto esegui `supabase/install.sql`
   (l'app offre un pulsante per copiarlo).
3. In Supabase copia **Project URL** da **Settings > Data API** (forma
   `https://<ref>.supabase.co`, senza `/rest/v1/`) e la chiave pubblica da
   **Settings > API Keys**: **Publishable key** (`sb_publishable_...`) oppure
   legacy **anon public**. Incollali nel setup. Non usare mai la
   `service_role` o una chiave `sb_secret_...`.
4. Premi **Testa connessione**: l'app verifica progetto, chiave e tabelle,
   poi salva la configurazione solo nel browser (localStorage).

Per cambiare o scollegare il database del browser: menu impostazioni >
**Cambia database**, oppure apri l'app con `?setup=1`. Se l'istanza è
configurata lato server, quella configurazione ha precedenza e il cambio
database nel browser non è proposto.

## Catalogo farmaci AIFA e scansione barcode (facoltativo)

Dopo aver eseguito `supabase/install.sql`, puoi importare il catalogo
ufficiale AIFA delle confezioni (~160.000 confezioni, CSV da ~79 MB) nella
tabella `aifa_medicines` del tuo progetto. Serve per riconoscere il farmaco
dalla scansione e per i suggerimenti mentre scrivi il nome; senza import
l'app funziona lo stesso con inserimento manuale (la scansione precompila
comunque codice AIC, lotto e scadenza letti dal codice).

Dal terminale, nella cartella del progetto:

```bash
SUPABASE_URL=https://<ref>.supabase.co \
SUPABASE_SERVICE_ROLE_KEY=<service_role> \
npm run import:aifa
```

La chiave `service_role` (o `sb_secret_...`, Supabase > Settings > API
Keys) bypassa le protezioni del database: usala **solo in questo comando da
terminale**, mai nel browser e mai committata. Lo script è idempotente
(upsert per codice AIC): rieseguirlo aggiorna il catalogo. AIFA dichiara un
aggiornamento quotidiano della fonte: un refresh periodico (es. mensile) è
consigliato. Opzioni utili: `--dry-run` (prova senza scrivere),
`--limit N`, `--file <path>` (CSV già scaricato), `--url <url>`.

Note sui codici:

- Il **GTIN non contiene il codice AIC**: da un EAN-13 retail non si può
  risalire al farmaco. L'AIC si legge dal bollino farmaceutico (Code 32 o
  in chiaro `A` + 9 cifre) e dal nuovo **DataMatrix GS1** (DM 6/3/2025,
  obbligatorio dal 9/2/2027), dove è l'Application Identifier **716**;
  dallo stesso DataMatrix l'app legge anche lotto (AI 10) e scadenza
  (AI 17). Il numero seriale (AI 21) non viene mai salvato.
- Se il catalogo non è importato, o l'AIC non è nel catalogo, l'app lo
  segnala e precompila comunque AIC/lotto/scadenza: nome e descrizione si
  inseriscono a mano.
- Aggiornamento di un'installazione esistente: riesegui
  `supabase/install.sql` (idempotente, aggiunge tabella e colonne senza
  toccare i dati), poi l'import qui sopra.

Dal catalogo, il campo "A cosa serve?" viene precompilato con la classe
terapeutica ricavata dal codice ATC (classificazione OMS, nomi italiani
dei gruppi come usati da AIFA; tabella statica in `services/atc.ts`) più
il principio attivo, sempre modificabile: non è l'indicazione ufficiale,
per la quale dal form e dalla scheda farmaco si apre il foglietto
illustrativo AIFA (campo LINK_FI del catalogo, solo URL HTTPS su domini
AIFA).

Attribuzione: dati del catalogo da
[AIFA — Agenzia Italiana del Farmaco](https://www.aifa.gov.it),
fonte <https://drive.aifa.gov.it/farmaci/confezioni_fornitura.csv>,
licenza [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/deed.it).

## Multi-catalogo internazionale

Più cataloghi possono essere attivi insieme e aggiunti **in un secondo
momento senza reinstallare**: riesegui `supabase/install.sql` (idempotente,
migra i dati AIFA esistenti nel modello generico senza cancellarli) e
lancia lo script di import del nuovo catalogo dal terminale. In app:
impostazioni > **Cataloghi farmaci** per vedere gli installati e scegliere
quali usare nella ricerca. Ogni farmaco salvato ricorda catalogo, paese e
codice nazionale di origine; l'autocomplete cerca in tutti i cataloghi
attivi e mostra il paese accanto a ogni risultato.

| Catalogo | Fonte | Licenza | Import | Note |
|---|---|---|---|---|
| IT-AIFA | [AIFA confezioni](https://drive.aifa.gov.it/farmaci/confezioni_fornitura.csv) ~160.000 confezioni | CC BY 4.0 | `npm run import:aifa` | AIC, bollino Code 32, DataMatrix AI 716 |
| EU-EMA | [EMA JSON](https://www.ema.europa.eu/en/documents/report/medicines-output-medicines_json-report_en.json) ~1.570 umani autorizzati | © EMA, attribuzione | `npm run import:ema` | Solo procedura centralizzata: nome, principio attivo, ATC, indicazione, link EPAR. Nessun GTIN/codice nazionale: complemento ai nazionali |
| US-FDA | [openFDA NDC](https://open.fda.gov/apis/drug/ndc/) bulk ~139.000 prodotti | CC0 | `npm run import:us-fda` | NDC per confezione; barcode UPC-A (number system 3) convertito in candidati NDC |
| RU-GRLS | [Registro statale](https://grls.rosminzdrav.ru/) | nessun bulk aperto verificato | — | Solo manuale + GS1, vedi sotto |

Scansione instradata per formato: Code 32/AIC → Italia, UPC-A/NDC → USA,
DataMatrix GS1 → scadenza (AI 17) e lotto (AI 10) universali in ogni
paese, più codice nazionale (AI 716 in Italia) o GTIN cercati nei
cataloghi attivi. Il seriale (AI 21) non viene mai salvato.

**Russia**: alla verifica del 22/12/2026 non esiste un equivalente russo
del catalogo AIFA: l'open data ufficiale GRLS è fermo al 2017, nessuna API
o download corrente documentati, e le schede GRLS non contengono GTIN.
I farmaci russi si aggiungono quindi a mano (paese di origine "Russia" nel
form). Attenzione al DataMatrix Chestny ZNAK: contiene solo GTIN (AI 01) e
seriale (AI 21), più chiave/crypto (AI 91/92, mai salvati); scadenza e
lotto NON sono codificati, sono stampati in chiaro e vanno inseriti a
mano. Se una fonte ufficiale praticabile emergerà, si aggiunge come gli
altri cataloghi, senza cambiare schema.

### Aggiungere un catalogo paese (guida contributori)

1. Verifica la fonte ufficiale: URL bulk/API, licenza di riuso, campi,
   codice nazionale e suo rapporto con il barcode sulla confezione.
   Niente scraping senza licenza chiara.
2. Scrivi `scripts/import-<paese>.mjs` sul modello di `import-ema.mjs`:
   scarica, mappa su `catalog_medicines` (catalog_id, country_code,
   national_code, name, description, form, active_ingredient, holder,
   codice_atc, supply, leaflet_url, info_url, status, gtin, extra),
   registra il catalogo in `installed_catalogs` con
   `scripts/catalog-common.mjs`. Chiave service_role solo da terminale.
3. Aggiungi la definizione in `CATALOG_DEFINITIONS`
   (`services/catalogs.ts`) e, se il barcode ha un formato nazionale,
   il parsing/instradamento in `services/barcode.ts` con test.
4. Documenta fonte, licenza e attribuzione qui e nel setup guidato.

Roadmap: cataloghi nazionali europei aggiuntivi (es. Francia BDPM,
Regno Unito dm+d), arricchimento EMA con foglietti in italiano dal JSON
documenti EPAR, refresh periodico automatico degli import.

## Avvio locale

Prerequisiti: Node.js.

```bash
npm install
npm run dev
```

Poi segui il setup guidato nel browser.

## Deploy su VPS (Docker + Caddy)

Esempio su VPS Hostinger o equivalente: clona la repo, crea il progetto
Supabase ed esegui `supabase/install.sql`, copia `.env.example` in `.env`
con URL e chiave publishable del tuo progetto, poi:

```bash
docker compose up -d --build
```

Verifica: apri il sito in finestra anonima. Devi arrivare diretto al login
(in inglese di default), senza wizard di connessione database. Poi registra
il primo account, crea la casa e invita i familiari con il link del sito.

Il `docker-compose.yml` non pubblica porte: il container sta sulla rete
Docker esterna `shared-network`, la stessa del reverse proxy Caddy.
Esempio di blocco Caddy con basic auth e header di sicurezza (sostituisci
dominio e hash; genera l'hash con `caddy hash-password`, non committarlo):

```caddyfile
pharmahome.example.com {
        basic_auth {
                dario <hash-bcrypt>
        }
        header {
                Strict-Transport-Security "max-age=31536000; includeSubDomains"
                X-Content-Type-Options "nosniff"
                Referrer-Policy "same-origin"
                Permissions-Policy "camera=(self), microphone=(), geolocation=()"
                X-Frame-Options "DENY"
        }
        header -Server
        reverse_proxy pharmahome_app:80
}
```

Nota: gli header vanno in un blocco immediato, senza `defer` e senza
cancellazioni nello stesso blocco, altrimenti non compaiono sulla risposta
401 della basic auth.

Attenzione a `Permissions-Policy`: deve restare `camera=(self)`. Con
`camera=()` il browser blocca la fotocamera dell'app (scansione barcode e
foto confezione) anche se l'utente concede il permesso; se Caddy e
nginx impostano entrambi l'header, vince il valore più restrittivo. Lo
stesso valore è già in `nginx.conf` nel container: tienili allineati.

Ricordati anche, nella dashboard Supabase del progetto collegato:
Authentication > URL Configuration con Site URL e Redirect URLs sul dominio
dell'app, e conferma email secondo le tue preferenze.

## Sicurezza

Vedi `SECURITY_ALERT.md` per lo stato delle correzioni e i passi manuali
ancora aperti prima di una pubblicazione. Lo script
`supabase/install.sql` è stato collaudato su staging il 22/12/2026
(setup guidato, registrazione, casa, farmaco, invito); la sezione
catalogo AIFA/barcode va ricollaudata su staging prima dell'uso reale.
