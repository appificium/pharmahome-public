# PharmaHome

Gestione dell'armadietto dei medicinali di casa: inventario condiviso con la
famiglia, scadenze, storico smaltimento, multilingua (IT/RU/EN).

PharmaHome è pensata per il **self-hosting**: ogni utente collega il proprio
progetto [Supabase](https://supabase.com), separato da quello degli altri.
Nessuna chiave API di terze parti è richiesta e nessuna foto viene inviata a
servizi di intelligenza artificiale.

## Primo avvio: setup guidato

Al primo avvio, se non è collegato nessun database, l'app mostra una
schermata di setup guidata:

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

Per cambiare o scollegare il database: menu impostazioni > **Cambia
database**, oppure apri l'app con `?setup=1`.

In alternativa per sviluppatori, la configurazione può arrivare da variabili
build-time `VITE_SUPABASE_URL` / `VITE_SUPABASE_ANON_KEY` (vedi
`.env.example`); la configurazione salvata dal setup guidato ha precedenza.

## Avvio locale

Prerequisiti: Node.js.

```bash
npm install
npm run dev
```

Poi segui il setup guidato nel browser.

## Deploy su VPS (Docker + Caddy)

```bash
docker compose up -d --build
```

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
`camera=()` il browser blocca la fotocamera dell'app (foto confezione e, in
futuro, scansione barcode) anche se l'utente concede il permesso; se Caddy e
nginx impostano entrambi l'header, vince il valore più restrittivo. Lo
stesso valore è già in `nginx.conf` nel container: tienili allineati.

Ricordati anche, nella dashboard Supabase del progetto collegato:
Authentication > URL Configuration con Site URL e Redirect URLs sul dominio
dell'app, e conferma email secondo le tue preferenze.

## Sicurezza

Vedi `SECURITY_ALERT.md` per lo stato delle correzioni e i passi manuali
ancora aperti prima di una pubblicazione. Lo script
`supabase/install.sql` è una bozza da collaudare su staging prima dell'uso
reale.
