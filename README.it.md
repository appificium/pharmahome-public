# PharmaHome

[![CI](https://github.com/appificium/pharmahome-public/actions/workflows/ci.yml/badge.svg)](https://github.com/appificium/pharmahome-public/actions/workflows/ci.yml)

**Armadietto dei farmaci familiare self-hosted**: scadenze, storico
smaltimento, scansione barcode/DataMatrix e condivisione in famiglia.
Interfaccia in inglese di default, italiano e russo (IT/RU/EN), con
cataloghi farmaci di più paesi attivi insieme: Italia AIFA, Europa EMA,
USA openFDA.

> 🇬🇧 [Read the full documentation in English](README.md)

PharmaHome usa un modello **ibrido**: scarichi la repository, la metti
sulla tua VPS, configuri una volta il tuo progetto Supabase **lato server**
e inviti i familiari con il link del sito. Loro si registrano e vedono le
case condivise, senza configurare nessun database sul telefono. La stessa
istanza può ospitare più famiglie, isolate per casa tramite Row Level
Security, per chi non vuole crearsi un proprio Supabase.

## Installazione rapida

1. Crea un progetto Supabase ed esegui `supabase/install.sql` nel
   **SQL Editor** (idempotente).
2. Copia `.env.example` in `.env` e compila `SUPABASE_URL` e
   `SUPABASE_PUBLISHABLE_KEY` (chiave publishable o anon public, mai
   `service_role` o `sb_secret_...`).
3. Avvia con `docker compose up -d --build` dietro il tuo reverse proxy.
4. In Supabase imposta Site URL e Redirect URLs sul dominio dell'app.
5. Facoltativo: importa i cataloghi dal terminale con
   `npm run import:aifa`, `npm run import:ema`, `npm run import:us-fda`
   (chiave `service_role` solo in quel comando, mai nel browser).

Dettagli completi, note barcode, attribuzioni delle fonti (AIFA CC BY 4.0,
EMA con attribuzione, openFDA CC0), sicurezza e roadmap sono nel
[README in inglese](README.md). La guida Supabase passo passo è in
[GUIDE_SUPABASE.md](GUIDE_SUPABASE.md) e le note per ospitare altre
famiglie in [docs/HOSTED.md](docs/HOSTED.md).

## Licenza

Copyright (C) 2026 Dario (appificium) e contributori PharmaHome.
Software libero sotto **GNU Affero General Public License versione 3**
(AGPL-3.0-only): vedi [LICENSE](LICENSE).
