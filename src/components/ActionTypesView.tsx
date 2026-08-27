import React, { useState } from 'react';
import { ListTodo, Plus, Edit2, CheckCircle2, XCircle, Clock, X, Loader2 } from 'lucide-react';
import { ActionType } from '../types.js';
import { api } from '../api.js';
import { useAuth } from '../context/AuthContext.js';

interface ActionTypesViewProps {
  actionTypes: ActionType[];
  onRefresh: () => void;
}

export const ActionTypesView: React.FC<ActionTypesViewProps> = ({ actionTypes, onRefresh }) => {
  const { t, language } = useAuth();
  const [showModal, setShowModal] = useState(false);
  const [editingAction, setEditingAction] = useState<ActionType | null>(null);

  // Form state
  const [code, setCode] = useState('');
  const [nameAr, setNameAr] = useState('');
  const [nameEn, setNameEn] = useState('');
  const [slaHours, setSlaHours] = useState(24);
  const [description, setDescription] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleOpenAdd = () => {
    setEditingAction(null);
    setCode('');
    setNameAr('');
    setNameEn('');
    setSlaHours(24);
    setDescription('');
    setShowModal(true);
  };

  const handleOpenEdit = (a: ActionType) => {
    setEditingAction(a);
    setCode(a.code);
    setNameAr(a.nameAr);
    setNameEn(a.nameEn);
    setSlaHours(a.slaHours || 24);
    setDescription(a.description || '');
    setShowModal(true);
  };

  const handleToggleActive = async (a: ActionType) => {
    try {
      await api.updateActionType(a.actionId, { active: !a.active });
      onRefresh();
    } catch (err: any) {
      alert(err.message || 'Failed updating action');
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    try {
      if (editingAction) {
        await api.updateActionType(editingAction.actionId, {
          code,
          nameAr,
          nameEn,
          slaHours: Number(slaHours),
          description
        });
      } else {
        await api.addActionType({
          code,
          nameAr,
          nameEn,
          slaHours: Number(slaHours),
          description,
          active: true
        });
      }
      onRefresh();
      setShowModal(false);
    } catch (err: any) {
      alert(err.message || 'Failed saving action type');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="p-6 max-w-6xl mx-auto space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-lg font-bold text-slate-900">{t.nav.actionTypes}</h1>
          <p className="text-xs text-slate-500 mt-0.5">
            أنواع وتصنيفات طلبات ومعاملات الفروع (IPT Actions) مع حدود الـ SLA
          </p>
        </div>

        <button
          onClick={handleOpenAdd}
          className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-500 rounded-lg shadow-2xs"
        >
          <Plus className="w-4 h-4" />
          <span>إضافة نوع طلب جديد</span>
        </button>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 shadow-2xs overflow-hidden">
        <table className="w-full text-xs text-start">
          <thead>
            <tr className="bg-slate-50 border-b border-slate-200 text-slate-600 font-semibold">
              <th className="py-3 px-4 text-start">الكود</th>
              <th className="py-3 px-4 text-start">الاسم بالعربية</th>
              <th className="py-3 px-4 text-start">الاسم بالإنجليزية</th>
              <th className="py-3 px-4 text-start">زمن الـ SLA المستهدف</th>
              <th className="py-3 px-4 text-start">الحالة</th>
              <th className="py-3 px-4 text-center">الإجراءات</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {actionTypes.map(a => (
              <tr key={a.actionId} className="hover:bg-slate-50">
                <td className="py-3 px-4 font-mono font-bold text-slate-700">{a.code}</td>
                <td className="py-3 px-4 font-bold text-slate-900">{a.nameAr}</td>
                <td className="py-3 px-4 text-slate-600">{a.nameEn}</td>
                <td className="py-3 px-4">
                  <span className="inline-flex items-center gap-1 font-mono text-slate-700 bg-slate-100 px-2 py-0.5 rounded-md">
                    <Clock className="w-3 h-3 text-slate-500" />
                    <span>{a.slaHours} {t.common.hours}</span>
                  </span>
                </td>
                <td className="py-3 px-4">
                  <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                    a.active ? 'bg-emerald-100 text-emerald-800' : 'bg-red-100 text-red-800'
                  }`}>
                    {a.active ? 'نشط' : 'معطل'}
                  </span>
                </td>
                <td className="py-3 px-4 text-center">
                  <div className="inline-flex items-center gap-1.5">
                    <button
                      onClick={() => handleOpenEdit(a)}
                      className="p-1 text-slate-500 hover:text-blue-600"
                    >
                      <Edit2 className="w-3.5 h-3.5" />
                    </button>
                    <button
                      onClick={() => handleToggleActive(a)}
                      className={`p-1 ${a.active ? 'text-red-500 hover:text-red-700' : 'text-emerald-500 hover:text-emerald-700'}`}
                    >
                      {a.active ? <XCircle className="w-3.5 h-3.5" /> : <CheckCircle2 className="w-3.5 h-3.5" />}
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-xl p-5 max-w-md w-full space-y-4 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-sm font-bold text-slate-900">
                {editingAction ? 'تعديل نوع الطلب' : 'إضافة نوع طلب جديد'}
              </h3>
              <button onClick={() => setShowModal(false)} className="text-slate-400 hover:text-slate-600">
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">كود الإجراء</label>
                <input
                  type="text"
                  value={code}
                  onChange={e => setCode(e.target.value)}
                  required
                  placeholder="ACT-01"
                  className="w-full text-xs bg-slate-50 border border-slate-200 rounded-lg p-2 font-mono"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">الاسم بالعربية</label>
                <input
                  type="text"
                  value={nameAr}
                  onChange={e => setNameAr(e.target.value)}
                  required
                  className="w-full text-xs bg-slate-50 border border-slate-200 rounded-lg p-2"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">الاسم بالإنجليزية</label>
                <input
                  type="text"
                  value={nameEn}
                  onChange={e => setNameEn(e.target.value)}
                  required
                  className="w-full text-xs bg-slate-50 border border-slate-200 rounded-lg p-2"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">زمن الإنجاز المستهدف SLA (بالساعات)</label>
                <input
                  type="number"
                  value={slaHours}
                  onChange={e => setSlaHours(Number(e.target.value))}
                  required
                  min={1}
                  className="w-full text-xs bg-slate-50 border border-slate-200 rounded-lg p-2 font-mono"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">الوصف</label>
                <textarea
                  rows={2}
                  value={description}
                  onChange={e => setDescription(e.target.value)}
                  className="w-full text-xs bg-slate-50 border border-slate-200 rounded-lg p-2"
                />
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="px-3 py-1.5 text-xs text-slate-600 hover:bg-slate-100 rounded-lg"
                >
                  {t.common.cancel}
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="px-4 py-1.5 text-xs font-bold text-white bg-blue-600 hover:bg-blue-500 rounded-lg disabled:opacity-50 inline-flex items-center gap-1.5"
                >
                  {isSubmitting && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  <span>{editingAction ? 'حفظ التعديلات' : 'إضافة'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
