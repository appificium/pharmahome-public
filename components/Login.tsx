import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import LegalModal, { LegalDocType } from './LegalModal'; // Import

import { signUpUser, signInUser, resetPasswordRequest } from '../services/storage';
import { Pill, Lock, User as UserIcon, AlertCircle, Languages } from 'lucide-react';
import { instanceConfig } from '../services/instanceConfig';
import { isServerManagedConfig } from '../services/supabaseClient';

interface LoginProps {
  onLogin: (userId: string) => void;
}

const Login: React.FC<LoginProps> = ({ onLogin }) => {
  const { t, i18n } = useTranslation();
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
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      if (isForgotPassword) {
        const { error: resetError } = await resetPasswordRequest(email);
        if (resetError) throw resetError;
        setResetSent(true);
      } else if (isSignUp && instanceConfig.allowSignups) {
        // Sign Up
        if (!username.trim()) {
          setError(t('login.username_required'));
          setLoading(false);
          return;
        }
        const { user, error: signUpError } = await signUpUser(email, password, username);
        if (signUpError) throw signUpError;
        if (user) {
          alert(t('login.signup_completed_alert'));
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
      setError(err.message || t('login.auth_error'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen login-gradient flex flex-col items-center justify-center p-6 bg-gray-50">
      <div className="w-full max-w-md bg-white rounded-2xl shadow-2xl p-8 animate-slide-up relative z-10">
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

        <div className="flex flex-col items-center mb-8">
          <div className="p-4 bg-teal-100 rounded-2xl text-teal-600 mb-4">
            <Pill size={40} />
          </div>
          <h1 className="text-3xl font-bold text-gray-800">{instanceConfig.instanceName}</h1>
          <p className="text-gray-500 mt-2">
            {isForgotPassword
              ? t('login.subtitle_reset')
              : isSignUp
                ? t('login.subtitle_signup')
                : t('login.subtitle_welcome')}
          </p>
        </div>

        {resetSent ? (
          <div className="text-center py-8 animate-fade-in">
            <div className="w-16 h-16 bg-teal-100 text-teal-600 rounded-full flex items-center justify-center mx-auto mb-4">
              <AlertCircle size={32} />
            </div>
            <h2 className="text-xl font-bold text-gray-800 mb-2">{t('login.reset_sent_title')}</h2>
            <p className="text-gray-500 mb-6">{t('login.reset_sent_body')}</p>
            <button
              onClick={() => { setIsForgotPassword(false); setResetSent(false); }}
              className="text-teal-600 font-bold hover:underline"
            >
              {t('login.back_to_login')}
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

            {!instanceConfig.allowSignups && !isForgotPassword && (
              <div className="bg-amber-50 border border-amber-100 text-amber-800 px-4 py-3 rounded-xl text-sm">
                {t('login.signups_closed')}
              </div>
            )}

            <div className="space-y-1">
              <label className="text-sm font-semibold text-gray-700 ml-1">{t('login.email_label')}</label>
              <div className="relative">
                <UserIcon className="absolute left-3 top-3 text-gray-400" size={20} />
                <input
                  type="email"
                  className="w-full pl-11 pr-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-teal-500 focus:bg-white outline-none transition-all"
                  placeholder={t('login.email_placeholder')}
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                />
              </div>
            </div>

            {isSignUp && (
              <div className="space-y-1 animate-fade-in">
                <label className="text-sm font-semibold text-gray-700 ml-1">{t('login.username_label')}</label>
                <div className="relative">
                  <UserIcon className="absolute left-3 top-3 text-gray-400" size={20} />
                  <input
                    type="text"
                    className="w-full pl-11 pr-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-teal-500 focus:bg-white outline-none transition-all"
                    placeholder={t('login.username_placeholder')}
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
                  <label className="text-sm font-semibold text-gray-700">{t('login.password_label')}</label>
                  {!isSignUp && (
                    <button
                      type="button"
                      onClick={() => { setIsForgotPassword(true); setError(''); }}
                      className="text-xs text-teal-600 hover:text-teal-800 font-medium"
                    >
                      {t('login.forgot_password')}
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
              {loading ? t('common.loading') : (isForgotPassword ? t('login.send_reset_link') : (isSignUp ? t('login.sign_up') : t('login.sign_in')))}
            </button>
          </form>
        )}

        {(instanceConfig.allowSignups || isForgotPassword) && (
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
            {isForgotPassword ? t('login.back_to_login') : (isSignUp ? t('login.toggle_have_account') : t('login.toggle_no_account'))}
          </button>
        </div>
        )}
      </div>

      {/* Footer Links */}
      <div className="mt-8 text-center text-xs text-gray-400 flex gap-4 z-10">
{!isServerManagedConfig && (<>
        <button onClick={() => { window.location.href = `${window.location.pathname}?setup=1`; }} className="hover:text-teal-600 hover:underline">{t('login.change_database')}</button>
          <span>•</span></>)}
          <button onClick={() => openLegal('PRIVACY')} className="hover:text-teal-600 hover:underline">{t('house_selection.privacy_policy')}</button>
        <span>•</span>
        <button onClick={() => openLegal('TERMS')} className="hover:text-teal-600 hover:underline">{t('house_selection.terms_of_service')}</button>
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
