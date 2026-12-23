export interface ServerInstanceConfig {
  supabaseUrl?: unknown;
  supabasePublishableKey?: unknown;
  instanceName?: unknown;
  allowSignups?: unknown;
  hostedMode?: unknown;
}

export interface InstanceConfig {
  instanceName: string;
  allowSignups: boolean;
  hostedMode: boolean;
}

function parseBoolean(value: unknown, fallback: boolean): boolean {
  if (typeof value === 'boolean') return value;
  if (typeof value !== 'string') return fallback;
  const normalized = value.trim().toLowerCase();
  if (['true', '1', 'yes', 'on'].includes(normalized)) return true;
  if (['false', '0', 'no', 'off'].includes(normalized)) return false;
  return fallback;
}

export function parseInstanceConfig(raw: ServerInstanceConfig | undefined): InstanceConfig {
  const name = typeof raw?.instanceName === 'string' ? raw.instanceName.trim() : '';
  return {
    instanceName: name.slice(0, 80) || 'PharmaHome',
    allowSignups: parseBoolean(raw?.allowSignups, true),
    hostedMode: parseBoolean(raw?.hostedMode, false),
  };
}

export function readServerInstanceConfig(): ServerInstanceConfig | undefined {
  if (typeof window === 'undefined') return undefined;
  return window.__PHARMAHOME_CONFIG__;
}

export const instanceConfig = parseInstanceConfig(readServerInstanceConfig());
