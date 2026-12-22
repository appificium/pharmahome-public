# Guida: collega il tuo Supabase a PharmaHome

PharmaHome è self-hosted: i dati stanno sul **tuo** progetto Supabase.
La strada consigliata è il setup guidato in-app al primo avvio; questa
guida riassume gli stessi passi.

## 1. Crea il progetto
1. Vai su [database.new](https://database.new) e crea un nuovo progetto.
2. Attendi che il database sia pronto.

## 2. Prepara le tabelle
1. Nella dashboard Supabase apri **SQL Editor**.
2. Incolla il contenuto di `supabase/install.sql` (nel setup guidato c'è un
   pulsante per copiarlo) e premi **RUN**.
3. Lo script è una bozza in evoluzione: leggi le note in testa al file e la
   sezione di verifica in fondo prima di usarlo con dati reali.

## 3. Collega l'app
1. In Supabase copia **Project URL** da **Settings > Data API** (forma
   `https://<ref>.supabase.co`, senza `/rest/v1/`) e la chiave pubblica da
   **Settings > API Keys**: **Publishable key** (`sb_publishable_...`) oppure
   legacy **anon public** (View legacy API keys). **Mai** la `service_role`
   o una chiave `sb_secret_...`.
2. Incollali nel setup guidato dell'app e premi **Testa connessione**:
   l'app distingue progetto irraggiungibile, chiave errata e tabelle
   mancanti.
3. Salva: la configurazione resta solo nel tuo browser. Per cambiarla:
   impostazioni > **Cambia database**, oppure `?setup=1`.

## 4. Impostazioni Auth consigliate
Nella dashboard Supabase, Authentication:
- URL Configuration: Site URL e Redirect URLs sul dominio dove gira l'app
  (serve per conferma email e reset password).
- Conferma email attiva e lunghezza minima password adeguata.
- Il login Google non è mostrato dall'app: va configurato sul proprio
  progetto prima di poterlo riabilitare nel codice.

## Alternativa sviluppatori: variabili build-time
Copia `.env.example` in `.env` con URL e anon key del tuo progetto prima di
`npm run dev` / build. La configurazione salvata dal setup guidato ha
precedenza su queste variabili.
