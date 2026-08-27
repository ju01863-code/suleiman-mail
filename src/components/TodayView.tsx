import React from 'react';
import {
  Calendar,
  ArrowDownLeft,
  ArrowUpRight,
  CheckCircle2,
  Clock,
  AlertTriangle,
  Inbox,
  UserCheck,
  ChevronLeft,
  ChevronRight
} from 'lucide-react';
import { IPTRequest, DashboardStats } from '../types.js';
import { useAuth } from '../context/AuthContext.js';

interface TodayViewProps {
  todayStats: any;
  todayRequests: IPTRequest[];
  onOpenRequest: (requestId: string) => void;
  onCompose: () => void;
}

export const TodayView: React.FC<TodayViewProps> = ({
  todayStats,
  todayRequests,
  onOpenRequest,
  onCompose
}) => {
  const { t, language } = useAuth();
  const isRtl = language === 'ar';

  const todayDateFormatted = new Intl.DateTimeFormat(language === 'ar' ? 'ar-SA' : 'en-US', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric'
  }).format(new Date());

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-6">
      {/* Header */}
      <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-700 flex items-center justify-center">
              <Calendar className="w-6 h-6" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-lg font-bold text-slate-900">{t.nav.today}</h1>
                <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800">
                  {todayDateFormatted}
                </span>
              </div>
              <p className="text-xs text-slate-500 mt-0.5">
                متابعة حركة البريد والطلبات المنشأة والمستلمة اليوم
              </p>
            </div>
          </div>

          <button
            id="btn-today-compose"
            onClick={onCompose}
            className="px-4 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-500 rounded-lg shadow-sm"
          >
            {t.compose.title}
          </button>
        </div>

        {/* 6 Key Operational Today Metrics */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 mt-5">
          <div className="bg-slate-50 border border-slate-200 rounded-lg p-3">
            <div className="flex items-center gap-1.5 text-xs text-emerald-600 font-medium">
              <ArrowDownLeft className="w-4 h-4" />
              <span>{t.dashboard.todayIncoming}</span>
            </div>
            <div className="text-2xl font-bold mt-1 text-slate-900">{todayStats?.todayIncoming ?? 0}</div>
          </div>

          <div className="bg-slate-50 border border-slate-200 rounded-lg p-3">
            <div className="flex items-center gap-1.5 text-xs text-blue-600 font-medium">
              <ArrowUpRight className="w-4 h-4" />
              <span>{t.dashboard.todayOutgoing}</span>
            </div>
            <div className="text-2xl font-bold mt-1 text-slate-900">{todayStats?.todayOutgoing ?? 0}</div>
          </div>

          <div className="bg-slate-50 border border-slate-200 rounded-lg p-3">
            <div className="flex items-center gap-1.5 text-xs text-indigo-600 font-medium">
              <Inbox className="w-4 h-4" />
              <span>{t.dashboard.todayRequests}</span>
            </div>
            <div className="text-2xl font-bold mt-1 text-slate-900">{todayStats?.todayRequests ?? 0}</div>
          </div>

          <div className="bg-slate-50 border border-slate-200 rounded-lg p-3">
            <div className="flex items-center gap-1.5 text-xs text-amber-600 font-medium">
              <Clock className="w-4 h-4" />
              <span>{t.dashboard.todayReplies}</span>
            </div>
            <div className="text-2xl font-bold mt-1 text-slate-900">{todayStats?.todayReplies ?? 0}</div>
          </div>

          <div className="bg-slate-50 border border-slate-200 rounded-lg p-3">
            <div className="flex items-center gap-1.5 text-xs text-emerald-600 font-medium">
              <CheckCircle2 className="w-4 h-4" />
              <span>{t.dashboard.completedToday}</span>
            </div>
            <div className="text-2xl font-bold mt-1 text-slate-900">{todayStats?.todayCompleted ?? 0}</div>
          </div>

          <div className="bg-slate-50 border border-slate-200 rounded-lg p-3">
            <div className="flex items-center gap-1.5 text-xs text-red-600 font-medium">
              <AlertTriangle className="w-4 h-4" />
              <span>{t.common.overdue}</span>
            </div>
            <div className="text-2xl font-bold mt-1 text-slate-900">{todayStats?.todayOverdue ?? 0}</div>
          </div>
        </div>
      </div>

      {/* Today's Requests & Activity Timeline */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="p-4 border-b border-slate-100">
          <h2 className="text-sm font-bold text-slate-900">سجل طلبات ومراسلات اليوم</h2>
        </div>

        {todayRequests.length === 0 ? (
          <div className="p-12 text-center text-slate-400 text-xs">
            <Calendar className="w-8 h-8 mx-auto text-slate-300 mb-2" />
            <p>لا توجد طلبات تم إنشاؤها اليوم حتى الآن</p>
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {todayRequests.map((req) => (
              <div
                key={req.requestId}
                onClick={() => onOpenRequest(req.requestId)}
                className="p-4 hover:bg-slate-50 cursor-pointer flex items-center justify-between transition-colors"
              >
                <div className="flex items-center gap-3">
                  <span className="font-mono font-bold text-xs text-blue-600 bg-blue-50 px-2.5 py-1 rounded-lg">
                    {req.reference}
                  </span>
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-bold text-slate-800">{req.branchNameAr}</span>
                      <span className="text-[11px] text-slate-500">• {req.actionNameAr}</span>
                    </div>
                    <p className="text-xs text-slate-600 mt-0.5">{req.subject}</p>
                  </div>
                </div>

                <div className="flex items-center gap-3">
                  <span className="text-[11px] text-slate-400">
                    {new Date(req.createdAt).toLocaleTimeString(language === 'ar' ? 'ar-SA' : 'en-US', { hour: '2-digit', minute: '2-digit' })}
                  </span>
                  <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-slate-100 text-slate-700">
                    {t.statuses[req.status] || req.status}
                  </span>
                  {isRtl ? <ChevronLeft className="w-4 h-4 text-slate-400" /> : <ChevronRight className="w-4 h-4 text-slate-400" />}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
