#!/usr/bin/env node
// Import del catalogo ufficiale AIFA delle confezioni in aifa_medicines.
//
// Fonte: https://drive.aifa.gov.it/farmaci/confezioni_fornitura.csv
// (~79 MB, ~160.000 confezioni, aggiornamento quotidiano dichiarato).
// Dati AIFA con licenza CC BY 4.0: attribuzione obbligatoria (vedi README).
//
// Uso:
//   SUPABASE_URL=https://<ref>.supabase.co \
//   SUPABASE_SERVICE_ROLE_KEY=<service_role o sb_secret_...> \
//   npm run import:aifa
//
// Opzioni:
//   --file <path>   legge un CSV locale invece di scaricarlo
//   --url <url>     URL alternativo del CSV (o env AIFA_CSV_URL)
//   --dry-run       parsa e conta senza scrivere sul database
//   --limit <N>     processa al massimo N righe dati (per prove)
//
// La chiave service_role bypassa le Row Level Security: usala SOLO qui, dal
// terminale, mai nel browser e mai committata. Lo script è idempotente
// (upsert su aic): rieseguirlo aggiorna il catalogo.

import { createReadStream } from 'node:fs';
import { stat } from 'node:fs/promises';
import { registerCatalog, upsertCatalogMedicines } from './catalog-common.mjs';

const DEFAULT_CSV_URL = 'https://drive.aifa.gov.it/farmaci/confezioni_fornitura.csv';
const BATCH_SIZE = 500;

// Mappa colonne CSV AIFA -> colonne aifa_medicines.
const COLUMN_MAP = {
  CODICE_AIC: 'aic',
  DENOMINAZIONE: 'denominazione',
  DESCRIZIONE: 'descrizione',
  FORMA: 'forma',
  PA_ASSOCIATI: 'principio_attivo',
  RAGIONE_SOCIALE: 'titolare',
  CODICE_ATC: 'codice_atc',
  FORNITURA: 'fornitura',
  LINK_FI: 'link_fi',
  LINK_RCP: 'link_rcp',
  STATO_AMMINISTRATIVO: 'stato',
};

function parseArgs(argv) {
  const args = { dryRun: false, limit: Infinity, file: null, url: null };
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === '--dry-run') args.dryRun = true;
    else if (arg === '--file') args.file = argv[++i];
    else if (arg === '--url') args.url = argv[++i];
    else if (arg === '--limit') args.limit = Number.parseInt(argv[++i], 10);
    else if (arg === '--help' || arg === '-h') {
      console.log('Uso: node scripts/import-aifa.mjs [--file path] [--url url] [--dry-run] [--limit N]');
      process.exit(0);
    } else {
      throw new Error(`Opzione sconosciuta: ${arg} (prova --help)`);
    }
  }
  if (args.limit !== Infinity && (!Number.isInteger(args.limit) || args.limit <= 0)) {
    throw new Error('--limit deve essere un intero positivo');
  }
  if ((args.file !== null && !args.file) || (args.url !== null && !args.url)) {
    throw new Error('--file e --url richiedono un valore');
  }
  return args;
}

// Stessa validazione di services/barcode.ts (script autonomo, nessuna
// dipendenza dal bundle): AIC 9 cifre, prima 0, cifra di controllo.
function isValidAic(aic) {
  if (!/^0\d{8}$/.test(aic)) return false;
  let sum = 0;
  for (let i = 0; i < 8; i++) {
    const digit = aic.charCodeAt(i) - 48;
    if (i % 2 === 1) {
      const doubled = digit * 2;
      sum += Math.floor(doubled / 10) + (doubled % 10);
    } else {
      sum += digit;
    }
  }
  return sum % 10 === aic.charCodeAt(8) - 48;
}

// Parser CSV incrementale: delimitatore ';', campi tra virgolette con
// escape "" e possibili ';'/newline dentro le virgolette. Alimentato a
// chunk per non caricare in memoria l'intero file da 79 MB.
class CsvParser {
  constructor() {
    this.field = '';
    this.row = [];
    this.inQuotes = false;
    this.quotePending = false; // '"' visto in quotes: escape o chiusura?
    this.fieldStarted = false;
  }

