import { describe, expect, it } from 'vitest';
import itLocale from './locales/it.json';
import enLocale from './locales/en.json';
import ruLocale from './locales/ru.json';

function flatten(obj: Record<string, unknown>, prefix = ''): string[] {
  return Object.entries(obj).flatMap(([key, value]) => {
    const path = prefix ? `${prefix}.${key}` : key;
    return value && typeof value === 'object'
      ? flatten(value as Record<string, unknown>, path)
      : [path];
  }).sort();
}

describe('locale key parity', () => {
  it('it/en/ru have identical keys', () => {
    expect(flatten(enLocale)).toEqual(flatten(itLocale));
    expect(flatten(ruLocale)).toEqual(flatten(itLocale));
  });
});
