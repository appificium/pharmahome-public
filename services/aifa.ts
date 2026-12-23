import { AifaMedicine } from '../types';
import { supabase } from './supabaseClient';
import { atcTherapeuticClass, AtcLanguage } from './atc';

// Accesso in sola lettura al catalogo AIFA (tabella aifa_medicines).
// Il catalogo è facoltativo: viene popolato dall'utente con
// scripts/import-aifa.mjs. Se la tabella non esiste (install.sql non
// rieseguito) o è vuota (import non ancora fatto), queste funzioni
// restituiscono un risultato vuoto con un flag, senza lanciare errori:
// l'app deve continuare a funzionare con inserimento manuale.
// Dati: AIFA, licenza CC BY 4.0.

export interface AifaSearchResult {
  medicines: AifaMedicine[];
  /** false se la tabella aifa_medicines non è raggiungibile/esistente. */
  catalogAvailable: boolean;
  /** true se la tabella esiste ma non contiene ancora righe. */
  catalogEmpty: boolean;
}

export interface AifaLookupResult {
  medicine: AifaMedicine | null;
  catalogAvailable: boolean;
  catalogEmpty: boolean;
}

const AIFA_COLUMNS =
  'aic, denominazione, descrizione, forma, principio_attivo, titolare, codice_atc, fornitura, link_fi, link_rcp, stato, updated_at';

function mapRow(row: any): AifaMedicine {
  return {
    aic: row.aic,
    denominazione: row.denominazione,
    descrizione: row.descrizione ?? undefined,
    forma: row.forma ?? undefined,
    principioAttivo: row.principio_attivo ?? undefined,
    titolare: row.titolare ?? undefined,
    codiceAtc: row.codice_atc ?? undefined,
    fornitura: row.fornitura ?? undefined,
    linkFi: row.link_fi ?? undefined,
    linkRcp: row.link_rcp ?? undefined,
    stato: row.stato ?? undefined,
    updatedAt: row.updated_at ?? undefined,
  };
}

/** true se il catalogo contiene almeno una riga; null se non è leggibile. */
async function catalogHasRows(): Promise<boolean | null> {
  const { data, error } = await supabase
    .from('aifa_medicines')
    .select('aic')
    .limit(1);
  if (error) return null;
  return (data?.length ?? 0) > 0;
}

export const searchAifaMedicines = async (query: string): Promise<AifaSearchResult> => {
  // Sanifica per il filtro PostgREST or(): via caratteri strutturali
  // (virgola, parentesi) e wildcard LIKE.
  const sanitized = query.trim().replace(/[%_\\,()*]/g, ' ').replace(/\s+/g, ' ').trim();
  if (sanitized.length < 2) {
    return { medicines: [], catalogAvailable: true, catalogEmpty: false };
  }

  const pattern = `%${sanitized}%`;
  const { data, error } = await supabase
    .from('aifa_medicines')
    .select(AIFA_COLUMNS)
    .or(`denominazione.ilike.${pattern},principio_attivo.ilike.${pattern}`)
    .order('denominazione', { ascending: true })
    .limit(10);

  if (error) {
    console.warn('Catalogo AIFA non disponibile (tabella assente o non leggibile):', error.message);
    return { medicines: [], catalogAvailable: false, catalogEmpty: false };
  }

  const medicines = (data ?? []).map(mapRow);
  if (medicines.length > 0) {
    return { medicines, catalogAvailable: true, catalogEmpty: false };
  }
  // Nessun risultato: distingui "catalogo vuoto" da "nessuna corrispondenza"
  // per poter dare all'utente un messaggio utile.
  const hasRows = await catalogHasRows();
  return {
    medicines,
    catalogAvailable: hasRows !== null,
    catalogEmpty: hasRows === false,
  };
};

export const getAifaByAic = async (aic: string): Promise<AifaLookupResult> => {
  const { data, error } = await supabase
    .from('aifa_medicines')
    .select(AIFA_COLUMNS)
    .eq('aic', aic)
    .maybeSingle();

  if (error) {
    console.warn('Catalogo AIFA non disponibile (tabella assente o non leggibile):', error.message);
    return { medicine: null, catalogAvailable: false, catalogEmpty: false };
  }
  if (data) {
    return { medicine: mapRow(data), catalogAvailable: true, catalogEmpty: false };
  }
  const hasRows = await catalogHasRows();
  return {
    medicine: null,
    catalogAvailable: hasRows !== null,
    catalogEmpty: hasRows === false,
  };
};

/** Nome da precompilare nel form: denominazione + descrizione confezione. */
export function aifaMedicineName(medicine: AifaMedicine): string {
  const name = medicine.descrizione
    ? `${medicine.denominazione} ${medicine.descrizione}`
    : medicine.denominazione;
  return name.trim().slice(0, 200);
}

/** Descrizione da precompilare ("a cosa serve"): classe terapeutica
 * dal codice ATC + principio attivo. Modificabile nel form; il testo
 * già scritto dall'utente non viene mai sovrascritto. */
export function aifaMedicineDescription(medicine: AifaMedicine, language: AtcLanguage = 'en'): string {
  return [atcTherapeuticClass(medicine.codiceAtc, language), medicine.principioAttivo, medicine.forma]
    .filter((part): part is string => Boolean(part && part.trim()))
    .join(' · ')
    .slice(0, 500);
}
