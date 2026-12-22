import { describe, expect, it } from 'vitest';
import { atcTherapeuticClass, safeLeafletUrl } from './atc';

describe('atcTherapeuticClass', () => {
  it('livello 3: paracetamolo N02BE01', () => {
    expect(atcTherapeuticClass('N02BE01')).toBe('Analgesici e antipiretici');
  });
  it('livello 3: ibuprofene M01AE01', () => {
    expect(atcTherapeuticClass('M01AE01')).toBe('Antinfiammatori non steroidei (FANS)');
  });
  it('livello 3: amoxicillina J01CA04', () => {
    expect(atcTherapeuticClass('J01CA04')).toBe('Antibiotici penicilline');
  });
  it('fallback livello 2 senza livello 3 in tabella', () => {
    expect(atcTherapeuticClass('V03AB01')).toBe('Tutti gli altri prodotti terapeutici');
  });
  it('fallback livello 1 con codice corto', () => {
    expect(atcTherapeuticClass('R')).toBe('Sistema respiratorio');
  });
  it('normalizza minuscole e spazi', () => {
    expect(atcTherapeuticClass(' n02be01 ')).toBe('Analgesici e antipiretici');
  });
  it('codice assente o non valido', () => {
    expect(atcTherapeuticClass(undefined)).toBeUndefined();
    expect(atcTherapeuticClass(null)).toBeUndefined();
    expect(atcTherapeuticClass('')).toBeUndefined();
    expect(atcTherapeuticClass('12345')).toBeUndefined();
    expect(atcTherapeuticClass('X99XX99')).toBeUndefined();
  });
});

describe('safeLeafletUrl', () => {
  it('accetta HTTPS su domini AIFA', () => {
    expect(safeLeafletUrl('https://www.aifa.gov.it/foglietto.pdf')).toBe('https://www.aifa.gov.it/foglietto.pdf');
    expect(safeLeafletUrl('https://farmaci.agenziafarmaco.gov.it/fi.pdf')).toBe('https://farmaci.agenziafarmaco.gov.it/fi.pdf');
  });
  it('rifiuta http, altri domini e valori non URL', () => {
    expect(safeLeafletUrl('http://www.aifa.gov.it/fi.pdf')).toBeUndefined();
    expect(safeLeafletUrl('https://evil.example/fi.pdf')).toBeUndefined();
    expect(safeLeafletUrl('https://aifa.gov.it.evil.example/fi.pdf')).toBeUndefined();
    expect(safeLeafletUrl('javascript:alert(1)')).toBeUndefined();
    expect(safeLeafletUrl('')).toBeUndefined();
    expect(safeLeafletUrl(undefined)).toBeUndefined();
  });
});
