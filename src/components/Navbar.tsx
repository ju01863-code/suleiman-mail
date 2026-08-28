import React, { useState } from 'react';
import {
  Mail,
  RefreshCw,
  Globe,
  LogOut,
  User as UserIcon,
  PlusCircle,
  Shield,
  CheckCircle2,
  AlertCircle,
  KeyRound,
  Settings
} from 'lucide-react';
import { useAuth } from '../context/AuthContext.js';
import { AccountSettingsModal } from './AccountSettingsModal.js';

interface NavbarProps {
  onOpenCompose: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({ onOpenCompose }) => {
  const { user, language, setLanguage, t, logout, isSyncingMail, triggerMailSync } = useAuth();
  const [syncStatusMsg, setSyncStatusMsg] = useState<string | null>(null);
  const [showAccountModal, setShowAccountModal] = useState(false);

  const handleManualSync = async () => {
    try {
      const res = await triggerMailSync();
      setSyncStatusMsg(
        language === 'ar'
          ? `تمت المزامنة: ${res.syncedCount} وارد جديد`
          : `Synced: ${res.syncedCount} new replies`
      );
      setTimeout(() => setSyncStatusMsg(null), 4000);
    } catch (err: any) {
      setSyncStatusMsg(err.message || 'Sync failed');
      setTimeout(() => setSyncStatusMsg(null), 5000);
    }
  };

  const toggleLanguage = () => {
    setLanguage(language === 'ar' ? 'en' : 'ar');
  };

  return (
    <header className="sticky top-0 z-40 bg-slate-900 text-white shadow-md border-b border-slate-800">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
        {/* Left / Start Brand */}
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-blue-700 to-indigo-500 flex items-center justify-center shadow-inner">
            <Mail className="w-5 h-5 text-white" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="font-bold text-lg tracking-tight text-white">{t.appName}</span>
              <span className="text-[11px] font-semibold uppercase tracking-wider bg-blue-500/20 text-blue-300 border border-blue-400/30 px-2 py-0.5 rounded-full">
                IPT Production
              </span>
            </div>
            <p className="text-xs text-slate-400 hidden sm:block">
              {t.appSubtitle}
            </p>
          </div>
        </div>

        {/* Center / Central Mailbox status indicator */}
        <div className="hidden xl:flex items-center gap-2 px-3 py-1.5 rounded-lg bg-slate-800/80 border border-slate-700/60 text-xs text-slate-300 shrink-0">
          <span className="relative flex h-2 w-2 shrink-0">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
            <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
          </span>
          <span className="text-slate-400 whitespace-nowrap">{language === 'ar' ? 'البريد المركزي:' : 'Central Mailbox:'}</span>
          <span className="font-mono text-emerald-400 font-medium whitespace-nowrap">suleimanabdo@shatialwasl.com.sa</span>
        </div>

        {/* Right / End Actions */}
        <div className="flex items-center gap-2 sm:gap-3">
          {/* Sync status toast if active */}
          {syncStatusMsg && (
            <div className="hidden md:flex items-center gap-1.5 text-xs bg-blue-950 text-blue-200 border border-blue-700 px-3 py-1 rounded-md animate-fade-in">
              <CheckCircle2 className="w-3.5 h-3.5 text-blue-400" />
              <span>{syncStatusMsg}</span>
            </div>
          )}

          {/* Real-time Email Sync Button */}
          <button
            id="btn-sync-mailbox"
            onClick={handleManualSync}
            disabled={isSyncingMail}
            title={t.common.syncEmail}
            className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-200 bg-slate-800 hover:bg-slate-700 border border-slate-700 rounded-lg transition-colors disabled:opacity-50"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isSyncingMail ? 'animate-spin text-blue-400' : 'text-slate-400'}`} />
            <span className="hidden sm:inline">{isSyncingMail ? t.common.syncing : t.common.syncEmail}</span>
          </button>

          {/* New Request Button */}
          <button
            id="btn-nav-compose"
            onClick={onOpenCompose}
            className="flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-500 rounded-lg shadow-sm transition-all hover:shadow"
          >
            <PlusCircle className="w-4 h-4" />
            <span>{t.nav.compose}</span>
          </button>

          {/* Global Language Toggle Buttons */}
          <div className="lang-selector flex items-center gap-0.5 bg-slate-800/90 p-0.5 rounded-lg border border-slate-700/60">
            <button
              id="btn-nav-lang-en"
              onClick={() => setLanguage('en')}
              className={`px-2.5 py-1 text-xs font-semibold rounded-md transition-all ${
                language === 'en'
                  ? 'bg-blue-600 text-white shadow-xs'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              English
            </button>
            <button
              id="btn-nav-lang-ar"
              onClick={() => setLanguage('ar')}
              className={`px-2.5 py-1 text-xs font-semibold rounded-md transition-all ${
                language === 'ar'
                  ? 'bg-blue-600 text-white shadow-xs font-["Cairo",sans-serif]'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              العربية
            </button>
          </div>

          {/* User Info & Account Security */}
          <div className="flex items-center gap-2 pl-2 border-slate-700">
            <button
              id="btn-account-settings"
              type="button"
              onClick={() => setShowAccountModal(true)}
              title={language === 'ar' ? 'إعدادات الحساب وتغيير كلمة المرور' : 'Account Security & Password'}
              className="flex items-center gap-2 p-1.5 sm:px-2.5 sm:py-1.5 rounded-lg text-slate-300 hover:text-white hover:bg-slate-800 transition-colors border border-transparent hover:border-slate-700"
            >
              <div className="w-6 h-6 rounded-full bg-slate-700 text-blue-300 flex items-center justify-center font-bold text-xs">
                {user?.fullName?.slice(0, 1) || 'U'}
              </div>
              <div className="text-right rtl:text-left hidden md:block">
                <div className="text-xs font-medium text-slate-200 leading-tight">{user?.fullName}</div>
                <div className="text-[10px] text-blue-400 capitalize">
                  {user?.role === 'super_admin' ? 'Super Admin' : user?.role === 'admin' ? 'Admin' : 'Employee'}
                </div>
              </div>
              <KeyRound className="w-3.5 h-3.5 text-slate-400 hover:text-blue-400 hidden sm:block" />
            </button>

            <button
              id="btn-logout"
              onClick={logout}
              title={t.nav.logout}
              className="p-1.5 text-slate-400 hover:text-red-400 hover:bg-slate-800 rounded-lg transition-colors"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Account Settings / Password Change Modal */}
      <AccountSettingsModal
        isOpen={showAccountModal}
        onClose={() => setShowAccountModal(false)}
      />
    </header>
  );
};
