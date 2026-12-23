import React, { useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Copy,
  Database,
  ExternalLink,
  KeyRound,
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
} from '../services/supabaseClient';

interface SetupWizardProps {
  /** true quando l'utente arriva qui da "Cambia database" con una config attiva */
  canCancel?: boolean;
}

const SetupWizard: React.FC<SetupWizardProps> = ({ canCancel = false }) => {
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
    // Ricarica completa: il client Supabase viene ricreato con la nuova config.
    window.location.href = window.location.pathname;
  };

  const handleDisconnect = () => {
    if (!confirm('Scollegare il database salvato in questo browser? I dati sul tuo Supabase non vengono cancellati.')) {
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
        <div className="flex flex-col items-center mb-6 text-center">
          <div className="p-4 bg-teal-100 rounded-2xl text-teal-600 mb-4">
            <Pill size={40} />
          </div>
          <h1 className="text-3xl font-bold text-gray-800">PharmaHome</h1>
          <p className="text-gray-500 mt-2">
            Collega il tuo database Supabase: i dati restano sul tuo progetto, separato da quello di chiunque altro.
          </p>
        </div>

        <ol className="space-y-5 text-sm text-gray-700">
          <li className="flex gap-3">
            <span className="flex-none w-7 h-7 rounded-full bg-teal-600 text-white font-bold flex items-center justify-center">1</span>
            <div>
              <p className="font-semibold text-gray-800">Crea un progetto Supabase gratuito</p>
              <p className="text-gray-500">
                Apri{' '}
                <a className="text-teal-700 font-medium hover:underline inline-flex items-center gap-1" href="https://database.new" target="_blank" rel="noreferrer">
                  database.new <ExternalLink size={14} />
                </a>{' '}
                e crea un nuovo progetto. Attendi che il database sia pronto.
              </p>
            </div>
          </li>

          <li className="flex gap-3">
            <span className="flex-none w-7 h-7 rounded-full bg-teal-600 text-white font-bold flex items-center justify-center">2</span>
            <div className="flex-1">
              <p className="font-semibold text-gray-800">Prepara le tabelle</p>
              <p className="text-gray-500 mb-2">
                Nella dashboard Supabase apri <strong>SQL Editor</strong>, incolla lo script di installazione e premi <strong>RUN</strong>.
              </p>
              <button
                type="button"
                onClick={copyInstallSql}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-teal-200 text-teal-700 font-medium hover:bg-teal-50 transition-colors"
              >
                {copied ? <CheckCircle2 size={18} /> : <Copy size={18} />}
                {copied ? 'Script copiato' : 'Copia supabase/install.sql'}
              </button>
            </div>
          </li>

          <li className="flex gap-3">
            <span className="flex-none w-7 h-7 rounded-full bg-teal-600 text-white font-bold flex items-center justify-center">3</span>
            <div className="flex-1">
              <p className="font-semibold text-gray-800">Copia URL e chiave pubblica</p>
              <p className="text-gray-500 mb-3">
                In Supabase: il <strong>Project URL</strong> è in <strong>Settings &gt; Data API</strong> (forma{' '}
                <code>https://&lt;ref&gt;.supabase.co</code>, senza <code>/rest/v1/</code>); la chiave pubblica è in{' '}
                <strong>Settings &gt; API Keys</strong>: <strong>Publishable key</strong> (<code>sb_publishable_...</code>)
                oppure, nelle dashboard vecchie, <strong>anon public</strong> (View legacy API keys).
              </p>

              <div className="bg-amber-50 border border-amber-200 text-amber-800 rounded-xl px-4 py-3 flex gap-3 mb-4">
                <AlertTriangle className="flex-none mt-0.5" size={18} />
                <p>
                  Non incollare mai la <strong>service_role</strong> o una chiave segreta (<code>sb_secret_...</code>): bypassa le protezioni del database.
                  Serve solo la chiave pubblica.
                </p>
              </div>

              <label className="block text-sm font-semibold text-gray-700 mb-1" htmlFor="supabase-url">
                Project URL
              </label>
              <div className="relative mb-4">
                <Database className="absolute left-3 top-3 text-gray-400" size={20} />
                <input
                  id="supabase-url"
                  type="url"
                  autoComplete="off"
                  spellCheck={false}
                  className="w-full pl-11 pr-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-teal-500 focus:bg-white outline-none transition-all"
                  placeholder="https://tuo-progetto.supabase.co"
                  value={url}
                  onChange={(e) => { setUrl(e.target.value); setResult(null); }}
                />
              </div>

              <label className="block text-sm font-semibold text-gray-700 mb-1" htmlFor="supabase-anon-key">
                Chiave pubblica (publishable / anon public)
              </label>
              <div className="relative">
                <KeyRound className="absolute left-3 top-3 text-gray-400" size={20} />
                <textarea
                  id="supabase-anon-key"
                  autoComplete="off"
                  spellCheck={false}
                  rows={3}
                  className="w-full pl-11 pr-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-teal-500 focus:bg-white outline-none transition-all break-all"
                  placeholder="eyJ... oppure sb_publishable_..."
                  value={anonKey}
                  onChange={(e) => { setAnonKey(e.target.value); setResult(null); }}
                />
              </div>
            </div>
          </li>

          <li className="flex gap-3">
            <span className="flex-none w-7 h-7 rounded-full bg-teal-600 text-white font-bold flex items-center justify-center">4</span>
            <div className="flex-1">
              <p className="font-semibold text-gray-800">Verifica e salva</p>
              <p className="text-gray-500 mb-3">
                Il test controlla che il progetto risponda, che la chiave sia quella pubblica e che le tabelle esistano.
                La configurazione viene salvata solo in questo browser.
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
                  {testing ? 'Verifica in corso...' : 'Testa connessione'}
                </button>
                <button
                  type="button"
                  onClick={handleSave}
                  disabled={!canSave}
                  className="flex-1 py-3 px-4 bg-teal-600 text-white rounded-xl font-bold shadow-lg shadow-teal-600/20 hover:bg-teal-700 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  Salva e continua
                </button>
              </div>
            </div>
          </li>
          <li className="flex gap-3">
            <span className="flex-none w-7 h-7 rounded-full border-2 border-teal-600 text-teal-700 font-bold flex items-center justify-center">5</span>
            <div className="flex-1">
              <p className="font-semibold text-gray-800">Facoltativo: cataloghi farmaci (più paesi insieme)</p>
              <p className="text-gray-500">
                Per riconoscere i farmaci da scansione barcode e suggerire i nomi mentre scrivi,
                importa uno o più cataloghi dal terminale, nella cartella del progetto. Puoi aggiungerne
                altri in un secondo momento senza reinstallare (Impostazioni &gt; Cataloghi farmaci):
              </p>
              <pre className="bg-gray-900 text-gray-100 text-xs rounded-xl px-4 py-3 mt-2 overflow-x-auto whitespace-pre-wrap break-all">{`SUPABASE_URL=https://<ref>.supabase.co \
SUPABASE_SERVICE_ROLE_KEY=<service_role> \
npm run import:aifa   # Italia AIFA, ~160.000 confezioni
npm run import:ema    # Europa EMA, farmaci centralizzati
npm run import:us-fda # USA openFDA NDC
# Russia: nessun catalogo aperto verificato, inserimento manuale (DataMatrix RU = solo GTIN/seriale)`}</pre>
              <p className="text-gray-500 mt-2">
                La chiave <strong>service_role</strong> (Settings &gt; API Keys) va usata <strong>solo in quel comando
                da terminale</strong>, mai incollata qui nel browser. Senza import l'app funziona lo stesso:
                scansione e inserimento manuale restano disponibili, senza riconoscimento automatico.
                Dati: AIFA CC BY 4.0, EMA con attribuzione, openFDA CC0.
              </p>
            </div>
          </li>
        </ol>

        {(canCancel || supabaseConfig) && (
          <div className="mt-8 pt-5 border-t border-gray-100 flex flex-wrap items-center justify-between gap-3 text-sm">
            {canCancel && (
              <button
                type="button"
                onClick={() => { window.location.href = window.location.pathname; }}
                className="text-gray-500 hover:text-teal-700 font-medium"
              >
                Annulla e torna all’app
              </button>
            )}
            {supabaseConfig?.source === 'runtime' && (
              <button
                type="button"
                onClick={handleDisconnect}
                className="text-red-600 hover:text-red-700 font-medium inline-flex items-center gap-2"
              >
                <Trash2 size={16} /> Scollega database salvato
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export default SetupWizard;
