import React, { useState } from 'react';
import {
  KeyRound,
  Eye,
  EyeOff,
  CheckCircle2,
  AlertCircle,
  Loader2,
  X,
  ShieldCheck,
  UserCheck
} from 'lucide-react';
import { useAuth } from '../context/AuthContext.js';
import { api } from '../api.js';

interface AccountSettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const AccountSettingsModal: React.FC<AccountSettingsModalProps> = ({ isOpen, onClose }) => {
  const { user, language, logout } = useAuth();
  const isRtl = language === 'ar';

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  const [showCurrent, setShowCurrent] = useState(false);
  const [showNew, setShowNew] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSuccessMsg(null);

    if (!currentPassword) {
      setErrorMsg(isRtl ? 'يرجى إدخال كلمة المرور الحالية' : 'Please enter your current password');
      return;
    }

    if (!newPassword || newPassword.length < 6) {
      setErrorMsg(isRtl ? 'كلمة المرور الجديدة يجب أن تكون 6 خانات على الأقل' : 'New password must be at least 6 characters');
      return;
    }

    if (newPassword !== confirmPassword) {
      setErrorMsg(isRtl ? 'كلمة المرور الجديدة وتأكيدها غير متطابقين' : 'New password and confirmation do not match');
      return;
    }

    if (currentPassword === newPassword) {
      setErrorMsg(isRtl ? 'كلمة المرور الجديدة يجب أن تكون مختلفة عن الحالية' : 'New password must be different from current password');
      return;
    }

    setIsSubmitting(true);