  push(chunk) {
    const rows = [];
    for (let i = 0; i < chunk.length; i++) {
      const char = chunk[i];
      if (this.quotePending) {
        this.quotePending = false;
        if (char === '"') {
          this.field += '"';
          continue;
        }
        this.inQuotes = false;
        // ricadi sotto per processare char fuori dalle virgolette
      }
      if (this.inQuotes) {
        if (char === '"') this.quotePending = true;
        else this.field += char;
      } else if (char === '"' && !this.fieldStarted) {
        this.inQuotes = true;
        this.fieldStarted = true;
      } else if (char === ';') {
        this.row.push(this.field);
        this.field = '';
        this.fieldStarted = false;
      } else if (char === '\n') {
        this.row.push(this.field);
        this.field = '';
        this.fieldStarted = false;
        rows.push(this.row);
        this.row = [];
      } else if (char !== '\r') {
        this.field += char;
        this.fieldStarted = true;
      }
    }
    return rows;
  }

  finish() {
    if (this.quotePending) {
      this.quotePending = false;
      this.inQuotes = false;
    }
    if (this.fieldStarted || this.field || this.row.length > 0) {
      this.row.push(this.field);
      const row = this.row;
      this.row = [];
      this.field = '';
      this.fieldStarted = false;
      return [row];
    }
    return [];
  }
}

async function* readCsvRows(args) {
  const parser = new CsvParser();
  if (args.file) {
    const info = await stat(args.file).catch(() => null);
    if (!info) throw new Error(`File CSV non trovato: ${args.file}`);
    console.log(`Leggo CSV locale ${args.file} (${(info.size / 1024 / 1024).toFixed(1)} MB)`);
    const stream = createReadStream(args.file, { encoding: 'utf8' });
    for await (const chunk of stream) {
      yield* parser.push(chunk);
    }
  } else {
    const url = args.url || process.env.AIFA_CSV_URL || DEFAULT_CSV_URL;
    console.log(`Scarico catalogo AIFA da ${url} ...`);
    const response = await fetch(url);
    if (!response.ok || !response.body) {
      throw new Error(`Download CSV AIFA fallito: HTTP ${response.status}`);
    }
    const decoder = new TextDecoder('utf-8');
    for await (const chunk of response.body) {
      yield* parser.push(decoder.decode(chunk, { stream: true }));
    }
    yield* parser.push(decoder.decode());
  }
  yield* parser.finish();
}

function checkServiceKey(key) {
  if (!key) {
    throw new Error(
      'Manca SUPABASE_SERVICE_ROLE_KEY. Esempio:\n' +
        '  SUPABASE_URL=https://<ref>.supabase.co SUPABASE_SERVICE_ROLE_KEY=<chiave> npm run import:aifa\n' +
        'La chiave service_role (o sb_secret_...) è in Supabase > Settings > API Keys.\n' +
        'Usala solo dal terminale: mai nel browser, mai committata. Per una prova senza database usa --dry-run.',
    );
  }
  if (key.startsWith('sb_publishable_')) {
    throw new Error(
      'SUPABASE_SERVICE_ROLE_KEY contiene una chiave pubblica (sb_publishable_...): ' +
        'per scrivere il catalogo serve la service_role / sb_secret_..., solo dal terminale.',
    );
  }
  const parts = key.split('.');
  if (parts.length === 3) {
    try {
      const payload = JSON.parse(Buffer.from(parts[1], 'base64url').toString('utf8'));
      if (payload.role && payload.role !== 'service_role') {
        throw new Error(
          `SUPABASE_SERVICE_ROLE_KEY ha ruolo "${payload.role}": serve la chiave service_role, solo dal terminale.`,
        );
      }
    } catch (err) {
      if (err.message.includes('service_role')) throw err;
      // JWT non decodificabile: lascia decidere a PostgREST.
    }
  }
}

async function upsertBatch(supabaseUrl, serviceKey, batch) {
  const response = await fetch(`${supabaseUrl}/rest/v1/aifa_medicines?on_conflict=aic`, {
    method: 'POST',
    headers: {
      apikey: serviceKey,
      Authorization: `Bearer ${serviceKey}`,
      'Content-Type': 'application/json',
      Prefer: 'resolution=merge-duplicates,return=minimal',
    },
    body: JSON.stringify(batch),
  });
  if (!response.ok) {
    const body = (await response.text().catch(() => '')).slice(0, 500);
    throw new Error(
      `Upsert aifa_medicines fallito: HTTP ${response.status} ${body}\n` +
        'Controlla di aver rieseguito supabase/install.sql (tabella aifa_medicines) ' +
        'e che SUPABASE_URL/SUPABASE_SERVICE_ROLE_KEY siano del progetto giusto.',
    );
  }
}

