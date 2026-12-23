import { describe, expect, it } from 'vitest';
import { resolveSupabaseConfig } from './supabaseClient';

const publishable = 'sb_publishable_1234567890abcdefghij';
const otherPublishable = 'sb_publishable_abcdefghij1234567890';

describe('resolveSupabaseConfig', () => {
  it('prefers server config over browser and build-time config', () => {
    expect(resolveSupabaseConfig({
      server: { url: 'https://server.supabase.co', anonKey: publishable },
      runtime: { url: 'https://browser.supabase.co', anonKey: otherPublishable },
      env: { url: 'https://build.supabase.co', anonKey: otherPublishable },
    })).toEqual({ url: 'https://server.supabase.co', anonKey: publishable, source: 'server' });
  });

  it('falls back to browser config, then build-time config', () => {
    expect(resolveSupabaseConfig({
      runtime: { url: 'https://browser.supabase.co/rest/v1/', anonKey: publishable },
      env: { url: 'https://build.supabase.co', anonKey: otherPublishable },
    })?.source).toBe('runtime');
    expect(resolveSupabaseConfig({
      env: { url: 'https://build.supabase.co', anonKey: publishable },
    })?.source).toBe('env');
  });

  it('rejects a secret key from the server', () => {
    expect(resolveSupabaseConfig({
      server: { url: 'https://server.supabase.co', anonKey: 'sb_secret_do_not_publish_this' },
    })).toBeNull();
  });
});
