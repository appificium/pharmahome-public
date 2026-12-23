#!/usr/bin/env node
// Import catalogo USA openFDA NDC Directory (bulk JSON, CC0, senza chiave).
// Indice bulk: https://api.fda.gov/download.json -> drug/ndc partitions
// (~139.000 record prodotto, aggiornamento mensile circa).
// Ogni confezione (packaging[].package_ndc) diventa una voce catalogo con
// national_code = NDC normalizzato 5-4-2 (11 cifre), lo stesso formato
// ricavato dal barcode UPC-A sulle confezioni USA.
//
// Uso: SUPABASE_URL=... SUPABASE_SERVICE_ROLE_KEY=... npm run import:us-fda
// Opzioni: --dry-run, --limit N
import zlib from 'node:zlib';
import { requireSupabaseEnv, registerCatalog, upsertCatalogMedicines } from './catalog-common.mjs';

const META = {
  id: 'US-FDA', countryCode: 'US', name: 'openFDA — NDC Directory',
  sourceUrl: 'https://open.fda.gov/apis/drug/ndc/', license: 'CC0 (openFDA)',
};

export function normalizeNdc(raw) {
  const parts = String(raw ?? '').trim().split('-');
  if (parts.length !== 3) return null;
  const [a, b, c] = parts;
  if (!/^\d+$/.test(a + b + c)) return null;
  if (a.length === 4 && b.length === 4 && c.length === 2) return `0${a}${b}${c}`;
  if (a.length === 5 && b.length === 3 && c.length === 2) return `${a}0${b}${c}`;
  if (a.length === 5 && b.length === 4 && c.length === 1) return `${a}${b}0${c}`;
  if (a.length === 5 && b.length === 4 && c.length === 2) return `${a}${b}${c}`;
  return null;
}

// Estrazione ZIP minimale (store/deflate) senza dipendenze: i bulk openFDA
// contengono un solo JSON per archivio.
export function unzipFirstFile(buffer) {
  let offset = 0;
  while (offset + 30 <= buffer.length) {
    const sig = buffer.readUInt32LE(offset);
    if (sig !== 0x04034b50) break;
    const method = buffer.readUInt16LE(offset + 8);
    const compressedSize = buffer.readUInt32LE(offset + 18);
    const nameLen = buffer.readUInt16LE(offset + 26);
    const extraLen = buffer.readUInt16LE(offset + 28);
    const dataStart = offset + 30 + nameLen + extraLen;
    const data = buffer.subarray(dataStart, dataStart + compressedSize);
    if (method === 0) return data;
    if (method === 8) return zlib.inflateRawSync(data);
    throw new Error(`Metodo ZIP non supportato: ${method}`);
  }
  throw new Error('Archivio ZIP non riconosciuto');
}

export function mapFdaRecord(r) {
  const rows = [];
  const name = r.brand_name || r.generic_name;
  if (!name) return rows;
  const ingredients = (r.active_ingredients ?? [])
    .map((i) => [i.name, i.strength].filter(Boolean).join(' ')).join('; ') || null;
  for (const pkg of r.packaging ?? []) {
    const ndc = normalizeNdc(pkg.package_ndc);
    if (!ndc) continue;
    rows.push({
      catalog_id: META.id, country_code: META.countryCode, national_code: ndc,
      name,
      description: [r.generic_name !== name ? r.generic_name : null, pkg.description]
        .filter(Boolean).join(' · ').slice(0, 500) || null,
      form: r.dosage_form ?? null,
      active_ingredient: ingredients,
      holder: r.labeler_name ?? null,
      codice_atc: null,
      supply: r.product_type ?? null,
      leaflet_url: null, info_url: null,
      status: r.marketing_category ?? null,
      gtin: null,
      extra: { route: r.route ?? [], pharm_class: r.pharm_class ?? [], product_ndc: r.product_ndc ?? null },
      updated_at: new Date().toISOString(),
    });
  }
  return rows;
}

async function main() {
  const argv = process.argv.slice(2);
  const dryRun = argv.includes('--dry-run');
  const limitIdx = argv.indexOf('--limit');
  const limit = limitIdx >= 0 ? Number.parseInt(argv[limitIdx + 1], 10) : Infinity;

  const index = await (await fetch('https://api.fda.gov/download.json')).json();
  const partitions = index?.results?.drug?.ndc?.partitions ?? [];
  if (!partitions.length) throw new Error('Nessuna partizione drug/ndc in download.json');
  let rows = [];
  for (const part of partitions) {
    console.log(`Scarico ${part.file} (${part.size_mb} MB, ${part.records} record)...`);
    const res = await fetch(part.file);
    if (!res.ok) throw new Error(`Download openFDA fallito: HTTP ${res.status}`);
    const json = JSON.parse(unzipFirstFile(Buffer.from(await res.arrayBuffer())).toString('utf8'));
    for (const record of json.results ?? []) {
      rows.push(...mapFdaRecord(record));
      if (rows.length >= limit) break;
    }
    if (rows.length >= limit) break;
  }
  rows = rows.slice(0, limit);
  // Dedupe per NDC (stessa confezione può comparire più volte).
  rows = [...new Map(rows.map((r) => [r.national_code, r])).values()];
  console.log(`openFDA: ${rows.length} confezioni NDC da importare.`);
  if (dryRun) { console.log('[dry-run] Esempio:', JSON.stringify(rows[0], null, 2)); return; }
  const { url, key } = requireSupabaseEnv('npm run import:us-fda');
  await registerCatalog(url, key, META, rows.length);
  const done = await upsertCatalogMedicines(url, key, rows, 500, (n) => console.log(`  upsert: ${n}`));
  console.log(`Import USA completato: ${done} confezioni. Fonte: openFDA (CC0).`);
}

if (import.meta.url === `file://${process.argv[1]}`) {
  main().catch((e) => { console.error(`Errore import USA: ${e.message}`); process.exit(1); });
}
