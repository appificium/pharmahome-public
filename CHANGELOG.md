# Changelog

All notable changes to PharmaHome are documented here. The format is based
on [Keep a Changelog](https://keepachangelog.com/), and the project follows
semantic versioning once releases begin.

## [Unreleased]

### Added

- AGPL-3.0-only licence, public README (English, with Italian summary),
  security policy, contributing guide, code of conduct, issue/PR templates
  and documented CI workflow (test + build, pending maintainer activation).

## [0.1.0] — first public release (draft notes, not yet tagged)

First public release of PharmaHome, the self-hosted family medicine cabinet.

### Highlights

- Shared household cabinets with member management, expiry tracking,
  disposal history, search and CSV export.
- Hybrid self-hosting: configure your Supabase once on the server
  (Docker environment), invite family members with the site link, no
  per-phone database setup. Guided in-browser setup as fallback, and
  multi-family hosted mode prepared with Row Level Security isolation.
- Multi-country medicine catalogs active together and addable later:
  Italy AIFA (~160,000 packages, CC BY 4.0), Europe EMA (centrally
  authorised medicines, attribution), USA openFDA NDC (~139,000 products,
  CC0). Russian medicines via manual entry with country of origin.
- Barcode scanning: GS1 DataMatrix (AIC in AI 716, lot, expiry; serial
  never saved), Italian Code 32 bollino, EAN-13/UPC-A and US NDC routing,
  with continuous autofocus, tap-to-focus, torch and zoom where supported.
- Therapeutic class pre-filled from ATC code in the interface language,
  official AIFA leaflet links.
- Complete English, Italian and Russian interface (306 keys per language,
  parity-tested), English by default.
- Security: membership-based RLS, secret keys rejected in browser and
  container, no third-party AI key, no payments.

### Known limitations

- Invitations are added by username without an acceptance step.
- Account deletion is not yet complete end-to-end.
- Package photos are stored as base64 in the database; private object
  storage is planned.
- Tailwind is loaded from a CDN; compiled build and CSP are planned.
