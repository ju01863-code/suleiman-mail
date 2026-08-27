import React, { useState } from 'react';
import {
  X,
  Send,
  Paperclip,
  Building2,
  ListTodo,
  AlertCircle,
  FileText,
  Trash2,
  CheckCircle2,
  Loader2
} from 'lucide-react';
import { Branch, ActionType, PriorityLevel, IPTRequest } from '../types.js';
import { api } from '../api.js';
import { useAuth } from '../context/AuthContext.js';

interface ComposeModalProps {
  isOpen: boolean;
  onClose: () => void;
  branches: Branch[];
  actionTypes: ActionType[];
  onSuccess: (request: IPTRequest) => void;
}

export const ComposeModal: React.FC<ComposeModalProps> = ({
  isOpen,
  onClose,
  branches,
  actionTypes,
  onSuccess
}) => {
  const { t, language, user } = useAuth();
  const [branchId, setBranchId] = useState('');
  const [actionId, setActionId] = useState('');
  const [subject, setSubject] = useState('');
  const [notes, setNotes] = useState('');
  const [priority, setPriority] = useState<PriorityLevel>('normal');
  const [attachments, setAttachments] = useState<File[]>([]);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      const newFiles = Array.from(e.target.files);
      setAttachments(prev => [...prev, ...newFiles]);
    }
  };

  const removeFile = (index: number) => {
    setAttachments(prev => prev.filter((_, i) => i !== index));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!branchId) {
      setErrorMessage(t.compose.selectBranchPlaceholder);
      return;
    }
    if (!actionId) {
      setErrorMessage(t.compose.selectActionPlaceholder);
      return;
    }
    if (!subject.trim()) {
      setErrorMessage(language === 'ar' ? 'يرجى كتابة موضوع الطلب' : 'Please provide a subject');
      return;
    }
    if (!notes.trim()) {
      setErrorMessage(language === 'ar' ? 'يرجى كتابة نص الطلب والتوجيهات' : 'Please enter request directives');
      return;
    }

    setIsSubmitting(true);
    setErrorMessage(null);

    try {
      const res = await api.createRequest({
        branchId,
        actionId,
        subject,
        notes,
        priority,
        attachments
      });

      onSuccess(res.request);
      onClose();
    } catch (err: any) {
      console.error('Failed creating and dispatching request:', err);
      setErrorMessage(err.message || t.common.error);
    } finally {
      setIsSubmitting(false);
    }
  };

  const selectedBranch = branches.find(b => b.branchId === branchId);

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl max-w-2xl w-full overflow-hidden animate-in fade-in zoom-in-95 duration-150">
        {/* Header */}
        <div className="bg-slate-900 text-white px-6 py-4 flex items-center justify-between">
          <div>
            <h2 className="text-base font-bold tracking-tight">{t.compose.title}</h2>
            <p className="text-xs text-slate-400 mt-0.5">{t.compose.subtitle}</p>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-white rounded-lg transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Error notification banner if any */}
        {errorMessage && (
          <div className="mx-6 mt-4 p-3 bg-red-50 border border-red-200 rounded-lg flex items-start gap-2.5 text-xs text-red-800">
            <AlertCircle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
            <div className="flex-1 font-medium">{errorMessage}</div>
          </div>
        )}

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {/* Branch & Action row */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5 flex items-center gap-1.5">
                <Building2 className="w-3.5 h-3.5 text-blue-600" />
                <span>{t.compose.selectBranch}</span>
              </label>
              <select
                id="select-branch"
                value={branchId}
                onChange={e => setBranchId(e.target.value)}
                required
                className="w-full text-xs bg-slate-50 border border-slate-300 rounded-lg p-2.5 text-slate-900 focus:bg-white focus:border-blue-600 focus:ring-1 focus:ring-blue-600"
              >
                <option value="">{t.compose.selectBranchPlaceholder}</option>
                {branches.filter(b => b.active).map(b => (
                  <option key={b.branchId} value={b.branchId}>
                    {language === 'ar' ? b.branchNameAr : b.branchNameEn} {b.branchEmail ? `(${b.branchEmail})` : ''}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5 flex items-center gap-1.5">
                <ListTodo className="w-3.5 h-3.5 text-indigo-600" />
                <span>{t.compose.selectAction}</span>
              </label>
              <select
                id="select-action-type"
                value={actionId}
                onChange={e => setActionId(e.target.value)}
                required
                className="w-full text-xs bg-slate-50 border border-slate-300 rounded-lg p-2.5 text-slate-900 focus:bg-white focus:border-blue-600 focus:ring-1 focus:ring-blue-600"
              >
                <option value="">{t.compose.selectActionPlaceholder}</option>
                {actionTypes.filter(a => a.active).map(a => (
                  <option key={a.actionId} value={a.actionId}>
                    {language === 'ar' ? a.nameAr : a.nameEn}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Subject & Priority */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                {t.compose.subjectLabel}
              </label>
              <input
                id="input-subject"
                type="text"
                value={subject}
                onChange={e => setSubject(e.target.value)}
                placeholder={t.compose.subjectPlaceholder}
                required
                className="w-full text-xs bg-slate-50 border border-slate-300 rounded-lg p-2.5 text-slate-900 focus:bg-white focus:border-blue-600 focus:ring-1 focus:ring-blue-600"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                {t.compose.priorityLabel}
              </label>
              <select
                id="select-priority"
                value={priority}
                onChange={e => setPriority(e.target.value as PriorityLevel)}
                className="w-full text-xs bg-slate-50 border border-slate-300 rounded-lg p-2.5 text-slate-900 focus:bg-white focus:border-blue-600 focus:ring-1 focus:ring-blue-600"
              >
                <option value="normal">{t.priorities.normal}</option>
                <option value="important">{t.priorities.important}</option>
                <option value="urgent">{t.priorities.urgent}</option>
              </select>
            </div>
          </div>

          {/* Directives / Notes */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              {t.compose.notesLabel}
            </label>
            <textarea
              id="textarea-notes"
              rows={5}
              value={notes}
              onChange={e => setNotes(e.target.value)}
              placeholder={t.compose.notesPlaceholder}
              required
              className="w-full text-xs bg-slate-50 border border-slate-300 rounded-lg p-3 text-slate-900 focus:bg-white focus:border-blue-600 focus:ring-1 focus:ring-blue-600"
            />
          </div>

          {/* Attachments Section */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5 flex items-center justify-between">
              <span className="flex items-center gap-1.5">
                <Paperclip className="w-3.5 h-3.5 text-slate-500" />
                <span>{t.common.attachments}</span>
              </span>
              <span className="text-[11px] text-slate-400">
                Excel, PDF, Word, CSV, Images
              </span>
            </label>

            <div className="border-2 border-dashed border-slate-300 hover:border-blue-500 rounded-xl p-4 text-center cursor-pointer transition-colors bg-slate-50 relative">
              <input
                type="file"
                multiple
                onChange={handleFileChange}
                className="absolute inset-0 opacity-0 cursor-pointer w-full h-full"
              />
              <Paperclip className="w-6 h-6 mx-auto text-slate-400 mb-1" />
              <p className="text-xs text-slate-600 font-medium">{t.common.dragFiles}</p>
            </div>

            {attachments.length > 0 && (
              <div className="mt-2 space-y-1.5">
                {attachments.map((file, idx) => (
                  <div
                    key={idx}
                    className="flex items-center justify-between bg-slate-100 px-3 py-1.5 rounded-lg text-xs"
                  >
                    <div className="flex items-center gap-2 truncate">
                      <FileText className="w-3.5 h-3.5 text-blue-600 shrink-0" />
                      <span className="truncate text-slate-800 font-medium">{file.name}</span>
                      <span className="text-[10px] text-slate-400">
                        ({(file.size / 1024).toFixed(1)} KB)
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => removeFile(idx)}
                      className="text-red-500 hover:text-red-700 p-1"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Footer note */}
          <div className="p-3 bg-blue-50/70 border border-blue-200/80 rounded-lg text-[11px] text-blue-900 flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-blue-600 shrink-0" />
            <div>{t.compose.referenceNote}</div>
          </div>

          {/* Action Buttons */}
          <div className="pt-3 border-t border-slate-100 flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              disabled={isSubmitting}
              className="px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100 rounded-lg transition-colors"
            >
              {t.common.cancel}
            </button>
            <button
              id="btn-submit-request"
              type="submit"
              disabled={isSubmitting}
              className="inline-flex items-center gap-2 px-5 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-500 rounded-lg shadow-sm transition-all disabled:opacity-50"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>{t.compose.sendingInProgress}</span>
                </>
              ) : (
                <>
                  <Send className="w-4 h-4" />
                  <span>{t.compose.sendButton}</span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
