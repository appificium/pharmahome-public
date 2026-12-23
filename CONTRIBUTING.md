# Contributing to PharmaHome

Thanks for helping families keep their medicine cabinets under control.
Issues and pull requests are welcome in English or Italian.

## Ground rules

- Be kind: see the [Code of Conduct](CODE_OF_CONDUCT.md).
- Never commit secrets, `.env` files, real personal or medicine data, or
  screenshots containing them. Use demo data in issues, tests and images.
- Report vulnerabilities privately as described in
  [SECURITY.md](SECURITY.md), not in public issues.
- By contributing, you agree that your contribution is licensed under the
  project's licence, AGPL-3.0-only (see [LICENSE](LICENSE)).

## Development setup

Prerequisites: Node.js.

```bash
npm ci
npm test
npm run build
npm run dev
```

The dev server shows the guided Supabase setup unless build-time
`VITE_SUPABASE_URL` / `VITE_SUPABASE_ANON_KEY` are set for local development.
Use your own throwaway Supabase project for testing; run
`supabase/install.sql` in its SQL Editor first.

Before opening a pull request, make sure `npm test` and `npm run build`
pass. CI is defined in `docs/CI.md` until a maintainer activates it as
`.github/workflows/ci.yml`; it runs the same checks. New interface
strings must be added to all three locales (`locales/en.json`,
`locales/it.json`, `locales/ru.json`); a test enforces key parity.

## Adding a country medicine catalog

This is the most valuable contribution. International families often keep
medicines from several countries in the same cabinet.

1. **Verify the source first.** Find the official bulk download or API,
   its reuse licence, available fields, the national code, and how that code
   relates to the barcode printed on packages. No scraping without a clear
   licence. Open an issue with these findings before writing the importer.
2. **Write the importer** as `scripts/import-<country>.mjs`, modelled on
   `scripts/import-ema.mjs`: download, map rows onto `catalog_medicines`
   (`catalog_id`, `country_code`, `national_code`, `name`, `description`,
   `form`, `active_ingredient`, `holder`, `codice_atc`, `supply`,
   `leaflet_url`, `info_url`, `status`, `gtin`, `extra`) and register the
   catalog in `installed_catalogs` using `scripts/catalog-common.mjs`.
   The `service_role` key comes from the terminal environment only.
   Imports must be idempotent (upsert by national code) and support a
   dry-run where practical. Do not commit the downloaded dataset.
3. **Register the catalog** in `CATALOG_DEFINITIONS`
   (`services/catalogs.ts`), with localised name/notes in all three locales.
4. **Barcode routing**: if packages carry a national barcode format, add
   parsing/routing in `services/barcode.ts` with tests. Never save package
   serial numbers (GS1 AI 21) or cryptographic marking data.
5. **Document** source, licence and attribution in the README catalog
   table and in the guided setup strings.
6. **Test** with a real dry-run against the source and report record counts
   in the pull request.

## Pull requests

Keep changes focused, describe what you tested, and update documentation and
all three locales when behaviour or interface text changes.
