import React, { useState } from 'react';
import LegalModal, { LegalDocType } from './LegalModal'; // Import

import { signUpUser, signInUser, signInWithGoogle, resetPasswordRequest } from '../services/storage';
import { Pill, Lock, User as UserIcon, AlertCircle } from 'lucide-react';

interface LoginProps {
  onLogin: (userId: string) => void;
}

const Login: React.FC<LoginProps> = ({ onLogin }) => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [username, setUsername] = useState('');
  const [isSignUp, setIsSignUp] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [isForgotPassword, setIsForgotPassword] = useState(false);
  const [resetSent, setResetSent] = useState(false);

  // Legal Modal State
  const [legalModalOpen, setLegalModalOpen] = useState(false);
  const [legalDocType, setLegalDocType] = useState<LegalDocType>('PRIVACY');

  const openLegal = (type: LegalDocType) => {
    setLegalDocType(type);
    setLegalModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    // ... existing handleSubmit code ...
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      if (isForgotPassword) {
        const { error: resetError } = await resetPasswordRequest(email);
        if (resetError) throw resetError;
        setResetSent(true);
      } else if (isSignUp) {
        // Sign Up
        if (!username.trim()) {
          setError("Username richiesto per la registrazione.");
          setLoading(false);
          return;
        }
        const { user, error: signUpError } = await signUpUser(email, password, username);
        if (signUpError) throw signUpError;
        if (user) {
          alert("Registrazione completata! Controlla la tua email per confermare l'account (se richiesto) o accedi.");
          if (user.id) onLogin(user.id);
        }
      } else {
        // Login
        const { data, error: signInError } = await signInUser(email, password);
        if (signInError) {
          throw signInError;
        }
        if (data.session) {
          onLogin(data.session.user.id);
        }
      }
    } catch (err: any) {
      console.error(err);
      setError(err.message || 'Errore durante l\'autenticazione.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen login-gradient flex flex-col items-center justify-center p-6 bg-gray-50">
      <div className="w-full max-w-md bg-white rounded-2xl shadow-2xl p-8 animate-slide-up relative z-10">
        <div className="flex flex-col items-center mb-8">
          <div className="p-4 bg-teal-100 rounded-2xl text-teal-600 mb-4">
            <Pill size={40} />
          </div>
          <h1 className="text-3xl font-bold text-gray-800">PharmaHome</h1>
          <p className="text-gray-500 mt-2">
            {isForgotPassword
              ? 'Reimposta la tua password'
              : isSignUp
                ? 'Crea il tuo account'
                : 'Bentornato nell\'armadietto intelligente'}
          </p>
        </div>

        {resetSent ? (
          <div className="text-center py-8 animate-fade-in">
            <div className="w-16 h-16 bg-teal-100 text-teal-600 rounded-full flex items-center justify-center mx-auto mb-4">
              <AlertCircle size={32} />
            </div>
            <h2 className="text-xl font-bold text-gray-800 mb-2">Email Inviata!</h2>
            <p className="text-gray-500 mb-6">Controlla la tua casella di posta per le istruzioni su come reimpostare la password.</p>
            <button
              onClick={() => { setIsForgotPassword(false); setResetSent(false); }}
              className="text-teal-600 font-bold hover:underline"
            >
              Torna al login
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-6">
            {error && (
              <div className="bg-red-50 border border-red-100 text-red-600 px-4 py-3 rounded-xl flex items-center gap-3 text-sm animate-fade-in">
                <AlertCircle size={18} />
                {error}
              </div>
            )}

            <div className="space-y-1">
              <label className="text-sm font-semibold text-gray-700 ml-1">Email</label>
              <div className="relative">
                <UserIcon className="absolute left-3 top-3 text-gray-400" size={20} />
                <input
                  type="email"
                  className="w-full pl-11 pr-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-teal-500 focus:bg-white outline-none transition-all"
                  placeholder="nome@email.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                />
              </div>
            </div>

            {isSignUp && (
              <div className="space-y-1 animate-fade-in">
                <label className="text-sm font-semibold text-gray-700 ml-1">Username (per la tua Casa)</label>
                <div className="relative">
                  <UserIcon className="absolute left-3 top-3 text-gray-400" size={20} />
                  <input
                    type="text"
                    className="w-full pl-11 pr-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-teal-500 focus:bg-white outline-none transition-all"
                    placeholder="Il tuo nome"
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    required={isSignUp}
                  />
                </div>
              </div>
            )}

            {!isForgotPassword && (
              <div className="space-y-1">
                <div className="flex justify-between items-center ml-1">
                  <label className="text-sm font-semibold text-gray-700">Password</label>
                  {!isSignUp && (
                    <button
                      type="button"
                      onClick={() => { setIsForgotPassword(true); setError(''); }}
                      className="text-xs text-teal-600 hover:text-teal-800 font-medium"
                    >
                      Password dimenticata?
                    </button>
                  )}
                </div>
                <div className="relative">
                  <Lock className="absolute left-3 top-3 text-gray-400" size={20} />
                  <input
                    type="password"
                    className="w-full pl-11 pr-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-teal-500 focus:bg-white outline-none transition-all"
                    placeholder="••••••••"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required={!isForgotPassword}
                    minLength={6}
                  />
                </div>
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3 bg-teal-600 text-white rounded-xl font-bold shadow-lg shadow-teal-600/20 hover:bg-teal-700 active:scale-[0.98] transition-all disabled:opacity-70 disabled:cursor-not-allowed"
            >
              {loading ? 'Caricamento...' : (isForgotPassword ? 'Invia link di reset' : (isSignUp ? 'Registrati' : 'Accedi'))}
            </button>
          </form>
        )}

        {!resetSent && (
          <div className="mt-4">
            <div className="relative">
              <div className="absolute inset-0 flex items-center">
                <span className="w-full border-t border-gray-200" />
              </div>
              <div className="relative flex justify-center text-xs uppercase">
                <span className="bg-white px-2 text-gray-500">Oppure continua con</span>
              </div>
            </div>

            <button
              type="button"
              onClick={async () => {
                try {
                  const { error } = await signInWithGoogle();
                  if (error) throw error;
                } catch (e: any) {
                  setError(e.message || "Errore login Google");
                }
              }}
              className="mt-4 w-full flex items-center justify-center gap-2 px-4 py-2 border border-gray-300 rounded-xl shadow-sm bg-white text-sm font-medium text-gray-700 hover:bg-gray-50 transition-colors"
            >
              <svg className="h-5 w-5" viewBox="0 0 24 24">
                <path
                  d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                  fill="#4285F4"
                />
                <path
                  d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                  fill="#34A853"
                />
                <path
                  d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.84z"
                  fill="#FBBC05"
                />
                <path
                  d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
                  fill="#EA4335"
                />
              </svg>
              Google
            </button>
          </div>
        )}

        <div className="mt-6 text-center">
          <button
            onClick={() => {
              if (isForgotPassword) {
                setIsForgotPassword(false);
              } else {
                setIsSignUp(!isSignUp);
              }
              setError('');
            }}
            className="text-sm text-teal-600 hover:text-teal-800 font-medium hover:underline"
          >
            {isForgotPassword ? 'Torna al login' : (isSignUp ? 'Hai già un account? Accedi' : 'Non hai un account? Registrati ora')}
          </button>
        </div>
      </div>

      {/* Footer Links */}
      <div className="mt-8 text-center text-xs text-gray-400 flex gap-4 z-10">
        <button onClick={() => openLegal('PRIVACY')} className="hover:text-teal-600 hover:underline">Privacy Policy</button>
        <span>•</span>
        <button onClick={() => openLegal('TERMS')} className="hover:text-teal-600 hover:underline">Termini di Servizio</button>
      </div>

      <LegalModal
        isOpen={legalModalOpen}
        onClose={() => setLegalModalOpen(false)}
        type={legalDocType}
      />
    </div >
  );
};

export default Login;