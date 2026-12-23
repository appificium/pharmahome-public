// Parsing puro dei codici sulle confezioni farmaceutiche italiane.
// Nessuna dipendenza da DOM/rete: testabile in isolamento (barcode.test.ts).
//
// Formati gestiti:
// - DataMatrix GS1 (DM 6/3/2025, obbligatorio dal 9/2/2027):
//   AI 01 GTIN-14, AI 17 scadenza AAMMGG, AI 10 lotto, AI 21 seriale
//   (letto per avanzare nel parsing ma MAI restituito/salvato),
//   AI 716 codice AIC a 9 cifre. Il GTIN non contiene l'AIC.
// - Bollino farmaceutico Code 32: 6 caratteri base32 in simbologia
//   Code 39; in chiaro "A" + 9 cifre AIC, con possibili suffissi /E, /M.
// - AIC digitato a mano: 9 cifre, oppure 8 (si riaggiunge lo 0 iniziale).
// - EAN-13 retail: è un GTIN, nessuna relazione con l'AIC; si salva
//   come gtin senza lookup nel catalogo.

export type BarcodeFormat = 'datamatrix' | 'code32' | 'ean13' | 'upc-ndc' | 'ndc-manuale' | 'aic-manuale' | 'unknown';

export interface ParsedBarcode {
  aic?: string;
  /** NDC USA normalizzato 5-4-2 (11 cifre) o candidati da UPC-A. */
  ndc?: string;
  ndcCandidates?: string[];
  /** Catalogo suggerito dal formato: IT-AIFA, US-FDA. */
  catalogId?: string;
  nationalCode?: string;
  gtin?: string;
  lotto?: string;
  /** Data di scadenza YYYY-MM-DD (da AI 17 del DataMatrix). */
  expiryDate?: string;
  format: BarcodeFormat;
}

const GS = '\x1d'; // separatore GS1 (FNC1) tra campi a lunghezza variabile

// ---------------------------------------------------------------------------
// Codice AIC: 9 cifre, prima cifra 0, ultima cifra di controllo.
// Controllo: raddoppiare le cifre in posizione pari (A2,A4,A6,A8) sommando
// quoziente e resto della divisione per 10, aggiungere le cifre dispari
// (A1,A3,A5,A7); il totale mod 10 deve uguagliare la cifra di controllo A9.
// L'AIC va sempre trattato come stringa (lo zero iniziale è significativo).
// ---------------------------------------------------------------------------

export function isValidAic(aic: string): boolean {
  if (!/^0\d{8}$/.test(aic)) return false;
  let sum = 0;
  for (let i = 0; i < 8; i++) {
    const digit = aic.charCodeAt(i) - 48;
    if (i % 2 === 1) {
      // posizione pari (A2, A4, A6, A8): raddoppia, somma quoziente + resto
      const doubled = digit * 2;
      sum += Math.floor(doubled / 10) + (doubled % 10);
    } else {
      sum += digit;
    }
  }
  return sum % 10 === aic.charCodeAt(8) - 48;
}

// ---------------------------------------------------------------------------
// Code 32: base 32 con alfabeto 0-9 e lettere escluse A, E, I, O.
// Conversione: intero in base 32 -> decimale con zero-pad a 9 cifre = AIC.
// Esempio: AIC 012345676 <-> 0CSSBD.
// ---------------------------------------------------------------------------

const CODE32_ALPHABET = '0123456789BCDFGHJKLMNPQRSTVWXYZ';
const CODE32_PATTERN = /^[0-9BCDFGHJKLMNPQRSTVWXYZ]{6}$/;

export function code32ToAic(code: string): string | null {
  const normalized = code.trim().toUpperCase();
  if (!CODE32_PATTERN.test(normalized)) return null;
  let value = 0;
  for (const char of normalized) {
    value = value * 32 + CODE32_ALPHABET.indexOf(char);
  }
  return String(value).padStart(9, '0');
}

export function aicToCode32(aic: string): string | null {
  if (!/^\d{9}$/.test(aic)) return null;
  let value = parseInt(aic, 10);
  if (value >= 32 ** 6) return null;
  let result = '';
  for (let i = 0; i < 6; i++) {
    result = CODE32_ALPHABET[value % 32] + result;
    value = Math.floor(value / 32);
  }
  return result;
}

// ---------------------------------------------------------------------------
// DataMatrix GS1
// ---------------------------------------------------------------------------

// Application Identifier a lunghezza fissa (lunghezza del valore).
const FIXED_LENGTH_AIS: Record<string, number> = {
  '01': 14, // GTIN-14
  '17': 6, // scadenza AAMMGG
  '716': 9, // codice AIC italiano
};
// Application Identifier a lunghezza variabile (fino a GS o fine stringa).
const VARIABLE_LENGTH_AIS = new Set(['10', '21']); // lotto, seriale

