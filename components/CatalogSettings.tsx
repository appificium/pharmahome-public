import React, { useEffect, useState } from 'react';
import { useTranslation, Trans } from 'react-i18next';
import { CATALOG_DEFINITIONS, getActiveCatalogIds, setActiveCatalogIds, listInstalledCatalogs } from '../services/catalogs';
import { InstalledCatalog } from '../types';

// Cataloghi farmaci attivi: più paesi insieme, aggiungibili in un secondo
// momento (rieseguire install.sql + script import dal terminale).
const CatalogSettings: React.FC = () => {
  const { t, i18n } = useTranslation();
  const [installed, setInstalled] = useState<InstalledCatalog[]>([]);
  const [active, setActive] = useState<string[] | null>(getActiveCatalogIds());

  useEffect(() => { listInstalledCatalogs().then(setInstalled); }, []);
  const installedIds = new Set(installed.map((c) => c.catalogId));
  const isActive = (id: string) => active === null || active.includes(id);

  const toggle = (id: string) => {
    const current = active ?? CATALOG_DEFINITIONS.filter((c) => installedIds.has(c.id)).map((c) => c.id);
    const next = current.includes(id) ? current.filter((x) => x !== id) : [...current, id];
    setActive(next); setActiveCatalogIds(next);
  };

  return (
    <div className="bg-gray-50 rounded-lg p-3 mb-2 border border-gray-100">
      <div className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-2">{t('catalog_settings.title')}</div>
      <p className="text-xs text-gray-500 mb-2">
        <Trans i18nKey="catalog_settings.description" components={{ code: <code /> }} />
      </p>
      <ul className="space-y-2">
        {CATALOG_DEFINITIONS.map((c) => {
          const inst = installed.find((i) => i.catalogId === c.id);
          return (
            <li key={c.id} className="text-xs">
              <label className="flex items-start gap-2">
                <input type="checkbox" className="mt-0.5" disabled={!inst}
                  checked={Boolean(inst) && isActive(c.id)} onChange={() => toggle(c.id)} />
                <span>
                  <span className="font-bold text-gray-700">{c.countryCode}</span>{' '}
                  <span className="font-medium text-gray-700">{t(`catalogs.${c.id}.name`, { defaultValue: c.name })}</span>
                  <span className="block text-gray-500">
                    {inst ? (inst.rowCount
                        ? t('catalog_settings.installed_with_count', { rowCount: inst.rowCount.toLocaleString(i18n.language) })
                        : t('catalog_settings.installed'))
                      : c.status === 'manual-only' ? t('catalog_settings.manual_only')
                      : t('catalog_settings.not_installed', { command: c.importCommand })}
                  </span>
                  <span className="block text-gray-400">{t(`catalogs.${c.id}.description`, { defaultValue: c.note })}</span>
                </span>
              </label>
            </li>
          );
        })}
      </ul>
    </div>
  );
};

export default CatalogSettings;
