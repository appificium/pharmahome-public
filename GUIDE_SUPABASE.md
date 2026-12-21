# Guida Integrazione Supabase per PharmaHome

## 1. Crea il Progetto su Supabase
1. Vai su [database.new](https://database.new) e crea un nuovo progetto.
2. Attendi che il database sia pronto.

## 2. Esegui lo Script SQL
1. Vai alla sezione **SQL Editor** nella dashboard di Supabase.
2. Incolla il contenuto del file `supabase/install.sql` (bozza: leggi le note in testa al file prima di eseguirla).
3. Clicca su **RUN**.

## 3. Collega l'Applicazione
1. Nella dashboard di Supabase, vai su **Project Settings** -> **API**.
2. Copia **Project URL** e **anon public key**.
3. Crea un file `.env` nella cartella principale del progetto (`pharmahome/.env`).
4. Inserisci le chiavi copiando questo template:

```env
VITE_SUPABASE_URL=https://tuo-progetto.supabase.co
VITE_SUPABASE_ANON_KEY=tua-chiave-anon-public
```

## 4. Avvia l'app

```bash
npm install
npm run dev
```

Tutti i tuoi dati verranno salvati sul tuo progetto Supabase.
