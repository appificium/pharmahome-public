import { describe, expect, it } from 'vitest';
import {
  buildVideoConstraints,
  supportsContinuousFocus,
  supportsTapFocus,
  supportsTorch,
  zoomRange,
  tapFocusConstraints,
  applyBestEffort,
} from './cameraFocus';

describe('cameraFocus', () => {
  it('chiede camera posteriore, alta risoluzione e focus continuo', () => {
    const c = buildVideoConstraints() as unknown as Record<string, unknown>;
    expect(c.facingMode).toEqual({ ideal: 'environment' });
    expect(c.width).toEqual({ ideal: 1920 });
    expect(c.advanced).toEqual([{ focusMode: 'continuous' }]);
  });

  it('riconosce le capacità dichiarate', () => {
    const caps = { focusMode: ['continuous', 'single-shot'], pointsOfInterest: {}, torch: true, zoom: { min: 1, max: 8, step: 0.5 } };
    expect(supportsContinuousFocus(caps)).toBe(true);
    expect(supportsTapFocus(caps)).toBe(true);
    expect(supportsTorch(caps)).toBe(true);
    expect(zoomRange(caps)).toEqual({ min: 1, max: 8, step: 0.5 });
  });

  it('senza capacità (es. iOS Safari) non promette nulla', () => {
    expect(supportsContinuousFocus(undefined)).toBe(false);
    expect(supportsTapFocus({})).toBe(false);
    expect(supportsTorch({})).toBe(false);
    expect(zoomRange({ zoom: { min: 1, max: 1 } })).toBeNull();
    expect(tapFocusConstraints(0.5, 0.5, {})).toBeNull();
  });

  it('tap-to-focus normalizza e limita le coordinate', () => {
    const c = tapFocusConstraints(1.4, -0.2, { pointsOfInterest: {}, focusMode: ['single-shot'] }) as unknown as { advanced: unknown[] };
    expect(c.advanced).toEqual([{ pointsOfInterest: [{ x: 1, y: 0 }], focusMode: 'single-shot' }]);
  });

  it('applyBestEffort non propaga errori', async () => {
    await expect(applyBestEffort(async () => { throw new Error('no'); }, {})).resolves.toBe(false);
    await expect(applyBestEffort(async () => undefined, null)).resolves.toBe(false);
  });
});
