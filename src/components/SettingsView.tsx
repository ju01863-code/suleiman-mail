import React, { useState, useEffect } from 'react';
import {
  Settings,
  Mail,
  Server,
  Shield,
  Clock,
  CheckCircle2,
  AlertCircle,
  Play,
  Save,
  Loader2,
  RefreshCw
} from 'lucide-react';
import { SystemSettings } from '../types.js';
import { api } from '../api.js';
import { useAuth } from '../context/AuthContext.js';

export const SettingsView: React.FC = () => {
  const { t, language } = useAuth();
  const [settings, setSettings] = useState<SystemSettings | null>(null);
  const [loading, setLoading] = useState(true);

  // Form states
  const [centralEmail, setCentralEmail] = useState('suleimanabdo@shatialwasl.com.sa');
  const [centralDisplayName, setCentralDisplayName] = useState('Suleiman Group IPT Central');
  const [smtpHost, setSmtpHost] = useState('smtp.gmail.com');
  const [smtpPort, setSmtpPort] = useState(587);
  const [smtpUser, setSmtpUser] = useState('suleimanabdo@shatialwasl.com.sa');
  const [smtpPass, setSmtpPass] = useState('');
  const [imapHost, setImapHost] = useState('imap.gmail.com');
  const [imapPort, setImapPort] = useState(993);
  const [imapUser, setImapUser] = useState('suleimanabdo@shatialwasl.com.sa');
  const [imapPass, setImapPass] = useState('');
  const [autoSyncMinutes, setAutoSyncMinutes] = useState(3);
  const [defaultSlaHours, setDefaultSlaHours] = useState(24);

  // Test states
  const [isTestingSmtp, setIsTestingSmtp] = useState(false);
  const [smtpTestResult, setSmtpTestResult] = useState<{ success: boolean; message?: string } | null>(null);
  const [isTestingImap, setIsTestingImap] = useState(false);
  const [imapTestResult, setImapTestResult] = useState<{ success: boolean; message?: string; logs?: string[] } | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);

  const fetchSettings = async () => {
    setLoading(true);
    try {
      const data = await api.getSettings();
      setSettings(data);
      setCentralEmail(data.centralEmailAddress || data.centralEmail || 'suleimanabdo@shatialwasl.com.sa');
      setCentralDisplayName(data.centralDisplayName || 'Suleiman Group IPT Central');
      setSmtpHost(data.smtpHost || 'smtp.gmail.com');
      setSmtpPort(data.smtpPort || 587);
      setSmtpUser(data.smtpUser || 'suleimanabdo@shatialwasl.com.sa');
      setSmtpPass(data.smtpPass || '');
      setImapHost(data.imapHost || 'imap.gmail.com');
      setImapPort(data.imapPort || 993);
      setImapUser(data.imapUser || 'suleimanabdo@shatialwasl.com.sa');
      setImapPass(data.imapPass || '');
      setAutoSyncMinutes(data.autoSyncIntervalMinutes || 3);
      setDefaultSlaHours(data.defaultSlaHours || 24);
    } catch (err: any) {
      console.error('Failed fetching settings:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSettings();
  }, []);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);
    try {
      const updated = await api.updateSettings({
        centralEmailAddress: centralEmail,
        centralDisplayName,
        smtpHost,
        smtpPort: Number(smtpPort),
        smtpUser,
        smtpPass,
        imapHost,
        imapPort: Number(imapPort),
        imapUser,
        imapPass,
        autoSyncIntervalMinutes: Number(autoSyncMinutes),
        defaultSlaHours: Number(defaultSlaHours)
      });
      setSettings(updated);
      setSaveSuccess(true);
      setTimeout(() => setSaveSuccess(false), 3000);
    } catch (err: any) {
      alert(err.message || 'Failed saving settings');
    } finally {
      setIsSaving(false);
    }
  };

  const handleTestSmtp = async () => {
    setIsTestingSmtp(true);
    setSmtpTestResult(null);
    try {
      const res = await api.testSmtp(centralEmail);
      setSmtpTestResult({
        success: true,
        message: `تم إرسال بريد اختباري بنجاح! Message-ID: ${res.messageId}`
      });
    } catch (err: any) {
      setSmtpTestResult({
        success: false,
        message: err.message || 'SMTP Connection failed'
      });
    } finally {
      setIsTestingSmtp(false);
    }
  };

  const handleTestImap = async () => {
    setIsTestingImap(true);
    setImapTestResult(null);
    try {
      const res = await api.testImap();
      setImapTestResult({
        success: true,
        message: `تم فحص ومزامنة البريد بنجاح! تم استلام وفحص ${res.syncedCount} رسالة.`,
        logs: res.logs
      });
    } catch (err: any) {
      setImapTestResult({
        success: false,
        message: err.message || 'IMAP Connection failed'
      });
    } finally {
      setIsTestingImap(false);
    }
  };

  if (loading) {
    return (
      <div className="p-12 text-center text-xs text-slate-400">
        <Loader2 className="w-6 h-6 animate-spin mx-auto text-blue-600 mb-2" />
        <p>{t.common.loading}</p>
      </div>
    );
  }

  return (
    <div className="p-6 max-w-5xl mx-auto space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-lg font-bold text-slate-900">{t.nav.emailSettings}</h1>
          <p className="text-xs text-slate-500 mt-0.5">
            تهيئة البريد الإلكتروني المركزي وخوادم SMTP / IMAP ومعايير الـ SLA
          </p>
        </div>
      </div>

      <form onSubmit={handleSave} className="space-y-6">
        {/* Central Mailbox Info */}
        <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-2xs space-y-4">
          <div className="flex items-center gap-2 border-b border-slate-100 pb-3">
            <Mail className="w-5 h-5 text-blue-600" />
            <h2 className="text-sm font-bold text-slate-900">بيانات البريد المركزي الرسمي (Central Mailbox)</h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">عنوان البريد الإلكتروني الرسمي</label>
              <input
                type="email"
                value={centralEmail}
                onChange={e => setCentralEmail(e.target.value)}
                required
                className="w-full text-xs bg-slate-50 border border-slate-200 rounded-lg p-2.5 font-mono"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">اسم العرض للمرسل (Display Name)</label>
              <input
                type="text"
                value={centralDisplayName}
                onChange={e => setCentralDisplayName(e.target.value)}
                required
                className="w-full text-xs bg-slate-50 border border-slate-200 rounded-lg p-2.5"
              />
            </div>
          </div>
        </div>

        {/* SMTP Outgoing Mail */}
        <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-2xs space-y-4">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <div className="flex items-center gap-2">
              <Server className="w-5 h-5 text-indigo-600" />
              <h2 className="text-sm font-bold text-slate-900">خادم الإرسال (SMTP Outgoing Server)</h2>
            </div>

            <button
              type="button"
              onClick={handleTestSmtp}
              disabled={isTestingSmtp}
              className="inline-flex items-center gap-1.5 px-3 py-1 text-xs font-semibold text-indigo-700 bg-indigo-50 hover:bg-indigo-100 border border-indigo-200 rounded-lg transition-colors disabled:opacity-50"
            >
              {isTestingSmtp ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Play className="w-3.5 h-3.5" />}
              <span>{t.settings.testSmtp}</span>
            </button>
          </div>

          {smtpTestResult && (
            <div
              className={`p-3 rounded-lg text-xs flex items-center gap-2 ${
                smtpTestResult.success
                  ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                  : 'bg-red-50 text-red-800 border border-red-200'
              }`}
            >
              {smtpTestResult.success ? <CheckCircle2 className="w-4 h-4 text-emerald-600" /> : <AlertCircle className="w-4 h-4 text-red-600" />}
              <span>{smtpTestResult.message}</span>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Host</label>
              <input
                type="text"
                value={smtpHost}
                onChange={e => setSmtpHost(e.target.value)}
                required
                className="w-full text-xs bg-slate-50 border border-slate-200 rounded-lg p-2 font-mono"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Port</label>
              <input
                type="number"
                value={smtpPort}
                onChange={e => setSmtpPort(Number(e.target.value))}
                required
                className="w-full text-xs bg-slate-50 border border-slate-200 rounded-lg p-2 font-mono"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">User</label>
              <input
                type="text"
                value={smtpUser}
                onChange={e => setSmtpUser(e.target.value)}
                className="w-full text-xs bg-slate-50 border border-slate-200 rounded-lg p-2 font-mono"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">App Password / Password</label>
              <input
                type="password"
                value={smtpPass}
                onChange={e => setSmtpPass(e.target.value)}
                placeholder="••••••••••••••••"
                className="w-full text-xs bg-slate-50 border border-slate-200 rounded-lg p-2 font-mono"
              />
            </div>
          </div>
        </div>

        {/* IMAP Incoming Mail */}
        <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-2xs space-y-4">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <div className="flex items-center gap-2">
              <Server className="w-5 h-5 text-emerald-600" />
              <h2 className="text-sm font-bold text-slate-900">خادم الاستقبال والمزامنة (IMAP Incoming Server)</h2>
            </div>

            <button
              type="button"
              onClick={handleTestImap}
              disabled={isTestingImap}
              className="inline-flex items-center gap-1.5 px-3 py-1 text-xs font-semibold text-emerald-700 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 rounded-lg transition-colors disabled:opacity-50"
            >
              {isTestingImap ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Play className="w-3.5 h-3.5" />}
              <span>{t.settings.testImap}</span>
            </button>
          </div>

          {imapTestResult && (
            <div
              className={`p-3 rounded-lg text-xs space-y-2 ${
                imapTestResult.success
                  ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                  : 'bg-red-50 text-red-800 border border-red-200'
              }`}
            >
              <div className="flex items-center gap-2 font-bold">
                {imapTestResult.success ? <CheckCircle2 className="w-4 h-4 text-emerald-600" /> : <AlertCircle className="w-4 h-4 text-red-600" />}
                <span>{imapTestResult.message}</span>
              </div>
              {imapTestResult.logs && (
                <div className="text-[10px] font-mono text-slate-600 bg-white/80 p-2 rounded max-h-32 overflow-y-auto space-y-0.5">
                  {imapTestResult.logs.map((lg, i) => (
                    <div key={i}>{lg}</div>
                  ))}
                </div>
              )}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Host</label>
              <input
                type="text"
                value={imapHost}
                onChange={e => setImapHost(e.target.value)}
                required
                className="w-full text-xs bg-slate-50 border border-slate-200 rounded-lg p-2 font-mono"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Port</label>
              <input
                type="number"
                value={imapPort}
                onChange={e => setImapPort(Number(e.target.value))}
                required
                className="w-full text-xs bg-slate-50 border border-slate-200 rounded-lg p-2 font-mono"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">User</label>
              <input
                type="text"
                value={imapUser}
                onChange={e => setImapUser(e.target.value)}
                className="w-full text-xs bg-slate-50 border border-slate-200 rounded-lg p-2 font-mono"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">App Password / Password</label>
              <input
                type="password"
                value={imapPass}
                onChange={e => setImapPass(e.target.value)}
                placeholder="••••••••••••••••"
                className="w-full text-xs bg-slate-50 border border-slate-200 rounded-lg p-2 font-mono"
              />
            </div>
          </div>
        </div>

        {/* Operational & SLA Settings */}
        <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-2xs space-y-4">
          <div className="flex items-center gap-2 border-b border-slate-100 pb-3">
            <Clock className="w-5 h-5 text-amber-600" />
            <h2 className="text-sm font-bold text-slate-900">المعايير التشغيلية والـ SLA</h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">الحد الافتراضي لزمن الـ SLA (بالساعات)</label>
              <input
                type="number"
                value={defaultSlaHours}
                onChange={e => setDefaultSlaHours(Number(e.target.value))}
                min={1}
                className="w-full text-xs bg-slate-50 border border-slate-200 rounded-lg p-2.5 font-mono"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">فترة المزامنة الدورية للبريد (بالدقائق)</label>
              <input
                type="number"
                value={autoSyncMinutes}
                onChange={e => setAutoSyncMinutes(Number(e.target.value))}
                min={1}
                className="w-full text-xs bg-slate-50 border border-slate-200 rounded-lg p-2.5 font-mono"
              />
            </div>
          </div>
        </div>

        {/* Save Bar */}
        <div className="flex items-center justify-between pt-2">
          {saveSuccess ? (
            <span className="text-xs font-bold text-emerald-600 flex items-center gap-1.5">
              <CheckCircle2 className="w-4 h-4" />
              <span>تم حفظ الإعدادات بنجاح</span>
            </span>
          ) : <span />}

          <button
            type="submit"
            disabled={isSaving}
            className="inline-flex items-center gap-2 px-6 py-2.5 text-xs font-bold text-white bg-blue-600 hover:bg-blue-500 rounded-lg shadow-sm disabled:opacity-50"
          >
            {isSaving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
            <span>حفظ الإعدادات</span>
          </button>
        </div>
      </form>
    </div>
  );
};