function parseGs1Expiry(value: string): string | undefined {
  if (!/^\d{6}$/.test(value)) return undefined;
  const year = 2000 + parseInt(value.slice(0, 2), 10);
  const month = parseInt(value.slice(2, 4), 10);
  let day = parseInt(value.slice(4, 6), 10);
  if (month < 1 || month > 12) return undefined;
  const lastDay = new Date(Date.UTC(year, month, 0)).getUTCDate();
  // Giorno 00 in GS1 significa "ultimo giorno del mese".
  if (day === 0) day = lastDay;
  if (day > lastDay) return undefined;
  const mm = String(month).padStart(2, '0');
  const dd = String(day).padStart(2, '0');
  return `${year}-${mm}-${dd}`;
}

function parseGs1(input: string): ParsedBarcode | null {
  const result: ParsedBarcode = { format: 'datamatrix' };
  let pos = 0;
  let foundAny = false;

  while (pos < input.length) {
    if (input[pos] === GS) {
      pos++;
      continue;
    }
    // AI più lungo prima: 716 (3 cifre) prima degli AI a 2 cifre.
    const ai3 = input.slice(pos, pos + 3);
    const ai2 = input.slice(pos, pos + 2);
    let ai: string;
    let value: string;

    if (ai3 in FIXED_LENGTH_AIS) {
      ai = ai3;
      const len = FIXED_LENGTH_AIS[ai];
      value = input.slice(pos + 3, pos + 3 + len);
      if (value.length < len) break;
      pos += 3 + len;
    } else if (ai2 in FIXED_LENGTH_AIS) {
      ai = ai2;
      const len = FIXED_LENGTH_AIS[ai];
      value = input.slice(pos + 2, pos + 2 + len);
      if (value.length < len) break;
      pos += 2 + len;
    } else if (VARIABLE_LENGTH_AIS.has(ai2)) {
      ai = ai2;
      const start = pos + 2;
      const gsIndex = input.indexOf(GS, start);
      const end = gsIndex === -1 ? input.length : gsIndex;
      value = input.slice(start, end);
      pos = end;
    } else {
      // AI sconosciuto: impossibile sapere dove finisce il campo, ci fermiamo
      // e teniamo quanto già estratto.
      break;
    }

    foundAny = true;
    switch (ai) {
      case '01':
        if (/^\d{14}$/.test(value)) result.gtin = value;
        break;
      case '17': {
        const expiry = parseGs1Expiry(value);
        if (expiry) result.expiryDate = expiry;
        break;
      }
      case '10':
        if (value) result.lotto = value;
        break;
      case '21':
        // Numero seriale univoco della confezione: non va mai salvato.
        break;
      case '716':
        // AIC da DataMatrix: si accetta così com'è se sono 9 cifre. La cifra
        // di controllo non viene imposta qui: il codice è letto dalla
        // confezione e l'eventuale mancata corrispondenza nel catalogo AIFA
        // viene segnalata all'utente, che può correggere il campo a mano.
        if (/^\d{9}$/.test(value)) { result.aic = value; result.catalogId = 'IT-AIFA'; result.nationalCode = value; }
        break;
    }
  }

  return foundAny ? result : null;
}

// ---------------------------------------------------------------------------
// EAN-13 (GTIN retail): validazione cifra di controllo standard GS1.
// ---------------------------------------------------------------------------

function isValidEan13(code: string): boolean {
  if (!/^\d{13}$/.test(code)) return false;
  let sum = 0;
  for (let i = 0; i < 12; i++) {
    const digit = code.charCodeAt(i) - 48;
    sum += i % 2 === 0 ? digit : digit * 3;
  }
  return (10 - (sum % 10)) % 10 === code.charCodeAt(12) - 48;
}


// ---------------------------------------------------------------------------
// USA: NDC e UPC-A. Sulle confezioni USA il barcode è UPC-A con number
// system 3 seguito dalle 10 cifre NDC; la segmentazione (4-4-2, 5-3-2,
// 5-4-1) è ambigua dal solo UPC, quindi si generano i candidati
// normalizzati 5-4-2 e il lookup li prova tutti.
// ---------------------------------------------------------------------------

export function normalizeNdc(raw: string): string | null {
  const parts = raw.trim().split('-');
  if (parts.length === 3) {
    const [a, b, c] = parts;
    if (!/^\d+$/.test(a + b + c)) return null;
    if (a.length === 4 && b.length === 4 && c.length === 2) return `0${a}${b}${c}`;
    if (a.length === 5 && b.length === 3 && c.length === 2) return `${a}0${b}${c}`;
    if (a.length === 5 && b.length === 4 && c.length === 1) return `${a}${b}0${c}`;
    if (a.length === 5 && b.length === 4 && c.length === 2) return `${a}${b}${c}`;
    return null;
  }
  const digits = raw.replace(/\D/g, '');
  if (/^\d{11}$/.test(digits)) return digits;
  return null;
}

export function ndcCandidatesFromUpc(upc: string): string[] {
  if (!/^3\d{10}\d$/.test(upc)) return [];
  const ndc10 = upc.slice(1, 11);
  const candidates = [
    `0${ndc10}`,                                   // 4-4-2
    `${ndc10.slice(0, 5)}0${ndc10.slice(5)}`,      // 5-3-2
    `${ndc10.slice(0, 9)}0${ndc10.slice(9)}`,      // 5-4-1
  ];
  return [...new Set(candidates)];
}

