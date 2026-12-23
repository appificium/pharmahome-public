# PharmaHome

[![CI](https://github.com/appificium/pharmahome-public/actions/workflows/ci.yml/badge.svg)](https://github.com/appificium/pharmahome-public/actions/workflows/ci.yml)

**Self-hosted family medicine cabinet**: track medicines, expiry dates and
disposal history, scan barcodes/DataMatrix, and share cabinets with your
family. English by default, with Italian and Russian interfaces
(IT/RU/EN), and multi-country medicine catalogs that can be active at the
same time (Italy AIFA, Europe EMA, USA openFDA).

> 🇮🇹 [Leggi la presentazione in italiano](README.it.md)

PharmaHome is designed for **hybrid self-hosting**. Download the repository,
run it on your own VPS (for example Hostinger), configure your own
[Supabase](https://supabase.com) project **once on the server**, and invite
family members with the site link: they register and immediately see the
shared cabinets, without configuring a database on each phone. The same
instance can also host several families (multi-tenant, isolated per cabinet
through Row Level Security) for people who do not want to create their own
Supabase project. See [docs/HOSTED.md](docs/HOSTED.md) (Italian). No payment
system is integrated. No third-party AI API key is required and package
photos are not sent to AI services.

## Features

- Shared household medicine cabinets with member management.
- Expiry tracking, disposal history, search and CSV export.
- Barcode scanning with camera focus, torch and zoom controls where the
  browser supports them: GS1 DataMatrix, Italian Code 32 bollino,
  EAN-13/UPC-A and US NDC routing.
- Multi-country catalogs active together and addable later without
  reinstalling; each saved medicine remembers its catalog, country and
  national code. Autocomplete searches every active catalog and shows the
  country next to each result.
- Therapeutic class pre-filled from the ATC code in the interface language,
  always editable, with a link to the official AIFA leaflet when available.
- Complete IT/RU/EN interface, English by default; catalog data remains in
  the source language.
- Server-side instance configuration, open/closed sign-ups and instance
  name; guided in-browser setup remains as a fallback.

## Screenshots

Screenshots will be added before the first public release, using demo data
only. Contributions with anonymised screenshots are welcome; never include
real medicines, people, email addresses or instance URLs.

## Quick start with Docker (recommended)

Prerequisites: a VPS or home server with Docker and Docker Compose, a domain
pointing to it, a reverse proxy such as Caddy, and a Supabase project.

1. Create a Supabase project and run `supabase/install.sql` in its
   **SQL Editor**. The script is idempotent: re-running it upgrades an
   existing installation without deleting data.
2. Clone this repository on the server and copy `.env.example` to `.env`
   next to `docker-compose.yml`.
3. In `.env`, set:
   - `SUPABASE_URL`: Settings → Data API, in the form
     `https://<project-ref>.supabase.co` (without `/rest/v1/`).
   - `SUPABASE_PUBLISHABLE_KEY`: Settings → API Keys, the Publishable key
     (`sb_publishable_...`) or the legacy anon public key. **Never** use a
     `service_role` or `sb_secret_...` key here: the container refuses to
     publish a secret key.
   - Optionally `PHARMAHOME_INSTANCE_NAME`,
     `PHARMAHOME_ALLOW_SIGNUPS` (`true`/`false`) and
     `PHARMAHOME_HOSTED_MODE` (`true` if you host other families).
4. Start the instance:

   ```bash
   docker compose up -d --build
   ```

   At startup the container generates the public browser configuration from
   the environment, so every browser — including private windows and family
   members' phones — opens the same instance and goes straight to login.
   To change database later, edit `.env` and restart the container; no
   rebuild is needed.
5. In Supabase Authentication settings, set Site URL and Redirect URLs to
   your app domain, and choose your email-confirmation policy.
6. Open the site in a private window: you should reach the login page in
   English, with no database wizard. Register the first account, create a
   cabinet and invite family members.

Configuration precedence: **server environment > guided browser setup >
build-time** `VITE_SUPABASE_URL` / `VITE_SUPABASE_ANON_KEY`.

### Inviting family members

Send them the site link (in the app: member management → **Copy site
link**). They register with a username, tell it to you, and you add them to
the cabinet from member management. From then on they see the same
medicines. For a closed family instance, register everyone first, then set
`PHARMAHOME_ALLOW_SIGNUPS=false` **and** disable sign-ups in Supabase
Authentication: the UI flag alone is not a security control.

### Reverse proxy example (Caddy)

The Compose file publishes no ports: the container joins the external Docker
network `shared-network`, shared with the reverse proxy. Example Caddy block
with basic auth and security headers (replace the domain and hash; generate
the hash with `caddy hash-password` and never commit it):

```caddyfile
pharmahome.example.com {
        basic_auth {
                admin <bcrypt-hash>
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

Keep the security headers in an immediate block, without `defer` and without
deletions in the same block, otherwise they are missing from the basic-auth
401 response. `Permissions-Policy` must keep `camera=(self)`: with
`camera=()` the browser blocks barcode scanning and package photos even
after the user grants permission. The same value is already set in the
container's `nginx.conf`; keep them aligned.

## Guided setup fallback (no server configuration)

Without server configuration, first launch shows a guided setup to connect a
Supabase project in the browser:

1. Create a free Supabase project at [database.new](https://database.new).
2. Run `supabase/install.sql` in the **SQL Editor** (the app offers a copy
   button).
3. Copy **Project URL** from **Settings → Data API** and the public key from
   **Settings → API Keys** (Publishable or legacy anon public). Never paste
   a `service_role` or `sb_secret_...` key.
4. Press **Test connection**: the app checks project, key and tables, then
   saves the configuration only in that browser (`localStorage`).

To change or disconnect the browser database: settings → **Change
database**, or open the app with `?setup=1`. A server-configured instance
takes precedence and does not offer browser database switching.

## Medicine catalogs

Catalogs are optional. Without them the app works with manual entry, and
scanning still pre-fills the codes, lot and expiry read from the package.
Import each catalog from a terminal, after running `install.sql`:

```bash
SUPABASE_URL=https://<project-ref>.supabase.co \
SUPABASE_SERVICE_ROLE_KEY=<service_role> \
npm run import:aifa    # Italy AIFA, ~160,000 packages
npm run import:ema     # Europe EMA, centrally authorised medicines
npm run import:us-fda  # USA openFDA NDC
```

The `service_role` / `sb_secret_...` key bypasses database protections: use
it **only in that terminal command**, never in the browser and never
committed. Imports are idempotent (upsert by national code); re-run them to
refresh. AIFA updates its source daily, so a periodic refresh (for example
monthly) is recommended. AIFA import options: `--dry-run`, `--limit N`,
`--file <path>`, `--url <url>`.

Catalogs can be added later without reinstalling: re-run
`supabase/install.sql`, run the new catalog import, then choose active
catalogs in settings → **Medicine catalogs**.

| Catalog | Source | Licence | Notes |
|---|---|---|---|
| IT-AIFA | [AIFA packages CSV](https://drive.aifa.gov.it/farmaci/confezioni_fornitura.csv), ~160,000 packages | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) | AIC code, Code 32 bollino, DataMatrix AI 716, official leaflet links |
| EU-EMA | [EMA medicines JSON](https://www.ema.europa.eu/en/documents/report/medicines-output-medicines_json-report_en.json), ~1,570 authorised human medicines | © EMA, attribution required | Centrally authorised medicines only: name, active substance, ATC, indication, EPAR link. No GTIN/national code; complements national catalogs |
| US-FDA | [openFDA NDC bulk data](https://open.fda.gov/apis/drug/ndc/), ~139,000 products | CC0 | Package NDC; UPC-A barcodes (number system 3) converted to NDC candidates |
| RU-GRLS | [Russian state register](https://grls.rosminzdrav.ru/) | No verified open bulk dataset | Manual entry only, see below |

Attribution: Italian catalog data from
[AIFA — Agenzia Italiana del Farmaco](https://www.aifa.gov.it); European
data from the European Medicines Agency (EMA); US data from openFDA / FDA.
Catalog datasets are downloaded by the operator and are not redistributed
in this repository.

### Barcode notes

- The Italian **GTIN does not contain the AIC code**: an EAN-13 alone cannot
  identify the medicine. The AIC is read from the pharmaceutical bollino
  (Code 32, or `A` + 9 digits) and from the GS1 DataMatrix (Application
  Identifier **716**, per DM 6/3/2025, mandatory from 9/2/2027), which also
  carries lot (AI 10) and expiry (AI 17). The serial number (AI 21) is
  never saved.
- Scanning is routed by format: Code 32/AIC → Italy, UPC-A/NDC → USA, GS1
  DataMatrix → expiry and lot in every country, plus national code or GTIN
  looked up in the active catalogs.
- **Russia**: as verified in December 2026 there is no Russian equivalent of
  the AIFA catalog: official GRLS open data stops at 2017, with no
  documented current API/download and no GTIN in register entries. Russian
  medicines are added manually with country of origin “Russia”. The Chestny
  ZNAK DataMatrix contains only GTIN (AI 01) and serial (AI 21), plus
  key/crypto data (AI 91/92, never saved); expiry and lot are printed in
  plain text and must be entered manually.
- The “What is it for?” field is pre-filled with the ATC therapeutic class
  (WHO classification) plus active ingredient, in the interface language,
  and remains editable. It is not the official indication; use the official
  leaflet link when available.

## Local development

Prerequisites: Node.js.

```bash
npm ci
npm test
npm run build
npm run dev
```

Then follow the guided setup in the browser, or set build-time
`VITE_SUPABASE_URL` / `VITE_SUPABASE_ANON_KEY` for local development only.

## Security and privacy

- Data lives in the operator's Supabase project. Row Level Security limits
  cabinets, medicines and disposal history to cabinet members; catalogs are
  read-only for authenticated users and writable only by terminal imports.
- The publishable/anon key is public by design and reaches the browser;
  data security depends on the RLS policies in `supabase/install.sql`.
  Secret keys are rejected by both the container entrypoint and the client.
- Never commit `.env` files, `service_role`/`sb_secret_...` keys, personal
  API keys or passwords. `VITE_*` variables end up in the browser bundle:
  treat them as public.
- Medicines in a cabinet are health data. If you host other families, you
  become responsible for their data: read [docs/HOSTED.md](docs/HOSTED.md)
  and adapt privacy notice, terms, backups, retention and incident process
  to your jurisdiction before opening sign-ups. The in-app legal texts are a
  template, not legal advice.
- Report vulnerabilities privately: see [SECURITY.md](SECURITY.md).

Known limitations before a wider hosted launch: invitations are added by
username without an acceptance step, account deletion is not yet complete
end-to-end, package photos are stored as base64 in the database instead of
private object storage, and Tailwind is still loaded from a CDN (a compiled
build and a Content-Security-Policy are planned).

## Roadmap

- Additional European national catalogs (for example France BDPM, UK dm+d)
  and a contributor guide for adding a country catalog: see
  [CONTRIBUTING.md](CONTRIBUTING.md).
- Invitations with acceptance, complete account deletion, private photo
  storage with signed URLs.
- Compiled Tailwind, Content-Security-Policy, expiry notifications.
- Automatic periodic catalog refresh and EMA leaflet enrichment.

## Contributing

Issues and pull requests are welcome. Please read
[CONTRIBUTING.md](CONTRIBUTING.md) and the
[Code of Conduct](CODE_OF_CONDUCT.md). Adding a country catalog is the most
valuable contribution: verify an official source and its reuse licence
first — no scraping without a clear licence.

## Licence

Copyright (C) 2026 Dario (appificium) and PharmaHome contributors.

PharmaHome is free software under the **GNU Affero General Public License
version 3 only** (AGPL-3.0-only). See [LICENSE](LICENSE). If you run a
modified version as a network service, the AGPL requires you to offer its
corresponding source code to the users of that service.
