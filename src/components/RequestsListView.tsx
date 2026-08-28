import React, { useState } from 'react';
import {
  Search,
  Filter,
  Download,
  PlusCircle,
  RefreshCw,
  Inbox,
  AlertTriangle,
  Clock,
  Paperclip,
  CheckCircle2,
  ChevronRight,
  ChevronLeft,
  X
} from 'lucide-react';
import { IPTRequest, Branch, ActionType, RequestStatus, PriorityLevel } from '../types.js';
import { useAuth } from '../context/AuthContext.js';
import { api } from '../api.js';

interface RequestsListViewProps {
  requests: IPTRequest[];
  branches: Branch[];
  actionTypes: ActionType[];
  title: string;
  subtitle?: string;
  onOpenRequest: (requestId: string) => void;
  onCompose: () => void;
  onRefresh: () => void;
}

export const RequestsListView: React.FC<RequestsListViewProps> = ({
  requests,
  branches,
  actionTypes,
  title,
  subtitle,
  onOpenRequest,
  onCompose,
  onRefresh
}) => {
  const { t, language } = useAuth();
  const isRtl = language === 'ar';

  const [searchTerm, setSearchTerm] = useState('');
  const [filterStatus, setFilterStatus] = useState<string>('all');
  const [filterBranch, setFilterBranch] = useState<string>('all');
  const [filterAction, setFilterAction] = useState<string>('all');
  const [filterPriority, setFilterPriority] = useState<string>('all');
  const [filterOverdueOnly, setFilterOverdueOnly] = useState<boolean>(false);
  const [showFilters, setShowFilters] = useState(false);

  const filteredRequests = requests.filter(r => {
    // Search
    if (searchTerm.trim()) {
      const s = searchTerm.toLowerCase();
      const match =
        r.reference.toLowerCase().includes(s) ||
        r.subject.toLowerCase().includes(s) ||
        r.branchNameAr.toLowerCase().includes(s) ||
        r.branchNameEn.toLowerCase().includes(s) ||
        r.ownerName.toLowerCase().includes(s) ||
        r.actionNameAr.toLowerCase().includes(s);
      if (!match) return false;
    }

    // Status
    if (filterStatus !== 'all' && r.status !== filterStatus) {
      return false;
    }

    // Branch
    if (filterBranch !== 'all' && r.branchId !== filterBranch) {
      return false;
    }

    // Action
    if (filterAction !== 'all' && r.actionId !== filterAction) {
      return false;
    }

    // Priority
    if (filterPriority !== 'all' && r.priority !== filterPriority) {
      return false;
    }

    // Overdue
    if (filterOverdueOnly) {
      const slaMs = 10 * 3600 * 1000;
      const sentTime = r.sentAt ? new Date(r.sentAt).getTime() : new Date(r.createdAt).getTime();
      const isOverdue = r.status !== 'closed' && (Date.now() - sentTime) > slaMs;
      if (!isOverdue) return false;
    }

    return true;
  });

  const getStatusBadge = (status: RequestStatus) => {
    switch (status) {
      case 'new_reply':
        return 'bg-amber-100 text-amber-900 border border-amber-300 font-bold';
      case 'waiting_branch_reply':
      case 'waiting_branch_again':
        return 'bg-blue-100 text-blue-800 border border-blue-200 font-medium';
      case 'under_processing':
        return 'bg-indigo-100 text-indigo-800 border border-indigo-200 font-medium';
      case 'completed':
        return 'bg-emerald-100 text-emerald-800 border border-emerald-200 font-semibold';
      case 'closed':
        return 'bg-slate-100 text-slate-600 border border-slate-200';
      case 'reopened':
        return 'bg-purple-100 text-purple-800 border border-purple-200';
      default:
        return 'bg-slate-100 text-slate-700';
    }
  };

  const getPriorityBadge = (priority: PriorityLevel) => {
    switch (priority) {
      case 'urgent':
        return 'bg-red-100 text-red-700 font-bold';
      case 'important':
        return 'bg-amber-100 text-amber-800 font-medium';
      default:
        return 'text-slate-500';
    }
  };

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-4">
      {/* Header Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-lg font-bold text-slate-900">{title}</h1>
          {subtitle && <p className="text-xs text-slate-500 mt-0.5">{subtitle}</p>}
        </div>

        <div className="flex items-center gap-2">
          <button
            id="btn-list-refresh"
            type="button"
            onClick={onRefresh}
            title={isRtl ? 'تحديث القائمة' : 'Refresh list'}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-700 bg-white hover:bg-slate-50 border border-slate-200 rounded-lg shadow-2xs transition-colors"
          >
            <RefreshCw className="w-3.5 h-3.5 text-slate-500" />
            <span className="hidden sm:inline">{isRtl ? 'تحديث' : 'Refresh'}</span>
          </button>

          <a
            href={api.getExportUrl('requests')}
            download
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-700 bg-white hover:bg-slate-50 border border-slate-200 rounded-lg shadow-2xs transition-colors"
          >
            <Download className="w-3.5 h-3.5" />
            <span>{t.common.export}</span>
          </a>

          <button
            id="btn-list-compose"
            onClick={onCompose}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-500 rounded-lg shadow-sm transition-colors"
          >
            <PlusCircle className="w-3.5 h-3.5" />
            <span>{t.compose.title}</span>
          </button>
        </div>
      </div>

      {/* Search & Filter Trigger Bar */}
      <div className="bg-white p-3 rounded-xl border border-slate-200 shadow-2xs space-y-3">
        <div className="flex items-center gap-3">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute top-1/2 -translate-y-1/2 start-3" />
            <input
              id="input-search-requests"
              type="text"
              value={searchTerm}
              onChange={e => setSearchTerm(e.target.value)}
              placeholder={t.common.search}
              className="w-full text-xs bg-slate-50 border border-slate-200 rounded-lg py-2 ps-9 pe-4 text-slate-900 focus:bg-white focus:border-blue-600 focus:ring-1 focus:ring-blue-600"
            />
          </div>

          <button
            onClick={() => setShowFilters(!showFilters)}
            className={`inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg border transition-colors ${
              showFilters || filterStatus !== 'all' || filterBranch !== 'all'
                ? 'bg-blue-50 border-blue-300 text-blue-700'
                : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
            }`}
          >
            <Filter className="w-3.5 h-3.5" />
            <span>{t.common.filter}</span>
          </button>
        </div>

        {/* Filter Drawer / Panel */}
        {showFilters && (
          <div className="pt-3 border-t border-slate-100 grid grid-cols-2 sm:grid-cols-4 gap-3 animate-in fade-in duration-100">
            <div>
              <label className="block text-[11px] font-semibold text-slate-500 mb-1">{t.common.status}</label>
              <select
                value={filterStatus}
                onChange={e => setFilterStatus(e.target.value)}
                className="w-full text-xs bg-slate-50 border border-slate-200 rounded-lg p-2 text-slate-800"
              >
                <option value="all">{t.common.all}</option>
                {Object.entries(t.statuses).map(([stKey, stLabel]) => (
                  <option key={stKey} value={stKey}>{stLabel}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-slate-500 mb-1">{t.common.branch}</label>
              <select
                value={filterBranch}
                onChange={e => setFilterBranch(e.target.value)}
                className="w-full text-xs bg-slate-50 border border-slate-200 rounded-lg p-2 text-slate-800"
              >
                <option value="all">{t.common.all}</option>
                {branches.map(b => (
                  <option key={b.branchId} value={b.branchId}>
                    {language === 'ar' ? b.branchNameAr : b.branchNameEn}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-slate-500 mb-1">{t.common.actionType}</label>
              <select
                value={filterAction}
                onChange={e => setFilterAction(e.target.value)}
                className="w-full text-xs bg-slate-50 border border-slate-200 rounded-lg p-2 text-slate-800"
              >
                <option value="all">{t.common.all}</option>
                {actionTypes.map(a => (
                  <option key={a.actionId} value={a.actionId}>
                    {language === 'ar' ? a.nameAr : a.nameEn}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-slate-500 mb-1">{t.common.priority}</label>
              <select
                value={filterPriority}
                onChange={e => setFilterPriority(e.target.value)}
                className="w-full text-xs bg-slate-50 border border-slate-200 rounded-lg p-2 text-slate-800"
              >
                <option value="all">{t.common.all}</option>
                <option value="normal">{t.priorities.normal}</option>
                <option value="important">{t.priorities.important}</option>
                <option value="urgent">{t.priorities.urgent}</option>
              </select>
            </div>

            <div className="col-span-2 sm:col-span-4 flex items-center justify-between pt-2">
              <label className="flex items-center gap-2 text-xs font-medium text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={filterOverdueOnly}
                  onChange={e => setFilterOverdueOnly(e.target.checked)}
                  className="rounded text-red-600 focus:ring-red-500"
                />
                <span className="text-red-700 font-semibold">{t.common.overdue} فقط</span>
              </label>

              {(filterStatus !== 'all' || filterBranch !== 'all' || filterAction !== 'all' || filterPriority !== 'all' || filterOverdueOnly) && (
                <button
                  onClick={() => {
                    setFilterStatus('all');
                    setFilterBranch('all');
                    setFilterAction('all');
                    setFilterPriority('all');
                    setFilterOverdueOnly(false);
                  }}
                  className="text-xs text-blue-600 hover:text-blue-800 font-medium"
                >
                  إعادة ضبط التصفية
                </button>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Requests Table */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-2xs overflow-hidden">
        {filteredRequests.length === 0 ? (
          <div className="p-12 text-center text-slate-400 text-xs">
            <Inbox className="w-8 h-8 mx-auto text-slate-300 mb-2" />
            <p>{t.common.noData}</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-start border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-slate-600 font-semibold">
                  <th className="py-3 px-4 text-start">{t.common.reference}</th>
                  <th className="py-3 px-4 text-start">{t.common.branch}</th>
                  <th className="py-3 px-4 text-start">{t.common.actionType}</th>
                  <th className="py-3 px-4 text-start">{t.common.subject}</th>
                  <th className="py-3 px-4 text-start">{t.common.owner}</th>
                  <th className="py-3 px-4 text-start">{t.common.status}</th>
                  <th className="py-3 px-4 text-start">{t.common.lastActivity}</th>
                  <th className="py-3 px-4 text-center">{t.common.attachments}</th>
                  <th className="py-3 px-4 text-center">{t.common.actions}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredRequests.map(req => {
                  const isNewReply = req.status === 'new_reply';
                  return (
                    <tr
                      key={req.requestId}
                      id={`req-item-${req.reference}`}
                      onClick={() => onOpenRequest(req.requestId)}
                      className={`hover:bg-blue-50/50 cursor-pointer transition-colors ${
                        isNewReply ? 'bg-amber-50/40' : ''
                      }`}
                    >
                      <td className="py-3 px-4 font-mono font-bold text-blue-600 whitespace-nowrap">
                        {req.reference}
                      </td>
                      <td className="py-3 px-4 font-semibold text-slate-800 whitespace-nowrap">
                        {language === 'ar' ? req.branchNameAr : req.branchNameEn}
                      </td>
                      <td className="py-3 px-4 text-slate-600 whitespace-nowrap">
                        {language === 'ar' ? req.actionNameAr : req.actionNameEn}
                      </td>
                      <td className="py-3 px-4 text-slate-700 max-w-xs truncate font-medium">
                        {req.subject}
                      </td>
                      <td className="py-3 px-4 text-slate-600 whitespace-nowrap">
                        {req.ownerName}
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap">
                        <span className={`px-2.5 py-1 text-[11px] rounded-full ${getStatusBadge(req.status)}`}>
                          {t.statuses[req.status] || req.status}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-slate-400 whitespace-nowrap text-[11px]">
                        {new Date(req.lastMessageAt || req.createdAt).toLocaleDateString(language === 'ar' ? 'ar-SA' : 'en-US', {
                          month: 'short',
                          day: 'numeric',
                          hour: '2-digit',
                          minute: '2-digit'
                        })}
                      </td>
                      <td className="py-3 px-4 text-center text-slate-500 whitespace-nowrap">
                        {req.attachmentCount > 0 ? (
                          <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-700 bg-slate-100 px-2 py-0.5 rounded-full">
                            <Paperclip className="w-3 h-3" />
                            <span>{req.attachmentCount}</span>
                          </span>
                        ) : (
                          '-'
                        )}
                      </td>
                      <td className="py-3 px-4 text-center">
                        {isRtl ? (
                          <ChevronLeft className="w-4 h-4 text-slate-400 inline" />
                        ) : (
                          <ChevronRight className="w-4 h-4 text-slate-400 inline" />
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};
