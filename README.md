# PharmaHome

Gestione dell'armadietto dei medicinali di casa: inventario condiviso con la
famiglia, scadenze, storico smaltimento, multilingua (IT/RU/EN).

PharmaHome è pensata per il **self-hosting**: ogni utente collega il proprio
progetto [Supabase](https://supabase.com), separato da quello degli altri.
Nessuna chiave API di terze parti è richiesta e nessuna foto viene inviata a
servizi di intelligenza artificiale.

## Avvio locale

Prerequisiti: Node.js.

1. Crea un progetto Supabase e prepara il database seguendo
   `GUIDE_SUPABASE.md` (script in `supabase/install.sql`, bozza in evoluzione).
2. Copia `.env.example` in `.env` e inserisci URL e anon key del **tuo**
   progetto Supabase.
3. Installa le dipendenze e avvia:

```bash
npm install
npm run dev
```

## Sicurezza

Vedi `SECURITY_ALERT.md` per lo stato delle correzioni e i passi manuali
ancora aperti prima di una pubblicazione.
