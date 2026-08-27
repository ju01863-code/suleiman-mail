import React, { useState, useEffect, useMemo } from 'react';
import {
  MailQuestion,
  Link as LinkIcon,
  CheckCircle2,
  AlertCircle,
  Search,
  Loader2,
  Trash2,
  PlusCircle,
  RefreshCw,
  Building2,
  Clock,
  Paperclip,
  ChevronDown,
  ChevronRight,
  ChevronLeft
} from 'lucide-react';
import { UnmatchedEmail, IPTRequest, Branch, ActionType } from '../types.js';
import { api } from '../api.js';
import { useAuth } from '../context/AuthContext.js';

interface OtherInboxViewProps {
  requests: IPTRequest[];
  onRefreshRequests: () => void;
  onOpenRequest?: (requestId: string) => void;
}

export const OtherInboxView: React.FC<OtherInboxViewProps> = ({ requests, onRefreshRequests, onOpenRequest }) => {
  const { t, language } = useAuth();
  const isRtl = language === 'ar';

  const [unmatchedList, setUnmatchedList] = useState<UnmatchedEmail[]>([]);
  const [branches, setBranches] = useState<Branch[]>([]);
  const [actionTypes, setActionTypes] = useState<ActionType[]>([]);
  const [loading, setLoading] = useState(true);
  const [isSyncing, setIsSyncing] = useState(false);
  const [search, setSearch] = useState('');

  // Link modal state
  const [selectedForLink, setSelectedForLink] = useState<UnmatchedEmail | null>(null);
  const [targetRequestId, setTargetRequestId] = useState('');
  const [searchTarget, setSearchTarget] = useState('');
  const [isLinking, setIsLinking] = useState(false);

  // Convert to New Request modal state
  const [selectedForConvert, setSelectedForConvert] = useState<UnmatchedEmail | null>(null);
  const [convertBranchId, setConvertBranchId] = useState('');
  const [convertActionId, setConvertActionId] = useState('');
  const [convertPriority, setConvertPriority] = useState<string>('normal');
  const [convertNotes, setConvertNotes] = useState('');
  const [isConverting, setIsConverting] = useState(false);

  // Alerts
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const fetchUnmatchedAndMeta = async () => {
    setLoading(true);
    try {
      const [emails, branchList, actionList] = await Promise.all([
        api.getUnmatchedEmails(),
        api.getBranches(),
        api.getActionTypes()
      ]);
      setUnmatchedList(emails);
      setBranches(branchList);
      setActionTypes(actionList);
    } catch (err: any) {
      console.error('Failed fetching unmatched emails:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchUnmatchedAndMeta();
  }, []);

  const showNotification = (msg: string, isError: boolean = false) => {
    if (isError) {
      setErrorMsg(msg);
      setTimeout(() => setErrorMsg(null), 4000);
    } else {
      setSuccessMsg(msg);
      setTimeout(() => setSuccessMsg(null), 4000);
    }
  };

  const handleSyncNow = async () => {
    setIsSyncing(true);
    try {
      const res = await api.syncEmail();
      showNotification(`تم فحص البريد بنجاح! تم مزامنة ${res.syncedCount} وارد جديد.`);
      await fetchUnmatchedAndMeta();
      onRefreshRequests();
    } catch (err: any) {
      showNotification(err.message || 'فشل الاتصال بالبريد المركزي', true);
    } finally {
      setIsSyncing(false);
    }
  };

  const handleLink = async () => {
    if (!selectedForLink || !targetRequestId) return;
    setIsLinking(true);
    try {
      const emailId = selectedForLink.id || (selectedForLink as any).unmatchedId;
      await api.linkUnmatchedEmail(emailId, targetRequestId);
      showNotification('تم ربط البريد الإلكتروني بالطلب بنجاح ودمجه في المحادثة');
      setSelectedForLink(null);
      setTargetRequestId('');
      await fetchUnmatchedAndMeta();
      onRefreshRequests();
    } catch (err: any) {
      showNotification(err.message || 'فشل الربط بالطلب', true);
    } finally {
      setIsLinking(false);
    }
  };

  const handleDelete = async (item: UnmatchedEmail) => {
    const confirmDelete = window.confirm('هل أنت متأكد من حذف هذا البريد المعلق من صندوق المراجعة؟');
    if (!confirmDelete) return;

    try {
      const emailId = item.id || (item as any).unmatchedId;
      await api.deleteUnmatchedEmail(emailId);
      showNotification('تم حذف البريد المعلق بنجاح');
      await fetchUnmatchedAndMeta();
    } catch (err: any) {
      showNotification(err.message || 'فشل الحذف', true);
    }
  };

  const openConvertModal = (item: UnmatchedEmail) => {
    setSelectedForConvert(item);

    // Try to auto-match branch from sender email
    const fromLower = item.from.toLowerCase();
    const matchedBranch = branches.find(b => {
      const bEmail = b.branchEmail.toLowerCase();
      const bName = b.branchNameAr.toLowerCase();
      return fromLower.includes(bEmail) || (b.branchId && fromLower.includes(b.branchId.toLowerCase())) || fromLower.includes(bName);
    });

    setConvertBranchId(matchedBranch ? matchedBranch.branchId : (branches[0]?.branchId || ''));
    setConvertActionId(actionTypes[0]?.actionId || '');
    setConvertPriority('normal');
    setConvertNotes('');
  };

  const handleConvert = async () => {
    if (!selectedForConvert || !convertBranchId || !convertActionId) {
      showNotification('يرجى تحديد الفرع ونوع الإجراء المطلوب', true);
      return;
    }

    setIsConverting(true);
    try {
      const emailId = selectedForConvert.id || (selectedForConvert as any).unmatchedId;
      const res = await api.convertUnmatchedToRequest({
        unmatchedId: emailId,
        branchId: convertBranchId,
        actionId: convertActionId,
        priority: convertPriority,
        additionalNotes: convertNotes
      });

      showNotification(`تم إنشاء الطلب بنجاح برقم مرجعي: ${res.request.reference}`);
      setSelectedForConvert(null);
      await fetchUnmatchedAndMeta();
      onRefreshRequests();

      if (onOpenRequest && res.request?.requestId) {
        onOpenRequest(res.request.requestId);
      }
    } catch (err: any) {
      showNotification(err.message || 'فشل إنشاء الطلب من البريد', true);
    } finally {
      setIsConverting(false);
    }
  };

  // Filtered unmatched items by search
  const filteredUnmatched = useMemo(() => {
    if (!search.trim()) return unmatchedList;
    const s = search.toLowerCase().trim();
    return unmatchedList.filter(item => {
      return (
        item.from.toLowerCase().includes(s) ||
        item.subject.toLowerCase().includes(s) ||
        (item.textBody && item.textBody.toLowerCase().includes(s))
      );
    });
  }, [unmatchedList, search]);

  // Target requests for linking
  const filteredTargetRequests = useMemo(() => {
    if (!searchTarget.trim()) return requests;
    const s = searchTarget.toLowerCase().trim();
    return requests.filter(r => {
      return (
        r.reference.toLowerCase().includes(s) ||
        r.subject.toLowerCase().includes(s) ||
        r.branchNameAr.toLowerCase().includes(s) ||
        r.branchNameEn.toLowerCase().includes(s) ||
        r.ownerName.toLowerCase().includes(s)
      );
    });
  }, [requests, searchTarget]);

  return (
    <div className="p-4 sm:p-6 max-w-7xl mx-auto space-y-5">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-amber-500 text-white flex items-center justify-center shadow-xs">
              <MailQuestion className="w-5 h-5" />
            </div>
            <div>
              <h1 className="text-lg font-bold text-slate-900">{t.nav.needsReview}</h1>
              <p className="text-xs text-slate-500">
                رسائل بريد واردة لم يتعرف عليها محرك المطابقة تلقائياً وبحاجة لربط بطلب أو تحويل لطلب جديد
              </p>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2.5 flex-wrap">
          <span className="text-xs font-bold px-3 py-1.5 bg-amber-50 border border-amber-200 text-amber-900 rounded-xl flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-amber-500 animate-pulse"></span>
            <span>{unmatchedList.length} رسائل معلقة</span>
          </span>

          <button
            onClick={handleSyncNow}
            disabled={isSyncing}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-bold text-white bg-blue-600 hover:bg-blue-500 rounded-xl transition-colors shadow-2xs disabled:opacity-50"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isSyncing ? 'animate-spin' : ''}`} />
            <span>{isSyncing ? 'جاري الفحص والمزامنة...' : 'مزامنة البريد الآن'}</span>
          </button>
        </div>
      </div>

      {/* Notifications */}
      {successMsg && (
        <div className="p-3.5 bg-emerald-50 border border-emerald-200 rounded-xl text-xs text-emerald-800 flex items-center gap-2 shadow-2xs">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
          <span className="font-semibold">{successMsg}</span>
        </div>
      )}

      {errorMsg && (
        <div className="p-3.5 bg-red-50 border border-red-200 rounded-xl text-xs text-red-800 flex items-center gap-2 shadow-2xs">
          <AlertCircle className="w-4 h-4 text-red-600 shrink-0" />
          <span className="font-semibold">{errorMsg}</span>
        </div>
      )}

      {/* Search toolbar */}
      <div className="bg-white rounded-xl border border-slate-200 p-3 shadow-2xs">
        <div className="relative">
          <Search className="w-4 h-4 text-slate-400 absolute top-1/2 -translate-y-1/2 start-3" />
          <input
            type="text"
            value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder="بحث في الرسائل المعلقة بالمُرسل، الموضوع، أو المحتوى..."
            className="w-full text-xs bg-slate-50 border border-slate-200 rounded-lg ps-9 pe-3 py-2 text-slate-900 focus:bg-white focus:border-blue-600 focus:ring-1 focus:ring-blue-600 transition-colors"
          />
        </div>
      </div>

      {/* Unmatched List */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-2xs overflow-hidden">
        {loading ? (
          <div className="p-12 text-center text-xs text-slate-400">
            <Loader2 className="w-6 h-6 animate-spin mx-auto text-blue-600 mb-2" />
            <p>{t.common.loading}</p>
          </div>
        ) : filteredUnmatched.length === 0 ? (
          <div className="p-12 text-center text-slate-400 text-xs space-y-2">
            <MailQuestion className="w-10 h-10 mx-auto text-slate-300" />
            <p className="font-semibold text-slate-700">صندوق المراجعة فارغ تماماً</p>
            <p className="text-[11px] text-slate-400">جميع الرسائل البريدية الواردة مربوطة بنجاح بطلباتها التابعة للفروع</p>
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {filteredUnmatched.map(email => {
              const emailId = email.id || (email as any).unmatchedId;
              const dateStr = email.date || email.receivedAt;

              return (
                <div key={emailId} className="p-4 sm:p-5 hover:bg-slate-50/80 flex flex-col lg:flex-row lg:items-center justify-between gap-4 transition-colors">
                  <div className="space-y-1.5 max-w-3xl">
                    <div className="flex items-center gap-2.5 flex-wrap">
                      <span className="text-xs font-bold text-slate-900 bg-slate-100 px-2 py-0.5 rounded border border-slate-200 font-mono">
                        {email.from}
                      </span>
                      {dateStr && (
                        <span className="text-[11px] text-slate-400 flex items-center gap-1">
                          <Clock className="w-3 h-3" />
                          <span>{new Date(dateStr).toLocaleString(language === 'ar' ? 'ar-SA' : 'en-US')}</span>
                        </span>
                      )}
                      {email.attachments && email.attachments.length > 0 && (
                        <span className="text-[11px] font-semibold text-blue-700 bg-blue-50 px-2 py-0.5 rounded flex items-center gap-1">
                          <Paperclip className="w-3 h-3" />
                          <span>{email.attachments.length} مرفقات</span>
                        </span>
                      )}
                    </div>

                    <h3 className="text-xs font-bold text-slate-800 leading-snug">
                      {email.subject || '(بدون عنوان)'}
                    </h3>

                    <p className="text-xs text-slate-600 line-clamp-2 leading-relaxed bg-slate-50 p-2 rounded-lg border border-slate-100">
                      {email.textBody || email.htmlBody || '(لا يوجد نص في الرسالة)'}
                    </p>

                    <div className="text-[10px] text-slate-400 font-mono truncate">
                      Message-ID: {email.internetMessageId}
                    </div>
                  </div>

                  {/* Actions */}
                  <div className="flex items-center gap-2 shrink-0 self-end lg:self-center">
                    <button
                      onClick={() => openConvertModal(email)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold text-emerald-700 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 rounded-lg transition-colors"
                      title="إنشاء طلب IPT جديد من هذا الإيميل"
                    >
                      <PlusCircle className="w-3.5 h-3.5" />
                      <span>تحويل لطلب جديد</span>
                    </button>

                    <button
                      onClick={() => {
                        setSelectedForLink(email);
                        setTargetRequestId('');
                        setSearchTarget('');
                      }}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold text-blue-700 bg-blue-50 hover:bg-blue-100 border border-blue-200 rounded-lg transition-colors"
                      title="ربط هذا الإيميل بمحادثة طلب موجود"
                    >
                      <LinkIcon className="w-3.5 h-3.5" />
                      <span>ربط بطلب</span>
                    </button>

                    <button
                      onClick={() => handleDelete(email)}
                      className="p-1.5 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg border border-transparent hover:border-red-200 transition-colors"
                      title="حذف / تجاهل"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Link to Existing Request Modal */}
      {selectedForLink && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl p-5 max-w-lg w-full space-y-4 shadow-2xl border border-slate-200">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                <LinkIcon className="w-4 h-4 text-blue-600" />
                <span>ربط البريد بطلب IPT نشط</span>
              </h3>
              <button
                onClick={() => setSelectedForLink(null)}
                className="text-xs text-slate-400 hover:text-slate-600 font-bold"
              >
                ✕
              </button>
            </div>

            <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 text-xs space-y-1">
              <div><strong className="text-slate-700">المرسل:</strong> {selectedForLink.from}</div>
              <div><strong className="text-slate-700">الموضوع:</strong> {selectedForLink.subject}</div>
            </div>

            <div className="space-y-2">
              <label className="block text-xs font-semibold text-slate-700">ابحث واختر الطلب المراد ربط البريد به:</label>
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute top-1/2 -translate-y-1/2 start-2.5" />
                <input
                  type="text"
                  value={searchTarget}
                  onChange={e => setSearchTarget(e.target.value)}
                  placeholder="ابحث بالمرجع، اسم الفرع، الموضوع..."
                  className="w-full text-xs bg-slate-50 border border-slate-200 rounded-lg py-2 ps-8 pe-3 text-slate-900 focus:bg-white focus:border-blue-600"
                />
              </div>

              <div className="max-h-60 overflow-y-auto border border-slate-200 rounded-xl divide-y divide-slate-100 text-xs">
                {filteredTargetRequests.length === 0 ? (
                  <div className="p-4 text-center text-slate-400">لا توجد طلبات مطابقة للبحث</div>
                ) : (
                  filteredTargetRequests.slice(0, 30).map(req => (
                    <div
                      key={req.requestId}
                      onClick={() => setTargetRequestId(req.requestId)}
                      className={`p-3 hover:bg-blue-50/80 cursor-pointer flex items-center justify-between transition-colors ${
                        targetRequestId === req.requestId ? 'bg-blue-100/80 border-s-4 border-s-blue-600 font-bold' : ''
                      }`}
                    >
                      <div className="space-y-0.5">
                        <div className="flex items-center gap-2">
                          <span className="font-mono text-blue-600 font-extrabold">{req.reference}</span>
                          <span className="text-slate-900 font-bold">{req.branchNameAr}</span>
                        </div>
                        <p className="text-[11px] text-slate-600 truncate max-w-sm">{req.subject}</p>
                      </div>
                      <span className="text-[10px] font-semibold px-2 py-0.5 bg-slate-100 rounded text-slate-700">
                        {t.statuses[req.status] || req.status}
                      </span>
                    </div>
                  ))
                )}
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
              <button
                onClick={() => setSelectedForLink(null)}
                className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-lg"
              >
                {t.common.cancel}
              </button>
              <button
                onClick={handleLink}
                disabled={!targetRequestId || isLinking}
                className="px-5 py-2 text-xs font-bold text-white bg-blue-600 hover:bg-blue-500 rounded-lg disabled:opacity-50 inline-flex items-center gap-1.5 shadow-2xs"
              >
                {isLinking && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                <span>تأكيد الربط بالطلب</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Convert to New Request Modal */}
      {selectedForConvert && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl p-5 max-w-lg w-full space-y-4 shadow-2xl border border-slate-200">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                <PlusCircle className="w-4 h-4 text-emerald-600" />
                <span>تحويل البريد الوارد إلى طلب IPT جديد</span>
              </h3>
              <button
                onClick={() => setSelectedForConvert(null)}
                className="text-xs text-slate-400 hover:text-slate-600 font-bold"
              >
                ✕
              </button>
            </div>

            <div className="p-3 bg-emerald-50/60 rounded-xl border border-emerald-200 text-xs space-y-1">
              <div><strong className="text-emerald-950">المرسل:</strong> {selectedForConvert.from}</div>
              <div><strong className="text-emerald-950">الموضوع:</strong> {selectedForConvert.subject}</div>
            </div>

            <div className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">الفرع التابع له الطلب:</label>
                <select
                  value={convertBranchId}
                  onChange={e => setConvertBranchId(e.target.value)}
                  className="w-full text-xs bg-slate-50 border border-slate-200 rounded-lg p-2.5 text-slate-900 focus:bg-white focus:border-blue-600"
                >
                  {branches.map(b => (
                    <option key={b.branchId} value={b.branchId}>
                      {b.branchNameAr} ({b.branchId}) - {b.branchEmail}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">نوع الإجراء / التصنيف:</label>
                <select
                  value={convertActionId}
                  onChange={e => setConvertActionId(e.target.value)}
                  className="w-full text-xs bg-slate-50 border border-slate-200 rounded-lg p-2.5 text-slate-900 focus:bg-white focus:border-blue-600"
                >
                  {actionTypes.map(act => (
                    <option key={act.actionId} value={act.actionId}>
                      {act.nameAr} ({act.code})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">درجة الأهمية:</label>
                <select
                  value={convertPriority}
                  onChange={e => setConvertPriority(e.target.value)}
                  className="w-full text-xs bg-slate-50 border border-slate-200 rounded-lg p-2.5 text-slate-900 focus:bg-white focus:border-blue-600"
                >
                  <option value="normal">عادي (Normal)</option>
                  <option value="important">مهم (Important)</option>
                  <option value="urgent">عاجل جداً (Urgent)</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">ملاحظات توجيه إضافية (اختياري):</label>
                <textarea
                  rows={2}
                  value={convertNotes}
                  onChange={e => setConvertNotes(e.target.value)}
                  placeholder="أدخل أي ملاحظات توجيهية إضافية لفريق المتابعة..."
                  className="w-full text-xs bg-slate-50 border border-slate-200 rounded-lg p-2.5 text-slate-900 focus:bg-white focus:border-blue-600"
                />
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
              <button
                onClick={() => setSelectedForConvert(null)}
                className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-lg"
              >
                {t.common.cancel}
              </button>
              <button
                onClick={handleConvert}
                disabled={isConverting}
                className="px-5 py-2 text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-500 rounded-lg disabled:opacity-50 inline-flex items-center gap-1.5 shadow-2xs"
              >
                {isConverting && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                <span>إنشاء وتوجيه الطلب الآن</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

