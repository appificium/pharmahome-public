import React, { useState } from 'react';
import { Trans, useTranslation } from 'react-i18next';
import {
  AlertTriangle,
  CheckCircle2,
  Copy,
  Database,
  ExternalLink,
  KeyRound,
  Languages,
  Loader2,
  Pill,
  PlugZap,
  Trash2,
} from 'lucide-react';
import installSql from '../supabase/install.sql?raw';
import {
  clearRuntimeSupabaseConfig,
  saveRuntimeSupabaseConfig,
  supabaseConfig,
  testSupabaseConnection,
  validateSupabaseConfig,
  type ConnectionTestResult,
  isServerManagedConfig,
} from '../services/supabaseClient';
import { instanceConfig } from '../services/instanceConfig';

interface SetupWizardProps {
  /** true when the user arrives here from "Change database" with an active config */
  canCancel?: boolean;
}

const SetupWizard: React.FC<SetupWizardProps> = ({ canCancel = false }) => {
  const { t, i18n } = useTranslation();
  const [url, setUrl] = useState('');
  const [anonKey, setAnonKey] = useState('');
  const [copied, setCopied] = useState(false);
  const [testing, setTesting] = useState(false);
  const [result, setResult] = useState<ConnectionTestResult | null>(null);

  const copyInstallSql = async () => {
    try {
      await navigator.clipboard.writeText(installSql);
    } catch {
      const textarea = document.createElement('textarea');
      textarea.value = installSql;
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand('copy');
      document.body.removeChild(textarea);
    }
    setCopied(true);
    window.setTimeout(() => setCopied(false), 2500);
  };

  const handleTest = async () => {
    setTesting(true);
    setResult(null);
    try {
      setResult(await testSupabaseConnection(url, anonKey));
    } finally {
      setTesting(false);
    }
  };

  const handleSave = () => {
    const saved = saveRuntimeSupabaseConfig(url, anonKey);
    if (saved.ok === false) {
      setResult({ ok: false, code: 'invalid-config', message: saved.message });
      return;
    }
    // Full reload: the Supabase client is recreated with the new config.
    window.location.href = window.location.pathname;
  };

  const handleDisconnect = () => {
    if (!confirm(t('setup.disconnect_confirm'))) {
      return;
    }
    clearRuntimeSupabaseConfig();
    window.location.href = `${window.location.pathname}?setup=1`;
  };

  const validation = validateSupabaseConfig(url, anonKey);
  const canSave = result?.ok === true && validation.ok;

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col items-center justify-center p-6">
      <div className="w-full max-w-xl bg-white rounded-2xl shadow-2xl p-8 animate-slide-up">
        <div className="flex justify-end mb-2">
          <div className="flex items-center gap-1" role="group" aria-label={t('common.language')}>
            <Languages size={16} className="text-gray-400 mr-1" />
            {(['it', 'en', 'ru'] as const).map((lng) => (
              <button
                key={lng}
                type="button"
                onClick={() => { void i18n.changeLanguage(lng); }}
                aria-pressed={i18n.language.startsWith(lng)}
                className={`px-2 py-0.5 text-xs rounded ${i18n.language.startsWith(lng) ? 'bg-teal-100 text-teal-700 font-bold' : 'text-gray-400 hover:bg-gray-50'}`}
              >
                {lng.toUpperCase()}
              </button>
            ))}
          </div>
        </div>

        <div className="flex flex-col items-center mb-6 text-center">
          <div className="p-4 bg-teal-100 rounded-2xl text-teal-600 mb-4">
            <Pill size={40} />
          </div>
          <h1 className="text-3xl font-bold text-gray-800">{instanceConfig.instanceName}</h1>
          <p className="text-gray-500 mt-2">
            {t('setup.subtitle')}
          </p>
        </div>

        {isServerManagedConfig ? (
          <div className="text-sm text-gray-700 space-y-4">
            <div className="bg-teal-50 border border-teal-200 text-teal-900 rounded-xl px-4 py-3">
              <p className="font-semibold">{t('setup.server_managed_title')}</p>
              <p className="mt-1">{t('setup.server_managed_body')}</p>
            </div>
            <button
              type="button"
              onClick={() => { window.location.href = window.location.pathname; }}
              className="w-full py-3 px-4 bg-teal-600 text-white rounded-xl font-bold hover:bg-teal-700"
            >
              {t('setup.server_managed_return')}
            </button>
          </div>
        ) : (
        <ol className="space-y-5 text-sm text-gray-700">
          <li className="flex gap-3">
            <span className="flex-none w-7 h-7 rounded-full bg-teal-600 text-white font-bold flex items-center justify-center">1</span>
            <div>
              <p className="font-semibold text-gray-800">{t('setup.step1_title')}</p>
              <p className="text-gray-500">
                <Trans
                  i18nKey="setup.step1_body"
                  components={{
                    link: (
                      <a className="text-teal-700 font-medium hover:underline inline-flex items-center gap-1" href="https://database.new" target="_blank" rel="noreferrer">
                        database.new <ExternalLink size={14} />
                      </a>
                    ),
                  }}
                />
              </p>
            </div>
          </li>

          <li className="flex gap-3">
            <span className="flex-none w-7 h-7 rounded-full bg-teal-600 text-white font-bold flex items-center justify-center">2</span>
            <div className="flex-1">
              <p className="font-semibold text-gray-800">{t('setup.step2_title')}</p>
              <p className="text-gray-500 mb-2">
                <Trans i18nKey="setup.step2_body" components={{ strong: <strong /> }} />
              </p>
              <button
                type="button"
                onClick={copyInstallSql}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-teal-200 text-teal-700 font-medium hover:bg-teal-50 transition-colors"
              >
                {copied ? <CheckCircle2 size={18} /> : <Copy size={18} />}
                {copied ? t('setup.script_copied') : t('setup.copy_script')}
              </button>
            </div>
          </li>

          <li className="flex gap-3">
            <span className="flex-none w-7 h-7 rounded-full bg-teal-600 text-white font-bold flex items-center justify-center">3</span>
            <div className="flex-1">
              <p className="font-semibold text-gray-800">{t('setup.step3_title')}</p>
              <p className="text-gray-500 mb-3">
                <Trans
                  i18nKey="setup.step3_body"
                  components={{ strong: <strong />, code: <code />, refPlaceholder: <>{'<ref>'}</> }}
                />
              </p>

              <div className="bg-amber-50 border border-amber-200 text-amber-800 rounded-xl px-4 py-3 flex gap-3 mb-4">
                <AlertTriangle className="flex-none mt-0.5" size={18} />
                <p>
                  <Trans i18nKey="setup.secret_key_warning" components={{ strong: <strong />, code: <code /> }} />
                </p>
              </div>

              <label className="block text-sm font-semibold text-gray-700 mb-1" htmlFor="supabase-url">
                {t('setup.project_url_label')}
              </label>
              <div className="relative mb-4">
                <Database className="absolute left-3 top-3 text-gray-400" size={20} />
                <input
                  id="supabase-url"
                  type="url"
                  autoComplete="off"
                  spellCheck={false}
                  className="w-full pl-11 pr-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-teal-500 focus:bg-white outline-none transition-all"
                  placeholder={t('setup.project_url_placeholder')}
                  value={url}
                  onChange={(e) => { setUrl(e.target.value); setResult(null); }}
                />
              </div>

              <label className="block text-sm font-semibold text-gray-700 mb-1" htmlFor="supabase-anon-key">
                {t('setup.public_key_label')}
              </label>
              <div className="relative">
                <KeyRound className="absolute left-3 top-3 text-gray-400" size={20} />
                <textarea
                  id="supabase-anon-key"
                  autoComplete="off"
                  spellCheck={false}
                  rows={3}
                  className="w-full pl-11 pr-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-teal-500 focus:bg-white outline-none transition-all break-all"
                  placeholder={t('setup.public_key_placeholder')}
                  value={anonKey}
                  onChange={(e) => { setAnonKey(e.target.value); setResult(null); }}
                />
              </div>
            </div>
          </li>

          <li className="flex gap-3">
            <span className="flex-none w-7 h-7 rounded-full bg-teal-600 text-white font-bold flex items-center justify-center">4</span>
            <div className="flex-1">
              <p className="font-semibold text-gray-800">{t('setup.step4_title')}</p>
              <p className="text-gray-500 mb-3">
                {t('setup.step4_body')}
              </p>

              {result && (
                <div
                  className={`rounded-xl px-4 py-3 flex gap-3 mb-4 border ${
                    result.ok
                      ? 'bg-teal-50 border-teal-200 text-teal-800'
                      : 'bg-red-50 border-red-200 text-red-700'
                  }`}
                  role="status"
                >
                  {result.ok ? <CheckCircle2 className="flex-none mt-0.5" size={18} /> : <AlertTriangle className="flex-none mt-0.5" size={18} />}
                  <p>{result.message}</p>
                </div>
              )}

              <div className="flex flex-col sm:flex-row gap-3">
                <button
                  type="button"
                  onClick={handleTest}
                  disabled={testing || !url.trim() || !anonKey.trim()}
                  className="flex-1 py-3 px-4 rounded-xl border border-teal-600 text-teal-700 font-bold hover:bg-teal-50 disabled:opacity-50 disabled:cursor-not-allowed inline-flex items-center justify-center gap-2"
                >
                  {testing ? <Loader2 className="animate-spin" size={18} /> : <PlugZap size={18} />}
                  {testing ? t('setup.testing') : t('setup.test_connection')}
                </button>
                <button
                  type="button"
                  onClick={handleSave}
                  disabled={!canSave}
                  className="flex-1 py-3 px-4 bg-teal-600 text-white rounded-xl font-bold shadow-lg shadow-teal-600/20 hover:bg-teal-700 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {t('setup.save_and_continue')}
                </button>
              </div>
            </div>
          </li>
          <li className="flex gap-3">
            <span className="flex-none w-7 h-7 rounded-full border-2 border-teal-600 text-teal-700 font-bold flex items-center justify-center">5</span>
            <div className="flex-1">
              <p className="font-semibold text-gray-800">{t('setup.step5_title')}</p>
              <p className="text-gray-500">
                {t('setup.step5_body')}
              </p>
              <pre className="bg-gray-900 text-gray-100 text-xs rounded-xl px-4 py-3 mt-2 overflow-x-auto whitespace-pre-wrap break-all">{t('setup.catalog_commands')}</pre>
              <p className="text-gray-500 mt-2">
                <Trans i18nKey="setup.catalog_note" components={{ strong: <strong /> }} />
              </p>
            </div>
          </li>
        </ol>
        )}

        {(!isServerManagedConfig && (canCancel || supabaseConfig)) && (
          <div className="mt-8 pt-5 border-t border-gray-100 flex flex-wrap items-center justify-between gap-3 text-sm">
            {canCancel && (
              <button
                type="button"
                onClick={() => { window.location.href = window.location.pathname; }}
                className="text-gray-500 hover:text-teal-700 font-medium"
              >
                {t('setup.cancel_and_return')}
              </button>
            )}
            {supabaseConfig?.source === 'runtime' && (
              <button
                type="button"
                onClick={handleDisconnect}
                className="text-red-600 hover:text-red-700 font-medium inline-flex items-center gap-2"
              >
                <Trash2 size={16} /> {t('setup.disconnect_saved')}
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export default SetupWizard;