function isValidUpcA(code: string): boolean {
  if (!/^\d{12}$/.test(code)) return false;
  let sum = 0;
  for (let i = 0; i < 11; i++) {
    const d = code.charCodeAt(i) - 48;
    sum += i % 2 === 0 ? d * 3 : d;
  }
  return (10 - (sum % 10)) % 10 === code.charCodeAt(11) - 48;
}

// ---------------------------------------------------------------------------
// Entry point
// ---------------------------------------------------------------------------

export function parseBarcode(raw: string): ParsedBarcode {
  if (!raw) return { format: 'unknown' };
  // Alcuni scanner/trascrizioni rappresentano il separatore GS1 come "<GS>".
  let input = raw.trim().replace(/<GS>/gi, GS);

  // Prefisso di simbologia AIM: ]d2 = GS1 DataMatrix, ]C1 = GS1-128.
  const hasGs1Prefix = /^\](d2|C1)/.test(input);
  if (hasGs1Prefix) input = input.slice(3);
  // FNC1 iniziale residuo.
  if (input.startsWith(GS)) input = input.slice(1);

  // DataMatrix GS1: prefisso esplicito, presenza del separatore GS, oppure
  // stringa che inizia con AI 01 + GTIN-14 seguita da altri AI.
  if (
    hasGs1Prefix ||
    input.includes(GS) ||
    /^01\d{14}(17|10|21|716)/.test(input)
  ) {
    const parsed = parseGs1(input);
    if (parsed && (parsed.aic || parsed.gtin || parsed.lotto || parsed.expiryDate)) {
      return parsed;
    }
    return { format: 'unknown' };
  }

  // Da qui in poi: codici singoli. Via spazi/trattini (digitazione manuale)
  // e asterischi di start/stop del Code 39 se lo scanner li restituisce.
  const compact = input.replace(/[\s-]/g, '').replace(/^\*|\*$/g, '').toUpperCase();

  // In chiaro sul bollino: "A" + 9 cifre, con possibili suffissi /E o /M.
  const clearMatch = compact.match(/^A(\d{9})(?:\/[EM])?$/);
  if (clearMatch) {
    return isValidAic(clearMatch[1])
      ? { aic: clearMatch[1], catalogId: 'IT-AIFA', nationalCode: clearMatch[1], format: 'code32' }
      : { format: 'unknown' };
  }

  // AIC digitato a mano: 9 cifre, oppure 8 senza lo zero iniziale.
  if (/^\d{9}$/.test(compact)) {
    return isValidAic(compact)
      ? { aic: compact, catalogId: 'IT-AIFA', nationalCode: compact, format: 'aic-manuale' }
      : { format: 'unknown' };
  }
  if (/^\d{8}$/.test(compact)) {
    const aic = `0${compact}`;
    return isValidAic(aic) ? { aic, catalogId: 'IT-AIFA', nationalCode: aic, format: 'aic-manuale' } : { format: 'unknown' };
  }

  // NDC USA digitato a mano (con trattini, prima della compattazione).
  const ndcManual = normalizeNdc(input.trim());
  if (ndcManual && input.includes('-')) {
    return { ndc: ndcManual, ndcCandidates: [ndcManual], catalogId: 'US-FDA', nationalCode: ndcManual, format: 'ndc-manuale' };
  }

  // UPC-A USA (12 cifre, number system 3 = farmaci): contiene l'NDC.
  if (/^\d{12}$/.test(compact) && isValidUpcA(compact)) {
    const candidates = ndcCandidatesFromUpc(compact);
    if (candidates.length > 0) {
      return { gtin: compact, ndcCandidates: candidates, catalogId: 'US-FDA', format: 'upc-ndc' };
    }
    return { gtin: compact, format: 'ean13' };
  }

  // EAN-13 retail: GTIN. Se inizia con 0 è un UPC-A incorporato (USA).
  if (/^\d{13}$/.test(compact)) {
    if (!isValidEan13(compact)) return { format: 'unknown' };
    if (compact.startsWith('03') && isValidUpcA(compact.slice(1))) {
      const candidates = ndcCandidatesFromUpc(compact.slice(1));
      if (candidates.length > 0) {
        return { gtin: compact, ndcCandidates: candidates, catalogId: 'US-FDA', format: 'upc-ndc' };
      }
    }
    return { gtin: compact, format: 'ean13' };
  }

  // Bollino Code 32: 6 caratteri base32. Si accetta solo se l'AIC risultante
  // supera la cifra di controllo, per non scambiare altri Code 39 per AIC.
  if (CODE32_PATTERN.test(compact)) {
    const aic = code32ToAic(compact);
    if (aic && isValidAic(aic)) return { aic, catalogId: 'IT-AIFA', nationalCode: aic, format: 'code32' };
    return { format: 'unknown' };
  }

  return { format: 'unknown' };
}
