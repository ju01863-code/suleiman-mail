import React, { useState, useMemo } from 'react';
import {
  Inbox,
  Search,
  Filter,
  Building2,
  ChevronLeft,
  ChevronRight,
  MessageSquare,
  Clock,
  ArrowDownLeft,
  Calendar,
  UserCheck,
  CheckCircle2,
  AlertTriangle,
  Send
} from 'lucide-react';
import { IPTRequest } from '../types.js';
import { useAuth } from '../context/AuthContext.js';

interface BranchInboxViewProps {
  requests: IPTRequest[];
  onOpenRequest: (requestId: string) => void;
}

export const BranchInboxView: React.FC<BranchInboxViewProps> = ({ requests, onOpenRequest }) => {
  const { t, language } = useAuth();
  const isRtl = language === 'ar';

  const [search, setSearch] = useState('');
  const [selectedBranchId, setSelectedBranchId] = useState<string>('all');
  const [selectedStatus, setSelectedStatus] = useState<string>('all');
  const [sortBy, setSortBy] = useState<'newest' | 'oldest' | 'replies'>('newest');

  // Requests that are in branch inbox (either have incoming branch replies, or are actively tracked with branch)
  const allBranchInboxRequests = useMemo(() => {
    return requests.filter(r => r.replyCount > 0 || r.status === 'new_reply' || r.status === 'under_processing' || r.status === 'waiting_branch_reply' || r.status === 'waiting_branch_again');
  }, [requests]);

  // Unique branches from requests
  const uniqueBranches = useMemo(() => {
    const map = new Map<string, { id: string; nameAr: string; nameEn: string }>();
    requests.forEach(r => {
      if (r.branchId && !map.has(r.branchId)) {
        map.set(r.branchId, { id: r.branchId, nameAr: r.branchNameAr, nameEn: r.branchNameEn });
      }
    });
    return Array.from(map.values()).sort((a, b) => a.nameAr.localeCompare(b.nameAr));
  }, [requests]);

  // Filtered requests
  const filteredRequests = useMemo(() => {
    return allBranchInboxRequests.filter(req => {
      // Search match
      if (search.trim()) {
        const s = search.toLowerCase().trim();
        const match =
          req.reference.toLowerCase().includes(s) ||
          req.subject.toLowerCase().includes(s) ||
          req.branchNameAr.toLowerCase().includes(s) ||
          req.branchNameEn.toLowerCase().includes(s) ||
          req.actionNameAr.toLowerCase().includes(s) ||
          req.ownerName.toLowerCase().includes(s);
        if (!match) return false;
      }

      // Branch filter
      if (selectedBranchId !== 'all' && req.branchId !== selectedBranchId) {
        return false;
      }

      // Status filter
      if (selectedStatus !== 'all') {
        if (selectedStatus === 'new_reply' && req.status !== 'new_reply') return false;
        if (selectedStatus === 'with_replies' && req.replyCount <= 0) return false;
        if (selectedStatus === 'under_processing' && req.status !== 'under_processing') return false;
        if (selectedStatus === 'waiting_branch' && req.status !== 'waiting_branch_reply' && req.status !== 'waiting_branch_again') return false;
      }

      return true;
    }).sort((a, b) => {
      if (sortBy === 'newest') {
        const timeA = new Date(a.lastIncomingAt || a.lastMessageAt || a.createdAt).getTime();
        const timeB = new Date(b.lastIncomingAt || b.lastMessageAt || b.createdAt).getTime();
        return timeB - timeA;
      } else if (sortBy === 'oldest') {
        const timeA = new Date(a.lastIncomingAt || a.lastMessageAt || a.createdAt).getTime();
        const timeB = new Date(b.lastIncomingAt || b.lastMessageAt || b.createdAt).getTime();
        return timeA - timeB;
      } else {
        return (b.replyCount || 0) - (a.replyCount || 0);
      }
    });
  }, [allBranchInboxRequests, search, selectedBranchId, selectedStatus, sortBy]);

  // Stats
  const newRepliesCount = allBranchInboxRequests.filter(r => r.status === 'new_reply').length;
  const underProcessingCount = allBranchInboxRequests.filter(r => r.status === 'under_processing').length;
  const totalRepliesCount = allBranchInboxRequests.reduce((acc, r) => acc + (r.replyCount || 0), 0);

  return (
    <div className="p-4 sm:p-6 max-w-7xl mx-auto space-y-5">
      {/* Header & KPI Summary */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-blue-600 text-white flex items-center justify-center shadow-xs">
              <Inbox className="w-5 h-5" />
            </div>
            <div>
              <h1 className="text-lg font-bold text-slate-900">{t.nav.branchInbox}</h1>
              <p className="text-xs text-slate-500">
                بريد الردود المركزية الواردة من جميع الفروع الـ 21 والمصنفة آلياً
              </p>
            </div>
          </div>
        </div>

        {/* Quick KPI badges */}
        <div className="flex items-center gap-2 flex-wrap">
          <div className="px-3 py-1.5 bg-amber-50 border border-amber-200 rounded-xl text-xs flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-amber-500 animate-pulse"></span>
            <span className="text-amber-800 font-bold">{newRepliesCount} ردود جديدة واردة</span>
          </div>
          <div className="px-3 py-1.5 bg-indigo-50 border border-indigo-200 rounded-xl text-xs flex items-center gap-1.5 text-indigo-800 font-semibold">
            <Clock className="w-3.5 h-3.5" />
            <span>{underProcessingCount} قيد المعالجة</span>
          </div>
          <div className="px-3 py-1.5 bg-slate-100 border border-slate-200 rounded-xl text-xs text-slate-700 font-semibold">
            <span>إجمالي الردود: {totalRepliesCount}</span>
          </div>
        </div>
      </div>

      {/* Control Filter Toolbar */}
      <div className="bg-white rounded-xl border border-slate-200 p-3.5 shadow-2xs space-y-3">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {/* Search Box */}
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute top-1/2 -translate-y-1/2 start-3" />
            <input
              type="text"
              value={search}
              onChange={e => setSearch(e.target.value)}
              placeholder="بحث بالمرجع، الفرع، الموضوع، الموظف..."
              className="w-full text-xs bg-slate-50 border border-slate-200 rounded-lg ps-9 pe-3 py-2 text-slate-900 focus:bg-white focus:border-blue-600 focus:ring-1 focus:ring-blue-600 transition-colors"
            />
          </div>

          {/* Branch Filter */}
          <div className="relative">
            <Building2 className="w-4 h-4 text-slate-400 absolute top-1/2 -translate-y-1/2 start-3 pointer-events-none" />
            <select
              value={selectedBranchId}
              onChange={e => setSelectedBranchId(e.target.value)}
              className="w-full text-xs bg-slate-50 border border-slate-200 rounded-lg ps-9 pe-3 py-2 text-slate-900 focus:bg-white focus:border-blue-600 focus:ring-1 focus:ring-blue-600 transition-colors cursor-pointer"
            >
              <option value="all">جميع الفروع الـ 21 ({allBranchInboxRequests.length})</option>
              {uniqueBranches.map(b => (
                <option key={b.id} value={b.id}>
                  {b.nameAr} ({b.id})
                </option>
              ))}
            </select>
          </div>

          {/* Status Filter */}
          <div>
            <select
              value={selectedStatus}
              onChange={e => setSelectedStatus(e.target.value)}
              className="w-full text-xs bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-slate-900 focus:bg-white focus:border-blue-600 focus:ring-1 focus:ring-blue-600 transition-colors cursor-pointer"
            >
              <option value="all">جميع الحالات المرتبطة بالفروع</option>
              <option value="new_reply">رد وارد جديد بحاجة لإجراء (New Reply)</option>
              <option value="under_processing">قيد المعالجة (Under Processing)</option>
              <option value="with_replies">جميع المحادثات التي تحتوي على ردود</option>
              <option value="waiting_branch">بانتظار رد الفرع (Waiting Branch)</option>
            </select>
          </div>

          {/* Sort By */}
          <div>
            <select
              value={sortBy}
              onChange={e => setSortBy(e.target.value as any)}
              className="w-full text-xs bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-slate-900 focus:bg-white focus:border-blue-600 focus:ring-1 focus:ring-blue-600 transition-colors cursor-pointer"
            >
              <option value="newest">الأحدث وصولاً (Newest Reply)</option>
              <option value="oldest">الأقدم وصولاً (Oldest Reply)</option>
              <option value="replies">الأكثر ردوداً (Most Replies)</option>
            </select>
          </div>
        </div>
      </div>

      {/* Requests List */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-2xs overflow-hidden">
        {filteredRequests.length === 0 ? (
          <div className="p-12 text-center text-slate-400 text-xs space-y-2">
            <Inbox className="w-10 h-10 mx-auto text-slate-300" />
            <p className="font-semibold text-slate-600">لا توجد ردود مطابقة لمعايير البحث الحالية</p>
            <p className="text-[11px] text-slate-400">جرّب تغيير خيارات التصفية أو البحث عن مرجع آخر</p>
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {filteredRequests.map(req => {
              const isNew = req.status === 'new_reply';
              const lastActivityDate = req.lastIncomingAt || req.lastMessageAt || req.createdAt;

              return (
                <div
                  key={req.requestId}
                  onClick={() => onOpenRequest(req.requestId)}
                  className={`p-4 sm:p-5 hover:bg-slate-50/90 cursor-pointer flex flex-col sm:flex-row sm:items-center justify-between gap-4 transition-colors ${
                    isNew ? 'bg-amber-50/40 border-s-4 border-s-amber-500' : ''
                  }`}
                >
                  <div className="flex items-start gap-3.5">
                    <div
                      className={`w-10 h-10 rounded-xl flex items-center justify-center font-bold text-xs shrink-0 ${
                        isNew
                          ? 'bg-amber-500 text-white shadow-xs'
                          : req.status === 'under_processing'
                          ? 'bg-indigo-100 text-indigo-700'
                          : 'bg-blue-50 text-blue-700'
                      }`}
                    >
                      <ArrowDownLeft className="w-5 h-5" />
                    </div>

                    <div className="space-y-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-mono font-extrabold text-xs text-blue-600 bg-blue-50 px-2 py-0.5 rounded border border-blue-100">
                          {req.reference}
                        </span>
                        <span className="text-xs font-bold text-slate-900 flex items-center gap-1">
                          <Building2 className="w-3.5 h-3.5 text-slate-400" />
                          {req.branchNameAr}
                        </span>
                        <span className="text-[11px] font-medium text-slate-500 bg-slate-100 px-2 py-0.5 rounded">
                          {req.actionNameAr}
                        </span>
                        {req.priority === 'urgent' && (
                          <span className="text-[10px] font-bold text-red-700 bg-red-50 border border-red-200 px-1.5 py-0.5 rounded">
                            عاجل جداً
                          </span>
                        )}
                      </div>

                      <h3 className="text-xs font-bold text-slate-800 leading-snug">
                        {req.subject}
                      </h3>

                      <div className="text-[11px] text-slate-400 flex items-center gap-3 flex-wrap pt-0.5">
                        <span className="text-slate-600">المسؤول: <strong>{req.ownerName}</strong></span>
                        <span>•</span>
                        <span className="text-blue-700 font-semibold bg-blue-50/80 px-2 py-0.5 rounded flex items-center gap-1">
                          <MessageSquare className="w-3 h-3" />
                          <span>{req.replyCount} ردود واردة</span>
                        </span>
                        <span>•</span>
                        <span className="flex items-center gap-1">
                          <Clock className="w-3 h-3 text-slate-400" />
                          <span>آخر تحديث: {new Date(lastActivityDate).toLocaleString(language === 'ar' ? 'ar-SA' : 'en-US', {
                            month: 'short',
                            day: 'numeric',
                            hour: '2-digit',
                            minute: '2-digit'
                          })}</span>
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-3 shrink-0 self-end sm:self-center">
                    <span
                      className={`text-xs font-bold px-3 py-1 rounded-full ${
                        isNew
                          ? 'bg-amber-500 text-white animate-pulse'
                          : req.status === 'under_processing'
                          ? 'bg-indigo-100 text-indigo-800 border border-indigo-200'
                          : req.status === 'completed'
                          ? 'bg-emerald-100 text-emerald-800'
                          : 'bg-slate-100 text-slate-700'
                      }`}
                    >
                      {t.statuses[req.status] || req.status}
                    </span>

                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        onOpenRequest(req.requestId);
                      }}
                      className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-bold text-blue-700 bg-blue-50 hover:bg-blue-100 border border-blue-200 rounded-lg transition-colors"
                    >
                      <span>فتح المحادثة والرد</span>
                      {isRtl ? <ChevronLeft className="w-3.5 h-3.5" /> : <ChevronRight className="w-3.5 h-3.5" />}
                    </button>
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

