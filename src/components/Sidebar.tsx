import React from 'react';
import {
  LayoutDashboard,
  Calendar,
  PlusCircle,
  Inbox,
  Send,
  HelpCircle,
  Archive,
  Radio,
  CheckSquare,
  Users,
  UserCheck,
  Building2,
  ListTodo,
  FileText,
  BarChart3,
  FileSpreadsheet,
  History,
  Settings,
  MailQuestion,
  Shield
} from 'lucide-react';
import { useAuth } from '../context/AuthContext.js';
import { DashboardStats } from '../types.js';

export type ActiveTab =
  | 'dashboard'
  | 'today'
  | 'my_requests'
  | 'all_requests'
  | 'branch_inbox'
  | 'other_inbox'
  | 'sent_mail'
  | 'needs_review'
  | 'closed_archive'
  | 'tasks'
  | 'broadcast'
  | 'employees'
  | 'admins'
  | 'branches'
  | 'action_types'
  | 'email_templates'
  | 'analytics'
  | 'excel_center'
  | 'audit_logs'
  | 'email_settings';

interface SidebarProps {
  currentTab: ActiveTab;
  onSelectTab: (tab: ActiveTab) => void;
  stats: DashboardStats | null;
}

export const Sidebar: React.FC<SidebarProps> = ({ currentTab, onSelectTab, stats }) => {
  const { isAdmin, isSuperAdmin, isEmployee, t, language } = useAuth();

  const navItemClass = (tab: ActiveTab) => {
    const isActive = currentTab === tab;
    return `w-full flex items-center justify-between px-3 py-2 text-xs font-medium rounded-lg transition-colors text-start ${
      isActive
        ? 'bg-blue-600 text-white shadow-sm'
        : 'text-slate-700 hover:bg-slate-100 hover:text-slate-900'
    }`;
  };

  return (
    <aside className="w-64 bg-white border-e border-slate-200 flex flex-col shrink-0 overflow-y-auto">
      <div className="p-3 space-y-6">
        {/* Core Operations Section */}
        <div>
          <div className="px-3 mb-2 text-[11px] font-bold text-slate-400 uppercase tracking-wider">
            {t.nav.dashboard} & {t.common.actions}
          </div>
          <nav className="space-y-1">
            <button
              id="tab-dashboard"
              onClick={() => onSelectTab('dashboard')}
              className={navItemClass('dashboard')}
            >
              <div className="flex items-center gap-2.5">
                <LayoutDashboard className="w-4 h-4" />
                <span>{t.nav.dashboard}</span>
              </div>
            </button>

            {isAdmin && (
              <button
                id="tab-admin-center-top"
                onClick={() => onSelectTab('admins')}
                className={`w-full flex items-center justify-between px-3 py-2 text-xs font-bold rounded-lg transition-all text-start border ${
                  currentTab === 'admins'
                    ? 'bg-blue-700 text-white border-blue-800 shadow-sm'
                    : 'bg-gradient-to-r from-blue-50 to-indigo-50/60 text-blue-900 border-blue-200/80 hover:bg-blue-100/80 hover:border-blue-300'
                }`}
              >
                <div className="flex items-center gap-2.5">
                  <Shield className={`w-4 h-4 ${currentTab === 'admins' ? 'text-white' : 'text-blue-600'}`} />
                  <span className="tracking-wide">{language === 'ar' ? 'مركز التحكم الإداري (ADMIN)' : 'ADMIN CONTROL CENTER'}</span>
                </div>
                <span className={`text-[10px] font-extrabold px-1.5 py-0.5 rounded-md uppercase tracking-wider ${
                  currentTab === 'admins' ? 'bg-white/20 text-white' : 'bg-blue-600 text-white'
                }`}>
                  {isSuperAdmin ? 'SUPER' : 'ADMIN'}
                </span>
              </button>
            )}

            <button
              id="tab-today"
              onClick={() => onSelectTab('today')}
              className={navItemClass('today')}
            >
              <div className="flex items-center gap-2.5">
                <Calendar className="w-4 h-4 text-emerald-600" />
                <span>{t.nav.today}</span>
              </div>
              {stats && stats.todayReplies > 0 && (
                <span className="px-1.5 py-0.5 text-[10px] font-bold bg-emerald-100 text-emerald-800 rounded-full">
                  +{stats.todayReplies}
                </span>
              )}
            </button>

            {isEmployee && (
              <button
                id="tab-my-requests"
                onClick={() => onSelectTab('my_requests')}
                className={navItemClass('my_requests')}
              >
                <div className="flex items-center gap-2.5">
                  <Inbox className="w-4 h-4" />
                  <span>{t.nav.myRequests}</span>
                </div>
                {stats && stats.newReplies > 0 && (
                  <span className="px-1.5 py-0.5 text-[10px] font-bold bg-amber-500 text-white rounded-full">
                    {stats.newReplies}
                  </span>
                )}
              </button>
            )}

            <button
              id="tab-all-requests"
              onClick={() => onSelectTab('all_requests')}
              className={navItemClass('all_requests')}
            >
              <div className="flex items-center gap-2.5">
                <Inbox className="w-4 h-4" />
                <span>{isAdmin ? t.nav.allRequests : t.nav.myRequests}</span>
              </div>
              {stats && stats.openRequests > 0 && (
                <span className="px-1.5 py-0.5 text-[10px] font-semibold bg-slate-100 text-slate-700 rounded-full">
                  {stats.openRequests}
                </span>
              )}
            </button>
          </nav>
        </div>

        {/* Mailboxes & Follow-ups */}
        <div>
          <div className="px-3 mb-2 text-[11px] font-bold text-slate-400 uppercase tracking-wider">
            {t.centralMailbox}
          </div>
          <nav className="space-y-1">
            <button
              id="tab-branch-inbox"
              onClick={() => onSelectTab('branch_inbox')}
              className={navItemClass('branch_inbox')}
            >
              <div className="flex items-center gap-2.5">
                <Inbox className="w-4 h-4 text-blue-600" />
                <span>{t.nav.branchInbox}</span>
              </div>
              {stats && stats.newReplies > 0 && (
                <span className="px-1.5 py-0.5 text-[10px] font-bold bg-blue-100 text-blue-800 rounded-full animate-pulse">
                  {stats.newReplies}
                </span>
              )}
            </button>

            <button
              id="tab-sent-mail"
              onClick={() => onSelectTab('sent_mail')}
              className={navItemClass('sent_mail')}
            >
              <div className="flex items-center gap-2.5">
                <Send className="w-4 h-4 text-slate-500" />
                <span>{t.nav.sent}</span>
              </div>
            </button>

            <button
              id="tab-needs-review"
              onClick={() => onSelectTab('needs_review')}
              className={navItemClass('needs_review')}
            >
              <div className="flex items-center gap-2.5">
                <MailQuestion className="w-4 h-4 text-amber-600" />
                <span>{t.nav.needsReview}</span>
              </div>
            </button>

            <button
              id="tab-closed-archive"
              onClick={() => onSelectTab('closed_archive')}
              className={navItemClass('closed_archive')}
            >
              <div className="flex items-center gap-2.5">
                <Archive className="w-4 h-4 text-slate-500" />
                <span>{t.nav.closedRequests}</span>
              </div>
              {stats && stats.closed > 0 && (
                <span className="px-1.5 py-0.5 text-[10px] font-medium bg-slate-100 text-slate-600 rounded-full">
                  {stats.closed}
                </span>
              )}
            </button>

            <button
              id="tab-tasks"
              onClick={() => onSelectTab('tasks')}
              className={navItemClass('tasks')}
            >
              <div className="flex items-center gap-2.5">
                <CheckSquare className="w-4 h-4 text-indigo-600" />
                <span>{t.nav.tasks}</span>
              </div>
            </button>
          </nav>
        </div>

        {/* Administration & Master Data (Admin / Super Admin Only) */}
        {isAdmin && (
          <div>
            <div className="px-3 mb-2 text-[11px] font-bold text-slate-400 uppercase tracking-wider">
              {t.roles.admin} & Master Data
            </div>
            <nav className="space-y-1">
              <button
                id="tab-broadcast"
                onClick={() => onSelectTab('broadcast')}
                className={navItemClass('broadcast')}
              >
                <div className="flex items-center gap-2.5">
                  <Radio className="w-4 h-4 text-purple-600" />
                  <span>{t.nav.broadcast}</span>
                </div>
              </button>

              <button
                id="tab-branches"
                onClick={() => onSelectTab('branches')}
                className={navItemClass('branches')}
              >
                <div className="flex items-center gap-2.5">
                  <Building2 className="w-4 h-4 text-sky-600" />
                  <span>{t.nav.branches} (21)</span>
                </div>
              </button>

              <button
                id="tab-action-types"
                onClick={() => onSelectTab('action_types')}
                className={navItemClass('action_types')}
              >
                <div className="flex items-center gap-2.5">
                  <ListTodo className="w-4 h-4 text-teal-600" />
                  <span>{t.nav.actionTypes}</span>
                </div>
              </button>

              <button
                id="tab-employees"
                onClick={() => onSelectTab('employees')}
                className={navItemClass('employees')}
              >
                <div className="flex items-center gap-2.5">
                  <Users className="w-4 h-4 text-slate-600" />
                  <span>{t.nav.employees}</span>
                </div>
              </button>

              <button
                id="tab-admins"
                onClick={() => onSelectTab('admins')}
                className={navItemClass('admins')}
              >
                <div className="flex items-center gap-2.5">
                  <UserCheck className="w-4 h-4 text-amber-600" />
                  <span>{t.nav.admins}</span>
                </div>
              </button>

              <button
                id="tab-email-templates"
                onClick={() => onSelectTab('email_templates')}
                className={navItemClass('email_templates')}
              >
                <div className="flex items-center gap-2.5">
                  <FileText className="w-4 h-4 text-slate-600" />
                  <span>{t.nav.emailTemplates}</span>
                </div>
              </button>

              <button
                id="tab-analytics"
                onClick={() => onSelectTab('analytics')}
                className={navItemClass('analytics')}
              >
                <div className="flex items-center gap-2.5">
                  <BarChart3 className="w-4 h-4 text-blue-600" />
                  <span>{t.nav.analytics}</span>
                </div>
              </button>

              <button
                id="tab-excel-center"
                onClick={() => onSelectTab('excel_center')}
                className={navItemClass('excel_center')}
              >
                <div className="flex items-center gap-2.5">
                  <FileSpreadsheet className="w-4 h-4 text-emerald-600" />
                  <span>{t.nav.excelCenter}</span>
                </div>
              </button>

              <button
                id="tab-audit-logs"
                onClick={() => onSelectTab('audit_logs')}
                className={navItemClass('audit_logs')}
              >
                <div className="flex items-center gap-2.5">
                  <History className="w-4 h-4 text-slate-500" />
                  <span>{t.nav.auditLogs}</span>
                </div>
              </button>

              <button
                id="tab-email-settings"
                onClick={() => onSelectTab('email_settings')}
                className={navItemClass('email_settings')}
              >
                <div className="flex items-center gap-2.5">
                  <Settings className="w-4 h-4 text-slate-600" />
                  <span>{t.nav.emailSettings}</span>
                </div>
              </button>
            </nav>
          </div>
        )}
      </div>
    </aside>
  );
};