    try {
      const res = await api.changePassword(currentPassword, newPassword);
      setSuccessMsg(
        isRtl
          ? 'تم تغيير كلمة المرور بنجاح! تم تشفير كلمة المرور الجديدة وتحديث الحساب فوراً.'
          : 'Password changed successfully! Your new password has been securely hashed and updated.'
      );
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
    } catch (err: any) {
      setErrorMsg(err.message || (isRtl ? 'فشل تغيير كلمة المرور' : 'Failed to change password'));
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleClose = () => {
    setErrorMsg(null);
    setSuccessMsg(null);
    setCurrentPassword('');
    setNewPassword('');
    setConfirmPassword('');
    onClose();
  };

  return (
    <div
      id="account-settings-modal-overlay"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-xs animate-fade-in"
    >
      <div
        id="account-settings-modal-card"
        className="w-full max-w-md bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden"
      >
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 bg-slate-50/50">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center border border-blue-100">
              <KeyRound className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-900">
                {isRtl ? 'تغيير كلمة المرور وإعدادات الحساب' : 'Change Password & Account Security'}
              </h3>
              <p className="text-xs text-slate-500 font-mono">
                {user?.email}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={handleClose}
            className="p-1 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-lg transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body Form */}
        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {/* User Role Badge */}
          <div className="p-3 bg-slate-50 rounded-xl border border-slate-100 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <UserCheck className="w-4 h-4 text-slate-500" />
              <span className="text-xs font-medium text-slate-700">{user?.fullName}</span>
            </div>
            <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-blue-100 text-blue-700">
              {user?.role === 'super_admin' ? 'Super Admin' : user?.role === 'admin' ? 'Admin' : 'Employee'}
            </span>
          </div>

          {/* Alert messages */}
          {errorMsg && (
            <div className="p-3.5 bg-red-50 border border-red-200 text-red-700 text-xs rounded-xl flex items-start gap-2.5">
              <AlertCircle className="w-4 h-4 text-red-500 shrink-0 mt-0.5" />
              <span className="leading-relaxed">{errorMsg}</span>
            </div>
          )}

          {successMsg && (
            <div className="p-3.5 bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs rounded-xl flex items-start gap-2.5">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
              <div className="space-y-1">
                <p className="font-semibold leading-relaxed">{successMsg}</p>
                <p className="text-[11px] text-emerald-700">
                  {isRtl
                    ? 'كلمة المرور القديمة أصبحت غير صالحة فوراً. استخدم كلمة المرور الجديدة في تسجيل الدخول القادم.'
                    : 'The previous password has stopped working immediately. Use the new password for future logins.'}
                </p>
              </div>
            </div>
          )}

          {/* Current Password Field */}
          <div className="space-y-1.5">
            <label className="block text-xs font-bold text-slate-700">
              {isRtl ? 'كلمة المرور الحالية' : 'Current Password'} <span className="text-red-500">*</span>
            </label>
            <div className="relative">
              <input
                id="input-current-password"
                type={showCurrent ? 'text' : 'password'}
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                placeholder={isRtl ? 'أدخل كلمة المرور الحالية' : 'Enter current password'}
                required
                className="w-full px-3.5 py-2.5 text-xs rounded-xl border border-slate-200 bg-white focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent pr-10 rtl:pr-3.5 rtl:pl-10 text-slate-900"
              />
              <button
                type="button"
                onClick={() => setShowCurrent(!showCurrent)}
                className="absolute inset-y-0 right-0 rtl:right-auto rtl:left-0 flex items-center px-3 text-slate-400 hover:text-slate-600"
              >
                {showCurrent ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          {/* New Password Field */}
          <div className="space-y-1.5">
            <label className="block text-xs font-bold text-slate-700">
              {isRtl ? 'كلمة المرور الجديدة' : 'New Password'} <span className="text-red-500">*</span>
            </label>
            <div className="relative">
              <input
                id="input-new-password"
                type={showNew ? 'text' : 'password'}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder={isRtl ? '6 خانات على الأقل' : 'At least 6 characters'}
                minLength={6}
                required
                className="w-full px-3.5 py-2.5 text-xs rounded-xl border border-slate-200 bg-white focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent pr-10 rtl:pr-3.5 rtl:pl-10 text-slate-900"
              />
              <button
                type="button"
                onClick={() => setShowNew(!showNew)}
                className="absolute inset-y-0 right-0 rtl:right-auto rtl:left-0 flex items-center px-3 text-slate-400 hover:text-slate-600"
              >
                {showNew ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          {/* Confirm New Password Field */}
          <div className="space-y-1.5">
            <label className="block text-xs font-bold text-slate-700">
              {isRtl ? 'تأكيد كلمة المرور الجديدة' : 'Confirm New Password'} <span className="text-red-500">*</span>
            </label>
            <div className="relative">
              <input
                id="input-confirm-password"
                type={showConfirm ? 'text' : 'password'}
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder={isRtl ? 'أعد كتابة كلمة المرور الجديدة' : 'Re-enter new password'}
                minLength={6}
                required
                className="w-full px-3.5 py-2.5 text-xs rounded-xl border border-slate-200 bg-white focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent pr-10 rtl:pr-3.5 rtl:pl-10 text-slate-900"
              />
              <button
                type="button"
                onClick={() => setShowConfirm(!showConfirm)}
                className="absolute inset-y-0 right-0 rtl:right-auto rtl:left-0 flex items-center px-3 text-slate-400 hover:text-slate-600"
              >
                {showConfirm ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          {/* Security Notice */}
          <div className="p-3 bg-slate-50 rounded-xl border border-slate-200/80 text-[11px] text-slate-500 space-y-1">
            <div className="flex items-center gap-1.5 font-semibold text-slate-700">
              <ShieldCheck className="w-3.5 h-3.5 text-blue-600" />
              <span>{isRtl ? 'معايير أمان الحساب' : 'Account Security Guarantee'}</span>
            </div>
            <p className="leading-relaxed">
              {isRtl
                ? 'يتم تشفير كلمة المرور فوراً باستخدام bcrypt أحادي الاتجاه. لا يتم حفظ كلمات المرور بنص صريح ولا يمكن استرجاعها.'
                : 'Passwords are encrypted using one-way bcrypt hashing. Plaintext passwords are never stored.'}
            </p>
          </div>

          {/* Footer Actions */}
          <div className="pt-2 flex items-center justify-end gap-2.5">
            <button
              id="btn-cancel-account-settings"
              type="button"
              onClick={handleClose}
              className="px-4 py-2 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-xl transition-colors"
            >
              {isRtl ? 'إغلاق' : 'Close'}
            </button>
            <button
              id="btn-save-new-password"
              type="submit"
              disabled={isSubmitting}
              className="inline-flex items-center gap-2 px-5 py-2 text-xs font-bold text-white bg-blue-600 hover:bg-blue-500 rounded-xl shadow-md transition-all disabled:opacity-50"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>{isRtl ? 'جاري الحفظ...' : 'Saving...'}</span>
                </>
              ) : (
                <span>{isRtl ? 'حفظ كلمة المرور الجديدة' : 'Save New Password'}</span>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
