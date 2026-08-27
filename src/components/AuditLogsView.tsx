import React, { useState, useEffect } from 'react';
import { History, Search, Shield, Filter, Download, Loader2 } from 'lucide-react';
import { AuditLog } from '../types.js';
import { api } from '../api.js';
import { useAuth } from '../context/AuthContext.js';

export const AuditLogsView: React.FC = () => {
  const { t, language } = useAuth();
  const [logs, setLogs] = useState<AuditLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');

  const fetchLogs = async () => {
    setLoading(true);
    try {
      const data = await api.getAuditLogs(500);
      setLogs(data);
    } catch (err: any) {
      console.error('Failed fetching audit logs:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchLogs();
  }, []);

  const filteredLogs = logs.filter(l => {
    if (!searchTerm.trim()) return true;
    const s = searchTerm.toLowerCase();
    return (
      l.action.toLowerCase().includes(s) ||
      l.details.toLowerCase().includes(s) ||
      l.performedByName.toLowerCase().includes(s) ||
      (l.targetId && l.targetId.toLowerCase().includes(s))
    );
  });

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-lg font-bold text-slate-900">{t.nav.auditLogs}</h1>
          <p className="text-xs text-slate-500 mt-0.5">
            سجل العمليات والرقابة التلقائي لجميع إجراءات المستخدمين وتغييرات الحالة
          </p>
        </div>

        <div className="flex items-center gap-2">
          <a
            href={api.getExportUrl('audit')}
            download
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-700 bg-white hover:bg-slate-50 border border-slate-200 rounded-lg shadow-2xs"
          >
            <Download className="w-3.5 h-3.5" />
            <span>تصدير السجل إلى Excel</span>
          </a>
        </div>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 p-3 shadow-2xs">
        <div className="relative">
          <Search className="w-4 h-4 text-slate-400 absolute top-1/2 -translate-y-1/2 start-3" />
          <input
            type="text"
            value={searchTerm}
            onChange={e => setSearchTerm(e.target.value)}
            placeholder="ابحث في سجل العمليات باسم المستخدم أو الإجراء أو المرجع..."
            className="w-full text-xs bg-slate-50 border border-slate-200 rounded-lg py-2 ps-9 pe-3"
          />
        </div>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 shadow-2xs overflow-hidden">
        {loading ? (
          <div className="p-12 text-center text-xs text-slate-400">
            <Loader2 className="w-6 h-6 animate-spin mx-auto text-blue-600 mb-2" />
            <p>{t.common.loading}</p>
          </div>
        ) : filteredLogs.length === 0 ? (
          <div className="p-12 text-center text-slate-400 text-xs">
            <History className="w-8 h-8 mx-auto text-slate-300 mb-2" />
            <p>لا توجد سجلات رقابة مطابقة</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-start">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-slate-600 font-semibold">
                  <th className="py-3 px-4 text-start">التاريخ والوقت</th>
                  <th className="py-3 px-4 text-start">المستخدم</th>
                  <th className="py-3 px-4 text-start">الإجراء</th>
                  <th className="py-3 px-4 text-start">التفاصيل</th>
                  <th className="py-3 px-4 text-start font-mono">القيم السابقة والجديدة</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredLogs.map(l => (
                  <tr key={l.auditId} className="hover:bg-slate-50">
                    <td className="py-3 px-4 text-slate-500 whitespace-nowrap font-mono text-[11px]">
                      {new Date(l.timestamp).toLocaleString(language === 'ar' ? 'ar-SA' : 'en-US')}
                    </td>
                    <td className="py-3 px-4 font-bold text-slate-800 whitespace-nowrap">
                      {l.performedByName}
                    </td>
                    <td className="py-3 px-4 font-semibold text-blue-700 whitespace-nowrap">
                      {l.action}
                    </td>
                    <td className="py-3 px-4 text-slate-700 max-w-md truncate">
                      {l.details}
                    </td>
                    <td className="py-3 px-4 font-mono text-[10px] text-slate-400">
                      {l.oldValue && l.newValue ? `${l.oldValue} → ${l.newValue}` : '-'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};
