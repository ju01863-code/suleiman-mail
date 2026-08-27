import React, { useState, useMemo } from 'react';
import {
  Send,
  ArrowUpRight,
  Paperclip,
  ChevronLeft,
  ChevronRight,
  Search,
  Building2,
  User,
  Clock,
  CheckCircle2,
  Calendar
} from 'lucide-react';
import { IPTRequest } from '../types.js';
import { useAuth } from '../context/AuthContext.js';

interface SentMailViewProps {
  requests: IPTRequest[];
  onOpenRequest: (requestId: string) => void;
}

export const SentMailView: React.FC<SentMailViewProps> = ({ requests, onOpenRequest }) => {
  const { t, language } = useAuth();
  const isRtl = language === 'ar';

  const [search, setSearch] = useState('');
  const [selectedBranchId, setSelectedBranchId] = useState<string>('all');
  const [selectedOwner, setSelectedOwner] = useState<string>('all');
  const [hasAttachmentsOnly, setHasAttachmentsOnly] = useState<boolean>(false);
  const [sortBy, setSortBy] = useState<'newest' | 'oldest'>('newest');

  // Unique branches
  const uniqueBranches = useMemo(() => {
    const map = new Map<string, { id: string; nameAr: string }>();
    requests.forEach(r => {
      if (r.branchId && !map.has(r.branchId)) {
        map.set(r.branchId, { id: r.branchId, nameAr: r.branchNameAr });
      }
    });
    return Array.from(map.values()).sort((a, b) => a.nameAr.localeCompare(b.nameAr));
  }, [requests]);

  // Unique owners
  const uniqueOwners = useMemo(() => {
    const set = new Set<string>();
    requests.forEach(r => {
      if (r.ownerName) set.add(r.ownerName);
    });
    return Array.from(set).sort();
  }, [requests]);

  // Filtered requests
  const filteredRequests = useMemo(() => {
    return requests.filter(req => {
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

      // Owner filter
      if (selectedOwner !== 'all' && req.ownerName !== selectedOwner) {
        return false;
      }

      // Attachments filter
      if (hasAttachmentsOnly && (req.attachmentCount || 0) === 0) {
        return false;
      }

      return true;
    }).sort((a, b) => {
      const timeA = new Date(a.sentAt || a.createdAt).getTime();
      const timeB = new Date(b.sentAt || b.createdAt).getTime();
      return sortBy === 'newest' ? timeB - timeA : timeA - timeB;
    });
  }, [requests, search, selectedBranchId, selectedOwner, hasAttachmentsOnly, sortBy]);

  // Outbound metrics
  const totalSent = requests.length;
  const totalWithAttachments = requests.filter(r => (r.attachmentCount || 0) > 0).length;
  const todaySent = useMemo(() => {
    const today = new Date().toISOString().slice(0, 10);
    return requests.filter(r => (r.sentAt || r.createdAt).startsWith(today)).length;
  }, [requests]);

  return (
    <div className="p-4 sm:p-6 max-w-7xl mx-auto space-y-5">
      {/* Header & Outbound KPIs */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-emerald-600 text-white flex items-center justify-center shadow-xs">
              <Send className="w-5 h-5" />
            </div>
            <div>
              <h1 className="text-lg font-bold text-slate-900">{t.nav.sent}</h1>
              <p className="text-xs text-slate-500">
                سجل المراسلات والطلبات الصادرة من البريد المركزي لجميع الفروع
              </p>
            </div>
          </div>
        </div>

        {/* Quick KPI badges */}
        <div className="flex items-center gap-2 flex-wrap">
          <div className="px-3 py-1.5 bg-emerald-50 border border-emerald-200 rounded-xl text-xs flex items-center gap-1.5 text-emerald-800 font-bold">
            <CheckCircle2 className="w-3.5 h-3.5" />
            <span>إجمالي الصادر: {totalSent}</span>
          </div>
          <div className="px-3 py-1.5 bg-blue-50 border border-blue-200 rounded-xl text-xs flex items-center gap-1.5 text-blue-800 font-semibold">
            <Calendar className="w-3.5 h-3.5" />
            <span>صادر اليوم: {todaySent}</span>
          </div>
          <div className="px-3 py-1.5 bg-slate-100 border border-slate-200 rounded-xl text-xs text-slate-700 font-semibold flex items-center gap-1">
            <Paperclip className="w-3.5 h-3.5" />
            <span>بها مرفقات: {totalWithAttachments}</span>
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
              <option value="all">جميع الفروع المستلمة ({uniqueBranches.length})</option>
              {uniqueBranches.map(b => (
                <option key={b.id} value={b.id}>
                  {b.nameAr} ({b.id})
                </option>
              ))}
            </select>
          </div>

          {/* Employee / Sender Filter */}
          <div className="relative">
            <User className="w-4 h-4 text-slate-400 absolute top-1/2 -translate-y-1/2 start-3 pointer-events-none" />
            <select
              value={selectedOwner}
              onChange={e => setSelectedOwner(e.target.value)}
              className="w-full text-xs bg-slate-50 border border-slate-200 rounded-lg ps-9 pe-3 py-2 text-slate-900 focus:bg-white focus:border-blue-600 focus:ring-1 focus:ring-blue-600 transition-colors cursor-pointer"
            >
              <option value="all">جميع الموظفين المرسلين</option>
              {uniqueOwners.map(owner => (
                <option key={owner} value={owner}>
                  {owner}
                </option>
              ))}
            </select>
          </div>

          {/* Sort & Attachments Toggle */}
          <div className="flex items-center gap-2">
            <select
              value={sortBy}
              onChange={e => setSortBy(e.target.value as any)}
              className="flex-1 text-xs bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-slate-900 focus:bg-white focus:border-blue-600 focus:ring-1 focus:ring-blue-600 transition-colors cursor-pointer"
            >
              <option value="newest">الأحدث إرسالاً</option>
              <option value="oldest">الأقدم إرسالاً</option>
            </select>

            <button
              onClick={() => setHasAttachmentsOnly(!hasAttachmentsOnly)}
              className={`px-3 py-2 text-xs font-semibold rounded-lg border flex items-center gap-1.5 transition-colors ${
                hasAttachmentsOnly
                  ? 'bg-blue-600 text-white border-blue-600'
                  : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
              }`}
              title="تصفية حسب وجود مرفقات"
            >
              <Paperclip className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">مرفقات</span>
            </button>
          </div>
        </div>
      </div>

      {/* Sent List */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-2xs overflow-hidden">
        {filteredRequests.length === 0 ? (
          <div className="p-12 text-center text-slate-400 text-xs space-y-2">
            <Send className="w-10 h-10 mx-auto text-slate-300" />
            <p className="font-semibold text-slate-600">لا توجد رسائل صادرة مطابقة لخيارات البحث</p>
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {filteredRequests.map(req => {
              const sentDate = req.sentAt || req.createdAt;

              return (
                <div
                  key={req.requestId}
                  onClick={() => onOpenRequest(req.requestId)}
                  className="p-4 sm:p-5 hover:bg-slate-50 cursor-pointer flex flex-col sm:flex-row sm:items-center justify-between gap-4 transition-colors"
                >
                  <div className="flex items-start gap-3.5">
                    <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center font-bold text-xs shrink-0 shadow-2xs">
                      <ArrowUpRight className="w-5 h-5" />
                    </div>

                    <div className="space-y-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-mono font-extrabold text-xs text-blue-600 bg-blue-50 px-2 py-0.5 rounded border border-blue-100">
                          {req.reference}
                        </span>
                        <span className="text-xs font-bold text-slate-900 flex items-center gap-1">
                          <Building2 className="w-3.5 h-3.5 text-slate-400" />
                          إلى: {req.branchNameAr}
                        </span>
                        <span className="text-[11px] font-medium text-slate-500 bg-slate-100 px-2 py-0.5 rounded">
                          {req.actionNameAr}
                        </span>
                      </div>

                      <h3 className="text-xs font-bold text-slate-800 leading-snug">
                        {req.subject}
                      </h3>

                      <div className="text-[11px] text-slate-400 flex items-center gap-3 flex-wrap pt-0.5">
                        <span className="text-slate-600">المرسل: <strong>{req.ownerName}</strong></span>
                        <span>•</span>
                        <span className="flex items-center gap-1">
                          <Clock className="w-3 h-3 text-slate-400" />
                          <span>وقت الإرسال: {new Date(sentDate).toLocaleString(language === 'ar' ? 'ar-SA' : 'en-US', {
                            month: 'short',
                            day: 'numeric',
                            hour: '2-digit',
                            minute: '2-digit'
                          })}</span>
                        </span>
                        {req.attachmentCount > 0 && (
                          <>
                            <span>•</span>
                            <span className="text-blue-700 font-semibold bg-blue-50 px-2 py-0.5 rounded flex items-center gap-1">
                              <Paperclip className="w-3 h-3" />
                              <span>{req.attachmentCount} مرفق</span>
                            </span>
                          </>
                        )}
                        {req.replyCount > 0 && (
                          <>
                            <span>•</span>
                            <span className="text-emerald-700 font-semibold bg-emerald-50 px-2 py-0.5 rounded">
                              تم تلقي {req.replyCount} رد
                            </span>
                          </>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-3 shrink-0 self-end sm:self-center">
                    <span className="text-xs font-semibold px-3 py-1 rounded-full bg-slate-100 text-slate-700">
                      {t.statuses[req.status] || req.status}
                    </span>

                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        onOpenRequest(req.requestId);
                      }}
                      className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-bold text-blue-700 bg-blue-50 hover:bg-blue-100 border border-blue-200 rounded-lg transition-colors"
                    >
                      <span>عرض المحادثة</span>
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

