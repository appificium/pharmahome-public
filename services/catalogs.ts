import { CatalogMedicine, InstalledCatalog } from '../types';
import { supabase } from './supabaseClient';
import { atcTherapeuticClass, AtcLanguage } from './atc';

// Architettura multi-catalogo: più cataloghi nazionali/regionali attivi
// insieme nella stessa installazione (es. farmaci IT + US + RU in casa).
// Ogni catalogo è importato dall'utente nel proprio Supabase con uno
// script da terminale (service key mai nel browser) e può essere aggiunto
// in un secondo momento senza reinstallare: basta rieseguire install.sql
// (idempotente) e lanciare lo script di import del nuovo catalogo.

export interface CatalogDefinition {
  id: string;
  countryCode: string;
  countryLabel: string;
  name: string;
  sourceUrl: string;
  license: string;
  importCommand?: string;
  status: 'available' | 'manual-only';
  note: string;
}

export const CATALOG_DEFINITIONS: CatalogDefinition[] = [
  {
    id: 'IT-AIFA', countryCode: 'IT', countryLabel: 'Italia',
    name: 'AIFA — confezioni farmaci',
    sourceUrl: 'https://drive.aifa.gov.it/farmaci/confezioni_fornitura.csv',
    license: 'CC BY 4.0 (attribuzione AIFA)',
    importCommand: 'npm run import:aifa', status: 'available',
    note: 'Codice AIC, bollino Code 32 e DataMatrix AI 716.',
  },
  {
    id: 'EU-EMA', countryCode: 'EU', countryLabel: 'Europa (EMA)',
    name: 'EMA — farmaci autorizzati centralmente',
    sourceUrl: 'https://www.ema.europa.eu/en/documents/report/medicines-output-medicines_json-report_en.json',
    license: '© EMA, riproduzione con attribuzione (legal notice EMA)',
    importCommand: 'npm run import:ema', status: 'available',
    note: 'Solo procedura centralizzata (~1.570 farmaci): nome, principio attivo, ATC, indicazione, link EPAR. Nessun GTIN/codice nazionale: complemento, non sostituisce i cataloghi nazionali.',
  },
  {
    id: 'US-FDA', countryCode: 'US', countryLabel: 'USA',
    name: 'openFDA — NDC Directory',
    sourceUrl: 'https://open.fda.gov/apis/drug/ndc/',
    license: 'CC0 (openFDA)',
    importCommand: 'npm run import:us-fda', status: 'available',
    note: 'Codice NDC; barcode UPC-A confezione convertibile in NDC.',
  },
  {
    id: 'RU-GRLS', countryCode: 'RU', countryLabel: 'Russia',
    name: 'Registro statale farmaci (GRLS)',
    sourceUrl: 'https://grls.rosminzdrav.ru/',
    license: 'Nessun dataset aperto con licenza chiara verificato',
    status: 'manual-only',
    note: 'Open data GRLS fermo al 2017, nessun bulk corrente con GTIN: inserimento manuale; DataMatrix Chestny ZNAK = solo GTIN/seriale, scadenza/lotto stampati da inserire a mano.',
  },
];

const ACTIVE_KEY = 'pharmahome_active_catalogs';

export function getActiveCatalogIds(): string[] | null {
  try {
    const raw = window.localStorage.getItem(ACTIVE_KEY);
    if (!raw) return null; // null = tutti i cataloghi installati
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((x) => typeof x === 'string') : null;
  } catch { return null; }
}

export function setActiveCatalogIds(ids: string[] | null): void {
  try {
    if (ids === null) window.localStorage.removeItem(ACTIVE_KEY);
    else window.localStorage.setItem(ACTIVE_KEY, JSON.stringify(ids));
  } catch { /* storage non disponibile */ }
}

export function catalogDefinition(id?: string): CatalogDefinition | undefined {
  return CATALOG_DEFINITIONS.find((c) => c.id === id);
}

const COLUMNS = 'catalog_id, country_code, national_code, name, description, form, active_ingredient, holder, codice_atc, supply, leaflet_url, info_url, status, gtin, updated_at';

