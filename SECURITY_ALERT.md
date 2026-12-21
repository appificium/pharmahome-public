# Sicurezza PharmaHome — stato e checklist

Documento di lavoro per la Fase 1 (sicurezza) verso la pubblicazione
self-hosted: ogni utente collega il proprio progetto Supabase.
Nessun valore di chiave o segreto deve mai essere scritto in questo file
o in qualsiasi altro file del repository.

## Stato

- **Chiave Gemini compromessa in passato: eliminata dal proprietario**
  (21 dic 2026) e funzionalità AI rimossa dal codice. La strada scelta
  per l'inserimento farmaci è catalogo AIFA + scansione barcode.
- **Repository con storia pulita**: questo repo nasce da uno snapshot
  verificato senza segreti; il vecchio repository resta archivio privato.
- **Policy RLS**: gli script storici con accesso `public` sono stati
  rimossi. La bozza corretta è `supabase/install.sql` (accesso solo a
  membri della casa), ancora da collaudare su staging.
- **Tier rimossi**: nel modello self-hosted non ci sono piani né limiti
  lato client; tutte le funzioni sono disponibili.
- **Inviti**: aggiunta membri tramite RPC di lookup username con
  esposizione minima; inviti con accettazione ancora da implementare.
- Foto base64 nel database: da spostare su Storage privato in una fase
  successiva.

## Checklist aperta

- [ ] Collaudare `supabase/install.sql` su un progetto Supabase di
      staging nuovo, con test di accesso anonimo e incrociato tra
      utenti di case diverse.
- [ ] Verificare impostazioni Auth del progetto collegato (Site URL,
      Redirect URLs, conferma email, lunghezza minima password).
- [ ] Inviti con accettazione; cancellazione account completa via
      Edge Function; foto su Storage privato con URL firmati.
- [ ] Tailwind compilato invece di CDN e Content-Security-Policy.
- [ ] Scelta licenza prima di rendere pubblico il repository.

## Regole per il repository

- Mai committare `.env` o varianti con valori reali; `.env.example`
  contiene solo nomi di variabili.
- Mai chiavi `service_role`, chiavi API personali o password nei file,
  nei commit, nelle issue o nelle pull request.
- Le variabili `VITE_*` finiscono nel bundle del browser: trattarle
  come pubbliche. La configurazione dal setup guidato salva solo URL e
  anon public key nel browser dell'utente.
