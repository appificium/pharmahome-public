import { describe, expect, it } from 'vitest';
import { parseInstanceConfig } from './instanceConfig';

describe('parseInstanceConfig', () => {
  it('uses safe defaults', () => {
    expect(parseInstanceConfig(undefined)).toEqual({
      instanceName: 'PharmaHome', allowSignups: true, hostedMode: false,
    });
  });
  it('parses hosted instance settings', () => {
    expect(parseInstanceConfig({ instanceName: ' Famiglia Rossi ', allowSignups: 'false', hostedMode: 'true' }))
      .toEqual({ instanceName: 'Famiglia Rossi', allowSignups: false, hostedMode: true });
  });
});
