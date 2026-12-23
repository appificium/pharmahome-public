import { describe, expect, it } from 'vitest';
import { atcTherapeuticClass, safeLeafletUrl } from './atc';

describe('atcTherapeuticClass', () => {
  it('default inglese: paracetamolo N02BE01', () => {
    expect(atcTherapeuticClass('N02BE01')).toBe('Other analgesics and antipyretics');
  });
  it('livello 3 inglese: ibuprofene M01AE01', () => {
    expect(atcTherapeuticClass('M01AE01', 'en')).toBe(
      'Antiinflammatory and antirheumatic products, non-steroids (NSAIDs)',
    );
  });
  it('livello 3 inglese: amoxicillina J01CA04', () => {
    expect(atcTherapeuticClass('J01CA04', 'en')).toBe('Beta-lactam antibacterials, penicillins');
  });
  it('livello 3 italiano: paracetamolo N02BE01', () => {
    expect(atcTherapeuticClass('N02BE01', 'it')).toBe('Analgesici e antipiretici');
  });
  it('livello 3 italiano: ibuprofene M01AE01', () => {
    expect(atcTherapeuticClass('M01AE01', 'it')).toBe('Antinfiammatori non steroidei (FANS)');
  });
  it('livello 3 italiano: amoxicillina J01CA04', () => {
    expect(atcTherapeuticClass('J01CA04', 'it')).toBe('Antibiotici penicilline');
  });
  it('livello 3 russo: paracetamolo N02BE01', () => {
    expect(atcTherapeuticClass('N02BE01', 'ru')).toBe('Анальгетики и жаропонижающие препараты');
  });
  it('livello 3 russo: ibuprofene M01AE01', () => {
    expect(atcTherapeuticClass('M01AE01', 'ru')).toBe(
      'Нестероидные противовоспалительные препараты (НПВП)',
    );
  });
  it('livello 3 russo: amoxicillina J01CA04', () => {
    expect(atcTherapeuticClass('J01CA04', 'ru')).toBe('Антибиотики-пенициллины');
  });
  it('campione livello 3 in inglese e russo', () => {
    expect(atcTherapeuticClass('A10BA02', 'en')).toBe('Blood glucose lowering drugs, excl. insulins');
    expect(atcTherapeuticClass('A10BA02', 'ru')).toBe('Гипогликемические препараты, кроме инсулинов');
    expect(atcTherapeuticClass('C09CA01', 'en')).toBe('Angiotensin II receptor blockers (ARBs), plain');
    expect(atcTherapeuticClass('C09CA01', 'ru')).toBe('Блокаторы рецепторов ангиотензина II (сартаны)');
    expect(atcTherapeuticClass('R03AC02', 'en')).toBe('Adrenergics, inhalants (asthma and COPD)');
    expect(atcTherapeuticClass('R03AC02', 'ru')).toBe('Адренергические препараты для ингаляций (астма и ХОБЛ)');
    expect(atcTherapeuticClass('S01AA01', 'en')).toBe('Antiinfectives (ophthalmic)');
    expect(atcTherapeuticClass('S01AA01', 'ru')).toBe('Противомикробные офтальмологические препараты');
  });
  it('fallback livello 2 senza livello 3 in tabella, nelle tre lingue', () => {
    expect(atcTherapeuticClass('V03AB01')).toBe('All other therapeutic products');
    expect(atcTherapeuticClass('V03AB01', 'it')).toBe('Tutti gli altri prodotti terapeutici');
    expect(atcTherapeuticClass('V03AB01', 'ru')).toBe('Прочие терапевтические средства');
  });
  it('fallback livello 1 con codice corto, nelle tre lingue', () => {
    expect(atcTherapeuticClass('R')).toBe('Respiratory system');
    expect(atcTherapeuticClass('R', 'it')).toBe('Sistema respiratorio');
    expect(atcTherapeuticClass('R', 'ru')).toBe('Дыхательная система');
  });
  it('normalizza minuscole e spazi', () => {
    expect(atcTherapeuticClass(' n02be01 ', 'it')).toBe('Analgesici e antipiretici');
    expect(atcTherapeuticClass(' n02be01 ', 'ru')).toBe('Анальгетики и жаропонижающие препараты');
  });
  it('codice assente o non valido', () => {
    expect(atcTherapeuticClass(undefined)).toBeUndefined();
    expect(atcTherapeuticClass(null)).toBeUndefined();
    expect(atcTherapeuticClass('')).toBeUndefined();
    expect(atcTherapeuticClass('12345')).toBeUndefined();
    expect(atcTherapeuticClass('X99XX99')).toBeUndefined();
    expect(atcTherapeuticClass('X99XX99', 'ru')).toBeUndefined();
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
