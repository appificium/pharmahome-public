// Helper condivisi dagli script di import catalogo (solo terminale utente).
export function requireSupabaseEnv(command) {
  const url = (process.env.SUPABASE_URL || '').trim().replace(/\/+$/, '');
  const key = (process.env.SUPABASE_SERVICE_ROLE_KEY || '').trim();
  if (!url) throw new Error(`Manca SUPABASE_URL. Per una prova senza database usa --dry-run.`);
  if (!key) throw new Error(`Manca SUPABASE_SERVICE_ROLE_KEY (service_role/sb_secret, solo da terminale). Esempio: SUPABASE_URL=... SUPABASE_SERVICE_ROLE_KEY=... ${command}`);
  if (key.startsWith('sb_publishable_')) throw new Error('Chiave pubblica sb_publishable_: serve service_role/sb_secret, solo dal terminale.');
  const parts = key.split('.');
  if (parts.length === 3) {
    try {
      const payload = JSON.parse(Buffer.from(parts[1], 'base64url').toString('utf8'));
      if (payload.role && payload.role !== 'service_role') throw new Error(`Chiave con ruolo "${payload.role}": serve service_role.`);
    } catch (e) { if (e.message.includes('service_role')) throw e; }
  }
  return { url, key };
}

export async function upsertRows(url, key, table, onConflict, rows) {
  const res = await fetch(`${url}/rest/v1/${table}?on_conflict=${onConflict}`, {
    method: 'POST',
    headers: {
      apikey: key, Authorization: `Bearer ${key}`,
      'Content-Type': 'application/json',
      Prefer: 'resolution=merge-duplicates,return=minimal',
    },
    body: JSON.stringify(rows),
  });
  if (!res.ok) {
    const body = (await res.text().catch(() => '')).slice(0, 500);
    throw new Error(`Upsert ${table} fallito: HTTP ${res.status} ${body}. Hai rieseguito supabase/install.sql aggiornato?`);
  }
}

export async function registerCatalog(url, key, meta, rowCount) {
  await upsertRows(url, key, 'installed_catalogs', 'catalog_id', [{
    catalog_id: meta.id, country_code: meta.countryCode, name: meta.name,
    source_url: meta.sourceUrl, license: meta.license,
    row_count: rowCount, imported_at: new Date().toISOString(),
  }]);
}

export async function upsertCatalogMedicines(url, key, rows, batchSize = 500, onProgress) {
  let done = 0;
  for (let i = 0; i < rows.length; i += batchSize) {
    await upsertRows(url, key, 'catalog_medicines', 'catalog_id,national_code', rows.slice(i, i + batchSize));
    done += Math.min(batchSize, rows.length - i);
    onProgress?.(done);
  }
  return done;
}
