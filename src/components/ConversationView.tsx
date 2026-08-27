import React, { useState, useEffect } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Send,
  Paperclip,
  CheckCircle,
  Archive,
  RotateCcw,
  UserCheck,
  Clock,
  Building2,
  FileText,
  Lock,
  History,
  AlertCircle,
  Download,
  Trash2,
  Loader2,
  MessageSquare,
  ShieldCheck,
  User as UserIcon
} from 'lucide-react';
import { IPTRequest, IPTMessage, InternalNote, AuditLog, User, RequestStatus } from '../types.js';
import { api } from '../api.js';
import { useAuth } from '../context/AuthContext.js';

interface ConversationViewProps {
  requestId: string;
  onBack: () => void;
  users: User[];
  onRefreshList: () => void;
}

export const ConversationView: React.FC<ConversationViewProps> = ({
  requestId,
  onBack,
  users,
  onRefreshList
}) => {
  const { t, language, user: currentUser, isAdmin } = useAuth();
  const isRtl = language === 'ar';

  const [loading, setLoading] = useState(true);
  const [request, setRequest] = useState<IPTRequest | null>(null);
  const [messages, setMessages] = useState<IPTMessage[]>([]);
  const [internalNotes, setInternalNotes] = useState<InternalNote[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLog[]>([]);

  // Active sub-tab: messages / notes / audit / sla
  const [activeSubTab, setActiveSubTab] = useState<'messages' | 'notes' | 'audit'>('messages');

  // Reply state
  const [replyText, setReplyText] = useState('');
  const [replyFiles, setReplyFiles] = useState<File[]>([]);
  const [isSendingReply, setIsSendingReply] = useState(false);
  const [replyError, setReplyError] = useState<string | null>(null);

  // Internal note state
  const [newNoteContent, setNewNoteContent] = useState('');
  const [isAddingNote, setIsAddingNote] = useState(false);

  // Modals state
  const [showReopenModal, setShowReopenModal] = useState(false);
  const [reopenReason, setReopenReason] = useState('');
  const [showReassignModal, setShowReassignModal] = useState(false);
  const [newOwnerId, setNewOwnerId] = useState('');

  // Branch Inbound Reply modal state
  const [showBranchReplyModal, setShowBranchReplyModal] = useState(false);
  const [branchReplyText, setBranchReplyText] = useState('');
  const [branchReplySender, setBranchReplySender] = useState('');
  const [branchReplyFiles, setBranchReplyFiles] = useState<File[]>([]);
  const [isSendingBranchReply, setIsSendingBranchReply] = useState(false);
  const [branchReplySuccess, setBranchReplySuccess] = useState<string | null>(null);

  const loadData = async () => {
    setLoading(true);
    try {
      const data = await api.getRequestDetails(requestId);
      setRequest(data.request);
      setMessages(data.messages);
      setInternalNotes(data.internalNotes);
      setAuditLogs(data.auditLogs);
      if (data.request && !branchReplySender) {
        setBranchReplySender(data.request.branchEmail || `branch.${data.request.branchId || 'main'}@company.com`);
      }
    } catch (err: any) {
      console.error('Failed loading request details:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [requestId]);

  const handleSendReply = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!replyText.trim()) return;

    setIsSendingReply(true);
    setReplyError(null);

    try {
      await api.replyToRequest(requestId, replyText, replyFiles);
      setReplyText('');
      setReplyFiles([]);
      await loadData();
      onRefreshList();
    } catch (err: any) {
      console.error('Reply dispatch failed:', err);
      setReplyError(err.message || 'Failed to dispatch reply');
    } finally {
      setIsSendingReply(false);
    }
  };

  const handleAddNote = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newNoteContent.trim()) return;

    setIsAddingNote(true);
    try {
      await api.addInternalNote(requestId, newNoteContent);
      setNewNoteContent('');
      await loadData();
    } catch (err: any) {
      console.error('Failed adding note:', err);
    } finally {
      setIsAddingNote(false);
    }
  };

  const handleStatusChange = async (newStatus: RequestStatus, reason?: string) => {
    try {
      await api.updateRequestStatus(requestId, { status: newStatus, reason });
      await loadData();
      onRefreshList();
      setShowReopenModal(false);
      setReopenReason('');
    } catch (err: any) {
      alert(err.message || 'Failed to update status');
    }
  };

  const handleReassign = async () => {
    if (!newOwnerId) return;
    try {
      await api.reassignOwner(requestId, newOwnerId);
      await loadData();
      onRefreshList();
      setShowReassignModal(false);
    } catch (err: any) {
      alert(err.message || 'Failed to reassign');
    }
  };

  const handleFileAttach = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      setReplyFiles(prev => [...prev, ...Array.from(e.target.files!)]);
    }
  };

  const handleBranchReplyFileAttach = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      setBranchReplyFiles(prev => [...prev, ...Array.from(e.target.files!)]);
    }
  };

  const handleSendBranchReply = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!branchReplyText.trim()) return;

    setIsSendingBranchReply(true);
    try {
      await api.sendBranchReply(requestId, {
        replyText: branchReplyText.trim(),
        branchEmail: branchReplySender || request?.branchEmail,
        attachments: branchReplyFiles
      });
      setBranchReplyText('');
      setBranchReplyFiles([]);
      setShowBranchReplyModal(false);
      setBranchReplySuccess('تم تسجيل رد الفرع وتحديث حالة الطلب إلى (رد جديد وارد) بنجاح!');
      await loadData();
      onRefreshList();
      setTimeout(() => setBranchReplySuccess(null), 4000);
    } catch (err: any) {
      alert(err.message || 'فشل إرسال رد الفرع');
    } finally {
      setIsSendingBranchReply(false);
    }
  };

  if (loading) {
    return (
      <div className="p-12 text-center text-slate-400 text-xs flex flex-col items-center justify-center space-y-3">
        <Loader2 className="w-8 h-8 animate-spin text-blue-600" />
        <p>{t.common.loading}</p>
      </div>
    );
  }

  if (!request) {
    return (
      <div className="p-12 text-center text-slate-500 text-xs">
        <p>لم يتم العثور على هذا الطلب</p>
        <button onClick={onBack} className="mt-3 text-blue-600 font-semibold underline">
          العودة للقائمة
        </button>
      </div>
    );
  }

  // Calculate timing intervals
  let firstReplyDuration = '-';
  if (request.sentAt && request.firstBranchReplyAt) {
    const mins = Math.max(0, Math.round((new Date(request.firstBranchReplyAt).getTime() - new Date(request.sentAt).getTime()) / (1000 * 60)));
    const hrs = Math.floor(mins / 60);
    const remainingMins = mins % 60;
    firstReplyDuration = hrs > 0 ? `${hrs} ${t.common.hours} ${remainingMins} ${t.common.minutes}` : `${remainingMins} ${t.common.minutes}`;
  }

  let fullResolutionDuration = '-';
  if (request.createdAt && request.closedAt) {
    const hrs = ((new Date(request.closedAt).getTime() - new Date(request.createdAt).getTime()) / (1000 * 3600)).toFixed(1);
    fullResolutionDuration = `${hrs} ${t.common.hours}`;
  }

  return (
    <div className="p-4 sm:p-6 max-w-6xl mx-auto space-y-5">
      {/* Top Navigation & Action Controls */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <button
          onClick={onBack}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-slate-900 transition-colors"
        >
          {isRtl ? <ArrowRight className="w-4 h-4" /> : <ArrowLeft className="w-4 h-4" />}
          <span>{isRtl ? 'العودة لجميع الطلبات' : 'Back to Requests'}</span>
        </button>

        {/* Status Actions Bar */}
        <div className="flex items-center gap-2 flex-wrap">
          {request.status !== 'under_processing' && request.status !== 'completed' && request.status !== 'closed' && (
            <button
              onClick={() => handleStatusChange('under_processing')}
              className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium text-indigo-700 bg-indigo-50 hover:bg-indigo-100 border border-indigo-200 rounded-lg transition-colors"
            >
              <Clock className="w-3.5 h-3.5" />
              <span>{t.conversation.markUnderProcessing}</span>
            </button>
          )}

          {request.status !== 'closed' && (
            <button
              onClick={() => setShowBranchReplyModal(true)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold text-amber-900 bg-amber-50 hover:bg-amber-100 border border-amber-300 rounded-lg transition-colors shadow-2xs"
              title="إرسال أو تسجيل رد وارد من الفرع"
            >
              <Building2 className="w-3.5 h-3.5 text-amber-700" />
              <span>تسجيل رد الفرع 📥</span>
            </button>
          )}

          {request.status !== 'completed' && request.status !== 'closed' && (
            <button
              onClick={() => handleStatusChange('completed')}
              className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium text-emerald-700 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 rounded-lg transition-colors"
            >
              <CheckCircle className="w-3.5 h-3.5" />
              <span>{t.conversation.markCompleted}</span>
            </button>
          )}

          {request.status !== 'closed' && (
            <button
              onClick={() => handleStatusChange('closed')}
              className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 border border-slate-300 rounded-lg transition-colors"
            >
              <Archive className="w-3.5 h-3.5" />
              <span>{t.conversation.closeRequest}</span>
            </button>
          )}

          {request.status === 'closed' && isAdmin && (
            <button
              onClick={() => setShowReopenModal(true)}
              className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium text-purple-700 bg-purple-50 hover:bg-purple-100 border border-purple-200 rounded-lg transition-colors"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>{t.conversation.reopenRequest}</span>
            </button>
          )}

          {isAdmin && (
            <button
              onClick={() => setShowReassignModal(true)}
              className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white hover:bg-slate-50 border border-slate-200 rounded-lg transition-colors"
            >
              <UserCheck className="w-3.5 h-3.5" />
              <span>{t.conversation.reassignOwner}</span>
            </button>
          )}
        </div>
      </div>

      {/* Main Request Meta Header Box */}
      <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-2xs space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-100 pb-4">
          <div>
            <div className="flex items-center gap-3 flex-wrap">
              <span className="font-mono text-base font-extrabold text-blue-600 bg-blue-50 px-3 py-1 rounded-lg border border-blue-100">
                {request.reference}
              </span>
              <h1 className="text-base font-bold text-slate-900">{request.subject}</h1>
            </div>
            <div className="flex items-center gap-2 text-xs text-slate-500 mt-2 flex-wrap">
              <span className="font-semibold text-slate-700 flex items-center gap-1">
                <Building2 className="w-3.5 h-3.5 text-slate-400" />
                {request.branchNameAr}
              </span>
              <span>•</span>
              <span className="text-slate-600">{request.actionNameAr}</span>
              <span>•</span>
              <span className="text-slate-500">
                المالك: <strong className="text-slate-800">{request.ownerName}</strong>
              </span>
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <span
              className={`text-xs font-bold px-3 py-1.5 rounded-full ${
                request.status === 'new_reply'
                  ? 'bg-amber-100 text-amber-900 border border-amber-300'
                  : request.status === 'completed'
                  ? 'bg-emerald-100 text-emerald-800'
                  : request.status === 'closed'
                  ? 'bg-slate-100 text-slate-600'
                  : 'bg-blue-100 text-blue-800'
              }`}
            >
              {t.statuses[request.status] || request.status}
            </span>
          </div>
        </div>

        {/* Timing & SLA Bar */}
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-xs bg-slate-50 p-3 rounded-lg border border-slate-200/60">
          <div>
            <span className="text-slate-400 block">{t.conversation.branchFirstReplyTime}</span>
            <span className="font-bold text-slate-800 font-mono">{firstReplyDuration}</span>
          </div>
          <div>
            <span className="text-slate-400 block">{t.conversation.totalResolutionTime}</span>
            <span className="font-bold text-slate-800 font-mono">{fullResolutionDuration}</span>
          </div>
          <div>
            <span className="text-slate-400 block">{t.common.messagesCount}:</span>
            <span className="font-bold text-slate-800">{messages.length} رسائل</span>
          </div>
        </div>

        {/* Request Sub-tabs (Conversation Timeline vs Internal Notes vs Audit Log) */}
        <div className="flex items-center gap-2 border-b border-slate-200 pt-2">
          <button
            onClick={() => setActiveSubTab('messages')}
            className={`pb-2 px-3 text-xs font-bold border-b-2 transition-colors ${
              activeSubTab === 'messages'
                ? 'border-blue-600 text-blue-600'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            سجل المراسلات والردود ({messages.length})
          </button>

          <button
            onClick={() => setActiveSubTab('notes')}
            className={`pb-2 px-3 text-xs font-bold border-b-2 transition-colors flex items-center gap-1.5 ${
              activeSubTab === 'notes'
                ? 'border-blue-600 text-blue-600'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            <Lock className="w-3 h-3" />
            <span>الملاحظات الداخلية ({internalNotes.length})</span>
          </button>

          <button
            onClick={() => setActiveSubTab('audit')}
            className={`pb-2 px-3 text-xs font-bold border-b-2 transition-colors flex items-center gap-1.5 ${
              activeSubTab === 'audit'
                ? 'border-blue-600 text-blue-600'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            <History className="w-3 h-3" />
            <span>سجل الرقابة والعمليات ({auditLogs.length})</span>
          </button>
        </div>
      </div>

      {/* TAB 1: CONVERSATION TIMELINE */}
      {activeSubTab === 'messages' && (
        <div className="space-y-4">
          <div className="space-y-4">
            {messages.length === 0 ? (
              <div className="bg-white rounded-xl border border-slate-200 p-8 text-center text-slate-400 text-xs">
                {t.conversation.noMessages}
              </div>
            ) : (
              messages.map((msg, index) => {
                const isIncoming = msg.direction === 'incoming';
                return (
                  <div
                    key={msg.messageInternalId || index}
                    className={`rounded-xl border p-4 sm:p-5 transition-all shadow-2xs ${
                      isIncoming
                        ? 'bg-amber-50/40 border-amber-200/80 ms-0 sm:me-12'
                        : 'bg-white border-blue-100 me-0 sm:ms-12'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-3 border-b border-slate-100 pb-3">
                      <div className="flex items-center gap-3">
                        <div
                          className={`w-8 h-8 rounded-full flex items-center justify-center font-bold text-xs ${
                            isIncoming
                              ? 'bg-amber-500 text-white'
                              : 'bg-blue-600 text-white'
                          }`}
                        >
                          {isIncoming ? '🏢' : '📤'}
                        </div>
                        <div>
                          <div className="text-xs font-bold text-slate-900">
                            {isIncoming ? `${t.conversation.branchReplyReceived}: ${request.branchNameAr}` : `IPT: ${msg.senderName || request.ownerName}`}
                          </div>
                          <div className="text-[11px] text-slate-400 font-mono">
                            {msg.from}
                          </div>
                        </div>
                      </div>

                      <div className="text-end">
                        <span className="text-[11px] text-slate-400 block font-mono">
                          {new Date(msg.sentAt || msg.receivedAt || Date.now()).toLocaleDateString(language === 'ar' ? 'ar-SA' : 'en-US', {
                            month: 'short',
                            day: 'numeric',
                            hour: '2-digit',
                            minute: '2-digit'
                          })}
                        </span>
                      </div>
                    </div>

                    {/* Email Message-ID & In-Reply-To Real Header Info */}
                    <div className="my-2 py-1.5 px-2.5 bg-slate-50 border border-slate-200/60 rounded-md text-[10px] text-slate-500 font-mono break-all space-y-0.5">
                      <div><strong className="text-slate-600">Message-ID:</strong> {msg.internetMessageId}</div>
                      {msg.inReplyTo && (
                        <div><strong className="text-slate-600">In-Reply-To:</strong> {msg.inReplyTo}</div>
                      )}
                    </div>

                    {/* Message Body */}
                    <div className="py-3 text-xs text-slate-800 whitespace-pre-wrap leading-relaxed">
                      {msg.textBody}
                    </div>

                    {/* Attachments if any */}
                    {msg.attachments && msg.attachments.length > 0 && (
                      <div className="mt-3 pt-3 border-t border-slate-100 space-y-2">
                        <div className="text-[11px] font-bold text-slate-600 flex items-center gap-1">
                          <Paperclip className="w-3 h-3" />
                          <span>المرفقات ({msg.attachments.length}):</span>
                        </div>
                        <div className="flex flex-wrap gap-2">
                          {msg.attachments.map(att => (
                            <a
                              key={att.attachmentId}
                              href={`/api/attachments/${att.attachmentId}/download`}
                              download={att.filename}
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-800 rounded-lg text-xs font-medium transition-colors border border-slate-200"
                            >
                              <FileText className="w-3.5 h-3.5 text-blue-600" />
                              <span>{att.filename}</span>
                              <Download className="w-3 h-3 text-slate-500 ms-1" />
                            </a>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                );
              })
            )}
          </div>

          {/* Reply Composer Box */}
          {request.status !== 'closed' ? (
            <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-bold text-slate-900 flex items-center gap-1.5">
                  <Send className="w-3.5 h-3.5 text-blue-600" />
                  <span>{t.conversation.replyToBranch}</span>
                </h3>
                <span className="text-[11px] text-slate-400">
                  سيتم الإرسال عبر البريد المركزي مع الحفاظ على Thread Headers
                </span>
              </div>

              {replyError && (
                <div className="p-3 bg-red-50 border border-red-200 rounded-lg text-xs text-red-800 flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 text-red-600" />
                  <span>{replyError}</span>
                </div>
              )}

              <form onSubmit={handleSendReply} className="space-y-3">
                <textarea
                  id="textarea-reply"
                  rows={4}
                  value={replyText}
                  onChange={e => setReplyText(e.target.value)}
                  placeholder={t.conversation.replyPlaceholder}
                  required
                  className="w-full text-xs bg-slate-50 border border-slate-200 rounded-lg p-3 text-slate-900 focus:bg-white focus:border-blue-600 focus:ring-1 focus:ring-blue-600"
                />

                {/* Attachments input */}
                <div className="flex items-center justify-between flex-wrap gap-2">
                  <label className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-lg cursor-pointer transition-colors">
                    <Paperclip className="w-3.5 h-3.5 text-slate-500" />
                    <span>إرفاق ملفات للرد</span>
                    <input
                      type="file"
                      multiple
                      onChange={handleFileAttach}
                      className="hidden"
                    />
                  </label>

                  <button
                    id="btn-send-reply"
                    type="submit"
                    disabled={isSendingReply}
                    className="inline-flex items-center gap-1.5 px-5 py-2 text-xs font-bold text-white bg-blue-600 hover:bg-blue-500 rounded-lg shadow-sm transition-all disabled:opacity-50"
                  >
                    {isSendingReply ? (
                      <>
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        <span>جاري إرسال الرد...</span>
                      </>
                    ) : (
                      <>
                        <Send className="w-3.5 h-3.5" />
                        <span>{t.conversation.sendReply}</span>
                      </>
                    )}
                  </button>
                </div>

                {replyFiles.length > 0 && (
                  <div className="flex flex-wrap gap-2 pt-2">
                    {replyFiles.map((file, idx) => (
                      <div
                        key={idx}
                        className="inline-flex items-center gap-1.5 bg-slate-100 px-2.5 py-1 rounded-md text-xs text-slate-800"
                      >
                        <FileText className="w-3 h-3 text-blue-600" />
                        <span>{file.name}</span>
                        <button
                          type="button"
                          onClick={() => setReplyFiles(prev => prev.filter((_, i) => i !== idx))}
                          className="text-red-500 hover:text-red-700 ms-1"
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </form>
            </div>
          ) : (
            <div className="bg-slate-100 rounded-xl p-4 text-center text-xs text-slate-600">
              هذا الطلب مغلق ومؤرشف. لإرسال رد جديد يرجى من المسؤول إعادة فتح الطلب أولاً.
            </div>
          )}
        </div>
      )}

      {/* TAB 2: INTERNAL NOTES */}
      {activeSubTab === 'notes' && (
        <div className="bg-white rounded-xl border border-slate-200 p-5 space-y-4 shadow-2xs">
          <div>
            <h3 className="text-xs font-bold text-slate-900 flex items-center gap-1.5">
              <Lock className="w-3.5 h-3.5 text-amber-600" />
              <span>{t.conversation.addInternalNote}</span>
            </h3>
            <p className="text-[11px] text-slate-500 mt-0.5">
              {t.conversation.notePlaceholder}
            </p>
          </div>

          <form onSubmit={handleAddNote} className="space-y-3">
            <textarea
              rows={3}
              value={newNoteContent}
              onChange={e => setNewNoteContent(e.target.value)}
              placeholder="اكتب ملاحظة داخلية لفريق العمل..."
              required
              className="w-full text-xs bg-slate-50 border border-slate-200 rounded-lg p-3 text-slate-900 focus:bg-white focus:border-blue-600"
            />
            <button
              type="submit"
              disabled={isAddingNote}
              className="px-4 py-2 text-xs font-semibold text-white bg-slate-800 hover:bg-slate-700 rounded-lg transition-colors"
            >
              {isAddingNote ? 'جاري الحفظ...' : t.conversation.saveNote}
            </button>
          </form>

          <div className="divide-y divide-slate-100 pt-4">
            {internalNotes.length === 0 ? (
              <p className="text-center py-6 text-slate-400 text-xs">لا توجد ملاحظات داخلية مسجلة</p>
            ) : (
              internalNotes.map(n => (
                <div key={n.noteId} className="py-3 space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-bold text-slate-800">{n.userName}</span>
                    <span className="text-[10px] text-slate-400">
                      {new Date(n.createdAt).toLocaleString()}
                    </span>
                  </div>
                  <p className="text-xs text-slate-700 whitespace-pre-wrap">{n.content}</p>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* TAB 3: AUDIT TRAIL */}
      {activeSubTab === 'audit' && (
        <div className="bg-white rounded-xl border border-slate-200 p-5 space-y-3 shadow-2xs">
          <h3 className="text-xs font-bold text-slate-900">سجل التغييرات الكامل للطلب</h3>
          <div className="divide-y divide-slate-100">
            {auditLogs.map(log => (
              <div key={log.auditId} className="py-2.5 text-xs flex items-start justify-between gap-4">
                <div>
                  <div className="font-semibold text-slate-800">{log.action}</div>
                  <div className="text-[11px] text-slate-500 mt-0.5">{log.details}</div>
                  {log.oldValue && log.newValue && (
                    <div className="text-[10px] text-slate-400 mt-0.5 font-mono">
                      {log.oldValue} → {log.newValue}
                    </div>
                  )}
                </div>
                <div className="text-end shrink-0">
                  <span className="text-[11px] font-medium text-slate-700 block">{log.performedByName}</span>
                  <span className="text-[10px] text-slate-400 block font-mono">
                    {new Date(log.timestamp).toLocaleTimeString()}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Reopen Modal */}
      {showReopenModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-xl p-5 max-w-md w-full space-y-3 shadow-xl">
            <h3 className="text-sm font-bold text-slate-900">{t.conversation.reopenRequest}</h3>
            <p className="text-xs text-slate-500">{t.conversation.reopenReason}</p>
            <textarea
              rows={3}
              value={reopenReason}
              onChange={e => setReopenReason(e.target.value)}
              placeholder="اكتب سبب إعادة الفتح..."
              required
              className="w-full text-xs bg-slate-50 border border-slate-200 rounded-lg p-2.5"
            />
            <div className="flex justify-end gap-2 pt-2">
              <button
                onClick={() => setShowReopenModal(false)}
                className="px-3 py-1.5 text-xs text-slate-600 hover:bg-slate-100 rounded-lg"
              >
                {t.common.cancel}
              </button>
              <button
                onClick={() => handleStatusChange('reopened', reopenReason)}
                disabled={!reopenReason.trim()}
                className="px-4 py-1.5 text-xs font-semibold text-white bg-purple-600 hover:bg-purple-500 rounded-lg disabled:opacity-50"
              >
                تأكيد إعادة الفتح
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Reassign Modal */}
      {showReassignModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-xl p-5 max-w-md w-full space-y-3 shadow-xl">
            <h3 className="text-sm font-bold text-slate-900">{t.conversation.reassignOwner}</h3>
            <p className="text-xs text-slate-500">{t.conversation.newOwner}</p>
            <select
              value={newOwnerId}
              onChange={e => setNewOwnerId(e.target.value)}
              className="w-full text-xs bg-slate-50 border border-slate-200 rounded-lg p-2.5"
            >
              <option value="">-- اختر الموظف الجديد --</option>
              {users.filter(u => u.active).map(u => (
                <option key={u.userId} value={u.userId}>
                  {u.fullName} ({u.email})
                </option>
              ))}
            </select>
            <div className="flex justify-end gap-2 pt-2">
              <button
                onClick={() => setShowReassignModal(false)}
                className="px-3 py-1.5 text-xs text-slate-600 hover:bg-slate-100 rounded-lg"
              >
                {t.common.cancel}
              </button>
              <button
                onClick={handleReassign}
                disabled={!newOwnerId}
                className="px-4 py-1.5 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-500 rounded-lg disabled:opacity-50"
              >
                تأكيد نقل الملكية
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Branch Reply Inbound Modal */}
      {showBranchReplyModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl p-5 max-w-lg w-full space-y-4 shadow-2xl border border-slate-200">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                <Building2 className="w-4 h-4 text-amber-600" />
                <span>إرسال رد رسمي باسم الفرع: {request.branchNameAr}</span>
              </h3>
              <button
                onClick={() => setShowBranchReplyModal(false)}
                className="text-xs text-slate-400 hover:text-slate-600 font-bold"
              >
                ✕
              </button>
            </div>

            <div className="p-3 bg-amber-50/60 rounded-xl border border-amber-200 text-xs space-y-1">
              <div><strong className="text-amber-950">الطلب:</strong> {request.reference} - {request.subject}</div>
              <div><strong className="text-amber-950">الفرع:</strong> {request.branchNameAr} ({request.branchId})</div>
            </div>

            <form onSubmit={handleSendBranchReply} className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">البريد الإلكتروني للفرع المُرسل:</label>
                <input
                  type="email"
                  value={branchReplySender}
                  onChange={e => setBranchReplySender(e.target.value)}
                  placeholder="branch.email@domain.com"
                  className="w-full text-xs bg-slate-50 border border-slate-200 rounded-lg p-2.5 text-slate-900 font-mono focus:bg-white focus:border-amber-600"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">نص الرد من الفرع:</label>
                <textarea
                  rows={4}
                  value={branchReplyText}
                  onChange={e => setBranchReplyText(e.target.value)}
                  placeholder="اكتب تفاصيل وإفادة الفرع، رقم المعاملة، أو المستندات المرفقة..."
                  required
                  className="w-full text-xs bg-slate-50 border border-slate-200 rounded-lg p-3 text-slate-900 focus:bg-white focus:border-amber-600"
                />
              </div>

              {/* Attachments */}
              <div>
                <label className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-lg cursor-pointer transition-colors">
                  <Paperclip className="w-3.5 h-3.5 text-slate-500" />
                  <span>إرفاق مستندات الفرع (PDF/صور/ملفات)</span>
                  <input
                    type="file"
                    multiple
                    onChange={handleBranchReplyFileAttach}
                    className="hidden"
                  />
                </label>

                {branchReplyFiles.length > 0 && (
                  <div className="flex flex-wrap gap-2 pt-2">
                    {branchReplyFiles.map((file, idx) => (
                      <div
                        key={idx}
                        className="inline-flex items-center gap-1.5 bg-slate-100 px-2.5 py-1 rounded-md text-xs text-slate-800"
                      >
                        <FileText className="w-3 h-3 text-amber-600" />
                        <span>{file.name}</span>
                        <button
                          type="button"
                          onClick={() => setBranchReplyFiles(prev => prev.filter((_, i) => i !== idx))}
                          className="text-red-500 hover:text-red-700 ms-1"
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setShowBranchReplyModal(false)}
                  className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-lg"
                >
                  {t.common.cancel}
                </button>
                <button
                  type="submit"
                  disabled={isSendingBranchReply || !branchReplyText.trim()}
                  className="px-5 py-2 text-xs font-bold text-white bg-amber-600 hover:bg-amber-500 rounded-lg disabled:opacity-50 inline-flex items-center gap-1.5 shadow-2xs transition-colors"
                >
                  {isSendingBranchReply && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  <span>تأكيد تسجيل رد الفرع</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
