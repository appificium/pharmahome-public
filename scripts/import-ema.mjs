#!/usr/bin/env node
// Import catalogo EMA (farmaci autorizzati in procedura centralizzata).
// Fonte ufficiale JSON: https://www.ema.europa.eu/en/documents/report/medicines-output-medicines_json-report_en.json
// Aggiornato 2 volte/giorno da EMA; ~2.778 record, ~1.570 umani autorizzati.
// Licenza: © EMA, riproduzione con attribuzione (legal notice EMA).
// Copertura: SOLO centralizzati; niente confezioni/GTIN/codici nazionali.
// È un complemento ai cataloghi nazionali (AIFA per l'Italia), non un sostituto.
//
// Uso: SUPABASE_URL=... SUPABASE_SERVICE_ROLE_KEY=... npm run import:ema
// Opzioni: --dry-run, --limit N, --url URL
import { requireSupabaseEnv, registerCatalog, upsertCatalogMedicines } from './catalog-common.mjs';

const DEFAULT_URL = 'https://www.ema.europa.eu/en/documents/report/medicines-output-medicines_json-report_en.json';
const META = {
  id: 'EU-EMA', countryCode: 'EU', name: 'EMA — farmaci autorizzati centralmente',
  sourceUrl: DEFAULT_URL, license: '© EMA, riproduzione con attribuzione',
};

function parseArgs(argv) {
  const args = { dryRun: false, limit: Infinity, url: DEFAULT_URL };
  for (let i = 0; i < argv.length; i++) {
    if (argv[i] === '--dry-run') args.dryRun = true;
    else if (argv[i] === '--limit') args.limit = Number.parseInt(argv[++i], 10);
    else if (argv[i] === '--url') args.url = argv[++i];
    else throw new Error(`Opzione sconosciuta: ${argv[i]}`);
  }
  return args;
}

const clean = (v) => {
  if (v == null) return null;
  const s = String(v).replace(/&nbsp;/gi,' ').replace(/&amp;/gi,'&').replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();
  return s === '' ? null : s;
};

export function mapEmaRecord(r) {
  const code = clean(r.ema_product_number);
  const name = clean(r.name_of_medicine);
  if (!code || !name) return null;
  return {
    catalog_id: META.id, country_code: META.countryCode, national_code: code,
    name,
    description: clean(r.therapeutic_indication)?.slice(0, 500) ?? null,
    form: null,
    active_ingredient: clean(r.active_substance) ?? clean(r.international_non_proprietary_name_common_name),
    holder: clean(r.marketing_authorisation_developer_applicant_holder),
    codice_atc: clean(r.atc_code_human),
    supply: null, leaflet_url: null,
    info_url: clean(r.medicine_url), status: clean(r.medicine_status),
    gtin: null,
    extra: { therapeutic_area: clean(r.therapeutic_area_mesh), category: clean(r.category) },
    updated_at: new Date().toISOString(),
  };
}

async function main() {
  const args = parseArgs(process.argv.slice(2));
  const res = await fetch(args.url, { headers: { 'User-Agent': 'PharmaHome self-hosted import (EMA attribution)' } });
  if (!res.ok) throw new Error(`Download EMA fallito: HTTP ${res.status} (EMA applica rate limit: riprova più tardi)`);
  const payload = await res.json();
  const records = Array.isArray(payload) ? payload : payload.data ?? [];
  const rows = records
    .filter((r) => /human/i.test(r.category ?? '') && /authorised/i.test(r.medicine_status ?? ''))
    .map(mapEmaRecord).filter(Boolean).slice(0, args.limit);
  console.log(`EMA: ${records.length} record scaricati, ${rows.length} umani autorizzati da importare.`);
  if (args.dryRun) { console.log('[dry-run] Esempio:', JSON.stringify(rows[0], null, 2)); return; }
  const { url, key } = requireSupabaseEnv('npm run import:ema');
  await registerCatalog(url, key, META, rows.length);
  const done = await upsertCatalogMedicines(url, key, rows, 500, (n) => console.log(`  upsert: ${n}`));
  console.log(`Import EMA completato: ${done} farmaci. Fonte: EMA (attribuzione richiesta).`);
}

if (import.meta.url === `file://${process.argv[1]}`) {
  main().catch((e) => { console.error(`Errore import EMA: ${e.message}`); process.exit(1); });
}
