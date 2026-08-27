import React, { useState } from 'react';
import {
  Building2,
  Plus,
  Edit2,
  CheckCircle2,
  XCircle,
  Mail,
  Search,
  Check,
  X,
  Loader2,
  Trash2,
  RotateCcw,
  Warehouse,
  Store,
  Copy,
  AlertTriangle
} from 'lucide-react';
import { Branch } from '../types.js';
import { api } from '../api.js';
import { useAuth } from '../context/AuthContext.js';

interface BranchesViewProps {
  branches: Branch[];
  onRefresh: () => void;
}

export const BranchesView: React.FC<BranchesViewProps> = ({ branches, onRefresh }) => {
  const { t, language, user } = useAuth();
  const [searchTerm, setSearchTerm] = useState('');
  const [filterType, setFilterType] = useState<'all' | 'branches' | 'warehouses' | 'active' | 'inactive'>('all');
  const [showModal, setShowModal] = useState(false);
  const [editingBranch, setEditingBranch] = useState<Branch | null>(null);
  const [branchToDelete, setBranchToDelete] = useState<Branch | null>(null);
  const [showResetConfirm, setShowResetConfirm] = useState(false);
  const [copiedEmail, setCopiedEmail] = useState<string | null>(null);

  // Form state
  const [code, setCode] = useState('');
  const [nameAr, setNameAr] = useState('');
  const [nameEn, setNameEn] = useState('');
  const [email, setEmail] = useState('');
  const [altEmails, setAltEmails] = useState('');
  const [aliases, setAliases] = useState('');
  const [isWarehouse, setIsWarehouse] = useState(false);
  const [active, setActive] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const canManage = user?.role === 'super_admin' || user?.role === 'admin';

  const handleOpenAdd = () => {
    setEditingBranch(null);
    const nextNum = branches.length + 1;
    setCode(`BR-${nextNum < 10 ? '0' + nextNum : nextNum}`);
    setNameAr('');
    setNameEn('');
    setEmail('');
    setAltEmails('');
    setAliases('');
    setIsWarehouse(false);
    setActive(true);
    setErrorMsg(null);
    setShowModal(true);
  };

  const handleOpenEdit = (b: Branch) => {
    setEditingBranch(b);
    setCode(b.branchCode || b.branchId || '');
    setNameAr(b.branchNameAr || '');
    setNameEn(b.branchNameEn || '');
    setEmail(b.branchEmail || '');
    const altArr = b.alternateEmails || b.alternativeEmails || [];
    setAltEmails(altArr.join(', '));
    setAliases((b.aliases || []).join(', '));
    setIsWarehouse(b.isWarehouse ?? false);
    setActive(b.active ?? true);
    setErrorMsg(null);
    setShowModal(true);
  };

  const handleToggleActive = async (b: Branch) => {
    try {
      await api.updateBranch(b.branchId, { active: !b.active });
      onRefresh();
      setSuccessMsg(language === 'ar' ? `تم تحديث حالة ${b.branchNameAr}` : `Updated status for ${b.branchNameAr}`);
      setTimeout(() => setSuccessMsg(null), 3000);
    } catch (err: any) {
      alert(err.message || 'Failed updating branch');
    }
  };

  const handleDeleteConfirm = async () => {
    if (!branchToDelete) return;
    setIsSubmitting(true);
    try {
      await api.deleteBranch(branchToDelete.branchId);
      onRefresh();
      setBranchToDelete(null);
      setSuccessMsg(language === 'ar' ? `تم حذف الفرع ${branchToDelete.branchNameAr} بنجاح` : `Deleted branch successfully`);
      setTimeout(() => setSuccessMsg(null), 3000);
    } catch (err: any) {
      alert(err.message || 'Failed deleting branch');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleResetToStandard = async () => {
    setIsSubmitting(true);
    try {
      await api.resetBranches();
      onRefresh();
      setShowResetConfirm(false);
      setSuccessMsg(language === 'ar' ? 'تمت استعادة الفروع الـ 21 القياسية بنجاح' : 'Reset to 21 standard branches complete');
      setTimeout(() => setSuccessMsg(null), 3000);
    } catch (err: any) {
      alert(err.message || 'Failed resetting branches');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleCopyEmail = (emailStr: string) => {
    if (!emailStr) return;
    navigator.clipboard.writeText(emailStr);
    setCopiedEmail(emailStr);
    setTimeout(() => setCopiedEmail(null), 2000);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!nameAr.trim()) {
      setErrorMsg(language === 'ar' ? 'الاسم بالعربية مطلوب' : 'Arabic name is required');
      return;
    }

    setIsSubmitting(true);
    setErrorMsg(null);

    try {
      const altArr = altEmails.split(',').map(s => s.trim()).filter(Boolean);
      const aliasArr = aliases.split(',').map(s => s.trim()).filter(Boolean);

      if (editingBranch) {
        await api.updateBranch(editingBranch.branchId, {
          branchCode: code.trim(),
          branchNameAr: nameAr.trim(),
          branchNameEn: nameEn.trim() || nameAr.trim(),
          branchEmail: email.trim(),
          alternateEmails: altArr,
          alternativeEmails: altArr,
          aliases: aliasArr,
          isWarehouse,
          active
        });
        setSuccessMsg(language === 'ar' ? 'تم حفظ تعديلات الفرع بنجاح' : 'Branch updated successfully');
      } else {
        await api.addBranch({
          branchCode: code.trim(),
          branchNameAr: nameAr.trim(),
          branchNameEn: nameEn.trim() || nameAr.trim(),
          branchEmail: email.trim(),
          alternateEmails: altArr,
          alternativeEmails: altArr,
          aliases: aliasArr,
          isWarehouse,
          active
        });
        setSuccessMsg(language === 'ar' ? 'تم إضافة الفرع الجديد بنجاح' : 'Branch created successfully');
      }
      onRefresh();
      setShowModal(false);
      setTimeout(() => setSuccessMsg(null), 3000);
    } catch (err: any) {
      setErrorMsg(err.message || 'Failed saving branch');
    } finally {
      setIsSubmitting(false);
    }
  };

  // KPIs
  const totalCount = branches.length;
  const activeCount = branches.filter(b => b.active).length;
  const warehouseCount = branches.filter(b => b.isWarehouse).length;
  const normalBranchCount = branches.filter(b => !b.isWarehouse).length;
  const emailsConfigured = branches.filter(b => b.branchEmail && b.branchEmail.trim().length > 0).length;

  // Filtered branches
  const filteredBranches = branches.filter(b => {
    // Type/status filter
    if (filterType === 'branches' && b.isWarehouse) return false;
    if (filterType === 'warehouses' && !b.isWarehouse) return false;
    if (filterType === 'active' && !b.active) return false;
    if (filterType === 'inactive' && b.active) return false;

    // Search filter
    if (!searchTerm.trim()) return true;
    const s = searchTerm.toLowerCase();
    const codeMatch = (b.branchCode || b.branchId || '').toLowerCase().includes(s);
    const arMatch = (b.branchNameAr || '').toLowerCase().includes(s);
    const enMatch = (b.branchNameEn || '').toLowerCase().includes(s);
    const emailMatch = (b.branchEmail || '').toLowerCase().includes(s);
    const altMatch = (b.alternateEmails || b.alternativeEmails || []).some(a => a.toLowerCase().includes(s));
    const aliasMatch = (b.aliases || []).some(a => a.toLowerCase().includes(s));

    return codeMatch || arMatch || enMatch || emailMatch || altMatch || aliasMatch;
  });

  return (
    <div className="p-4 sm:p-6 max-w-7xl mx-auto space-y-5 animate-in fade-in duration-150">
      {/* Header Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-blue-600 flex items-center justify-center text-white shadow-2xs">
              <Building2 className="w-4 h-4" />
            </div>
            <h1 className="text-lg font-bold text-slate-900">
              {t.nav.branches || (language === 'ar' ? 'دليل الفروع والمستودعات' : 'Branches Master Data')}
            </h1>
            <span className="text-xs font-bold px-2.5 py-0.5 rounded-full bg-blue-100 text-blue-800">
              {branches.length} {language === 'ar' ? 'كيان معتمد' : 'entities'}
            </span>
          </div>
          <p className="text-xs text-slate-500 mt-1">
            {language === 'ar'
              ? 'إدارة الفروع الـ 21 والمستودعات المركزية، تخصيص عناوين البريد الإلكتروني، وقواعد المطابقة الآلية'
              : 'Manage approved 21 branches and warehouses, official emails, routing aliases, and active statuses.'}
          </p>
        </div>

        {canManage && (
          <div className="flex items-center gap-2 flex-wrap">
            <button
              onClick={() => setShowResetConfirm(true)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-xl shadow-2xs transition-colors"
              title="استعادة القائمة القياسية للفروع الـ 21"
            >
              <RotateCcw className="w-3.5 h-3.5 text-slate-500" />
              <span>{language === 'ar' ? 'استعادة الـ 21 فرعاً القياسية' : 'Reset to 21 Standard'}</span>
            </button>

            <button
              onClick={handleOpenAdd}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-bold text-white bg-blue-600 hover:bg-blue-500 rounded-xl shadow-2xs transition-colors"
            >
              <Plus className="w-4 h-4" />
              <span>{language === 'ar' ? 'إضافة فرع / مستودع جديد' : 'Add Branch / Warehouse'}</span>
            </button>
          </div>
        )}
      </div>

      {/* Success Notification */}
      {successMsg && (
        <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-xl text-xs text-emerald-900 flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
          <span className="font-semibold">{successMsg}</span>
        </div>
      )}

      {/* Stats Summary Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="bg-white p-3.5 rounded-xl border border-slate-200 shadow-2xs flex items-center justify-between">
          <div>
            <div className="text-[11px] font-medium text-slate-500">{language === 'ar' ? 'إجمالي الفروع والمستودعات' : 'Total Entities'}</div>
            <div className="text-lg font-bold text-slate-900 mt-0.5">{totalCount}</div>
          </div>
          <div className="w-8 h-8 rounded-lg bg-blue-50 text-blue-700 flex items-center justify-center">
            <Building2 className="w-4 h-4" />
          </div>
        </div>

        <div className="bg-white p-3.5 rounded-xl border border-slate-200 shadow-2xs flex items-center justify-between">
          <div>
            <div className="text-[11px] font-medium text-slate-500">{language === 'ar' ? 'الفروع النشطة' : 'Active Branches'}</div>
            <div className="text-lg font-bold text-emerald-600 mt-0.5">{activeCount}</div>
          </div>
          <div className="w-8 h-8 rounded-lg bg-emerald-50 text-emerald-700 flex items-center justify-center">
            <CheckCircle2 className="w-4 h-4" />
          </div>
        </div>

        <div className="bg-white p-3.5 rounded-xl border border-slate-200 shadow-2xs flex items-center justify-between">
          <div>
            <div className="text-[11px] font-medium text-slate-500">{language === 'ar' ? 'المستودعات المركزية' : 'Warehouses'}</div>
            <div className="text-lg font-bold text-amber-600 mt-0.5">{warehouseCount}</div>
          </div>
          <div className="w-8 h-8 rounded-lg bg-amber-50 text-amber-700 flex items-center justify-center">
            <Warehouse className="w-4 h-4" />
          </div>
        </div>

        <div className="bg-white p-3.5 rounded-xl border border-slate-200 shadow-2xs flex items-center justify-between">
          <div>
            <div className="text-[11px] font-medium text-slate-500">{language === 'ar' ? 'البريد المكتمل' : 'Emails Configured'}</div>
            <div className="text-lg font-bold text-indigo-600 mt-0.5">{emailsConfigured} <span className="text-xs text-slate-400 font-normal">/ {totalCount}</span></div>
          </div>
          <div className="w-8 h-8 rounded-lg bg-indigo-50 text-indigo-700 flex items-center justify-center">
            <Mail className="w-4 h-4" />
          </div>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="bg-white rounded-xl border border-slate-200 p-3 shadow-2xs space-y-3">
        <div className="flex flex-col sm:flex-row items-center justify-between gap-3">
          <div className="relative w-full sm:w-96">
            <Search className="w-4 h-4 text-slate-400 absolute top-1/2 -translate-y-1/2 start-3" />
            <input
              type="text"
              value={searchTerm}
              onChange={e => setSearchTerm(e.target.value)}
              placeholder={language === 'ar' ? 'بحث بالكود، الاسم العربي، الاسم الإنجليزي، البريد...' : 'Search by code, Arabic name, English name, email...'}
              className="w-full text-xs bg-slate-50 border border-slate-200 rounded-xl py-2 ps-9 pe-3 focus:bg-white focus:border-blue-500 outline-hidden"
            />
          </div>

          <div className="flex items-center gap-1.5 overflow-x-auto w-full sm:w-auto pb-1 sm:pb-0">
            <button
              onClick={() => setFilterType('all')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-colors ${
                filterType === 'all' ? 'bg-blue-600 text-white' : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              {language === 'ar' ? 'الكل' : 'All'} ({totalCount})
            </button>
            <button
              onClick={() => setFilterType('branches')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-colors ${
                filterType === 'branches' ? 'bg-blue-600 text-white' : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              {language === 'ar' ? 'فروع فقط' : 'Branches'} ({normalBranchCount})
            </button>
            <button
              onClick={() => setFilterType('warehouses')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-colors ${
                filterType === 'warehouses' ? 'bg-amber-600 text-white' : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              {language === 'ar' ? 'مستودعات فقط' : 'Warehouses'} ({warehouseCount})
            </button>
            <button
              onClick={() => setFilterType('active')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-colors ${
                filterType === 'active' ? 'bg-emerald-600 text-white' : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              {language === 'ar' ? 'نشط' : 'Active'} ({activeCount})
            </button>
            <button
              onClick={() => setFilterType('inactive')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-colors ${
                filterType === 'inactive' ? 'bg-red-600 text-white' : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              {language === 'ar' ? 'معطل' : 'Inactive'} ({totalCount - activeCount})
            </button>
          </div>
        </div>
      </div>

      {/* Main Table */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-2xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-xs text-start">
            <thead>
              <tr className="bg-slate-50/80 border-b border-slate-200 text-slate-600 font-semibold">
                <th className="py-3 px-4 text-start">{language === 'ar' ? 'الكود' : 'Code'}</th>
                <th className="py-3 px-4 text-start">{language === 'ar' ? 'الاسم بالعربية' : 'Arabic Name'}</th>
                <th className="py-3 px-4 text-start">{language === 'ar' ? 'الاسم بالإنجليزية' : 'English Name'}</th>
                <th className="py-3 px-4 text-start">{language === 'ar' ? 'البريد الإلكتروني الأساسي' : 'Official Branch Email'}</th>
                <th className="py-3 px-4 text-start">{language === 'ar' ? 'النوع' : 'Type'}</th>
                <th className="py-3 px-4 text-start">{language === 'ar' ? 'الحالة' : 'Status'}</th>
                <th className="py-3 px-4 text-center">{language === 'ar' ? 'الإجراءات' : 'Actions'}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredBranches.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-8 text-center text-slate-400">
                    {language === 'ar' ? 'لا توجد فروع مطابقة للبحث أو الفلتر' : 'No branches match the search criteria'}
                  </td>
                </tr>
              ) : (
                filteredBranches.map(b => {
                  const displayCode = b.branchCode || b.branchId;
                  const altArr = b.alternateEmails || b.alternativeEmails || [];
                  return (
                    <tr key={b.branchId} className="hover:bg-slate-50/80 transition-colors">
                      <td className="py-3.5 px-4 font-mono font-bold text-blue-600">
                        <span className="bg-blue-50 px-2 py-0.5 rounded text-blue-800 border border-blue-100">
                          {displayCode}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 font-bold text-slate-900">
                        <div className="flex items-center gap-1.5">
                          {b.isWarehouse ? (
                            <Warehouse className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                          ) : (
                            <Store className="w-3.5 h-3.5 text-blue-600 shrink-0" />
                          )}
                          <span>{b.branchNameAr}</span>
                        </div>
                        {b.aliases && b.aliases.length > 0 && (
                          <div className="text-[10px] text-slate-400 mt-0.5 flex items-center gap-1">
                            <span>{language === 'ar' ? 'المطابقة:' : 'Aliases:'}</span>
                            <span>{b.aliases.slice(0, 2).join(', ')}{b.aliases.length > 2 ? '...' : ''}</span>
                          </div>
                        )}
                      </td>
                      <td className="py-3.5 px-4 text-slate-600">{b.branchNameEn}</td>
                      <td className="py-3.5 px-4 font-mono text-slate-600">
                        {b.branchEmail ? (
                          <div className="flex items-center gap-1.5">
                            <span className="text-slate-800 font-medium">{b.branchEmail}</span>
                            <button
                              onClick={() => handleCopyEmail(b.branchEmail)}
                              className="text-slate-400 hover:text-blue-600 p-0.5"
                              title={copiedEmail === b.branchEmail ? (language === 'ar' ? 'تم النسخ!' : 'Copied!') : (language === 'ar' ? 'نسخ البريد' : 'Copy Email')}
                            >
                              {copiedEmail === b.branchEmail ? (
                                <Check className="w-3 h-3 text-emerald-600" />
                              ) : (
                                <Copy className="w-3 h-3" />
                              )}
                            </button>
                          </div>
                        ) : (
                          <span className="text-slate-400 italic">{language === 'ar' ? 'غير محدد' : 'Not set'}</span>
                        )}
                        {altArr.length > 0 && (
                          <span className="text-[10px] text-slate-400 block mt-0.5">
                            + {altArr.length} {language === 'ar' ? 'بريد بديل' : 'alternate'}
                          </span>
                        )}
                      </td>
                      <td className="py-3.5 px-4">
                        <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-semibold inline-flex items-center gap-1 ${
                          b.isWarehouse ? 'bg-amber-100 text-amber-800' : 'bg-blue-50 text-blue-700'
                        }`}>
                          {b.isWarehouse ? (language === 'ar' ? 'مستودع' : 'Warehouse') : (language === 'ar' ? 'فرع' : 'Branch')}
                        </span>
                      </td>
                      <td className="py-3.5 px-4">
                        <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold inline-flex items-center gap-1 ${
                          b.active ? 'bg-emerald-100 text-emerald-800' : 'bg-red-100 text-red-800'
                        }`}>
                          <span className={`w-1.5 h-1.5 rounded-full ${b.active ? 'bg-emerald-600' : 'bg-red-600'}`} />
                          <span>{b.active ? (language === 'ar' ? 'نشط' : 'Active') : (language === 'ar' ? 'معطل' : 'Inactive')}</span>
                        </span>
                      </td>
                      <td className="py-3.5 px-4 text-center">
                        <div className="inline-flex items-center gap-1">
                          <button
                            onClick={() => handleOpenEdit(b)}
                            className="p-1.5 text-slate-500 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                            title={language === 'ar' ? 'تعديل الفرع' : 'Edit Branch'}
                          >
                            <Edit2 className="w-3.5 h-3.5" />
                          </button>

                          {canManage && (
                            <>
                              <button
                                onClick={() => handleToggleActive(b)}
                                className={`p-1.5 rounded-lg transition-colors ${
                                  b.active
                                    ? 'text-slate-400 hover:text-red-600 hover:bg-red-50'
                                    : 'text-slate-400 hover:text-emerald-600 hover:bg-emerald-50'
                                }`}
                                title={b.active ? (language === 'ar' ? 'تعطيل الفرع' : 'Deactivate') : (language === 'ar' ? 'تفعيل الفرع' : 'Activate')}
                              >
                                {b.active ? <XCircle className="w-3.5 h-3.5" /> : <CheckCircle2 className="w-3.5 h-3.5" />}
                              </button>

                              <button
                                onClick={() => setBranchToDelete(b)}
                                className="p-1.5 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                                title={language === 'ar' ? 'حذف الفرع' : 'Delete Branch'}
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add / Edit Branch Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl p-6 max-w-lg w-full space-y-4 shadow-2xl border border-slate-200 my-6">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2">
                <div className="w-7 h-7 rounded-lg bg-blue-100 text-blue-700 flex items-center justify-center">
                  <Building2 className="w-4 h-4" />
                </div>
                <h3 className="text-sm font-bold text-slate-900">
                  {editingBranch
                    ? (language === 'ar' ? `تعديل بيانات: ${editingBranch.branchNameAr}` : `Edit Branch: ${editingBranch.branchNameEn || editingBranch.branchNameAr}`)
                    : (language === 'ar' ? 'إضافة فرع / مستودع جديد' : 'Add New Branch / Warehouse')}
                </h3>
              </div>
              <button onClick={() => setShowModal(false)} className="text-slate-400 hover:text-slate-600 p-1 rounded-lg">
                <X className="w-4 h-4" />
              </button>
            </div>

            {errorMsg && (
              <div className="p-3 bg-red-50 border border-red-200 rounded-xl text-xs text-red-800 flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 text-red-600 shrink-0" />
                <span>{errorMsg}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-3.5">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">{language === 'ar' ? 'كود الفرع' : 'Branch Code'}</label>
                  <input
                    type="text"
                    value={code}
                    onChange={e => setCode(e.target.value)}
                    required
                    placeholder="BR-01"
                    className="w-full text-xs bg-slate-50 border border-slate-200 rounded-xl p-2.5 font-mono focus:bg-white focus:border-blue-500 outline-hidden"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">{language === 'ar' ? 'نوع الكيان' : 'Entity Type'}</label>
                  <div className="flex items-center gap-4 mt-2">
                    <label className="text-xs flex items-center gap-1.5 cursor-pointer">
                      <input
                        type="radio"
                        name="type"
                        checked={!isWarehouse}
                        onChange={() => setIsWarehouse(false)}
                        className="text-blue-600"
                      />
                      <span className="font-medium text-slate-800">{language === 'ar' ? 'فرع (Branch)' : 'Branch'}</span>
                    </label>
                    <label className="text-xs flex items-center gap-1.5 cursor-pointer">
                      <input
                        type="radio"
                        name="type"
                        checked={isWarehouse}
                        onChange={() => setIsWarehouse(true)}
                        className="text-amber-600"
                      />
                      <span className="font-medium text-slate-800">{language === 'ar' ? 'مستودع (Warehouse)' : 'Warehouse'}</span>
                    </label>
                  </div>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">{language === 'ar' ? 'الاسم بالعربية' : 'Arabic Name'}</label>
                <input
                  type="text"
                  value={nameAr}
                  onChange={e => setNameAr(e.target.value)}
                  required
                  placeholder={language === 'ar' ? 'مثال: الرياض نرجس / فرع النرجس' : 'e.g. الرياض نرجس / فرع النرجس'}
                  className="w-full text-xs bg-slate-50 border border-slate-200 rounded-xl p-2.5 focus:bg-white focus:border-blue-500 outline-hidden"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">{language === 'ar' ? 'الاسم بالإنجليزية' : 'English Name'}</label>
                <input
                  type="text"
                  value={nameEn}
                  onChange={e => setNameEn(e.target.value)}
                  placeholder="e.g. Riyadh Narjis / Narjis Branch"
                  className="w-full text-xs bg-slate-50 border border-slate-200 rounded-xl p-2.5 focus:bg-white focus:border-blue-500 outline-hidden"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">{language === 'ar' ? 'البريد الإلكتروني الأساسي للفرع' : 'Official Branch Email'}</label>
                <input
                  type="email"
                  value={email}
                  onChange={e => setEmail(e.target.value)}
                  placeholder="branch.narjis@company.com"
                  className="w-full text-xs bg-slate-50 border border-slate-200 rounded-xl p-2.5 font-mono focus:bg-white focus:border-blue-500 outline-hidden"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">{language === 'ar' ? 'إيميلات بديلة (مفصولة بفاصلة)' : 'Alternate Emails (comma separated)'}</label>
                <input
                  type="text"
                  value={altEmails}
                  onChange={e => setAltEmails(e.target.value)}
                  placeholder="narjis.alt@company.com, narjis.manager@company.com"
                  className="w-full text-xs bg-slate-50 border border-slate-200 rounded-xl p-2.5 font-mono focus:bg-white focus:border-blue-500 outline-hidden"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">{language === 'ar' ? 'أسماء وألقاب بديلة للمطابقة الذكية' : 'Match Aliases'}</label>
                <input
                  type="text"
                  value={aliases}
                  onChange={e => setAliases(e.target.value)}
                  placeholder="نرجس, النرجس, Narjis, الرياض نرجس"
                  className="w-full text-xs bg-slate-50 border border-slate-200 rounded-xl p-2.5 focus:bg-white focus:border-blue-500 outline-hidden"
                />
              </div>

              <div className="flex items-center gap-2 pt-1">
                <input
                  type="checkbox"
                  id="branchActive"
                  checked={active}
                  onChange={e => setActive(e.target.checked)}
                  className="rounded text-blue-600"
                />
                <label htmlFor="branchActive" className="text-xs font-medium text-slate-700 cursor-pointer">
                  {language === 'ar' ? 'الفرع نشط ومتاح للاستقبال والبث' : 'Branch is active for receiving and broadcasting'}
                </label>
              </div>

              <div className="flex justify-end gap-2.5 pt-4 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="px-4 py-2 text-xs font-medium text-slate-600 hover:bg-slate-100 rounded-xl transition-colors"
                >
                  {t.common.cancel}
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="px-5 py-2 text-xs font-bold text-white bg-blue-600 hover:bg-blue-500 rounded-xl shadow-md disabled:opacity-50 inline-flex items-center gap-1.5 transition-all"
                >
                  {isSubmitting && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  <span>{editingBranch ? (language === 'ar' ? 'حفظ التعديلات' : 'Save Changes') : (language === 'ar' ? 'إضافة الفرع' : 'Add Branch')}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {branchToDelete && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl p-5 max-w-md w-full space-y-4 shadow-2xl border border-slate-200">
            <div className="flex items-center gap-3 text-red-600">
              <div className="w-9 h-9 rounded-xl bg-red-100 flex items-center justify-center shrink-0">
                <Trash2 className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-slate-900">
                  {language === 'ar' ? 'تأكيد حذف الفرع' : 'Confirm Branch Deletion'}
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  {language === 'ar' ? 'هل أنت متأكد من حذف الفرع التالي من النظام؟' : 'Are you sure you want to delete this branch?'}
                </p>
              </div>
            </div>

            <div className="p-3 bg-red-50 rounded-xl border border-red-200 text-xs text-red-900">
              <strong>{branchToDelete.branchNameAr}</strong> ({branchToDelete.branchCode || branchToDelete.branchId})
            </div>

            <div className="flex justify-end gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => setBranchToDelete(null)}
                disabled={isSubmitting}
                className="px-4 py-2 text-xs font-medium text-slate-600 hover:bg-slate-100 rounded-xl transition-colors"
              >
                {t.common.cancel}
              </button>
              <button
                type="button"
                onClick={handleDeleteConfirm}
                disabled={isSubmitting}
                className="px-5 py-2 text-xs font-bold text-white bg-red-600 hover:bg-red-500 rounded-xl shadow-md disabled:opacity-50 inline-flex items-center gap-1.5 transition-all"
              >
                {isSubmitting && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                <span>{language === 'ar' ? 'نعم، احذف الفرع' : 'Yes, Delete Branch'}</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Reset Confirmation Modal */}
      {showResetConfirm && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl p-5 max-w-md w-full space-y-4 shadow-2xl border border-slate-200">
            <div className="flex items-center gap-3 text-amber-600">
              <div className="w-9 h-9 rounded-xl bg-amber-100 flex items-center justify-center shrink-0">
                <RotateCcw className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-slate-900">
                  {language === 'ar' ? 'استعادة الفروع الـ 21 القياسية' : 'Reset to 21 Standard Branches'}
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  {language === 'ar'
                    ? 'سيتم إعادة تعيين جميع بيانات الفروع إلى القائمة الـ 21 المعتمدة وتعيين البريد الإلكتروني الافتراضي.'
                    : 'This will reset branch master data to the standard 21 approved company branches.'}
                </p>
              </div>
            </div>

            <div className="flex justify-end gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => setShowResetConfirm(false)}
                disabled={isSubmitting}
                className="px-4 py-2 text-xs font-medium text-slate-600 hover:bg-slate-100 rounded-xl transition-colors"
              >
                {t.common.cancel}
              </button>
              <button
                type="button"
                onClick={handleResetToStandard}
                disabled={isSubmitting}
                className="px-5 py-2 text-xs font-bold text-white bg-amber-600 hover:bg-amber-500 rounded-xl shadow-md disabled:opacity-50 inline-flex items-center gap-1.5 transition-all"
              >
                {isSubmitting && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                <span>{language === 'ar' ? 'تأكيد الاستعادة' : 'Confirm Reset'}</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
