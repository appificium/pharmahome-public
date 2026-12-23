import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import i18n from '../i18n';
import { readServerInstanceConfig } from './instanceConfig';

export interface SupabaseConfig {
  url: string;
  anonKey: string;
  source: 'server' | 'runtime' | 'env';
}

export type ConfigValidation =
  | { ok: true; url: string; anonKey: string }
  | { ok: false; message: string };

export type ConnectionTestResult =
  | { ok: true; message: string }
  | { ok: false; code: 'invalid-config' | 'unreachable' | 'invalid-key' | 'tables-missing' | 'unknown'; message: string };

const STORAGE_KEY = 'pharmahome.supabaseConfig.v1';

function decodeJwtRole(key: string): string | null {
  const parts = key.split('.');
  if (parts.length !== 3) return null;
  try {
    const payload = parts[1].replace(/-/g, '+').replace(/_/g, '/');
    const padded = payload.padEnd(payload.length + ((4 - (payload.length % 4)) % 4), '=');
    const json = JSON.parse(atob(padded)) as { role?: unknown };
    return typeof json.role === 'string' ? json.role : null;
  } catch {
    return null;
  }
}

export function validateSupabaseConfig(rawUrl: string, rawAnonKey: string): ConfigValidation {
  // Normalizza URL incollati dalla dashboard: rimuove path noti come
  // /rest/v1/ o /auth/v1/ lasciando solo l'origine del progetto.
  const url = rawUrl.trim().replace(/\/(rest|auth)\/v1\/?$/, '').replace(/\/+$/, '');
  const anonKey = rawAnonKey.trim();

  if (!url || !anonKey) {
    return { ok: false, message: i18n.t('supabase.missing_url_key') };
  }

  let parsed: URL;
  try {
    parsed = new URL(url);
  } catch {
    return { ok: false, message: i18n.t('supabase.invalid_url_format') };
  }

  const isLocal = parsed.hostname === 'localhost' || parsed.hostname === '127.0.0.1';
  if (parsed.protocol !== 'https:' && !(isLocal && parsed.protocol === 'http:')) {
    return { ok: false, message: i18n.t('supabase.invalid_url_https') };
  }
  if (parsed.hostname.includes('placeholder') || anonKey === 'placeholder-key') {
    return { ok: false, message: i18n.t('supabase.placeholder_values') };
  }
  if (!isLocal && !parsed.hostname.endsWith('.supabase.co')) {
    return {
      ok: false,
      message: i18n.t('supabase.unrecognized_url'),
    };
  }

  if (anonKey.startsWith('sb_secret_')) {
    return {
      ok: false,
      message: i18n.t('supabase.secret_key'),
    };
  }

  const role = decodeJwtRole(anonKey);
  if (role === 'service_role') {
    return {
      ok: false,
      message: i18n.t('supabase.service_role_key'),
    };
  }
  if (role && role !== 'anon') {
    return { ok: false, message: i18n.t('supabase.not_public_key') };
  }
  if (!anonKey.startsWith('sb_publishable_') && !role) {
    return {
      ok: false,
      message: i18n.t('supabase.unrecognized_key'),
    };
  }
  if (anonKey.length < 20) {
    return { ok: false, message: i18n.t('supabase.key_too_short') };
  }

  return { ok: true, url, anonKey };
}

function readRuntimeConfig(): SupabaseConfig | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as { url?: unknown; anonKey?: unknown };
    if (typeof parsed.url !== 'string' || typeof parsed.anonKey !== 'string') return null;
    const validated = validateSupabaseConfig(parsed.url, parsed.anonKey);
    return validated.ok ? { url: validated.url, anonKey: validated.anonKey, source: 'runtime' } : null;
  } catch {
    return null;
  }
}

function readEnvConfig(): SupabaseConfig | null {
  const validated = validateSupabaseConfig(
    import.meta.env?.VITE_SUPABASE_URL ?? '',
    import.meta.env?.VITE_SUPABASE_ANON_KEY ?? '',
  );
  return validated.ok ? { url: validated.url, anonKey: validated.anonKey, source: 'env' } : null;
}

export interface SupabaseConfigCandidates {
  server?: { url?: unknown; anonKey?: unknown } | null;
  runtime?: { url?: unknown; anonKey?: unknown } | null;
  env?: { url?: unknown; anonKey?: unknown } | null;
}

function validatedCandidate(
  candidate: { url?: unknown; anonKey?: unknown } | null | undefined,
  source: SupabaseConfig['source'],
): SupabaseConfig | null {
  if (typeof candidate?.url !== 'string' || typeof candidate.anonKey !== 'string') return null;
  const validated = validateSupabaseConfig(candidate.url, candidate.anonKey);
  return validated.ok ? { url: validated.url, anonKey: validated.anonKey, source } : null;
}