function mapRow(row: any): CatalogMedicine {
  return {
    catalogId: row.catalog_id, countryCode: row.country_code,
    nationalCode: row.national_code, name: row.name,
    description: row.description ?? undefined, form: row.form ?? undefined,
    activeIngredient: row.active_ingredient ?? undefined,
    holder: row.holder ?? undefined, codiceAtc: row.codice_atc ?? undefined,
    supply: row.supply ?? undefined, leafletUrl: row.leaflet_url ?? undefined,
    infoUrl: row.info_url ?? undefined, status: row.status ?? undefined,
    gtin: row.gtin ?? undefined, updatedAt: row.updated_at ?? undefined,
  };
}

export interface CatalogSearchResult {
  medicines: CatalogMedicine[];
  catalogAvailable: boolean;
  catalogEmpty: boolean;
}

function sanitize(query: string): string {
  return query.trim().replace(/[%_\\,()*]/g, ' ').replace(/\s+/g, ' ').trim();
}

export async function listInstalledCatalogs(): Promise<InstalledCatalog[]> {
  const { data, error } = await supabase.from('installed_catalogs').select('*');
  if (error) return [];
  return (data ?? []).map((r: any) => ({
    catalogId: r.catalog_id, countryCode: r.country_code, name: r.name,
    sourceUrl: r.source_url ?? undefined, license: r.license ?? undefined,
    rowCount: r.row_count ?? undefined, importedAt: r.imported_at ?? undefined,
  }));
}

export async function searchCatalogMedicines(query: string): Promise<CatalogSearchResult> {
  const q = sanitize(query);
  if (q.length < 2) return { medicines: [], catalogAvailable: true, catalogEmpty: false };
  let req = supabase.from('catalog_medicines').select(COLUMNS)
    .or(`name.ilike.%${q}%,active_ingredient.ilike.%${q}%`)
    .order('name', { ascending: true }).limit(12);
  const active = getActiveCatalogIds();
  if (active && active.length > 0) req = req.in('catalog_id', active);
  const { data, error } = await req;
  if (error) {
    console.warn('Cataloghi non disponibili:', error.message);
    return { medicines: [], catalogAvailable: false, catalogEmpty: false };
  }
  const medicines = (data ?? []).map(mapRow);
  if (medicines.length > 0) return { medicines, catalogAvailable: true, catalogEmpty: false };
  const { data: anyRow, error: anyErr } = await supabase
    .from('catalog_medicines').select('national_code').limit(1);
  return { medicines, catalogAvailable: !anyErr, catalogEmpty: !anyErr && (anyRow?.length ?? 0) === 0 };
}

export async function getCatalogMedicine(catalogId: string, nationalCode: string): Promise<CatalogMedicine | null> {
  const { data, error } = await supabase.from('catalog_medicines').select(COLUMNS)
    .eq('catalog_id', catalogId).eq('national_code', nationalCode).maybeSingle();
  if (error || !data) return null;
  return mapRow(data);
}

/** Lookup per GTIN/EAN nei cataloghi attivi (DataMatrix senza codice nazionale). */
export async function getCatalogMedicineByGtin(gtin: string): Promise<CatalogMedicine | null> {
  const variants = [gtin, gtin.replace(/^0+/, '')].filter(Boolean);
  let req = supabase.from('catalog_medicines').select(COLUMNS).in('gtin', variants).limit(1);
  const active = getActiveCatalogIds();
  if (active && active.length > 0) req = req.in('catalog_id', active);
  const { data, error } = await req;
  if (error || !data?.length) return null;
  return mapRow(data[0]);
}

export function catalogMedicineName(m: CatalogMedicine): string {
  return (m.description ? `${m.name} ${m.description}` : m.name).trim().slice(0, 200);
}

export function catalogMedicineDescription(m: CatalogMedicine, language: AtcLanguage = 'en'): string {
  return [atcTherapeuticClass(m.codiceAtc, language), m.activeIngredient, m.form]
    .filter((p): p is string => Boolean(p && p.trim())).join(' · ').slice(0, 500);
}
