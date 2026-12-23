# Guida: collega il tuo Supabase a PharmaHome

PharmaHome è self-hosted con modello ibrido: i dati stanno sul progetto
Supabase dell'istanza. La strada consigliata è configurarlo **lato server**
(variabili `SUPABASE_URL` e `SUPABASE_PUBLISHABLE_KEY` in `.env` accanto a
`docker-compose.yml`, vedi README): ogni browser e i familiari invitati
vanno diretti al login. Il setup guidato in-app resta il fallback senza
configurazione server; questa guida riassume entrambi i passi.

## 1. Crea il progetto
1. Vai su [database.new](https://database.new) e crea un nuovo progetto.
2. Attendi che il database sia pronto.

## 2. Prepara le tabelle
1. Nella dashboard Supabase apri **SQL Editor**.
2. Incolla il contenuto di `supabase/install.sql` (nel setup guidato c'è un
   pulsante per copiarlo) e premi **RUN**.
3. Lo script è idempotente: rieseguirlo aggiorna un'installazione
   esistente (nuove tabelle/colonne) senza toccare i dati. Leggi le note
   in testa al file e la sezione di verifica in fondo.

## 3. Collega l'app
1. In Supabase copia **Project URL** da **Settings > Data API** (forma
   `https://<ref>.supabase.co`, senza `/rest/v1/`) e la chiave pubblica da
   **Settings > API Keys**: **Publishable key** (`sb_publishable_...`) oppure
   legacy **anon public** (View legacy API keys). **Mai** la `service_role`
   o una chiave `sb_secret_...`.
2. Incollali nel setup guidato dell'app e premi **Testa connessione**:
   l'app distingue progetto irraggiungibile, chiave errata e tabelle
   mancanti.
3. Consigliato: metti URL e chiave publishable in `.env` sul server e
   riavvia il container: vale per tutti i browser. In alternativa incollali
   nel setup guidato: la configurazione resta solo in quel browser
   (impostazioni > **Cambia database**, oppure `?setup=1`) e ha precedenza
   più bassa di quella lato server.

## 4. Impostazioni Auth consigliate
Nella dashboard Supabase, Authentication:
- URL Configuration: Site URL e Redirect URLs sul dominio dove gira l'app
  (serve per conferma email e reset password).
- Conferma email attiva e lunghezza minima password adeguata.
- Il login Google non è mostrato dall'app: va configurato sul proprio
  progetto prima di poterlo riabilitare nel codice.

## 5. Facoltativo: importa i cataloghi farmaci (più paesi insieme)
Per riconoscere i farmaci dalla scansione barcode (DataMatrix GS1 con
codice AIC in AI 716, bollino Code 32) e avere i suggerimenti sul nome,
importa il catalogo ufficiale AIFA (~160.000 confezioni, CSV ~79 MB) dal
terminale, nella cartella del progetto, dopo il passo 2:

```bash
SUPABASE_URL=https://<ref>.supabase.co \
SUPABASE_SERVICE_ROLE_KEY=<service_role> \
npm run import:aifa   # Italia AIFA
npm run import:ema    # Europa EMA (centralizzati)
npm run import:us-fda # USA openFDA NDC
```

Puoi importare più cataloghi e aggiungerne altri in un secondo momento
senza reinstallare: riesegui `install.sql` e lo script del nuovo catalogo,
poi scegli i cataloghi attivi in impostazioni > Cataloghi farmaci.
Russia: nessun catalogo aperto verificato (open data GRLS fermo al 2017); inserimento manuale, DataMatrix Chestny ZNAK con solo GTIN/seriale, scadenza e lotto stampati da inserire a mano.

La chiave `service_role` (o `sb_secret_...`) va usata **solo in quel
comando da terminale**, mai nel browser. L'import è idempotente:
rieseguirlo aggiorna il catalogo (refresh periodico consigliato, la fonte
AIFA è aggiornata quotidianamente). Senza import l'app funziona con
inserimento manuale; la scansione precompila comunque AIC, lotto e
scadenza. Nota: il GTIN/EAN-13 non contiene il codice AIC, quindi da solo
non identifica il farmaco nel catalogo.

Dati AIFA — Agenzia Italiana del Farmaco
(<https://drive.aifa.gov.it/farmaci/confezioni_fornitura.csv>), licenza
CC BY 4.0.

## Alternative sviluppatori
Per sviluppo locale senza Docker restano supportate le variabili build-time
`VITE_SUPABASE_URL` / `VITE_SUPABASE_ANON_KEY`. Precedenza completa:
configurazione lato server > setup guidato nel browser > build-time.
Per ospitare altre famiglie vedi `docs/HOSTED.md`.
