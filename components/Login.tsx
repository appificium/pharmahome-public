import React, { useState } from 'react';
import LegalModal, { LegalDocType } from './LegalModal'; // Import

import { signUpUser, signInUser, resetPasswordRequest } from '../services/storage';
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
        <button onClick={() => { window.location.href = `${window.location.pathname}?setup=1`; }} className="hover:text-teal-600 hover:underline">Cambia database</button>
          <span>•</span>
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