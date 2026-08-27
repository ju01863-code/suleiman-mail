import React, { useState, useEffect } from 'react';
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
  Globe,
  UserCheck,
  Sparkles,
  ExternalLink,
  ShieldAlert,
  User,
  Info
} from 'lucide-react';
import { useAuth } from '../context/AuthContext.js';
import { api } from '../api.js';

export const LoginView: React.FC = () => {
  const { login, acceptInvite, t, language, setLanguage } = useAuth();
  const isRtl = language === 'ar';

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [pendingTokenDetected, setPendingTokenDetected] = useState<string | null>(null);

  // Invite mode state
  const [inviteToken, setInviteToken] = useState<string | null>(null);
  const [manualTokenInput, setManualTokenInput] = useState(false);
  const [tokenInputValue, setTokenInputValue] = useState('');
  const [inviteVerification, setInviteVerification] = useState<{
    loading: boolean;
    valid: boolean;
    error?: string;
    invitation?: {
      email: string;
      fullName: string;
      role: 'super_admin' | 'admin' | 'employee';
      invitedByName: string;
      expiresAt: string;
      status: string;
    };
  }>({ loading: false, valid: false });

  const [inviteFullName, setInviteFullName] = useState('');
  const [invitePass, setInvitePass] = useState('');
  const [invitePassConfirm, setInvitePassConfirm] = useState('');
  const [isAcceptingInvite, setIsAcceptingInvite] = useState(false);

  // Check URL params on mount
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const token = params.get('inviteToken') || params.get('invite');
    if (token) {
      setInviteToken(token.trim());
    }
  }, []);

  // Verify invitation token whenever it changes
  useEffect(() => {
    if (!inviteToken) {
      setInviteVerification({ loading: false, valid: false });
      return;
    }

    let isMounted = true;
    const verify = async () => {
      setInviteVerification({ loading: true, valid: false });
      try {
        const res = await api.verifyInvite(inviteToken);
        if (isMounted) {
          if (res.valid && res.invitation) {
            setInviteVerification({
              loading: false,
              valid: true,
              invitation: res.invitation
            });
            setInviteFullName(res.invitation.fullName || '');
          } else {
            setInviteVerification({
              loading: false,
              valid: false,
              error: isRtl ? 'رمز الدعوة غير صالح أو منتهي الصلاحية' : 'Invalid or expired invitation token'
            });
          }
        }
      } catch (err: any) {
        if (isMounted) {
          setInviteVerification({
            loading: false,
            valid: false,
            error: err.message || (isRtl ? 'تعذر التحقق من رمز الدعوة' : 'Failed to verify invitation token')
          });
        }
      }
    };

    verify();
    return () => {
      isMounted = false;
    };
  }, [inviteToken, isRtl]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    setErrorMessage(null);
    setPendingTokenDetected(null);
    try {
      await login(email.trim(), password);
    } catch (err: any) {
      setErrorMessage(err.message || 'Login failed');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleAcceptInvite = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inviteToken) return;

    if (invitePass.length < 6) {
      setErrorMessage(
        isRtl
          ? 'يجب أن تتكون كلمة المرور من 6 خانات على الأقل'
          : 'Password must be at least 6 characters'
      );
      return;
    }

    if (invitePass !== invitePassConfirm) {
      setErrorMessage(
        isRtl ? 'كلمتا المرور غير متطابقتين' : 'Passwords do not match'
      );
      return;
    }

    setIsAcceptingInvite(true);
    setErrorMessage(null);
    try {
      await acceptInvite(inviteToken, invitePass, inviteFullName);
      // Clean query params on success
      window.history.replaceState({}, document.title, window.location.pathname);
    } catch (err: any) {
      setErrorMessage(err.message || 'Invitation acceptance failed');
    } finally {
      setIsAcceptingInvite(false);
    }
  };

  const handleManualTokenSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (tokenInputValue.trim()) {
      setInviteToken(tokenInputValue.trim());
      setManualTokenInput(false);
    }
  };

  const quickFill = (userEmail: string, pass: string) => {
    setEmail(userEmail);
    setPassword(pass);
    setErrorMessage(null);
    setPendingTokenDetected(null);
  };

  const roleBadge = (role?: string) => {
    switch (role) {
      case 'super_admin':
        return {
          label: isRtl ? 'مدير عام للنظام (Super Admin)' : 'Super Admin',
          color: 'bg-purple-950/80 text-purple-300 border-purple-800'
        };
      case 'admin':
        return {
          label: isRtl ? 'مسؤول عمليات (Operations Admin)' : 'Operations Admin',
          color: 'bg-blue-950/80 text-blue-300 border-blue-800'
        };
      default:
        return {
          label: isRtl ? 'موظف عمليات ومتابعة (IPT Employee)' : 'IPT Employee',
          color: 'bg-emerald-950/80 text-emerald-300 border-emerald-800'
        };
    }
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
              IPT Central Operations • SuleimanMail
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
          
          {/* Top header title */}
          <div className="flex items-start justify-between gap-3 border-b border-slate-800/80 pb-3">
            <div className="min-w-0 flex-1">
              <h1 className="login-title text-base sm:text-lg font-extrabold text-white tracking-tight flex items-center gap-2">
                {inviteToken ? (
                  <>
                    <UserCheck className="w-5 h-5 text-emerald-400 shrink-0" />
                    <span className="break-words">{isRtl ? 'تفعيل الحساب وقبول الدعوة' : 'Activate Account & Set Password'}</span>
                  </>
                ) : (
                  <>
                    <Shield className="w-5 h-5 text-blue-400 shrink-0" />
                    <span>{t.auth.loginTitle}</span>
                  </>
                )}
              </h1>
              <p className="text-xs text-slate-400 mt-1 leading-relaxed">
                {inviteToken
                  ? (isRtl ? 'تمت دعوتك رسمياً من إدارة النظام للوصول والعمل' : 'You have been officially invited to access SuleimanMail')
                  : t.auth.loginSubtitle}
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

          {/* Access Policy Banner for Standard Login */}
          {!inviteToken && (
            <div className="p-3 bg-blue-950/40 border border-blue-800/50 rounded-xl text-xs text-blue-200 flex items-start gap-2.5">
              <Info className="w-4 h-4 text-blue-400 shrink-0 mt-0.5" />
              <div className="space-y-1">
                <div className="font-bold text-blue-300">
                  {isRtl ? 'نظام دخول مخصص ومقيّد بالدعوات الرسمية' : 'Restricted Invite-Only App Access'}
                </div>
                <p className="text-[11px] text-blue-300/80 leading-relaxed">
                  {isRtl
                    ? 'الوصول مقتصر على الكادر والمسؤولين الذين تمت دعوتهم من قبل Super Admin (infimartbd@gmail.com). لا يُسمح بالتسجيل العشوائي أو الخارجي.'
                    : 'Access is strictly restricted to personnel authorized and invited by the Super Admin (infimartbd@gmail.com). External registrations are blocked.'}
                </p>
              </div>
            </div>
          )}

          {/* Error Message Box */}
          {errorMessage && (
            <div className="p-3 bg-red-950/80 border border-red-800 rounded-xl text-xs text-red-200 flex items-start gap-2.5 animate-in fade-in">
              <AlertCircle className="w-4 h-4 text-red-400 shrink-0 mt-0.5" />
              <div className="space-y-1">
                <span>{errorMessage}</span>
                {pendingTokenDetected && (
                  <button
                    type="button"
                    onClick={() => {
                      setInviteToken(pendingTokenDetected);
                      setErrorMessage(null);
                    }}
                    className="block font-bold text-blue-400 hover:underline mt-1"
                  >
                    {isRtl ? 'اضغط هنا لتعيين كلمة المرور وتفعيل الحساب فوراً' : 'Click here to set your password and activate now'}
                  </button>
                )}
              </div>
            </div>
          )}

          {/* MODE 1: ACCEPT INVITATION FLOW */}
          {inviteToken ? (
            <div className="space-y-4">
              {inviteVerification.loading ? (
                <div className="py-8 text-center space-y-2">
                  <Loader2 className="w-6 h-6 text-blue-400 animate-spin mx-auto" />
                  <p className="text-xs text-slate-400">
                    {isRtl ? 'جاري التحقق من رمز وصلاحية الدعوة...' : 'Verifying invitation token...'}
                  </p>
                </div>
              ) : inviteVerification.valid && inviteVerification.invitation ? (
                <form onSubmit={handleAcceptInvite} className="space-y-4">
                  {/* Invitee Card Details */}
                  <div className="p-3.5 bg-slate-800/80 border border-slate-700 rounded-xl space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] text-slate-400 font-medium">
                        {isRtl ? 'الدور المصرح به:' : 'Authorized Role:'}
                      </span>
                      <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold border ${roleBadge(inviteVerification.invitation.role).color}`}>
                        {roleBadge(inviteVerification.invitation.role).label}
                      </span>
                    </div>

                    <div className="flex items-center justify-between text-xs pt-1 border-t border-slate-700/60">
                      <span className="text-slate-400">{isRtl ? 'البريد الإلكتروني المعتمد:' : 'Authorized Email:'}</span>
                      <span className="font-mono text-white font-bold">{inviteVerification.invitation.email}</span>
                    </div>

                    <div className="flex items-center justify-between text-[11px] text-slate-400">
                      <span>{isRtl ? 'جهة الدعوة:' : 'Invited By:'}</span>
                      <span className="text-blue-300 font-medium">{inviteVerification.invitation.invitedByName}</span>
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                      {isRtl ? 'الاسم الكامل للظهور في النظام' : 'Full Name'}
                    </label>
                    <div className="relative">
                      <User className="w-4 h-4 text-slate-500 absolute top-1/2 -translate-y-1/2 start-3" />
                      <input
                        type="text"
                        value={inviteFullName}
                        onChange={e => setInviteFullName(e.target.value)}
                        required
                        className="w-full text-xs bg-slate-800/80 border border-slate-700 rounded-xl py-2.5 ps-9 pe-3 text-white placeholder-slate-500 focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                      {isRtl ? 'تعيين كلمة المرور الجديدة (6 أحرف على الأقل)' : 'Set Password (Min 6 chars)'}
                    </label>
                    <div className="relative">
                      <Lock className="w-4 h-4 text-slate-500 absolute top-1/2 -translate-y-1/2 start-3" />
                      <input
                        type="password"
                        value={invitePass}
                        onChange={e => setInvitePass(e.target.value)}
                        required
                        placeholder="••••••••••••"
                        className="w-full text-xs bg-slate-800/80 border border-slate-700 rounded-xl py-2.5 ps-9 pe-3 text-white placeholder-slate-500 focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 font-mono"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                      {isRtl ? 'تأكيد كلمة المرور' : 'Confirm Password'}
                    </label>
                    <div className="relative">
                      <Lock className="w-4 h-4 text-slate-500 absolute top-1/2 -translate-y-1/2 start-3" />
                      <input
                        type="password"
                        value={invitePassConfirm}
                        onChange={e => setInvitePassConfirm(e.target.value)}
                        required
                        placeholder="••••••••••••"
                        className="w-full text-xs bg-slate-800/80 border border-slate-700 rounded-xl py-2.5 ps-9 pe-3 text-white placeholder-slate-500 focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 font-mono"
                      />
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={isAcceptingInvite}
                    className="w-full py-2.5 px-4 text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-500 rounded-xl shadow-lg transition-all flex items-center justify-center gap-2 disabled:opacity-50"
                  >
                    {isAcceptingInvite ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <>
                        <CheckCircle2 className="w-4 h-4" />
                        <span>{isRtl ? 'تفعيل الحساب وبدء العمل' : 'Activate Account & Login'}</span>
                      </>
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setInviteToken(null);
                      setErrorMessage(null);
                    }}
                    className="w-full text-center text-xs text-slate-400 hover:text-white pt-1"
                  >
                    {isRtl ? 'العودة إلى شاشة تسجيل الدخول العادية' : 'Back to standard login'}
                  </button>
                </form>
              ) : (
                <div className="p-4 bg-slate-800/80 border border-slate-700 rounded-xl text-center space-y-3">
                  <ShieldAlert className="w-8 h-8 text-amber-400 mx-auto" />
                  <div className="text-xs text-amber-200 font-bold">
                    {inviteVerification.error || (isRtl ? 'رمز الدعوة غير صالح أو منتهي الصلاحية' : 'Invalid or expired invitation token')}
                  </div>
                  <p className="text-[11px] text-slate-400">
                    {isRtl
                      ? 'يرجى التواصل مع Super Admin (infimartbd@gmail.com) لتجديد رابط الدعوة.'
                      : 'Please contact the Super Admin (infimartbd@gmail.com) to renew your invite link.'}
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setInviteToken(null);
                      setErrorMessage(null);
                    }}
                    className="px-4 py-2 text-xs font-bold text-white bg-slate-700 hover:bg-slate-600 rounded-xl transition-colors"
                  >
                    {isRtl ? 'العودة إلى تسجيل الدخول' : 'Back to Login'}
                  </button>
                </div>
              )}
            </div>
          ) : (
            /* MODE 2: STANDARD LOGIN FORM */
            <form onSubmit={handleLogin} className="space-y-4">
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
                    placeholder="infimartbd@gmail.com / USR-SUPERADMIN"
                    className="w-full text-xs bg-slate-800/80 border border-slate-700 rounded-xl py-2.5 ps-9 pe-3 text-white placeholder-slate-500 focus:border-blue-500 focus:ring-1 focus:ring-blue-500 font-mono"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                  {t.auth.passwordPlaceholder}
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-slate-500 absolute top-1/2 -translate-y-1/2 start-3" />
                  <input
                    id="login-password"
                    type="password"
                    value={password}
                    onChange={e => setPassword(e.target.value)}
                    required
                    placeholder="••••••••••••"
                    className="w-full text-xs bg-slate-800/80 border border-slate-700 rounded-xl py-2.5 ps-9 pe-3 text-white placeholder-slate-500 focus:border-blue-500 focus:ring-1 focus:ring-blue-500 font-mono"
                  />
                </div>
              </div>

              <button
                id="btn-login-submit"
                type="submit"
                disabled={isSubmitting}
                className="w-full py-2.5 px-4 text-xs font-bold text-white bg-blue-600 hover:bg-blue-500 rounded-xl shadow-lg transition-all flex items-center justify-center gap-2 disabled:opacity-50"
              >
                {isSubmitting ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <>
                    <span>{t.auth.loginButton}</span>
                    {isRtl ? <ArrowLeft className="w-4 h-4" /> : <ArrowRight className="w-4 h-4" />}
                  </>
                )}
              </button>

              {/* Manual Invitation Token Entry Toggle */}
              <div className="pt-2 text-center">
                {!manualTokenInput ? (
                  <button
                    type="button"
                    onClick={() => setManualTokenInput(true)}
                    className="text-[11px] text-blue-400 hover:text-blue-300 underline font-medium"
                  >
                    {isRtl ? 'لديك رمز أو رابط دعوة؟ اضغط هنا للتفعيل' : 'Have an invitation token? Click here to activate'}
                  </button>
                ) : (
                  <div className="p-3 bg-slate-800/80 border border-slate-700 rounded-xl space-y-2 text-start animate-in fade-in">
                    <label className="block text-[11px] font-semibold text-slate-300">
                      {isRtl ? 'أدخل رمز الدعوة (Token):' : 'Enter Invitation Token:'}
                    </label>
                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={tokenInputValue}
                        onChange={e => setTokenInputValue(e.target.value)}
                        placeholder="e.g. a8b4c2..."
                        className="flex-1 text-xs bg-slate-900 border border-slate-700 rounded-lg p-2 text-white font-mono"
                      />
                      <button
                        type="button"
                        onClick={handleManualTokenSubmit}
                        className="px-3 py-1.5 text-xs font-bold bg-blue-600 hover:bg-blue-500 text-white rounded-lg"
                      >
                        {isRtl ? 'تحقق' : 'Verify'}
                      </button>
                    </div>
                    <button
                      type="button"
                      onClick={() => setManualTokenInput(false)}
                      className="text-[10px] text-slate-500 hover:text-slate-400 block text-center w-full"
                    >
                      {isRtl ? 'إلغاء' : 'Cancel'}
                    </button>
                  </div>
                )}
              </div>
            </form>
          )}

          {/* Quick Switch Test Credentials Helper Box for Super Admin & Team */}
          {!inviteToken && (
            <div className="pt-4 border-t border-slate-800/80 space-y-2">
              <div className="text-[11px] font-bold text-slate-400 uppercase tracking-wider flex items-center justify-between">
                <span>{isRtl ? 'بيانات الدخول المصرح بها (Quick Test):' : 'Authorized Access Accounts:'}</span>
              </div>
              <div className="grid grid-cols-1 gap-2">
                <button
                  type="button"
                  id="btn-quick-infimart"
                  onClick={() => quickFill('infimartbd@gmail.com', 'Admin@123456')}
                  className="text-start p-2.5 rounded-xl bg-blue-950/40 hover:bg-blue-900/40 border border-blue-800/60 text-xs transition-colors flex items-center justify-between text-slate-300 group"
                >
                  <div>
                    <div className="flex items-center gap-1.5">
                      <Shield className="w-3.5 h-3.5 text-blue-400" />
                      <span className="font-bold text-blue-300">Super Admin (Sole Inviter Authority)</span>
                    </div>
                    <span className="font-mono text-[10px] text-slate-400">infimartbd@gmail.com</span>
                  </div>
                  <span className="text-[10px] bg-blue-600 text-white px-2 py-1 rounded-lg font-semibold group-hover:bg-blue-500">
                    {isRtl ? 'تعبئة الدخول' : 'Fill'}
                  </span>
                </button>

                <button
                  type="button"
                  id="btn-quick-admin2"
                  onClick={() => quickFill('admin@suleiman.com', 'Admin@123456')}
                  className="text-start p-2 rounded-lg bg-slate-800/40 hover:bg-slate-800 border border-slate-700/60 text-xs transition-colors flex items-center justify-between text-slate-300 group"
                >
                  <div>
                    <span className="font-bold text-slate-300 block">Operations Admin (سليمان خالد)</span>
                    <span className="font-mono text-[10px] text-slate-400">admin@suleiman.com</span>
                  </div>
                  <span className="text-[10px] text-slate-500 group-hover:text-white font-mono">
                    {isRtl ? 'تعبئة' : 'Fill'}
                  </span>
                </button>

                <button
                  type="button"
                  id="btn-quick-employee"
                  onClick={() => quickFill('yaser@suleiman.com', 'Employee@123456')}
                  className="text-start p-2 rounded-lg bg-slate-800/40 hover:bg-slate-800 border border-slate-700/60 text-xs transition-colors flex items-center justify-between text-slate-300 group"
                >
                  <div>
                    <span className="font-bold text-emerald-400 block">IPT Employee (ياسر محمد)</span>
                    <span className="font-mono text-[10px] text-slate-400">yaser@suleiman.com</span>
                  </div>
                  <span className="text-[10px] text-slate-500 group-hover:text-white font-mono">
                    {isRtl ? 'تعبئة' : 'Fill'}
                  </span>
                </button>
              </div>
            </div>
          )}
        </div>
      </main>

      {/* Footer */}
      <footer className="p-4 text-center text-xs text-slate-600 border-t border-slate-900 z-10">
        © 2026 Suleiman Group IPT Production Management. Strict Role-Based Invitation System.
      </footer>
    </div>
  );
};
