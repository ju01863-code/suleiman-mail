import React, { useState } from 'react';
import {
  Mail,
  Lock,
  ArrowLeft,
  ArrowRight,
  Shield,
  KeyRound,
  AlertCircle,
  CheckCircle2,
  Loader2,
  Crown
} from 'lucide-react';
import { useAuth } from '../context/AuthContext.js';

export const LoginView: React.FC = () => {
  const { t, language, setLanguage, login } = useAuth();
  const isRtl = language === 'ar';

  // Credentials
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  // UI state
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim() || !password) {
      setErrorMessage(isRtl ? 'يرجى إدخال البريد الإلكتروني وكلمة المرور' : 'Please enter your email and password');
      return;
    }

    setIsLoading(true);
    setErrorMessage(null);
    setSuccessMessage(null);

    try {
      await login(email.trim(), password);
    } catch (err: any) {
      setErrorMessage(err.message || (isRtl ? 'فشل التحقق من بيانات الدخول' : 'Authentication failed'));
      setIsLoading(false);
    }
  };

  const quickFill = (userEmail: string, pass: string) => {
    setEmail(userEmail);
    setPassword(pass);
    setErrorMessage(null);
  };

  return (
    <div className="min-h-screen bg-slate-950 flex flex-col justify-between selection:bg-blue-600 selection:text-white relative overflow-hidden">
      {/* Background ambient lighting */}
      <div className="absolute -top-40 -start-40 w-96 h-96 bg-blue-600/15 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute -bottom-40 -end-40 w-96 h-96 bg-indigo-600/15 rounded-full blur-3xl pointer-events-none" />

      {/* Top Navbar */}
      <header className="px-6 py-4 flex items-center justify-between z-10">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-blue-600 to-indigo-600 flex items-center justify-center shadow-lg shadow-blue-500/20">
            <Mail className="w-5 h-5 text-white" />
          </div>
          <div>
            <span className="font-extrabold text-white text-base tracking-tight">{t.appName}</span>
            <span className="text-[10px] text-blue-400 font-bold block uppercase tracking-wider">
              IPT Central Operations • شاطئ الوصل
            </span>
          </div>
        </div>

        {/* Language selector buttons */}
        <div className="lang-selector flex items-center gap-1 bg-slate-900/90 p-1 rounded-xl border border-slate-800 shadow-inner">
          <button
            type="button"
            id="btn-lang-en"
            onClick={() => setLanguage('en')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
              language === 'en'
                ? 'bg-blue-600 text-white shadow-sm'
                : 'text-slate-400 hover:text-white hover:bg-slate-800'
            }`}
          >
            English
          </button>
          <button
            type="button"
            id="btn-lang-ar"
            onClick={() => setLanguage('ar')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
              language === 'ar'
                ? 'bg-blue-600 text-white shadow-sm font-["Cairo",sans-serif]'
                : 'text-slate-400 hover:text-white hover:bg-slate-800'
            }`}
          >
            العربية
          </button>
        </div>
      </header>

      {/* Center Card */}
      <main className="flex-1 flex items-center justify-center p-4 z-10">
        <div className="max-w-md w-full bg-slate-900/90 backdrop-blur-md rounded-2xl border border-slate-800 shadow-2xl p-6 sm:p-8 space-y-5 animate-in fade-in zoom-in-95 duration-200">
          
          {/* Header Title */}
          <div className="flex items-start justify-between gap-3 border-b border-slate-800/80 pb-4">
            <div className="min-w-0 flex-1">
              <h1 className="login-title text-base sm:text-lg font-extrabold text-white tracking-tight flex items-center gap-2">
                <Shield className="w-5 h-5 text-blue-400 shrink-0" />
                <span>{t.auth.loginTitle}</span>
              </h1>
              <p className="text-xs text-slate-400 mt-1 leading-relaxed">
                {isRtl
                  ? 'بوابة الدخول المباشرة والآمنة لإدارة عمليات الـ IPT والمراسلات المركزية'
                  : 'Direct & secure portal for IPT Branch Operations and Central Correspondence'}
              </p>
            </div>

            {/* In-Card Language Toggle */}
            <div className="flex items-center gap-1 bg-slate-800/60 p-0.5 rounded-lg border border-slate-700/50 shrink-0">
              <button
                type="button"
                onClick={() => setLanguage('en')}
                className={`px-2 py-1 rounded text-[11px] font-medium transition-colors ${
                  language === 'en' ? 'bg-blue-600 text-white font-bold' : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                EN
              </button>
              <button
                type="button"
                onClick={() => setLanguage('ar')}
                className={`px-2 py-1 rounded text-[11px] font-medium transition-colors ${
                  language === 'ar' ? 'bg-blue-600 text-white font-bold' : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                عربي
              </button>
            </div>
          </div>

          {/* Feedback & Error Boxes */}
          {errorMessage && (
            <div className="p-3.5 bg-red-950/80 border border-red-800 rounded-xl text-xs text-red-200 flex items-start gap-2.5 animate-in fade-in">
              <AlertCircle className="w-4 h-4 text-red-400 shrink-0 mt-0.5" />
              <span className="leading-relaxed font-medium">{errorMessage}</span>
            </div>
          )}

          {successMessage && (
            <div className="p-3.5 bg-emerald-950/80 border border-emerald-800 rounded-xl text-xs text-emerald-200 flex items-start gap-2.5 animate-in fade-in">
              <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
              <span className="leading-relaxed font-medium">{successMessage}</span>
            </div>
          )}

          {/* DIRECT EMAIL + PASSWORD LOGIN FORM */}
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                {t.auth.emailPlaceholder}
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-slate-500 absolute top-1/2 -translate-y-1/2 start-3" />
                <input
                  id="login-email"
                  type="text"
                  value={email}
                  onChange={e => setEmail(e.target.value)}
                  required
                  autoFocus
                  placeholder="suleimanabdo@shatialwasl.com.sa"
                  className="w-full text-xs bg-slate-800/80 border border-slate-700 rounded-xl py-2.5 ps-9 pe-3 text-white placeholder-slate-500 focus:border-blue-500 focus:ring-1 focus:ring-blue-500 font-mono"
                />
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="block text-xs font-semibold text-slate-300">
                  {t.auth.passwordPlaceholder}
                </label>
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="text-[11px] text-blue-400 hover:text-blue-300"
                >
                  {showPassword ? (isRtl ? 'إخفاء' : 'Hide') : (isRtl ? 'إظهار' : 'Show')}
                </button>
              </div>
              <div className="relative">
                <Lock className="w-4 h-4 text-slate-500 absolute top-1/2 -translate-y-1/2 start-3" />
                <input
                  id="login-password"
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={e => setPassword(e.target.value)}
                  required
                  placeholder="••••••••••••"
                  className="w-full text-xs bg-slate-800/80 border border-slate-700 rounded-xl py-2.5 ps-9 pe-3 text-white placeholder-slate-500 focus:border-blue-500 focus:ring-1 focus:ring-blue-500 font-mono"
                />
              </div>
            </div>

            <button
              type="submit"
              id="btn-login-submit"
              disabled={isLoading}
              className="w-full py-2.5 px-4 text-xs font-bold text-white bg-blue-600 hover:bg-blue-500 rounded-xl shadow-lg shadow-blue-500/25 transition-all flex items-center justify-center gap-2 hover:scale-[1.01] active:scale-[0.99] disabled:opacity-50"
            >
              {isLoading ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <>
                  <span>{isRtl ? 'تسجيل الدخول المباشر' : 'Sign In'}</span>
                  {isRtl ? <ArrowLeft className="w-4 h-4" /> : <ArrowRight className="w-4 h-4" />}
                </>
              )}
            </button>

            {/* Quick Fill Helpers for Official Production Accounts */}
            <div className="pt-3 border-t border-slate-800/80 space-y-2">
              <div className="text-[11px] text-slate-400 font-semibold flex items-center gap-1.5">
                <KeyRound className="w-3.5 h-3.5 text-blue-400" />
                <span>{isRtl ? 'الحسابات الرسمية المعتمدة للوصول:' : 'Official Configured Accounts:'}</span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                <button
                  type="button"
                  onClick={() => quickFill('suleimanabdo@shatialwasl.com.sa', 'Admin@2025')}
                  className="text-start p-2 rounded-xl bg-purple-950/40 hover:bg-purple-950/70 border border-purple-800/50 hover:border-purple-600 transition-all text-xs group"
                >
                  <div className="flex items-center justify-between text-purple-300 font-bold mb-0.5">
                    <span className="flex items-center gap-1">
                      <Crown className="w-3.5 h-3.5 text-purple-400" />
                      <span>Super Admin</span>
                    </span>
                    <span className="text-[9px] bg-purple-900/80 px-1 py-0.2 rounded text-purple-200">المدير العام</span>
                  </div>
                  <div className="text-[10px] text-slate-300 font-mono truncate">suleimanabdo@...</div>
                </button>

                <button
                  type="button"
                  onClick={() => quickFill('infimartbd@gmail.com', 'Admin@2025')}
                  className="text-start p-2 rounded-xl bg-blue-950/40 hover:bg-blue-950/70 border border-blue-800/50 hover:border-blue-600 transition-all text-xs group"
                >
                  <div className="flex items-center justify-between text-blue-300 font-bold mb-0.5">
                    <span className="flex items-center gap-1">
                      <Shield className="w-3.5 h-3.5 text-blue-400" />
                      <span>Admin</span>
                    </span>
                    <span className="text-[9px] bg-blue-900/80 px-1 py-0.2 rounded text-blue-200">مسؤول عمليات</span>
                  </div>
                  <div className="text-[10px] text-slate-300 font-mono truncate">infimartbd@...</div>
                </button>

                <button
                  type="button"
                  onClick={() => quickFill('yaser@suleiman.com', 'Admin@2025')}
                  className="text-start p-2 rounded-xl bg-emerald-950/40 hover:bg-emerald-950/70 border border-emerald-800/50 hover:border-emerald-600 transition-all text-xs group"
                >
                  <div className="flex items-center justify-between text-emerald-300 font-bold mb-0.5">
                    <span className="flex items-center gap-1">
                      <KeyRound className="w-3.5 h-3.5 text-emerald-400" />
                      <span>Employee</span>
                    </span>
                    <span className="text-[9px] bg-emerald-900/80 px-1 py-0.2 rounded text-emerald-200">موظف</span>
                  </div>
                  <div className="text-[10px] text-slate-300 font-mono truncate">yaser@suleiman.com</div>
                </button>
              </div>
            </div>
          </form>

        </div>
      </main>

      {/* Footer */}
      <footer className="px-6 py-4 text-center text-[11px] text-slate-500 z-10 border-t border-slate-900">
        <span>SuleimanMail © {new Date().getFullYear()} • IPT Central Operations System • Production Ready</span>
      </footer>
    </div>
  );
};
