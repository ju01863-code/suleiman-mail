import React from 'react';
import {
  Inbox,
  Clock,
  MessageSquare,
  AlertTriangle,
  CheckCircle,
  Archive,
  ArrowDownLeft,
  ArrowUpRight,
  TrendingUp,
  ChevronRight,
  ChevronLeft,
  Sparkles,
  Shield,
  Sliders,
  Users,
  Building2,
  Lock
} from 'lucide-react';
import { DashboardStats, IPTRequest } from '../types.js';
import { useAuth } from '../context/AuthContext.js';

interface DashboardViewProps {
  stats: DashboardStats | null;
  recentRequests: IPTRequest[];
  onOpenRequest: (requestId: string) => void;
  onCompose: () => void;
  onOpenAdminCenter?: () => void;
}

export const DashboardView: React.FC<DashboardViewProps> = ({
  stats,
  recentRequests,
  onOpenRequest,
  onCompose,
  onOpenAdminCenter
}) => {
  const { t, language, isEmployee, isAdmin, isSuperAdmin } = useAuth();
  const isRtl = language === 'ar';

  const statCards = [
    {
      id: 'stat-new-replies',
      label: t.dashboard.newReplies,
      value: stats?.newReplies ?? 0,
      icon: MessageSquare,
      bg: 'bg-amber-50 border-amber-200 text-amber-900',
      iconColor: 'text-amber-600',
      badge: stats?.newReplies && stats.newReplies > 0 ? 'bg-amber-500 text-white' : undefined,
    },
    {
      id: 'stat-waiting-branch',
      label: t.dashboard.waitingBranch,
      value: stats?.waitingBranch ?? 0,
      icon: Clock,
      bg: 'bg-blue-50 border-blue-200 text-blue-900',
      iconColor: 'text-blue-600',
    },
    {
      id: 'stat-under-processing',
      label: t.dashboard.underProcessing,
      value: stats?.underProcessing ?? 0,
      icon: TrendingUp,
      bg: 'bg-indigo-50 border-indigo-200 text-indigo-900',
      iconColor: 'text-indigo-600',
    },
    {
      id: 'stat-overdue',
      label: t.dashboard.overdue,
      value: stats?.overdue ?? 0,
      icon: AlertTriangle,
      bg: 'bg-red-50 border-red-200 text-red-900',
      iconColor: 'text-red-600',
      badge: stats?.overdue && stats.overdue > 0 ? 'bg-red-600 text-white' : undefined,
    },
    {
      id: 'stat-completed-today',
      label: t.dashboard.completedToday,
      value: stats?.todayCompleted ?? 0,
      icon: CheckCircle,
      bg: 'bg-emerald-50 border-emerald-200 text-emerald-900',
      iconColor: 'text-emerald-600',
    },
    {
      id: 'stat-open-requests',
      label: t.dashboard.openRequests,
      value: stats?.openRequests ?? 0,
      icon: Inbox,
      bg: 'bg-slate-50 border-slate-200 text-slate-900',
      iconColor: 'text-slate-600',
    },
    {
      id: 'stat-closed-requests',
      label: t.dashboard.closedRequests,
      value: stats?.closed ?? 0,
      icon: Archive,
      bg: 'bg-slate-50 border-slate-200 text-slate-700',
      iconColor: 'text-slate-500',
    },
    {
      id: 'stat-total-requests',
      label: t.dashboard.totalRequests,
      value: stats?.totalRequests ?? 0,
      icon: Inbox,
      bg: 'bg-slate-900 border-slate-800 text-white',
      iconColor: 'text-blue-400',
    },
  ];

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-slate-900 tracking-tight">
            {t.dashboard.title}
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            {t.dashboard.subtitle}
          </p>
        </div>
        <div className="flex items-center gap-2.5">
          {isAdmin && onOpenAdminCenter && (
            <button
              id="btn-dash-admin-center"
              onClick={onOpenAdminCenter}
              className="inline-flex items-center justify-center gap-2 px-4 py-2 text-xs font-bold text-blue-700 bg-blue-50 hover:bg-blue-100 border border-blue-200 rounded-lg shadow-2xs transition-all"
            >
              <Shield className="w-4 h-4 text-blue-600" />
              <span>{isRtl ? 'مركز التحكم الإداري (ADMIN)' : 'ADMIN CONTROL CENTER'}</span>
              <span className="text-[10px] bg-blue-600 text-white px-1.5 py-0.5 rounded font-extrabold uppercase">
                {isSuperAdmin ? 'SUPER' : 'ADMIN'}
              </span>
            </button>
          )}
          <button
            id="btn-dash-new-request"
            onClick={onCompose}
            className="inline-flex items-center justify-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-500 rounded-lg shadow-sm transition-all"
          >
            <Sparkles className="w-4 h-4" />
            <span>{t.compose.title}</span>
          </button>
        </div>
      </div>

      {/* Prominent Admin Bar (Only for Super Admin and Admin) */}
      {isAdmin && onOpenAdminCenter && (
        <div
          id="banner-admin-control-center"
          className="p-4 rounded-xl bg-gradient-to-r from-slate-900 via-blue-950 to-slate-900 text-white border border-blue-900/50 shadow-md flex flex-col sm:flex-row sm:items-center justify-between gap-4"
        >
          <div className="flex items-center gap-3.5">
            <div className="w-10 h-10 rounded-xl bg-blue-600/30 border border-blue-500/40 text-blue-400 flex items-center justify-center shrink-0">
              <Shield className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-xs font-bold text-blue-400 uppercase tracking-wider">
                  {isRtl ? 'لوحة القيادة الإدارية المركزية' : 'CENTRAL MANAGEMENT'}
                </span>
                <span className="text-[10px] font-extrabold bg-blue-500 text-slate-950 px-2 py-0.5 rounded-full uppercase">
                  {isSuperAdmin ? 'SUPER ADMIN ACCESS' : 'ADMIN ACCESS'}
                </span>
              </div>
              <h3 className="text-sm font-bold text-white mt-0.5">
                {isRtl ? 'مركز التحكم الإداري (ADMIN CONTROL CENTER)' : 'ADMIN CONTROL CENTER'}
              </h3>
              <p className="text-xs text-slate-300">
                {isRtl
                  ? 'إدارة المستخدمين، المسؤولين، الفروع، قوالب البريد، ضوابط النظام الـ 21، وسياسات الحماية.'
                  : 'Manage users, admins, branches, email templates, 21 live system controls, and security.'}
              </p>
            </div>
          </div>
          <button
            id="btn-banner-open-admin-center"
            onClick={onOpenAdminCenter}
            className="inline-flex items-center justify-center gap-2 px-5 py-2.5 text-xs font-bold text-slate-950 bg-white hover:bg-blue-50 rounded-xl shadow-md transition-all shrink-0 hover:scale-[1.02] active:scale-[0.98]"
          >
            <Sliders className="w-4 h-4 text-blue-600" />
            <span>{isRtl ? 'فتح مركز التحكم الإداري' : 'Open Admin Control Center'}</span>
            {isRtl ? <ChevronLeft className="w-4 h-4" /> : <ChevronRight className="w-4 h-4" />}
          </button>
        </div>
      )}

      {/* Metrics Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4">
        {statCards.map((card) => {
          const Icon = card.icon;
          return (
            <div
              key={card.id}
              id={card.id}
              className={`p-4 rounded-xl border ${card.bg} flex flex-col justify-between transition-all hover:shadow-sm`}
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium opacity-80">{card.label}</span>
                <Icon className={`w-4 h-4 ${card.iconColor}`} />
              </div>
              <div className="mt-3 flex items-baseline justify-between">
                <span className="text-2xl sm:text-3xl font-extrabold tracking-tight">
                  {card.value}
                </span>
                {card.badge && (
                  <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${card.badge}`}>
                    {card.value}
                  </span>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Today's Operational Cockpit Banner */}
      <div className="bg-gradient-to-r from-slate-900 to-slate-800 text-white rounded-xl p-5 border border-slate-800 shadow-sm">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="text-xs font-semibold text-blue-400 uppercase tracking-wider">
              {t.dashboard.todayActivity}
            </div>
            <div className="text-sm text-slate-300 mt-0.5">
              متابعة حركة البريد الصادر والوارد للـ IPT خلال اليوم
            </div>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-center">
            <div className="bg-slate-800/80 border border-slate-700/60 rounded-lg p-2.5">
              <div className="flex items-center justify-center gap-1 text-emerald-400 text-xs font-medium">
                <ArrowDownLeft className="w-3.5 h-3.5" />
                <span>{t.dashboard.todayIncoming}</span>
              </div>
              <div className="text-xl font-bold mt-1 text-white">{stats?.todayIncoming ?? 0}</div>
            </div>
            <div className="bg-slate-800/80 border border-slate-700/60 rounded-lg p-2.5">
              <div className="flex items-center justify-center gap-1 text-blue-400 text-xs font-medium">
                <ArrowUpRight className="w-3.5 h-3.5" />
                <span>{t.dashboard.todayOutgoing}</span>
              </div>
              <div className="text-xl font-bold mt-1 text-white">{stats?.todayOutgoing ?? 0}</div>
            </div>
            <div className="bg-slate-800/80 border border-slate-700/60 rounded-lg p-2.5">
              <div className="text-xs font-medium text-slate-400">{t.dashboard.todayRequests}</div>
              <div className="text-xl font-bold mt-1 text-white">{stats?.todayRequests ?? 0}</div>
            </div>
            <div className="bg-slate-800/80 border border-slate-700/60 rounded-lg p-2.5">
              <div className="text-xs font-medium text-amber-400">{t.dashboard.todayReplies}</div>
              <div className="text-xl font-bold mt-1 text-amber-300">{stats?.todayReplies ?? 0}</div>
            </div>
          </div>
        </div>
      </div>

      {/* Active Conversations Section */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="p-4 border-b border-slate-100 flex items-center justify-between">
          <div>
            <h2 className="text-sm font-bold text-slate-900">
              {isEmployee ? t.dashboard.myActiveConversations : t.dashboard.recentConversations}
            </h2>
            <p className="text-xs text-slate-500">
              {recentRequests.length} طلب ومحادثة مسجلة
            </p>
          </div>
        </div>

        {recentRequests.length === 0 ? (
          <div className="p-12 text-center text-slate-400 text-xs">
            <Inbox className="w-8 h-8 mx-auto text-slate-300 mb-2" />
            <p>{t.common.noData}</p>
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {recentRequests.slice(0, 10).map((req) => {
              const statusInfo = t.statuses[req.status] || req.status;
              const isNewReply = req.status === 'new_reply';
              const isWaiting = req.status === 'waiting_branch_reply' || req.status === 'waiting_branch_again';

              return (
                <div
                  key={req.requestId}
                  id={`req-row-${req.reference}`}
                  onClick={() => onOpenRequest(req.requestId)}
                  className={`p-4 hover:bg-slate-50 cursor-pointer flex items-center justify-between transition-colors ${
                    isNewReply ? 'bg-amber-50/40' : ''
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div
                      className={`w-9 h-9 rounded-lg flex items-center justify-center font-mono font-bold text-xs shrink-0 ${
                        isNewReply
                          ? 'bg-amber-500 text-white'
                          : isWaiting
                          ? 'bg-blue-100 text-blue-800'
                          : 'bg-slate-100 text-slate-700'
                      }`}
                    >
                      {req.reference.slice(-4)}
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-mono font-bold text-xs text-blue-600">
                          {req.reference}
                        </span>
                        <span className="text-xs font-semibold text-slate-800">
                          {req.branchNameAr}
                        </span>
                        <span className="text-[11px] text-slate-500 hidden sm:inline">
                          • {req.actionNameAr}
                        </span>
                      </div>
                      <p className="text-xs text-slate-600 truncate mt-0.5 max-w-md">
                        {req.subject}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-3 shrink-0 ms-2">
                    <span
                      className={`text-[11px] font-semibold px-2.5 py-1 rounded-full ${
                        isNewReply
                          ? 'bg-amber-100 text-amber-800 border border-amber-300'
                          : req.status === 'completed'
                          ? 'bg-emerald-100 text-emerald-800'
                          : req.status === 'closed'
                          ? 'bg-slate-100 text-slate-600'
                          : 'bg-blue-50 text-blue-700'
                      }`}
                    >
                      {statusInfo}
                    </span>
                    {isRtl ? (
                      <ChevronLeft className="w-4 h-4 text-slate-400" />
                    ) : (
                      <ChevronRight className="w-4 h-4 text-slate-400" />
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
