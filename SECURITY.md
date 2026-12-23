# Security policy

PharmaHome stores household medicine data, which is health data. Please
report vulnerabilities responsibly.

## Reporting a vulnerability

Use GitHub's private vulnerability reporting for this repository
(**Security → Report a vulnerability**) if it is enabled. Do not open a
public issue for a suspected vulnerability, and never include real
credentials, secret keys, personal data or another family's medicine data in
a report. A minimal reproduction with demo data is ideal.

Please allow the maintainers a reasonable time to investigate and ship a fix
before public disclosure. There is currently no bug-bounty programme.

## Supported versions

Until the first stable release, only the latest `main` and the most recent
tagged release receive security fixes.

## Operator responsibilities

- Keep the container, reverse proxy and dependencies updated.
- Never commit `.env` files or `service_role` / `sb_secret_...` keys. The
  browser must only ever receive the publishable/anon key; data protection
  relies on the Row Level Security policies in `supabase/install.sql`.
- Re-run `supabase/install.sql` after upgrades and verify isolation with
  three actors before hosting other families: anonymous with the publishable
  key, a cabinet member, and a non-member. The non-member must not read or
  modify the member's cabinets or medicines.
- If sign-ups are closed, disable them both in the app configuration and in
  Supabase Authentication.
- Back up the Supabase database regularly and test restores, especially when
  hosting data for other people.
