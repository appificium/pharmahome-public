// Vincoli e capacità fotocamera per messa a fuoco su mobile.
// Le API focusMode/pointsOfInterest/torch/zoom sono supportate soprattutto
// da Chrome Android; iOS Safari le espone poco o nulla. Ogni uso è
// best-effort: se la capacità non è dichiarata, non si applica nulla e
// l'autofocus di sistema resta l'unico meccanismo.

export interface ExtendedTrackCapabilities {
  focusMode?: string[];
  pointsOfInterest?: unknown;
  torch?: boolean;
  zoom?: { min?: number; max?: number; step?: number };
}

type AdvancedConstraint = Record<string, unknown>;

/** Vincoli video: camera posteriore, risoluzione alta ideale, autofocus continuo. */
export function buildVideoConstraints(): MediaTrackConstraints {
  return {
    facingMode: { ideal: 'environment' },
    width: { ideal: 1920 },
    height: { ideal: 1080 },
    advanced: [{ focusMode: 'continuous' } as AdvancedConstraint],
  } as MediaTrackConstraints;
}

export function supportsContinuousFocus(caps: ExtendedTrackCapabilities | null | undefined): boolean {
  return !!caps?.focusMode?.includes('continuous');
}

export function supportsTapFocus(caps: ExtendedTrackCapabilities | null | undefined): boolean {
  return !!caps && 'pointsOfInterest' in caps && caps.pointsOfInterest !== undefined;
}

export function supportsTorch(caps: ExtendedTrackCapabilities | null | undefined): boolean {
  return caps?.torch === true;
}

export interface ZoomRange { min: number; max: number; step: number }

export function zoomRange(caps: ExtendedTrackCapabilities | null | undefined): ZoomRange | null {
  const z = caps?.zoom;
  if (!z || typeof z.min !== 'number' || typeof z.max !== 'number' || z.max <= z.min) return null;
  return { min: z.min, max: z.max, step: typeof z.step === 'number' && z.step > 0 ? z.step : 0.1 };
}

export function continuousFocusConstraints(): MediaTrackConstraints {
  return { advanced: [{ focusMode: 'continuous' } as AdvancedConstraint] } as MediaTrackConstraints;
}

/** Tap-to-focus: coordinate normalizzate 0..1 rispetto al fotogramma. */
export function tapFocusConstraints(
  x: number,
  y: number,
  caps: ExtendedTrackCapabilities | null | undefined,
): MediaTrackConstraints | null {
  if (!supportsTapFocus(caps)) return null;
  const clamp = (v: number) => Math.min(1, Math.max(0, v));
  const advanced: AdvancedConstraint = {
    pointsOfInterest: [{ x: clamp(x), y: clamp(y) }],
  };
  if (caps?.focusMode?.includes('single-shot')) advanced.focusMode = 'single-shot';
  else if (caps?.focusMode?.includes('continuous')) advanced.focusMode = 'continuous';
  return { advanced: [advanced] } as MediaTrackConstraints;
}

export function torchConstraints(on: boolean): MediaTrackConstraints {
  return { advanced: [{ torch: on } as AdvancedConstraint] } as MediaTrackConstraints;
}

export function zoomConstraints(value: number): MediaTrackConstraints {
  return { advanced: [{ zoom: value } as AdvancedConstraint] } as MediaTrackConstraints;
}

/** Applica vincoli senza mai far fallire il chiamante. */
export async function applyBestEffort(
  apply: (constraints: MediaTrackConstraints) => Promise<void>,
  constraints: MediaTrackConstraints | null,
): Promise<boolean> {
  if (!constraints) return false;
  try {
    await apply(constraints);
    return true;
  } catch {
    return false;
  }
}
