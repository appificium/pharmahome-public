# Sicurezza PharmaHome — stato e checklist

Documento di lavoro per la Fase 1 (sicurezza) verso la pubblicazione
self-hosted: ogni utente collegherà il proprio progetto Supabase.
Nessun valore di chiave o segreto deve mai essere scritto in questo file
o in qualsiasi altro file del repository.

## Problemi noti

1. **Chiave Gemini compromessa in passato.** La chiave usata per la
   scansione AI è stata esposta nel bundle del browser, in file del
   repository e nella storia git. Va considerata compromessa anche se
   la funzionalità AI è stata rimossa dal codice.
2. **File `.env.backup` tracciato** nel repository e segreti presenti
   nella storia git (commit `.env` / `.env.backup`).
3. **Policy RLS aperte** negli script SQL storici
   (`supabase_schema.sql` e collegati): accesso `public` a farmaci,
   case e membri. La bozza corretta è in `supabase/install.sql`, ma
   non è ancora stata applicata né verificata su un database reale.
4. Tier di abbonamento modificabili dal client e limiti applicati solo
   in interfaccia; inviti casa senza accettazione; foto base64 nel
   database. Da affrontare nelle prossime fasi.

## Checklist

- [ ] **Ruotare/revocare la chiave Gemini** in Google AI Studio
      (passo manuale del proprietario: la chiave vecchia deve smettere
      di funzionare, anche se il codice non la usa più).
- [ ] Verificare che nessun altro segreto presente in passato nel repo
      (`.env`, `.env.backup`, guide) sia ancora valido; ruotare ciò che
      lo è. La anon key Supabase è pubblica per design e non va ruotata
      per questo motivo, ma la sua sicurezza dipende dalle RLS.
- [ ] Decidere la pulizia della storia git (`git-filter-repo` con
      force push) oppure la pubblicazione da un repository nuovo con
      storia pulita. Finché il repo resta privato e le chiavi sono
      ruotate, non è urgente; prima di renderlo pubblico va risolta.
- [ ] Applicare e verificare `supabase/install.sql` su un progetto
      Supabase di staging nuovo, con test di accesso anonimo e
      incrociato tra utenti di case diverse.
- [ ] Controlli sul progetto Supabase attuale (policy reali, struttura
      di `waste_records` e `medicine_catalog`, impostazioni Auth)
      prima di qualsiasi migrazione dei dati esistenti.

## Regole per il repository

- Mai committare `.env` o varianti con valori reali; `.env.example`
  contiene solo nomi di variabili.
- Mai chiavi `service_role`, chiavi API personali o password nei file,
  nei commit, nelle issue o nelle pull request.
- Le variabili `VITE_*` finiscono nel bundle del browser: trattarle
  come pubbliche.
