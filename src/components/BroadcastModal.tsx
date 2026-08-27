import React, { useState } from 'react';
import {
  Radio,
  Send,
  AlertCircle,
  CheckCircle2,
  Building2,
  ListTodo,
  Loader2,
  X,
  CheckSquare,
  Square,
  Search,
  ExternalLink
} from 'lucide-react';
import { ActionType, Branch, PriorityLevel } from '../types.js';
import { api } from '../api.js';
import { useAuth } from '../context/AuthContext.js';

interface BroadcastModalProps {
  isOpen: boolean;
  onClose: () => void;
  branches?: Branch[];
  actionTypes: ActionType[];
  onSuccess: () => void;
}

export const BroadcastModal: React.FC<BroadcastModalProps> = ({
  isOpen,
  onClose,
  branches = [],
  actionTypes,
  onSuccess
}) => {
  const { t, language } = useAuth();
  const [actionId, setActionId] = useState('');
  const [subject, setSubject] = useState('');
  const [notes, setNotes] = useState('');
  const [priority, setPriority] = useState<PriorityLevel>('important');
  const [isBroadcasting, setIsBroadcasting] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Branch Selection mode: 'all' or 'custom'
  const [selectMode, setSelectMode] = useState<'all' | 'custom'>('all');
  const activeBranches = branches.filter(b => b.active);
  const [selectedBranchIds, setSelectedBranchIds] = useState<string[]>([]);
  const [branchSearch, setBranchSearch] = useState('');
  const [dispatchedResults, setDispatchedResults] = useState<any[] | null>(null);

  // Initialize selected branches when modal opens or branches change
  React.useEffect(() => {
    if (activeBranches.length > 0) {
      setSelectedBranchIds(activeBranches.map(b => b.branchId));
    }
  }, [branches, isOpen]);

  if (!isOpen) return null;

  const targetCount = selectMode === 'all' ? activeBranches.length : selectedBranchIds.length;

  const toggleBranchSelection = (bId: string) => {
    setSelectedBranchIds(prev =>
      prev.includes(bId) ? prev.filter(id => id !== bId) : [...prev, bId]
    );
  };

  const selectAllBranches = () => {
    setSelectedBranchIds(activeBranches.map(b => b.branchId));
  };

  const deselectAllBranches = () => {
    setSelectedBranchIds([]);
  };

  const handleBroadcast = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!actionId || !subject.trim() || !notes.trim()) {
      setErrorMsg(language === 'ar' ? 'يرجى تعبئة جميع الحقول المطلوبة' : 'Please fill in all required fields');
      return;
    }

    if (selectMode === 'custom' && selectedBranchIds.length === 0) {
      setErrorMsg(language === 'ar' ? 'يرجى اختيار فرع واحد على الأقل للبث' : 'Please select at least one branch for broadcast');
      return;
    }

    setIsBroadcasting(true);
    setErrorMsg(null);
    setStatusMessage(null);
    setDispatchedResults(null);

    try {
      const branchIdsToSend = selectMode === 'all' ? activeBranches.map(b => b.branchId) : selectedBranchIds;
      const res = await api.sendBroadcast({
        actionId,
        subject,
        notes,
        priority,
        branchIds: branchIdsToSend
      });

      setStatusMessage(
        language === 'ar'
          ? `تم إنشاء وبث ${res.totalDispatched} طلباً مستقلاً بنجاح برقم البث ${res.broadcastId}!`
          : `Successfully broadcasted ${res.totalDispatched} independent requests under Broadcast ID ${res.broadcastId}!`
      );
      if (res.requests && res.requests.length > 0) {
        setDispatchedResults(res.requests);
      }

      setTimeout(() => {
        onSuccess();
      }, 1500);
    } catch (err: any) {
      console.error('Broadcast failed:', err);
      setErrorMsg(err.message || 'Failed broadcasting');
    } finally {
      setIsBroadcasting(false);
    }
  };

  const filteredBranchList = activeBranches.filter(b => {
    if (!branchSearch.trim()) return true;
    const q = branchSearch.toLowerCase();
    return (
      (b.branchCode && b.branchCode.toLowerCase().includes(q)) ||
      (b.branchNameAr && b.branchNameAr.toLowerCase().includes(q)) ||
      (b.branchNameEn && b.branchNameEn.toLowerCase().includes(q)) ||
      (b.branchEmail && b.branchEmail.toLowerCase().includes(q))
    );
  });

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl max-w-2xl w-full overflow-hidden my-6">
        {/* Header */}
        <div className="bg-gradient-to-r from-purple-900 to-indigo-900 text-white px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-purple-800/80 border border-purple-400/30 flex items-center justify-center text-purple-200">
              <Radio className="w-5 h-5 animate-pulse" />
            </div>
            <div>
              <h2 className="text-base font-bold">
                {t.broadcast?.title || (language === 'ar' ? 'إرسال تعميم / طلب جماعي للفروع (بث)' : 'Broadcast Request to Branches')}
              </h2>
              <p className="text-xs text-purple-200 mt-0.5">
                {language === 'ar'
                  ? `إنشاء طلبات فردية مستقلة لـ (${targetCount}) فرع ومستودع مع أرقام مراجع منفصلة`
                  : `Dispatch independent requests to (${targetCount}) branches with unique references`}
              </p>
            </div>
          </div>
          <button onClick={onClose} className="text-purple-300 hover:text-white p-1 rounded-lg hover:bg-white/10 transition-colors">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Error Notification */}
        {errorMsg && (
          <div className="mx-6 mt-4 p-3 bg-red-50 border border-red-200 rounded-xl text-xs text-red-800 flex items-center gap-2">
            <AlertCircle className="w-4 h-4 text-red-600 shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}

        {/* Status Notification */}
        {statusMessage && (
          <div className="mx-6 mt-4 p-3.5 bg-emerald-50 border border-emerald-200 rounded-xl text-xs text-emerald-900 flex items-center gap-2.5">
            <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
            <span className="font-bold">{statusMessage}</span>
          </div>
        )}

        {/* Dispatched Results Preview */}
        {dispatchedResults && (
          <div className="mx-6 mt-4 p-4 bg-slate-50 border border-slate-200 rounded-xl space-y-2 max-h-48 overflow-y-auto">
            <div className="text-xs font-bold text-slate-700 flex items-center justify-between">
              <span>{language === 'ar' ? 'الطلبات الصادرة المنشأة:' : 'Generated Dispatched Requests:'}</span>
              <span className="text-[10px] text-purple-700 font-mono font-bold bg-purple-100 px-2 py-0.5 rounded-full">
                {dispatchedResults.length} {language === 'ar' ? 'طلب' : 'requests'}
              </span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 text-xs">
              {dispatchedResults.map((r, i) => (
                <div key={i} className="bg-white p-2 rounded-lg border border-slate-200 flex items-center justify-between text-[11px]">
                  <span className="font-medium text-slate-800 truncate max-w-[140px]">{r.branchName}</span>
                  <span className="font-mono font-bold text-indigo-600">{r.reference}</span>
                </div>
              ))}
            </div>
          </div>
        )}

        <form onSubmit={handleBroadcast} className="p-6 space-y-4">
          {/* Target Branch Selector */}
          <div className="bg-purple-50/70 border border-purple-200/80 rounded-xl p-3.5 space-y-2.5">
            <div className="flex items-center justify-between">
              <label className="text-xs font-bold text-purple-950 flex items-center gap-1.5">
                <Building2 className="w-3.5 h-3.5 text-purple-700" />
                <span>{language === 'ar' ? 'نطاق الفروع المستهدفة بالبث:' : 'Broadcast Target Scope:'}</span>
              </label>
              <div className="flex items-center gap-2 text-xs">
                <button
                  type="button"
                  onClick={() => setSelectMode('all')}
                  className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition-all ${
                    selectMode === 'all'
                      ? 'bg-purple-700 text-white shadow-2xs'
                      : 'bg-white text-purple-800 border border-purple-200 hover:bg-purple-100'
                  }`}
                >
                  {language === 'ar' ? `جميع الفروع الـ ${activeBranches.length}` : `All ${activeBranches.length} Branches`}
                </button>
                <button
                  type="button"
                  onClick={() => setSelectMode('custom')}
                  className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition-all ${
                    selectMode === 'custom'
                      ? 'bg-purple-700 text-white shadow-2xs'
                      : 'bg-white text-purple-800 border border-purple-200 hover:bg-purple-100'
                  }`}
                >
                  {language === 'ar' ? `تحديد فروع مخصصة (${selectedBranchIds.length})` : `Custom Selection (${selectedBranchIds.length})`}
                </button>
              </div>
            </div>

            {selectMode === 'custom' && (
              <div className="pt-2 border-t border-purple-200/60 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <div className="relative flex-1">
                    <Search className="w-3.5 h-3.5 text-slate-400 absolute top-1/2 -translate-y-1/2 start-2.5" />
                    <input
                      type="text"
                      value={branchSearch}
                      onChange={e => setBranchSearch(e.target.value)}
                      placeholder={language === 'ar' ? 'بحث عن فرع بالاسم أو الكود...' : 'Filter branch by name or code...'}
                      className="w-full text-xs bg-white border border-purple-200 rounded-lg py-1.5 ps-8 pe-2"
                    />
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0 text-[11px]">
                    <button
                      type="button"
                      onClick={selectAllBranches}
                      className="px-2 py-1 text-purple-700 hover:bg-purple-100 rounded font-medium"
                    >
                      {language === 'ar' ? 'تحديد الكل' : 'Select All'}
                    </button>
                    <span className="text-purple-300">|</span>
                    <button
                      type="button"
                      onClick={deselectAllBranches}
                      className="px-2 py-1 text-purple-700 hover:bg-purple-100 rounded font-medium"
                    >
                      {language === 'ar' ? 'إلغاء التحديد' : 'Deselect All'}
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 max-h-36 overflow-y-auto p-1 bg-white rounded-lg border border-purple-100">
                  {filteredBranchList.map(b => {
                    const isSelected = selectedBranchIds.includes(b.branchId);
                    return (
                      <button
                        key={b.branchId}
                        type="button"
                        onClick={() => toggleBranchSelection(b.branchId)}
                        className={`flex items-center gap-2 p-1.5 rounded text-start text-xs transition-colors ${
                          isSelected ? 'bg-purple-100/80 text-purple-900 font-medium' : 'hover:bg-slate-50 text-slate-700'
                        }`}
                      >
                        {isSelected ? (
                          <CheckSquare className="w-3.5 h-3.5 text-purple-700 shrink-0" />
                        ) : (
                          <Square className="w-3.5 h-3.5 text-slate-300 shrink-0" />
                        )}
                        <span className="font-mono text-[10px] font-bold text-purple-700 shrink-0">{b.branchCode || b.branchId}</span>
                        <span className="truncate">{language === 'ar' ? b.branchNameAr : (b.branchNameEn || b.branchNameAr)}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          {/* Action Type */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5 flex items-center gap-1.5">
              <ListTodo className="w-3.5 h-3.5 text-indigo-600" />
              <span>{t.compose.selectAction}</span>
            </label>
            <select
              value={actionId}
              onChange={e => setActionId(e.target.value)}
              required
              className="w-full text-xs bg-slate-50 border border-slate-300 rounded-xl p-2.5 focus:bg-white focus:border-purple-500 focus:ring-1 focus:ring-purple-500 outline-hidden"
            >
              <option value="">{t.compose.selectActionPlaceholder}</option>
              {actionTypes.map(a => (
                <option key={a.actionId} value={a.actionId}>
                  {language === 'ar' ? a.nameAr : a.nameEn} {a.slaHours ? `(${a.slaHours}h SLA)` : ''}
                </option>
              ))}
            </select>
          </div>

          {/* Subject */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">{t.compose.subjectLabel}</label>
            <input
              type="text"
              value={subject}
              onChange={e => setSubject(e.target.value)}
              placeholder={language === 'ar' ? 'مثال: تعميم جرد سوالب شهري أو تعليمات تشغيلية موحدة...' : 'e.g. Monthly Negative Stock Discrepancy Directive...'}
              required
              className="w-full text-xs bg-slate-50 border border-slate-300 rounded-xl p-2.5 focus:bg-white focus:border-purple-500 focus:ring-1 focus:ring-purple-500 outline-hidden"
            />
          </div>

          {/* Directives / Notes */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">{t.compose.notesLabel}</label>
            <textarea
              rows={4}
              value={notes}
              onChange={e => setNotes(e.target.value)}
              placeholder={language === 'ar' ? 'اكتب التوجيهات والتعليمات الموحدة لجميع الفروع...' : 'Write explicit instructions and guidelines for all branches...'}
              required
              className="w-full text-xs bg-slate-50 border border-slate-300 rounded-xl p-3 focus:bg-white focus:border-purple-500 focus:ring-1 focus:ring-purple-500 outline-hidden"
            />
          </div>

          {/* Priority */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">{t.compose.priorityLabel}</label>
            <select
              value={priority}
              onChange={e => setPriority(e.target.value as PriorityLevel)}
              className="w-full text-xs bg-slate-50 border border-slate-300 rounded-xl p-2.5 focus:bg-white focus:border-purple-500 focus:ring-1 focus:ring-purple-500 outline-hidden"
            >
              <option value="normal">{t.priorities.normal}</option>
              <option value="important">{t.priorities.important}</option>
              <option value="urgent">{t.priorities.urgent}</option>
            </select>
          </div>

          {/* Actions */}
          <div className="pt-4 border-t border-slate-100 flex items-center justify-end gap-2.5">
            <button
              type="button"
              onClick={onClose}
              disabled={isBroadcasting}
              className="px-4 py-2 text-xs font-medium text-slate-600 hover:bg-slate-100 rounded-xl transition-colors"
            >
              {t.common.cancel}
            </button>
            <button
              type="submit"
              disabled={isBroadcasting || targetCount === 0}
              className="inline-flex items-center gap-2 px-5 py-2.5 text-xs font-bold text-white bg-purple-600 hover:bg-purple-500 rounded-xl shadow-md disabled:opacity-50 transition-all cursor-pointer"
            >
              {isBroadcasting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>{language === 'ar' ? `جاري بث ${targetCount} طلباً...` : `Broadcasting ${targetCount} requests...`}</span>
                </>
              ) : (
                <>
                  <Send className="w-4 h-4" />
                  <span>
                    {language === 'ar'
                      ? `بث وتعميم الطلب لـ (${targetCount}) فرع الآن`
                      : `Dispatch Broadcast to (${targetCount}) Branches Now`}
                  </span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