async function main() {
  const args = parseArgs(process.argv.slice(2));

  const supabaseUrl = (process.env.SUPABASE_URL || '').trim().replace(/\/+$/, '');
  const serviceKey = (process.env.SUPABASE_SERVICE_ROLE_KEY || '').trim();
  if (!args.dryRun) {
    if (!supabaseUrl) {
      throw new Error(
        'Manca SUPABASE_URL (es. https://<ref>.supabase.co). ' +
          'Per una prova senza database usa --dry-run.',
      );
    }
    checkServiceKey(serviceKey);
  }

  const counts = { read: 0, valid: 0, invalidAic: 0, skipped: 0, duplicates: 0, upserted: 0 };
  if (!args.dryRun) {
    await registerCatalog(supabaseUrl, serviceKey, {
      id: 'IT-AIFA', countryCode: 'IT', name: 'AIFA — confezioni farmaci',
      sourceUrl: DEFAULT_CSV_URL, license: 'CC BY 4.0 (attribuzione AIFA)',
    }, null);
  }
  let headerIndex = null;
  let batchByAic = new Map();
  let sample = null;

  const flushBatch = async () => {
    if (batchByAic.size === 0) return;
    const batch = [...batchByAic.values()];
    batchByAic = new Map();
    if (args.dryRun) {
      counts.upserted += batch.length;
      return;
    }
    await upsertBatch(supabaseUrl, serviceKey, batch);
    // Modello multi-catalogo: stessa confezione anche in catalog_medicines.
    await upsertCatalogMedicines(supabaseUrl, serviceKey, batch.map((r) => ({
      catalog_id: 'IT-AIFA', country_code: 'IT', national_code: r.aic,
      name: r.denominazione, description: r.descrizione, form: r.forma,
      active_ingredient: r.principio_attivo, holder: r.titolare,
      codice_atc: r.codice_atc, supply: r.fornitura,
      leaflet_url: r.link_fi, info_url: r.link_rcp, status: r.stato,
      gtin: null, extra: {}, updated_at: r.updated_at,
    })), BATCH_SIZE);
    counts.upserted += batch.length;
    console.log(`  upsert: ${counts.upserted} confezioni`);
  };

  for await (const row of readCsvRows(args)) {
    if (headerIndex === null) {
      const header = row.map((name) => name.trim().replace(/^\uFEFF/, ''));
      headerIndex = {};
      for (const [csvName, column] of Object.entries(COLUMN_MAP)) {
        const index = header.indexOf(csvName);
        if (index === -1 && (csvName === 'CODICE_AIC' || csvName === 'DENOMINAZIONE')) {
          throw new Error(`Colonna obbligatoria ${csvName} assente nell'intestazione CSV: ${header.join(';')}`);
        }
        headerIndex[column] = index;
      }
      continue;
    }
    if (counts.read >= args.limit) break;
    if (row.length === 1 && row[0].trim() === '') continue; // riga vuota finale
    counts.read++;

    const record = { updated_at: new Date().toISOString() };
    for (const column of Object.values(COLUMN_MAP)) {
      const index = headerIndex[column];
      const value = index >= 0 ? (row[index] ?? '').trim() : '';
      record[column] = value === '' ? null : value;
    }

    if (!record.aic || !isValidAic(record.aic)) {
      counts.invalidAic++;
      continue;
    }
    if (!record.denominazione) {
      counts.skipped++;
      continue;
    }
    counts.valid++;
    if (!sample) sample = record;
    if (batchByAic.has(record.aic)) counts.duplicates++;
    batchByAic.set(record.aic, record);
    if (batchByAic.size >= BATCH_SIZE) await flushBatch();
    if (counts.read % 20000 === 0) console.log(`  lette ${counts.read} righe...`);
  }
  await flushBatch();

  console.log(
    `${args.dryRun ? '[dry-run] ' : ''}Import AIFA completato: ` +
      `righe lette ${counts.read}, valide ${counts.valid}, ` +
      `AIC non validi scartati ${counts.invalidAic}, senza denominazione ${counts.skipped}, ` +
      `duplicati nello stesso batch ${counts.duplicates}, ` +
      `${args.dryRun ? 'da scrivere' : 'scritte'} ${counts.upserted}.`,
  );
  if (args.dryRun && sample) {
    console.log('Esempio di record mappato:', JSON.stringify(sample, null, 2));
  }
}

main().catch((err) => {
  console.error(`Errore import AIFA: ${err.message}`);
  process.exit(1);
});