/**
 * Precedence: server/container configuration > browser setup wizard >
 * legacy build-time variables. Invalid or secret server keys are rejected
 * by validateSupabaseConfig and never reach createClient.
 */
export function resolveSupabaseConfig(candidates: SupabaseConfigCandidates): SupabaseConfig | null {
  return validatedCandidate(candidates.server, 'server')
    ?? validatedCandidate(candidates.runtime, 'runtime')
    ?? validatedCandidate(candidates.env, 'env');
}

function readServerConfig(): SupabaseConfig | null {
  const raw = readServerInstanceConfig();
  return validatedCandidate(
    { url: raw?.supabaseUrl, anonKey: raw?.supabasePublishableKey },
    'server',
  );
}

export const supabaseConfig: SupabaseConfig | null =
  readServerConfig() ?? readRuntimeConfig() ?? readEnvConfig();
export const isServerManagedConfig = supabaseConfig?.source === 'server';
export const isSupabaseConfigured = supabaseConfig !== null;

export function saveRuntimeSupabaseConfig(url: string, anonKey: string): ConfigValidation {
  const validated = validateSupabaseConfig(url, anonKey);
  if (validated.ok === false) return validated;
  window.localStorage.setItem(
    STORAGE_KEY,
    JSON.stringify({ url: validated.url, anonKey: validated.anonKey }),
  );
  return validated;
}

export function clearRuntimeSupabaseConfig(): void {
  window.localStorage.removeItem(STORAGE_KEY);
}

async function fetchWithTimeout(input: string, init: RequestInit, timeoutMs = 10000): Promise<Response> {
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(input, { ...init, signal: controller.signal });
  } finally {
    window.clearTimeout(timer);
  }
}

export async function testSupabaseConnection(
  rawUrl: string,
  rawAnonKey: string,
): Promise<ConnectionTestResult> {
  const validated = validateSupabaseConfig(rawUrl, rawAnonKey);
  if (validated.ok === false) return { ok: false, code: 'invalid-config', message: validated.message };

  // Le nuove publishable key (sb_publishable_...) vanno solo nell'header
  // apikey: non sono JWT e come Bearer possono essere rifiutate. La legacy
  // anon JWT va invece in entrambi gli header.
  const headers: Record<string, string> = { apikey: validated.anonKey };
  if (!validated.anonKey.startsWith('sb_publishable_')) {
    headers.Authorization = `Bearer ${validated.anonKey}`;
  }

  try {
    const health = await fetchWithTimeout(`${validated.url}/auth/v1/health`, { headers });
    if (health.status === 401 || health.status === 403) {
      return {
        ok: false,
        code: 'invalid-key',
        message: i18n.t('supabase.invalid_key'),
      };
    }
    if (!health.ok) {
      return {
        ok: false,
        code: 'unknown',
        message: i18n.t('supabase.http_error', { status: health.status }),
      };
    }

    const tables = await fetchWithTimeout(
      `${validated.url}/rest/v1/app_users?select=id&limit=1`,
      { headers },
    );

    if (tables.ok) {
      return { ok: true, message: i18n.t('supabase.connection_ok') };
    }

    const body = await tables.text().catch(() => '');
    if (
      tables.status === 404 ||
      body.includes('PGRST205') ||
      body.includes('Could not find the table')
    ) {
      return {
        ok: false,
        code: 'tables-missing',
        message: i18n.t('supabase.tables_missing'),
      };
    }
    if (tables.status === 403 || body.toLowerCase().includes('permission denied')) {
      // Le tabelle esistono; l'anonimo non ha privilegi, come previsto dalle RLS.
      return { ok: true, message: i18n.t('supabase.connection_ok') };
    }
    if (tables.status === 401) {
      return {
        ok: false,
        code: 'invalid-key',
        message: i18n.t('supabase.invalid_key'),
      };
    }
    return {
      ok: false,
      code: 'unknown',
      message: i18n.t('supabase.tables_check_failed', { status: tables.status }),
    };
  } catch {
    return {
      ok: false,
      code: 'unreachable',
      message: i18n.t('supabase.unreachable'),
    };
  }
}

// Il client viene creato solo con una configurazione valida. Se manca, App
// mostra il setup guidato e nessun codice deve usare questo client.
export const supabase = (
  supabaseConfig
    ? createClient(supabaseConfig.url, supabaseConfig.anonKey)
    : null
) as SupabaseClient;
