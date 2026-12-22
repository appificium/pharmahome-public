import { describe, expect, it } from 'vitest';
import { aicToCode32, code32ToAic, isValidAic, parseBarcode } from './barcode';

const GS = '\x1d';

describe('isValidAic', () => {
  it('accetta un AIC con cifra di controllo corretta', () => {
    expect(isValidAic('012345676')).toBe(true);
    expect(isValidAic('000367045')).toBe(true); // prima riga del CSV AIFA
  });

  it('rifiuta cifra di controllo errata, lunghezza errata e non-cifre', () => {
    expect(isValidAic('012345677')).toBe(false);
    expect(isValidAic('12345676')).toBe(false);
    expect(isValidAic('01234567A')).toBe(false);
    expect(isValidAic('112345676')).toBe(false); // la prima cifra deve essere 0
  });
});

describe('Code 32', () => {
  it('converte l\'esempio noto AIC 012345676 <-> 0CSSBD', () => {
    expect(code32ToAic('0CSSBD')).toBe('012345676');
    expect(aicToCode32('012345676')).toBe('0CSSBD');
  });

  it('rifiuta caratteri fuori alfabeto (A, E, I, O)', () => {
    expect(code32ToAic('0CSSBA')).toBeNull();
    expect(code32ToAic('ABCDEF')).toBeNull();
  });

  it('parseBarcode riconosce il bollino Code 32', () => {
    expect(parseBarcode('0CSSBD')).toEqual({ aic: '012345676', catalogId: 'IT-AIFA', nationalCode: '012345676', format: 'code32' });
    expect(parseBarcode('0cssbd')).toEqual({ aic: '012345676', catalogId: 'IT-AIFA', nationalCode: '012345676', format: 'code32' });
  });

  it('parseBarcode riconosce A + 9 cifre con suffissi /E e /M', () => {
    expect(parseBarcode('A012345676')).toEqual({ aic: '012345676', catalogId: 'IT-AIFA', nationalCode: '012345676', format: 'code32' });
    expect(parseBarcode('A012345676/E')).toEqual({ aic: '012345676', catalogId: 'IT-AIFA', nationalCode: '012345676', format: 'code32' });
    expect(parseBarcode('A012345676/M')).toEqual({ aic: '012345676', catalogId: 'IT-AIFA', nationalCode: '012345676', format: 'code32' });
  });
});

describe('AIC manuale', () => {
  it('accetta 9 cifre valide', () => {
    expect(parseBarcode('012345676')).toEqual({ aic: '012345676', catalogId: 'IT-AIFA', nationalCode: '012345676', format: 'aic-manuale' });
  });

  it('accetta 8 cifre riaggiungendo lo zero iniziale', () => {
    expect(parseBarcode('12345676')).toEqual({ aic: '012345676', catalogId: 'IT-AIFA', nationalCode: '012345676', format: 'aic-manuale' });
  });

  it('rifiuta AIC con cifra di controllo errata', () => {
    expect(parseBarcode('012345677')).toEqual({ format: 'unknown' });
    expect(parseBarcode('12345677')).toEqual({ format: 'unknown' });
  });
});

describe('DataMatrix GS1', () => {
  it('parsifica l\'esempio del decreto (AI 01/21/17/10/716), senza seriale', () => {
    const raw = `]d201080320890012362101234567890${GS}1727103010112345678${GS}716098765432`;
    const parsed = parseBarcode(raw);
    expect(parsed).toEqual({
      gtin: '08032089001236',
      expiryDate: '2027-10-30',
      lotto: '112345678',
      aic: '098765432',
      catalogId: 'IT-AIFA',
      nationalCode: '098765432',
      format: 'datamatrix',
    });
    // Il seriale (AI 21) non deve mai essere restituito.
    expect(JSON.stringify(parsed)).not.toContain('01234567890');
  });

  it('accetta la notazione <GS> al posto del separatore', () => {
    const raw = ']d201080320890012362101234567890<GS>1727103010112345678<GS>716098765432';
    expect(parseBarcode(raw).aic).toBe('098765432');
    expect(parseBarcode(raw).lotto).toBe('112345678');
  });

  it('gestisce un DataMatrix senza AI 716 (niente AIC, solo GTIN/lotto/scadenza)', () => {
    const raw = `]d201080320890012361727103010ABC123${GS}2101234567890`;
    expect(parseBarcode(raw)).toEqual({
      gtin: '08032089001236',
      expiryDate: '2027-10-30',
      lotto: 'ABC123',
      format: 'datamatrix',
    });
  });

  it('scadenza con giorno 00 = ultimo giorno del mese', () => {
    const raw = ']d2010803208900123617271100';
    expect(parseBarcode(raw).expiryDate).toBe('2027-11-30');
    const feb = ']d2010803208900123617280200';
    expect(parseBarcode(feb).expiryDate).toBe('2028-02-29'); // 2028 bisestile
  });

  it('riconosce la stringa GS1 anche senza prefisso ]d2', () => {
    const raw = `01080320890012361727103010LOTTO1${GS}716012345676`;
    const parsed = parseBarcode(raw);
    expect(parsed.format).toBe('datamatrix');
    expect(parsed.aic).toBe('012345676');
    expect(parsed.lotto).toBe('LOTTO1');
  });
});

describe('EAN-13', () => {
  it('restituisce il GTIN senza AIC', () => {
    expect(parseBarcode('5901234123457')).toEqual({ gtin: '5901234123457', format: 'ean13' });
  });

  it('rifiuta EAN-13 con cifra di controllo errata', () => {
    expect(parseBarcode('5901234123458')).toEqual({ format: 'unknown' });
  });
});

describe('input ignoto', () => {
  it('restituisce unknown per stringhe non riconosciute', () => {
    expect(parseBarcode('')).toEqual({ format: 'unknown' });
    expect(parseBarcode('CIAO')).toEqual({ format: 'unknown' });
    expect(parseBarcode('https://example.com')).toEqual({ format: 'unknown' });
    expect(parseBarcode('12345')).toEqual({ format: 'unknown' });
  });
});

import { normalizeNdc, ndcCandidatesFromUpc, parseBarcode as parseBarcodeIntl } from './barcode';

describe('NDC / UPC-A (USA)', () => {
  it('normalizza i formati NDC a 5-4-2', () => {
    expect(normalizeNdc('1234-5678-90')).toBe('01234567890');
    expect(normalizeNdc('12345-678-90')).toBe('12345067890');
    expect(normalizeNdc('12345-6789-0')).toBe('12345678900');
    expect(normalizeNdc('12345-6789-01')).toBe('12345678901');
  });
  it('UPC-A number system 3 genera candidati NDC', () => {
    const candidates = ndcCandidatesFromUpc('312345678905');
    expect(candidates).toContain('01234567890');
    expect(candidates.length).toBe(3);
  });
  it('instrada NDC manuale verso US-FDA', () => {
    const parsed = parseBarcodeIntl('12345-6789-01');
    expect(parsed.catalogId).toBe('US-FDA');
    expect(parsed.nationalCode).toBe('12345678901');
  });
});
