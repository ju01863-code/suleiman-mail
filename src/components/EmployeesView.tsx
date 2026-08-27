import React, { useState } from 'react';
import {
  Users,
  Plus,
  Edit2,
  KeyRound,
  UserX,
  UserCheck,
  CheckCircle2,
  AlertCircle,
  Loader2,
  X
} from 'lucide-react';
import { User } from '../types.js';
import { api } from '../api.js';
import { useAuth } from '../context/AuthContext.js';

interface EmployeesViewProps {
  users: User[];
  onRefresh: () => void;
}

export const EmployeesView: React.FC<EmployeesViewProps> = ({ users, onRefresh }) => {
  const { t, language } = useAuth();
  const [showAddModal, setShowAddModal] = useState(false);
  const [editingUser, setEditingUser] = useState<User | null>(null);

  // Form state
  const [email, setEmail] = useState('');
  const [fullName, setFullName] = useState('');
  const [password, setPassword] = useState('');
  const [employeeCode, setEmployeeCode] = useState('');
  const [phone, setPhone] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Filter only employees
  const employees = users.filter(u => u.role === 'employee');

  const handleOpenAdd = () => {
    setEditingUser(null);
    setEmail('');
    setFullName('');
    setPassword('');
    setEmployeeCode('');
    setPhone('');
    setErrorMsg(null);
    setShowAddModal(true);
  };

  const handleOpenEdit = (emp: User) => {
    setEditingUser(emp);
    setEmail(emp.email);
    setFullName(emp.fullName);
    setPassword('');
    setEmployeeCode(emp.employeeCode || '');
    setPhone(emp.phone || '');
    setErrorMsg(null);
    setShowAddModal(true);
  };

  const handleToggleActive = async (emp: User) => {
    try {
      await api.updateUser(emp.userId, { active: !emp.active });
      onRefresh();
    } catch (err: any) {
      alert(err.message || 'Failed updating status');
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    setErrorMsg(null);

    try {
      if (editingUser) {
        await api.updateUser(editingUser.userId, {
          email,
          fullName,
          employeeCode,
          phone,
          ...(password ? { password } : {})
        });
      } else {
        if (!password) {
          setErrorMsg('يرجى تحديد كلمة مرور للموظف الجديد');
          setIsSubmitting(false);
          return;
        }
        await api.createUser({
          email,
          fullName,
          password,
          role: 'employee',
          employeeCode,
          phone
        });
      }
      onRefresh();
      setShowAddModal(false);
    } catch (err: any) {
      setErrorMsg(err.message || 'Operation failed');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="p-6 max-w-6xl mx-auto space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-lg font-bold text-slate-900">{t.nav.employees}</h1>
          <p className="text-xs text-slate-500 mt-0.5">
            إدارة موظفي فريق معالجة ومتابعة البريد (IPT) وصلاحياتهم
          </p>
        </div>

        <button
          onClick={handleOpenAdd}
          className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-500 rounded-lg shadow-2xs"
        >
          <Plus className="w-4 h-4" />
          <span>إضافة موظف جديد</span>
        </button>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 shadow-2xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-xs text-start">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-slate-600 font-semibold">
                <th className="py-3 px-4 text-start">كود الموظف</th>
                <th className="py-3 px-4 text-start">الاسم الكامل</th>
                <th className="py-3 px-4 text-start">البريد الإلكتروني</th>
                <th className="py-3 px-4 text-start">الهاتف</th>
                <th className="py-3 px-4 text-start">الحالة</th>
                <th className="py-3 px-4 text-center">الإجراءات</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {employees.map(emp => (
                <tr key={emp.userId} className="hover:bg-slate-50">
                  <td className="py-3 px-4 font-mono font-bold text-slate-600">
                    {emp.employeeCode || '-'}
                  </td>
                  <td className="py-3 px-4 font-bold text-slate-900">{emp.fullName}</td>
                  <td className="py-3 px-4 text-slate-600 font-mono">{emp.email}</td>
                  <td className="py-3 px-4 text-slate-500">{emp.phone || '-'}</td>
                  <td className="py-3 px-4">
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                        emp.active ? 'bg-emerald-100 text-emerald-800' : 'bg-red-100 text-red-800'
                      }`}
                    >
                      {emp.active ? 'نشط' : 'معطل'}
                    </span>
                  </td>
                  <td className="py-3 px-4 text-center">
                    <div className="inline-flex items-center gap-2">
                      <button
                        onClick={() => handleOpenEdit(emp)}
                        className="p-1 text-slate-500 hover:text-blue-600"
                        title="تعديل"
                      >
                        <Edit2 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={() => handleToggleActive(emp)}
                        className={`p-1 ${emp.active ? 'text-red-500 hover:text-red-700' : 'text-emerald-500 hover:text-emerald-700'}`}
                        title={emp.active ? 'تعطيل' : 'تفعيل'}
                      >
                        {emp.active ? <UserX className="w-3.5 h-3.5" /> : <UserCheck className="w-3.5 h-3.5" />}
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-xl p-5 max-w-md w-full space-y-4 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-sm font-bold text-slate-900">
                {editingUser ? 'تعديل بيانات موظف' : 'إضافة موظف جديد لفريق IPT'}
              </h3>
              <button onClick={() => setShowAddModal(false)} className="text-slate-400 hover:text-slate-600">
                <X className="w-4 h-4" />
              </button>
            </div>

            {errorMsg && (
              <div className="p-2.5 bg-red-50 text-red-800 rounded-lg text-xs flex items-center gap-2">
                <AlertCircle className="w-4 h-4 text-red-600" />
                <span>{errorMsg}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">الاسم الكامل</label>
                <input
                  type="text"
                  value={fullName}
                  onChange={e => setFullName(e.target.value)}
                  required
                  className="w-full text-xs bg-slate-50 border border-slate-200 rounded-lg p-2"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">البريد الإلكتروني</label>
                <input
                  type="email"
                  value={email}
                  onChange={e => setEmail(e.target.value)}
                  required
                  className="w-full text-xs bg-slate-50 border border-slate-200 rounded-lg p-2"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  {editingUser ? 'كلمة المرور (اتركها فارغة إن لم ترغب بتغييرها)' : 'كلمة المرور الأولية'}
                </label>
                <input
                  type="password"
                  value={password}
                  onChange={e => setPassword(e.target.value)}
                  className="w-full text-xs bg-slate-50 border border-slate-200 rounded-lg p-2"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">كود الموظف</label>
                  <input
                    type="text"
                    value={employeeCode}
                    onChange={e => setEmployeeCode(e.target.value)}
                    placeholder="IPT-001"
                    className="w-full text-xs bg-slate-50 border border-slate-200 rounded-lg p-2"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">الهاتف</label>
                  <input
                    type="text"
                    value={phone}
                    onChange={e => setPhone(e.target.value)}
                    placeholder="05xxxxxxxx"
                    className="w-full text-xs bg-slate-50 border border-slate-200 rounded-lg p-2"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="px-3 py-1.5 text-xs text-slate-600 hover:bg-slate-100 rounded-lg"
                >
                  {t.common.cancel}
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="px-4 py-1.5 text-xs font-bold text-white bg-blue-600 hover:bg-blue-500 rounded-lg disabled:opacity-50 inline-flex items-center gap-1"
                >
                  {isSubmitting && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  <span>{editingUser ? 'حفظ التعديلات' : 'إضافة الموظف'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
