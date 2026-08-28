import React, { useState, useEffect } from 'react';
import {
  UserPlus,
  Shield,
  KeyRound,
  AlertCircle,
  ShieldAlert,
  Loader2,
  Trash2,
  RefreshCw,
  Search,
  Filter,
  CheckCircle2,
  Crown,
  Users,
  Lock,
  UserX,
  UserCheck,
  Edit2,
  ArrowUpRight,
  ArrowDownRight,
  Sliders,
  Check,
  Building2,
  Mail,
  ShieldCheck,
  Save,
  FileText,
  History,
  FileSpreadsheet,
  ToggleLeft,
  ToggleRight,
  Database,
  LockKeyhole,
  CheckSquare,
  BarChart3,
  Archive,
  Upload,
  Download,
  AlertTriangle
} from 'lucide-react';
import { User, Branch, UserRole, SystemControls, SystemSettings } from '../types.js';
import { api } from '../api.js';
import { useAuth } from '../context/AuthContext.js';
import { BranchesView } from './BranchesView.js';
import { TemplatesView } from './TemplatesView.js';
import { AuditLogsView } from './AuditLogsView.js';

interface AdminsViewProps {
  users: User[];
  branches?: Branch[];
  onRefresh: () => void;
}

export type AdminCenterTab =
  | 'users'
  | 'admins'
  | 'employees'
  | 'roles_permissions'
  | 'branches'
  | 'email_templates'
  | 'system_controls'
  | 'data_protection'
  | 'audit_log';

export const AdminsView: React.FC<AdminsViewProps> = ({ users, branches = [], onRefresh }) => {
  const { t, language, isSuperAdmin, isAdmin, user: currentUser } = useAuth();
  const isRtl = language === 'ar';

  const [activeSubTab, setActiveSubTab] = useState<AdminCenterTab>('users');

  // Modals state
  const [showDirectAddModal, setShowDirectAddModal] = useState(false);
  const [editingUser, setEditingUser] = useState<User | null>(null);
  const [resettingPasswordUser, setResettingPasswordUser] = useState<User | null>(null);
  const [newResetPassword, setNewResetPassword] = useState('');

  // Direct Add User State
  const [directName, setDirectName] = useState('');
  const [directEmail, setDirectEmail] = useState('');
  const [directPassword, setDirectPassword] = useState('');
  const [directRole, setDirectRole] = useState<UserRole>('employee');

  // Edit User State
  const [editName, setEditName] = useState('');
  const [editEmail, setEditEmail] = useState('');
  const [editRole, setEditRole] = useState<UserRole>('employee');
  const [editActive, setEditActive] = useState<boolean>(true);

  // System Controls State (The 21 real switches)
  const [systemControls, setSystemControls] = useState<Record<string, boolean>>({
    create_request: true,
    send_email: true,
    reply_branch: true,
    close_request: true,
    reopen_request: true,
    file_upload: true,
    file_download: true,
    excel_import: true,
    excel_export: true,
    report_export: true,
    delete_files: true,
    delete_records: true,
    delete_conversations: true,
    archive: true,
    analytics: true,
    tasks: true,
    branch_management: true,
    user_management: true,
    admin_management: true,
    templates: true,
    audit_log: true
  });
  const [loadingControls, setLoadingControls] = useState(false);
  const [savingControls, setSavingControls] = useState(false);

  // Data Protection Settings State
  const [dataProtectionSettings, setDataProtectionSettings] = useState<{
    allowEmployeeDirectClose: boolean;
    autoCloseResolvedDays: number;
    quarantineUnmatched: boolean;
    slaHours: number;
  }>({
    allowEmployeeDirectClose: true,
    autoCloseResolvedDays: 14,
    quarantineUnmatched: false,
    slaHours: 10
  });
  const [savingDataProtection, setSavingDataProtection] = useState(false);

  // Table Filters
  const [searchQuery, setSearchQuery] = useState('');
  const [roleFilter, setRoleFilter] = useState<'all' | UserRole>('all');
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'inactive'>('all');
  const [actionLoadingId, setActionLoadingId] = useState<string | null>(null);
  const [feedbackMessage, setFeedbackMessage] = useState<{ text: string; type: 'success' | 'error' } | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Fetch system controls & settings on mount
  const fetchSettingsAndControls = async () => {
    setLoadingControls(true);
    try {
      const [controlsRes, settingsRes] = await Promise.all([
        api.getSystemControls().catch(() => ({ success: true, controls: {} as any })),
        api.getSettings().catch(() => null)
      ]);

      if (controlsRes && controlsRes.controls) {
        setSystemControls(prev => ({
          ...prev,
          ...controlsRes.controls
        }));
      }

      if (settingsRes) {
        setDataProtectionSettings({
          allowEmployeeDirectClose: settingsRes.allowEmployeeDirectClose ?? true,
          autoCloseResolvedDays: (settingsRes as any).autoCloseResolvedDays ?? 14,
          quarantineUnmatched: (settingsRes as any).quarantineUnmatched ?? false,
          slaHours: settingsRes.slaHours ?? 10
        });
      }
    } catch (err: any) {
      console.error('Failed fetching controls/settings:', err);
    } finally {
      setLoadingControls(false);
    }
  };

  useEffect(() => {
    fetchSettingsAndControls();
  }, []);

  // Save System Controls (Super Admin)
  const handleSaveSystemControls = async () => {
    if (!isSuperAdmin) {
      alert(isRtl ? 'تعديل ضوابط النظام مخصص حصرياً لمدير النظام العام (Super Admin)' : 'System controls can only be modified by Super Admin');
      return;
    }
    setSavingControls(true);
    setFeedbackMessage(null);
    try {
      const res = await api.updateSystemControls(systemControls);
      setFeedbackMessage({
        text: isRtl
          ? 'تم حفظ ضوابط النظام الـ 21 بنجاح وتطبيق الحظر/السماح فوراً في قاعدة البيانات على جميع المستخدمين.'
          : 'All 21 system controls updated and permanently enforced in database.',
        type: 'success'
      });
      if (res.controls) {
        setSystemControls(res.controls);
      }
    } catch (err: any) {
      setFeedbackMessage({
        text: err.message || (isRtl ? 'فشل حفظ إعدادات النظام' : 'Failed to update system controls'),
        type: 'error'
      });
    } finally {
      setSavingControls(false);
    }
  };

  // Save Data Protection Settings
  const handleSaveDataProtection = async () => {
    if (!isSuperAdmin) {
      alert(isRtl ? 'تعديل سياسات حماية البيانات مخصص لمدير النظام العام' : 'Data protection policies can only be modified by Super Admin');
      return;
    }
    setSavingDataProtection(true);
    setFeedbackMessage(null);
    try {
      await api.updateSettings({
        allowEmployeeDirectClose: dataProtectionSettings.allowEmployeeDirectClose,
        slaHours: dataProtectionSettings.slaHours,
        ...({
          autoCloseResolvedDays: dataProtectionSettings.autoCloseResolvedDays,
          quarantineUnmatched: dataProtectionSettings.quarantineUnmatched
        } as any)
      });
      setFeedbackMessage({
        text: isRtl
          ? 'تم حفظ وتطبيق سياسات حماية البيانات وحفظ السجلات بنجاح في قاعدة البيانات.'
          : 'Data protection policies saved permanently.',
        type: 'success'
      });
    } catch (err: any) {
      setFeedbackMessage({
        text: err.message || (isRtl ? 'فشل حفظ إعدادات حماية البيانات' : 'Failed to save data protection settings'),
        type: 'error'
      });
    } finally {
      setSavingDataProtection(false);
    }
  };

  // Direct Add User
  const handleExecuteDirectAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!directEmail.trim() || !directPassword || !directName.trim()) {
      alert(isRtl ? 'يرجى ملء جميع الحقول المطلوبة' : 'Please fill all required fields');
      return;
    }

    if (directPassword.length < 6) {
      alert(isRtl ? 'كلمة المرور يجب أن تكون 6 خانات على الأقل' : 'Password must be at least 6 characters');
      return;
    }

    setIsSubmitting(true);
    setFeedbackMessage(null);

    try {
      await api.addUser({
        email: directEmail.trim(),
        fullName: directName.trim(),
        password: directPassword,
        role: directRole,
        active: true
      });

      setFeedbackMessage({
        text: isRtl
          ? `تمت إضافة المستخدم (${directName}) بنجاح كـ (${directRole}) وتخزين الحساب في قاعدة البيانات الدائمة.`
          : `User (${directName}) created successfully as (${directRole}) in the persistent database.`,
        type: 'success'
      });

      setShowDirectAddModal(false);
      setDirectName('');
      setDirectEmail('');
      setDirectPassword('');
      setDirectRole('employee');
      onRefresh();
    } catch (err: any) {
      setFeedbackMessage({
        text: err.message || (isRtl ? 'فشل إنشاء المستخدم' : 'Failed to create user'),
        type: 'error'
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  // Edit User
  const handleOpenEdit = (targetUser: User) => {
    setEditingUser(targetUser);
    setEditName(targetUser.fullName);
    setEditEmail(targetUser.email);
    setEditRole(targetUser.role);
    setEditActive(targetUser.active ?? true);
  };

  const handleExecuteEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingUser) return;

    setIsSubmitting(true);
    setFeedbackMessage(null);

    try {
      await api.updateUser(editingUser.userId, {
        fullName: editName.trim(),
        email: editEmail.trim(),
        role: editRole,
        active: editActive
      });

      setFeedbackMessage({
        text: isRtl
          ? `تم تحديث بيانات المستخدم (${editName}) بنجاح في قاعدة البيانات`
          : `User (${editName}) updated successfully in database`,
        type: 'success'
      });

      setEditingUser(null);
      onRefresh();
    } catch (err: any) {
      setFeedbackMessage({
        text: err.message || (isRtl ? 'فشل تعديل المستخدم' : 'Failed to update user'),
        type: 'error'
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  // Immediate Promote / Demote Role
  const handlePromoteDemote = async (targetUser: User, newRole: UserRole) => {
    const isPermanentSuperAdmin = targetUser.email.toLowerCase() === 'suleimanabdo@shatialwasl.com.sa' || targetUser.userId === 'USR-SUPERADMIN';
    if (isPermanentSuperAdmin && newRole !== 'super_admin') {
      alert(isRtl ? 'حساب Super Admin الدائم محمي ولا يمكن تخفيض رتبته' : 'The permanent Super Admin account cannot be demoted');
      return;
    }

    setActionLoadingId(targetUser.userId);
    setFeedbackMessage(null);
    try {
      await api.changeUserRole(targetUser.userId, newRole);
      setFeedbackMessage({
        text: isRtl
          ? `تم تغيير دور ${targetUser.fullName} فوراً إلى (${newRole === 'super_admin' ? 'Super Admin' : newRole === 'admin' ? 'Admin' : 'Employee'})`
          : `User ${targetUser.fullName} role changed to (${newRole}) immediately`,
        type: 'success'
      });
      onRefresh();
    } catch (err: any) {
      setFeedbackMessage({
        text: err.message || (isRtl ? 'فشل تغيير الدور' : 'Failed to change role'),
        type: 'error'
      });
    } finally {
      setActionLoadingId(null);
    }
  };

  // Reset Password
  const handleExecuteResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!resettingPasswordUser || !newResetPassword || newResetPassword.length < 6) {
      alert(isRtl ? 'كلمة المرور يجب أن تكون 6 أحرف على الأقل' : 'Password must be at least 6 characters');
      return;
    }

    setIsSubmitting(true);
    setFeedbackMessage(null);
    try {
      await api.resetUserPassword(resettingPasswordUser.userId, newResetPassword);
      setFeedbackMessage({
        text: isRtl
          ? `تم تشفير وتحديث كلمة المرور للمستخدم (${resettingPasswordUser.fullName}) بنجاح في قاعدة البيانات`
          : `Password hashed and reset successfully for (${resettingPasswordUser.fullName}) in database`,
        type: 'success'
      });
      setResettingPasswordUser(null);
      setNewResetPassword('');
      onRefresh();
    } catch (err: any) {
      setFeedbackMessage({
        text: err.message || (isRtl ? 'فشل إعادة تعيين كلمة المرور' : 'Failed to reset password'),
        type: 'error'
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  // Toggle Active Status
  const handleToggleUserStatus = async (targetUser: User) => {
    const isPermanentSuperAdmin = targetUser.email.toLowerCase() === 'suleimanabdo@shatialwasl.com.sa' || targetUser.userId === 'USR-SUPERADMIN';
    if (isPermanentSuperAdmin) {
      alert(isRtl ? 'حساب Super Admin محمي ولا يمكن تعطيله' : 'Super Admin account is permanently protected');
      return;
    }

    setActionLoadingId(targetUser.userId);
    setFeedbackMessage(null);
    const newStatus = !(targetUser.active ?? true);
    try {
      await api.toggleUserStatus(targetUser.userId, newStatus);
      setFeedbackMessage({
        text: isRtl
          ? `تم ${newStatus ? 'تفعيل' : 'تعطيل'} حساب المستخدم (${targetUser.fullName}) بنجاح`
          : `User account (${targetUser.fullName}) ${newStatus ? 'activated' : 'deactivated'} successfully`,
        type: 'success'
      });
      onRefresh();
    } catch (err: any) {
      setFeedbackMessage({
        text: err.message || (isRtl ? 'فشل تعديل حالة الحساب' : 'Failed to update account status'),
        type: 'error'
      });
    } finally {
      setActionLoadingId(null);
    }
  };

  // Delete User
  const handleDeleteUser = async (targetUser: User) => {
    const isPermanentSuperAdmin = targetUser.email.toLowerCase() === 'suleimanabdo@shatialwasl.com.sa' || targetUser.userId === 'USR-SUPERADMIN';
    if (isPermanentSuperAdmin) {
      alert(isRtl ? 'حساب Super Admin محمي بصفة دائمة ولا يمكن حذفه' : 'Super Admin is permanently protected and cannot be deleted');
      return;
    }

    if (!confirm(isRtl ? `هل أنت متأكد تماماً من حذف المستخدم (${targetUser.fullName}) نهائياً من النظام؟` : `Are you sure you want to permanently delete user (${targetUser.fullName})?`)) {
      return;
    }

    setActionLoadingId(targetUser.userId);
    setFeedbackMessage(null);
    try {
      await api.deleteUser(targetUser.userId);
      setFeedbackMessage({
        text: isRtl
          ? `تم حذف المستخدم (${targetUser.fullName}) نهائياً من قاعدة البيانات`
          : `User (${targetUser.fullName}) deleted permanently from database`,
        type: 'success'
      });
      onRefresh();
    } catch (err: any) {
      setFeedbackMessage({
        text: err.message || (isRtl ? 'فشل حذف المستخدم' : 'Failed to delete user'),
        type: 'error'
      });
    } finally {
      setActionLoadingId(null);
    }
  };

  // Filtering users
  const filteredUsers = users.filter(u => {
    if (roleFilter !== 'all' && u.role !== roleFilter) return false;
    if (statusFilter === 'active' && !(u.active ?? true)) return false;
    if (statusFilter === 'inactive' && (u.active ?? true)) return false;
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      return (
        u.fullName.toLowerCase().includes(q) ||
        u.email.toLowerCase().includes(q) ||
        (u.employeeCode && u.employeeCode.toLowerCase().includes(q))
      );
    }
    return true;
  });

  const superAdminsList = users.filter(u => u.role === 'super_admin');
  const adminsList = users.filter(u => u.role === 'admin');
  const employeesList = users.filter(u => u.role === 'employee');

  // Control items list with full bilingual labels & description
  const systemControlItems = [
    {
      category: isRtl ? '🚀 العمليات وإدارة الطلبات' : '🚀 Core Requests & Mail Operations',
      items: [
        {
          key: 'create_request',
          titleAr: 'إنشاء طلبات التحويل (Create Requests)',
          titleEn: 'Create IPT Requests',
          descAr: 'السماح للمستخدمين بإنشاء وتوليد طلبات تحويل جديدة من الواجهة أو معالجة البريد المركزي.',
          descEn: 'Controls creation of new transfer requests via UI form and email intake.'
        },
        {
          key: 'send_email',
          titleAr: 'إرسال البريد الإلكتروني المركزي (Send Email)',
          titleEn: 'Send Outbound Email',
          descAr: 'السماح بإرسال المراسلات الرسمية عبر خادم SMTP إلى الفروع والجهات الخارجية.',
          descEn: 'Controls outbound email dispatching via central SMTP server.'
        },
        {
          key: 'reply_branch',
          titleAr: 'الرد على الفروع ومتابعة السلاسل (Reply to Branch)',
          titleEn: 'Reply to Branch Threads',
          descAr: 'السماح للموظفين بإرسال ردود رسمية على استفسارات وتوجيهات الفروع.',
          descEn: 'Controls official reply composition to active branch conversations.'
        },
        {
          key: 'close_request',
          titleAr: 'إغلاق الطلبات المكتملة (Close Requests)',
          titleEn: 'Close Completed Requests',
          descAr: 'السماح بإنهاء الطلب وحفظه في الأرشيف بعد اكتمال التحويل والتنفيذ.',
          descEn: 'Controls closing and archiving completed requests.'
        },
        {
          key: 'reopen_request',
          titleAr: 'إعادة فتح الطلبات المغلقة (Reopen Requests)',
          titleEn: 'Reopen Closed Requests',
          descAr: 'السماح بإعادة تنشيط الطلبات المؤرشفة في حال ورود ملاحظات أو فروقات إضافية.',
          descEn: 'Controls reopening historical archived requests.'
        }
      ]
    },
    {
      category: isRtl ? '📁 المرفقات واستيراد/تصدير إكسل' : '📁 Attachments & Excel Center',
      items: [
        {
          key: 'file_upload',
          titleAr: 'رفع الملفات والمرفقات (File Upload)',
          titleEn: 'Upload File Attachments',
          descAr: 'السماح برفع كشوفات الجرد وملفات الـ PDF والصور الداعمة.',
          descEn: 'Controls uploading PDFs, spreadsheets, and image attachments.'
        },
        {
          key: 'file_download',
          titleAr: 'تنزيل الملفات والمرفقات (File Download)',
          titleEn: 'Download File Attachments',
          descAr: 'السماح بتنزيل وحفظ المرفقات ومستندات التحويل الرسمية.',
          descEn: 'Controls downloading uploaded attachments.'
        },
        {
          key: 'excel_import',
          titleAr: 'استيراد البيانات عبر إكسل (Excel Import)',
          titleEn: 'Bulk Excel Import',
          descAr: 'السماح بالرفع الجماعي للطلبات القديمة وبيانات الفروع والموظفين.',
          descEn: 'Controls bulk spreadsheet uploads for data migration.'
        },
        {
          key: 'excel_export',
          titleAr: 'تصدير التقارير إلى إكسل (Excel Export)',
          titleEn: 'Excel Report Export',
          descAr: 'السماح بتنزيل جداول الطلبات وتقارير الأداء وسجلات التدقيق إلى ملفات Excel.',
          descEn: 'Controls exporting operational datasets to Excel files.'
        },
        {
          key: 'report_export',
          titleAr: 'تصدير تقارير التحليلات (Report Export)',
          titleEn: 'Performance & SLA Export',
          descAr: 'السماح باستخراج وتصدير مؤشرات قياس الأداء وتقارير الالتزام الزمني.',
          descEn: 'Controls analytical and SLA performance report generation.'
        }
      ]
    },
    {
      category: isRtl ? '🛡️ حماية البيانات والإجراءات الحساسة' : '🛡️ Data Protection & Permanent Deletions',
      items: [
        {
          key: 'delete_files',
          titleAr: 'حذف الملفات والمرفقات (Delete Files)',
          titleEn: 'Delete Attachments & Files',
          descAr: 'حظر أو السماح بحذف المرفقات المرفوعة من الخادم وقاعدة البيانات.',
          descEn: 'Controls permanent deletion of uploaded files.'
        },
        {
          key: 'delete_records',
          titleAr: 'حذف السجلات والطلبات (Delete Records)',
          titleEn: 'Delete Transfer Requests',
          descAr: 'حظر أو السماح بحذف سجلات طلبات الـ IPT نهائياً من النظام.',
          descEn: 'Controls permanent request record removal from database.'
        },
        {
          key: 'delete_conversations',
          titleAr: 'حذف المحادثات والرسائل (Delete Conversations)',
          titleEn: 'Delete Messages & Threads',
          descAr: 'حظر أو السماح بمسح سلاسل البريد وسجلات الرسائل الواردة والصادرة.',
          descEn: 'Controls deletion of whole email conversation threads.'
        }
      ]
    },
    {
      category: isRtl ? '⚙️ الأقسام والوحدات الإدارية' : '⚙️ Administrative Modules & Settings',
      items: [
        {
          key: 'archive',
          titleAr: 'الوصول إلى الأرشيف التاريخي (Archive)',
          titleEn: 'Historical Archive Access',
          descAr: 'التحكم في إتاحة قسم الأرشيف التاريخي للطلبات والمراسلات المغلقة.',
          descEn: 'Controls viewing and searching historical archived requests.'
        },
        {
          key: 'analytics',
          titleAr: 'لوحة التحليلات ومؤشرات الأداء (Analytics)',
          titleEn: 'Analytics & SLA Center',
          descAr: 'التحكم في إتاحة شاشات الرسوم البيانية ومعدلات الاستجابة والتأخير.',
          descEn: 'Controls SLA performance metrics and analytics graphs.'
        },
        {
          key: 'tasks',
          titleAr: 'إدارة المهام التشغيلية اليومية (Tasks)',
          titleEn: 'Operational Tasks Management',
          descAr: 'التحكم في جدولة وتكليف الموظفين بمتابعة مهام جرد وفروقات محددة.',
          descEn: 'Controls assigning and completing operational follow-up tasks.'
        },
        {
          key: 'branch_management',
          titleAr: 'إدارة الفروع والمكاتب (Branch Management)',
          titleEn: 'Branch Management Access',
          descAr: 'التحكم في إضافة وتعديل عناوين وبريد الفروع الـ 21.',
          descEn: 'Controls adding and updating company branches and emails.'
        },
        {
          key: 'user_management',
          titleAr: 'إدارة المستخدمين والموظفين (User Management)',
          titleEn: 'User Management Access',
          descAr: 'التحكم في إضافة وتعديل وتفعيل حسابات الموظفين.',
          descEn: 'Controls creating and modifying staff member accounts.'
        },
        {
          key: 'admin_management',
          titleAr: 'إدارة المسؤولين والصلاحيات (Admin Management)',
          titleEn: 'Admin Management Access',
          descAr: 'التحكم في ترقية وتعيين مسؤولي النظام وضبط مستويات الصلاحيات.',
          descEn: 'Controls promoting and managing administrator privileges.'
        },
        {
          key: 'templates',
          titleAr: 'تعديل قوالب البريد المركزية (Templates)',
          titleEn: 'Email Templates Editor',
          descAr: 'التحكم في تعديل نصوص وصيغ المراسلات الرسمية المعتمدة.',
          descEn: 'Controls customizing official email templates and variables.'
        },
        {
          key: 'audit_log',
          titleAr: 'سجل التدقيق والرقابة (Audit Log)',
          titleEn: 'System Audit Log Access',
          descAr: 'التحكم في إتاحة سجل العمليات الإدارية وسجل الرقابة.',
          descEn: 'Controls viewing administrative action logs and security events.'
        }
      ]
    }
  ];

  return (
    <div className="p-4 sm:p-6 max-w-7xl mx-auto space-y-6">
      {/* Top Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-200 pb-5">
        <div>
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-blue-600 text-white flex items-center justify-center shadow-xs">
              <Shield className="w-4 h-4" />
            </div>
            <h1 className="text-xl font-bold text-slate-900 tracking-tight">
              {isRtl ? 'مركز التحكم الإداري (ADMIN CONTROL CENTER)' : 'ADMIN CONTROL CENTER'}
            </h1>
          </div>
          <p className="text-xs text-slate-500 mt-1">
            {isRtl
              ? 'المنظومة المركزية الشاملة لإدارة المستخدمين، المسؤولين، الفروع الـ 21، قوالب المراسلات، ضوابط النظام، وسجلات التدقيق.'
              : 'Unified administrative center for users, admins, 21 branches, email templates, 21 system controls, and security audits.'}
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => {
              onRefresh();
              fetchSettingsAndControls();
            }}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-xl shadow-2xs transition-colors"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>{isRtl ? 'تحديث البيانات' : 'Refresh'}</span>
          </button>

          {isSuperAdmin && (
            <button
              id="btn-admin-add-user"
              type="button"
              onClick={() => setShowDirectAddModal(true)}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold text-white bg-blue-600 hover:bg-blue-500 rounded-xl shadow-sm transition-all"
            >
              <UserPlus className="w-4 h-4" />
              <span>{isRtl ? 'إضافة مستخدم جديد' : 'Add New User'}</span>
            </button>
          )}
        </div>
      </div>

      {/* Feedback Notification Banner */}
      {feedbackMessage && (
        <div
          className={`p-4 rounded-xl border flex items-start justify-between gap-3 animate-in fade-in ${
            feedbackMessage.type === 'success'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
              : 'bg-red-50 border-red-200 text-red-900'
          }`}
        >
          <div className="flex items-center gap-2 text-xs font-semibold">
            {feedbackMessage.type === 'success' ? (
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            ) : (
              <AlertCircle className="w-4 h-4 text-red-600 shrink-0" />
            )}
            <span>{feedbackMessage.text}</span>
          </div>
          <button
            onClick={() => setFeedbackMessage(null)}
            className="text-xs font-bold opacity-60 hover:opacity-100"
          >
            ✕
          </button>
        </div>
      )}

      {/* Admin Center Unified Navigation Tabs */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-2 border-b border-slate-200 text-xs scrollbar-thin">
        {[
          { id: 'users', labelAr: 'المستخدمين (Users)', labelEn: 'All Users', count: users.length, icon: Users },
          { id: 'admins', labelAr: 'المسؤولين (Admins)', labelEn: 'Admins & Super Admin', count: superAdminsList.length + adminsList.length, icon: Shield },
          { id: 'employees', labelAr: 'الموظفين (Employees)', labelEn: 'Employees', count: employeesList.length, icon: UserCheck },
          { id: 'roles_permissions', labelAr: 'الأدوار والصلاحيات', labelEn: 'Roles & RBAC', icon: LockKeyhole },
          { id: 'branches', labelAr: 'الفروع وبريد الفروع (21)', labelEn: 'Branches & Emails', icon: Building2 },
          { id: 'email_templates', labelAr: 'قوالب البريد', labelEn: 'Email Templates', icon: FileText },
          { id: 'system_controls', labelAr: 'ضوابط النظام الـ 21', labelEn: 'System Controls (21)', icon: Sliders, badge: isSuperAdmin ? 'SUPER' : undefined },
          { id: 'data_protection', labelAr: 'حماية البيانات والأمان', labelEn: 'Data Protection', icon: ShieldCheck },
          { id: 'audit_log', labelAr: 'سجل التدقيق (Audit Log)', labelEn: 'Audit Log', icon: History }
        ].map(tab => {
          const Icon = tab.icon;
          const isActive = activeSubTab === tab.id;
          return (
            <button
              key={tab.id}
              id={`tab-admin-center-${tab.id}`}
              type="button"
              onClick={() => {
                setActiveSubTab(tab.id as AdminCenterTab);
                setFeedbackMessage(null);
              }}
              className={`flex items-center gap-2 px-3.5 py-2 rounded-xl font-bold transition-all whitespace-nowrap shrink-0 border ${
                isActive
                  ? 'bg-blue-600 text-white border-blue-600 shadow-xs'
                  : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100 hover:text-slate-900'
              }`}
            >
              <Icon className={`w-3.5 h-3.5 ${isActive ? 'text-white' : 'text-slate-500'}`} />
              <span>{isRtl ? tab.labelAr : tab.labelEn}</span>
              {tab.count !== undefined && (
                <span className={`text-[10px] px-1.5 py-0.2 rounded-full font-extrabold ${
                  isActive ? 'bg-blue-700 text-white' : 'bg-slate-200 text-slate-700'
                }`}>
                  {tab.count}
                </span>
              )}
              {tab.badge && (
                <span className="text-[9px] px-1.5 py-0.2 rounded-md font-extrabold bg-amber-400 text-slate-950 uppercase">
                  {tab.badge}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* SUB TAB 1: ALL USERS */}
      {activeSubTab === 'users' && (
        <div className="space-y-4">
          {/* Filter Bar */}
          <div className="p-4 bg-white rounded-xl border border-slate-200 shadow-2xs flex flex-col md:flex-row gap-3 items-center justify-between">
            <div className="relative w-full md:w-80">
              <Search className="w-4 h-4 text-slate-400 absolute start-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
                placeholder={isRtl ? 'بحث بالاسم أو البريد...' : 'Search by name or email...'}
                className="w-full text-xs bg-slate-50 border border-slate-200 rounded-xl ps-9 pe-3 py-2 text-slate-900 focus:outline-blue-500"
              />
            </div>

            <div className="flex items-center gap-2 w-full md:w-auto overflow-x-auto">
              <select
                value={roleFilter}
                onChange={e => setRoleFilter(e.target.value as any)}
                className="text-xs bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-slate-800 focus:outline-blue-500 font-medium"
              >
                <option value="all">{isRtl ? 'جميع الأدوار' : 'All Roles'}</option>
                <option value="super_admin">{isRtl ? 'مدير نظام عام (Super Admin)' : 'Super Admin'}</option>
                <option value="admin">{isRtl ? 'مسؤول (Admin)' : 'Admin'}</option>
                <option value="employee">{isRtl ? 'موظف (Employee)' : 'Employee'}</option>
              </select>

              <select
                value={statusFilter}
                onChange={e => setStatusFilter(e.target.value as any)}
                className="text-xs bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-slate-800 focus:outline-blue-500 font-medium"
              >
                <option value="all">{isRtl ? 'جميع الحالات' : 'All Status'}</option>
                <option value="active">{isRtl ? 'الحسابات المفعلة' : 'Active Only'}</option>
                <option value="inactive">{isRtl ? 'الحسابات المعطلة' : 'Inactive Only'}</option>
              </select>
            </div>
          </div>

          {/* Users Table */}
          <div className="bg-white rounded-xl border border-slate-200 shadow-2xs overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-xs text-start">
                <thead className="bg-slate-50/80 text-slate-500 font-bold border-b border-slate-200">
                  <tr>
                    <th className="px-4 py-3 text-start">{isRtl ? 'المستخدم' : 'User'}</th>
                    <th className="px-4 py-3 text-start">{isRtl ? 'البريد الإلكتروني' : 'Email'}</th>
                    <th className="px-4 py-3 text-start">{isRtl ? 'الدور (الصلاحية)' : 'Role'}</th>
                    <th className="px-4 py-3 text-start">{isRtl ? 'الحالة' : 'Status'}</th>
                    <th className="px-4 py-3 text-start">{isRtl ? 'آخر دخول' : 'Last Login'}</th>
                    <th className="px-4 py-3 text-end">{isRtl ? 'الإجراءات والعمليات' : 'Actions'}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredUsers.map(u => {
                    const isPermanentSuperAdmin = u.email.toLowerCase() === 'suleimanabdo@shatialwasl.com.sa' || u.userId === 'USR-SUPERADMIN';
                    const isActive = u.active ?? true;
                    return (
                      <tr key={u.userId} className="hover:bg-slate-50/60 transition-colors">
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-2.5">
                            <div className={`w-8 h-8 rounded-xl flex items-center justify-center font-bold text-xs ${
                              u.role === 'super_admin'
                                ? 'bg-purple-100 text-purple-700'
                                : u.role === 'admin'
                                ? 'bg-blue-100 text-blue-700'
                                : 'bg-slate-100 text-slate-700'
                            }`}>
                              {u.fullName.charAt(0) || 'U'}
                            </div>
                            <div>
                              <div className="font-bold text-slate-900 flex items-center gap-1.5">
                                <span>{u.fullName}</span>
                                {isPermanentSuperAdmin && (
                                  <Crown className="w-3.5 h-3.5 text-amber-500 shrink-0" title="Super Admin Permanent" />
                                )}
                              </div>
                              {u.employeeCode && (
                                <span className="text-[10px] text-slate-400 font-mono">#{u.employeeCode}</span>
                              )}
                            </div>
                          </div>
                        </td>

                        <td className="px-4 py-3 font-mono text-slate-700">
                          {u.email}
                        </td>

                        <td className="px-4 py-3">
                          <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold ${
                            u.role === 'super_admin'
                              ? 'bg-purple-100 text-purple-800'
                              : u.role === 'admin'
                              ? 'bg-blue-100 text-blue-800'
                              : 'bg-slate-100 text-slate-700'
                          }`}>
                            {u.role === 'super_admin' ? 'Super Admin' : u.role === 'admin' ? 'Admin' : 'Employee'}
                          </span>
                        </td>

                        <td className="px-4 py-3">
                          {isPermanentSuperAdmin ? (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800">
                              <ShieldCheck className="w-3 h-3 text-emerald-600" />
                              {isRtl ? 'محمي ومفعل دائماً' : 'Permanent Active'}
                            </span>
                          ) : (
                            <button
                              type="button"
                              onClick={() => handleToggleUserStatus(u)}
                              disabled={actionLoadingId === u.userId}
                              className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold transition-colors ${
                                isActive
                                  ? 'bg-emerald-100 text-emerald-800 hover:bg-emerald-200'
                                  : 'bg-red-100 text-red-800 hover:bg-red-200'
                              }`}
                            >
                              {isActive ? <CheckCircle2 className="w-3 h-3" /> : <UserX className="w-3 h-3" />}
                              <span>{isActive ? (isRtl ? 'نشط ومصرح' : 'Active') : (isRtl ? 'معطل' : 'Inactive')}</span>
                            </button>
                          )}
                        </td>

                        <td className="px-4 py-3 text-[11px] text-slate-500 font-mono">
                          {u.lastLoginAt ? new Date(u.lastLoginAt).toLocaleString(language === 'ar' ? 'ar-SA' : 'en-US') : (isRtl ? 'لم يدخل بعد' : 'Never')}
                        </td>

                        <td className="px-4 py-3 text-end">
                          <div className="flex items-center justify-end gap-1">
                            {/* Role Switcher */}
                            {isSuperAdmin && !isPermanentSuperAdmin && (
                              <div className="flex items-center gap-0.5 bg-slate-100 p-0.5 rounded-lg border border-slate-200">
                                {u.role === 'employee' ? (
                                  <button
                                    type="button"
                                    onClick={() => handlePromoteDemote(u, 'admin')}
                                    disabled={actionLoadingId === u.userId}
                                    title={isRtl ? 'ترقية إلى Admin' : 'Promote to Admin'}
                                    className="px-2 py-1 text-[10px] font-bold text-blue-700 hover:bg-white rounded transition-all"
                                  >
                                    {isRtl ? 'ترقية لـ Admin' : 'Make Admin'}
                                  </button>
                                ) : (
                                  <button
                                    type="button"
                                    onClick={() => handlePromoteDemote(u, 'employee')}
                                    disabled={actionLoadingId === u.userId}
                                    title={isRtl ? 'تخفيض إلى موظف' : 'Demote to Employee'}
                                    className="px-2 py-1 text-[10px] font-bold text-amber-700 hover:bg-white rounded transition-all"
                                  >
                                    {isRtl ? 'تحويل لموظف' : 'Make Employee'}
                                  </button>
                                )}
                              </div>
                            )}

                            {/* Reset Password Button */}
                            <button
                              type="button"
                              onClick={() => {
                                setResettingPasswordUser(u);
                                setNewResetPassword('');
                              }}
                              title={isRtl ? 'إعادة تعيين كلمة المرور' : 'Reset Password'}
                              className="p-1.5 text-slate-500 hover:text-purple-600 hover:bg-purple-50 rounded-lg transition-colors"
                            >
                              <KeyRound className="w-3.5 h-3.5" />
                            </button>

                            {/* Edit User Button */}
                            <button
                              type="button"
                              onClick={() => handleOpenEdit(u)}
                              title={isRtl ? 'تعديل البيانات' : 'Edit Profile'}
                              className="p-1.5 text-slate-500 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                            >
                              <Edit2 className="w-3.5 h-3.5" />
                            </button>

                            {/* Delete User Button */}
                            {!isPermanentSuperAdmin && (
                              <button
                                type="button"
                                onClick={() => handleDeleteUser(u)}
                                disabled={actionLoadingId === u.userId}
                                title={isRtl ? 'حذف المستخدم نهائياً' : 'Delete User'}
                                className="p-1.5 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* SUB TAB 2: ADMINS & SUPER ADMIN */}
      {activeSubTab === 'admins' && (
        <div className="space-y-6">
          {/* Super Admin Spotlight */}
          <div className="p-5 rounded-2xl bg-gradient-to-r from-purple-950 via-slate-900 to-purple-950 text-white border border-purple-800/60 shadow-lg">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 rounded-2xl bg-purple-600 text-white flex items-center justify-center font-bold text-xl shadow-md border border-purple-400/40">
                  <Crown className="w-6 h-6 text-amber-300" />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-bold text-purple-300 uppercase tracking-wider">
                      SUPER ADMINISTRATOR
                    </span>
                    <span className="text-[10px] font-extrabold px-2 py-0.5 rounded-full bg-amber-400 text-slate-950">
                      PERMANENT ROOT
                    </span>
                  </div>
                  <h2 className="text-lg font-bold text-white mt-0.5">
                    suleimanabdo@shatialwasl.com.sa
                  </h2>
                  <p className="text-xs text-purple-200/80 mt-1">
                    {isRtl
                      ? 'المدير العام للنظام بصلاحيات غير مقيدة، محمي ضد الحذف، التعطيل، وتخفيض الرتبة.'
                      : 'Primary Super Administrator with full unrestricted control. Permanently protected against deletion, deactivation, and demotion.'}
                  </p>
                </div>
              </div>
              <div className="bg-purple-900/60 border border-purple-700/60 rounded-xl p-3 text-xs text-purple-100 space-y-1">
                <div className="font-bold flex items-center gap-1.5">
                  <ShieldCheck className="w-4 h-4 text-amber-300" />
                  <span>{isRtl ? 'حماية الحساب الجذري' : 'Root Security Status'}</span>
                </div>
                <div className="text-[11px] text-purple-200">
                  {isRtl ? 'تشغيل فوري بكلمة مرور مشفرة + تشفير bcrypt' : 'Protected by bcrypt hash and permanent Super Admin status.'}
                </div>
              </div>
            </div>
          </div>

          {/* Admins Table */}
          <div className="bg-white rounded-xl border border-slate-200 shadow-2xs overflow-hidden">
            <div className="p-4 border-b border-slate-100 flex items-center justify-between">
              <div>
                <h3 className="text-sm font-bold text-slate-900">
                  {isRtl ? 'قائمة المسؤولين المعتمدين (Admins)' : 'Authorized System Administrators'}
                </h3>
                <p className="text-xs text-slate-500">
                  {isRtl
                    ? 'المسؤولون المصرح لهم بإدارة العمليات ومتابعة الفروع'
                    : 'Administrators authorized to supervise operations and branches'}
                </p>
              </div>
            </div>

            <div className="divide-y divide-slate-100">
              {[...superAdminsList, ...adminsList].map(adm => {
                const isPermanentSuperAdmin = adm.email.toLowerCase() === 'suleimanabdo@shatialwasl.com.sa' || adm.userId === 'USR-SUPERADMIN';
                return (
                  <div key={adm.userId} className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-slate-50/60 transition-colors">
                    <div className="flex items-center gap-3">
                      <div className={`w-10 h-10 rounded-xl flex items-center justify-center font-bold ${
                        adm.role === 'super_admin' ? 'bg-purple-100 text-purple-700' : 'bg-blue-100 text-blue-700'
                      }`}>
                        {adm.role === 'super_admin' ? <Crown className="w-5 h-5 text-purple-600" /> : <Shield className="w-5 h-5 text-blue-600" />}
                      </div>
                      <div>
                        <div className="font-bold text-slate-900 flex items-center gap-2">
                          <span>{adm.fullName}</span>
                          <span className={`text-[10px] font-extrabold px-2 py-0.5 rounded-full uppercase ${
                            adm.role === 'super_admin' ? 'bg-purple-100 text-purple-800' : 'bg-blue-100 text-blue-800'
                          }`}>
                            {adm.role === 'super_admin' ? 'Super Admin' : 'Admin'}
                          </span>
                        </div>
                        <div className="text-xs text-slate-500 font-mono mt-0.5">{adm.email}</div>
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setResettingPasswordUser(adm);
                          setNewResetPassword('');
                        }}
                        className="px-3 py-1.5 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors flex items-center gap-1.5"
                      >
                        <KeyRound className="w-3.5 h-3.5 text-purple-600" />
                        <span>{isRtl ? 'تغيير كلمة المرور' : 'Reset Password'}</span>
                      </button>

                      {isSuperAdmin && !isPermanentSuperAdmin && (
                        <button
                          type="button"
                          onClick={() => handlePromoteDemote(adm, 'employee')}
                          disabled={actionLoadingId === adm.userId}
                          className="px-3 py-1.5 text-xs font-semibold text-amber-800 bg-amber-50 hover:bg-amber-100 border border-amber-200 rounded-lg transition-colors"
                        >
                          {isRtl ? 'تخفيض إلى موظف' : 'Demote to Employee'}
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* SUB TAB 3: EMPLOYEES */}
      {activeSubTab === 'employees' && (
        <div className="space-y-4">
          <div className="bg-white rounded-xl border border-slate-200 shadow-2xs overflow-hidden">
            <div className="p-4 border-b border-slate-100 flex items-center justify-between">
              <div>
                <h3 className="text-sm font-bold text-slate-900">
                  {isRtl ? 'موظفو العمليات ومتابعة الـ IPT' : 'IPT Operational Employees'}
                </h3>
                <p className="text-xs text-slate-500">
                  {isRtl ? 'الموظفون المعينون لمتابعة وإنجاز طلبات الفروع' : 'Staff assigned to process branch transfer follow-ups'}
                </p>
              </div>
            </div>

            <div className="divide-y divide-slate-100">
              {employeesList.map(emp => (
                <div key={emp.userId} className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-slate-50/60 transition-colors">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-slate-100 text-slate-700 flex items-center justify-center font-bold">
                      <UserCheck className="w-5 h-5 text-slate-600" />
                    </div>
                    <div>
                      <div className="font-bold text-slate-900 flex items-center gap-2">
                        <span>{emp.fullName}</span>
                        <span className="text-[10px] px-2 py-0.5 rounded-full bg-slate-100 text-slate-700 font-mono">
                          {emp.employeeCode ? `#${emp.employeeCode}` : 'IPT Staff'}
                        </span>
                      </div>
                      <div className="text-xs text-slate-500 font-mono mt-0.5">{emp.email}</div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    {isSuperAdmin && (
                      <button
                        type="button"
                        onClick={() => handlePromoteDemote(emp, 'admin')}
                        disabled={actionLoadingId === emp.userId}
                        className="px-3 py-1.5 text-xs font-bold text-blue-700 bg-blue-50 hover:bg-blue-100 border border-blue-200 rounded-lg transition-colors flex items-center gap-1"
                      >
                        <ArrowUpRight className="w-3.5 h-3.5" />
                        <span>{isRtl ? 'ترقية إلى مسؤول (Admin)' : 'Promote to Admin'}</span>
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => handleOpenEdit(emp)}
                      className="px-3 py-1.5 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors"
                    >
                      {isRtl ? 'تعديل' : 'Edit'}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* SUB TAB 4: ROLES & RBAC MATRIX */}
      {activeSubTab === 'roles_permissions' && (
        <div className="bg-white rounded-xl border border-slate-200 shadow-2xs p-5 space-y-5">
          <div>
            <h2 className="text-sm font-bold text-slate-900 flex items-center gap-2">
              <LockKeyhole className="w-4 h-4 text-blue-600" />
              <span>{isRtl ? 'مصفوفة الأدوار والصلاحيات (Role-Based Access Control)' : 'Roles & Permissions Matrix'}</span>
            </h2>
            <p className="text-xs text-slate-500 mt-1">
              {isRtl ? 'توزيع الصلاحيات التشغيلية والإدارية وفق المسمى الوظيفي والدور المعتمد' : 'Operational and administrative permissions distribution by role'}
            </p>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-xs text-start border border-slate-200 rounded-xl overflow-hidden">
              <thead className="bg-slate-100 text-slate-700 font-bold">
                <tr>
                  <th className="px-4 py-3 text-start border-b border-slate-200">{isRtl ? 'الخاصية / العملية' : 'Feature / Operation'}</th>
                  <th className="px-4 py-3 text-center border-b border-slate-200 bg-purple-50 text-purple-900">
                    {isRtl ? 'مدير عام (Super Admin)' : 'Super Admin'}
                  </th>
                  <th className="px-4 py-3 text-center border-b border-slate-200 bg-blue-50 text-blue-900">
                    {isRtl ? 'مسؤول (Admin)' : 'Admin'}
                  </th>
                  <th className="px-4 py-3 text-center border-b border-slate-200 bg-slate-50 text-slate-800">
                    {isRtl ? 'موظف (Employee)' : 'Employee'}
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {[
                  { title: isRtl ? 'إنشاء ومتابعة طلبات IPT' : 'Create & Follow-up IPT Requests', super: true, admin: true, emp: true },
                  { title: isRtl ? 'الرد على الفروع وإرسال البريد' : 'Reply & Send Branch Emails', super: true, admin: true, emp: true },
                  { title: isRtl ? 'إغلاق الطلبات المكتملة' : 'Close Completed Requests', super: true, admin: true, emp: true },
                  { title: isRtl ? 'إعادة فتح الطلبات المغلقة' : 'Reopen Closed Requests', super: true, admin: true, emp: false },
                  { title: isRtl ? 'تصدير التقارير إلى Excel' : 'Export Reports to Excel', super: true, admin: true, emp: false },
                  { title: isRtl ? 'استيراد البيانات عبر Excel' : 'Bulk Import Excel Data', super: true, admin: true, emp: false },
                  { title: isRtl ? 'إدارة الفروع وبريد الفروع الـ 21' : 'Manage 21 Branches & Emails', super: true, admin: true, emp: false },
                  { title: isRtl ? 'إدارة قوالب البريد المركزية' : 'Manage Central Email Templates', super: true, admin: true, emp: false },
                  { title: isRtl ? 'إضافة وتعديل الموظفين' : 'Add & Edit Employees', super: true, admin: true, emp: false },
                  { title: isRtl ? 'ترقية الموظفين وتعيين مسؤولي النظام' : 'Promote & Assign Admins', super: true, admin: false, emp: false },
                  { title: isRtl ? 'التحكم في ضوابط النظام الـ 21' : 'Manage 21 System Controls', super: true, admin: false, emp: false },
                  { title: isRtl ? 'حذف السجلات والمحادثات' : 'Permanent Deletions', super: true, admin: false, emp: false }
                ].map((row, idx) => (
                  <tr key={idx} className="hover:bg-slate-50">
                    <td className="px-4 py-2.5 font-medium text-slate-800">{row.title}</td>
                    <td className="px-4 py-2.5 text-center bg-purple-50/40">
                      {row.super ? <Check className="w-4 h-4 text-purple-600 mx-auto" /> : <span className="text-slate-300">-</span>}
                    </td>
                    <td className="px-4 py-2.5 text-center bg-blue-50/40">
                      {row.admin ? <Check className="w-4 h-4 text-blue-600 mx-auto" /> : <span className="text-slate-300">-</span>}
                    </td>
                    <td className="px-4 py-2.5 text-center bg-slate-50/40">
                      {row.emp ? <Check className="w-4 h-4 text-emerald-600 mx-auto" /> : <span className="text-slate-300">-</span>}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* SUB TAB 5: BRANCHES & BRANCH EMAILS */}
      {activeSubTab === 'branches' && (
        <BranchesView branches={branches} onRefresh={onRefresh} />
      )}

      {/* SUB TAB 6: EMAIL TEMPLATES */}
      {activeSubTab === 'email_templates' && (
        <TemplatesView />
      )}

      {/* SUB TAB 7: SYSTEM CONTROLS (THE 21 REAL SWITCHES) */}
      {activeSubTab === 'system_controls' && (
        <div className="bg-white rounded-xl border border-slate-200 shadow-2xs p-5 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-100 pb-4">
            <div>
              <h2 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                <Sliders className="w-4 h-4 text-purple-600" />
                <span>{isRtl ? 'ضوابط النظام الـ 21 لمدير النظام العام (Super Admin System Controls)' : '21 Super Admin System Controls'}</span>
              </h2>
              <p className="text-xs text-slate-500 mt-1">
                {isRtl
                  ? 'مفاتيح التحكم الحقيقية: عند تعطيل أي خاصية يتم حظرها فوراً على مستوى الخادم وقاعدة البيانات مع إرجاع كود FEATURE_DISABLED.'
                  : 'Real backend enforcement: Disabling any control blocks requests at the server layer with FEATURE_DISABLED.'}
              </p>
            </div>

            {isSuperAdmin && (
              <button
                id="btn-save-system-controls-top"
                type="button"
                onClick={handleSaveSystemControls}
                disabled={savingControls}
                className="inline-flex items-center gap-2 px-5 py-2.5 text-xs font-bold text-white bg-purple-600 hover:bg-purple-500 rounded-xl shadow-md transition-all disabled:opacity-50"
              >
                {savingControls ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
                <span>{isRtl ? 'حفظ وتطبيق الضوابط فوراً' : 'Save System Controls'}</span>
              </button>
            )}
          </div>

          {loadingControls ? (
            <div className="p-8 text-center text-slate-400 text-xs flex items-center justify-center gap-2">
              <Loader2 className="w-4 h-4 animate-spin text-purple-600" />
              <span>{isRtl ? 'جاري تحميل ضوابط الخادم...' : 'Loading system controls...'}</span>
            </div>
          ) : (
            <div className="space-y-6">
              {systemControlItems.map((cat, catIdx) => (
                <div key={catIdx} className="space-y-3">
                  <div className="text-xs font-bold text-slate-800 flex items-center gap-2 pb-1 border-b border-slate-100">
                    <span>{cat.category}</span>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                    {cat.items.map(item => {
                      const isChecked = systemControls[item.key] ?? true;
                      return (
                        <div
                          key={item.key}
                          className={`p-4 rounded-xl border transition-all ${
                            isChecked
                              ? 'bg-slate-50/80 border-slate-200'
                              : 'bg-red-50/50 border-red-200'
                          }`}
                        >
                          <div className="flex items-start justify-between gap-3">
                            <div className="space-y-1">
                              <div className="text-xs font-bold text-slate-900 flex items-center gap-1.5">
                                <span>{isRtl ? item.titleAr : item.titleEn}</span>
                                {!isChecked && (
                                  <span className="text-[10px] font-extrabold px-1.5 py-0.2 rounded bg-red-600 text-white uppercase">
                                    OFF / معطل
                                  </span>
                                )}
                              </div>
                              <p className="text-[11px] text-slate-500 leading-relaxed">
                                {isRtl ? item.descAr : item.descEn}
                              </p>
                            </div>

                            <label className="relative inline-flex items-center cursor-pointer shrink-0 mt-0.5">
                              <input
                                type="checkbox"
                                checked={isChecked}
                                onChange={e => {
                                  if (!isSuperAdmin) {
                                    alert(isRtl ? 'تعديل الضوابط مخصص لمدير النظام العام' : 'Restricted to Super Admin');
                                    return;
                                  }
                                  setSystemControls(prev => ({
                                    ...prev,
                                    [item.key]: e.target.checked
                                  }));
                                }}
                                disabled={!isSuperAdmin}
                                className="sr-only peer"
                              />
                              <div className="w-11 h-6 bg-slate-300 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full rtl:peer-checked:after:-translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:start-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-purple-600"></div>
                            </label>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              ))}

              {isSuperAdmin && (
                <div className="flex justify-end pt-4 border-t border-slate-100">
                  <button
                    id="btn-save-system-controls-bottom"
                    type="button"
                    onClick={handleSaveSystemControls}
                    disabled={savingControls}
                    className="inline-flex items-center gap-2 px-6 py-2.5 text-xs font-bold text-white bg-purple-600 hover:bg-purple-500 rounded-xl shadow-md transition-all disabled:opacity-50"
                  >
                    {savingControls ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
                    <span>{isRtl ? 'حفظ وتطبيق الضوابط فوراً' : 'Save System Controls'}</span>
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* SUB TAB 8: DATA PROTECTION & SECURITY */}
      {activeSubTab === 'data_protection' && (
        <div className="bg-white rounded-xl border border-slate-200 shadow-2xs p-5 space-y-6">
          <div className="flex items-center justify-between border-b border-slate-100 pb-4">
            <div>
              <h2 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-emerald-600" />
                <span>{isRtl ? 'إعدادات حماية البيانات وسياسات الإغلاق' : 'Data Protection & Retention Policies'}</span>
              </h2>
              <p className="text-xs text-slate-500 mt-1">
                {isRtl ? 'ضبط فترات الاحتفاظ بالبيانات وسياسات الإغلاق والحجر للبريد غير المعرف' : 'Configure retention, closing policies, and quarantine for unmatched emails'}
              </p>
            </div>

            {isSuperAdmin && (
              <button
                id="btn-save-data-protection"
                type="button"
                onClick={handleSaveDataProtection}
                disabled={savingDataProtection}
                className="inline-flex items-center gap-2 px-5 py-2 text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-500 rounded-xl shadow-sm transition-all"
              >
                {savingDataProtection ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
                <span>{isRtl ? 'حفظ السياسات' : 'Save Policies'}</span>
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-3">
              <div className="flex items-center justify-between">
                <label className="text-xs font-bold text-slate-900">
                  {isRtl ? 'السماح للموظفين بإغلاق الطلبات مباشرة' : 'Allow Employees to Directly Close Requests'}
                </label>
                <input
                  type="checkbox"
                  checked={dataProtectionSettings.allowEmployeeDirectClose}
                  onChange={e => setDataProtectionSettings(prev => ({ ...prev, allowEmployeeDirectClose: e.target.checked }))}
                  className="rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                />
              </div>
              <p className="text-[11px] text-slate-500">
                {isRtl
                  ? 'عند التفعيل، يمكن لموظف العمليات إغلاق الطلب المكتمل مباشرة دون الحاجة لموافقة ثنائية من المسؤول.'
                  : 'When active, staff can directly mark resolved requests as closed without mandatory admin review.'}
              </p>
            </div>

            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-3">
              <div className="flex items-center justify-between">
                <label className="text-xs font-bold text-slate-900">
                  {isRtl ? 'حجر الرسائل غير المعرفة تلقائياً' : 'Quarantine Unmatched Incoming Emails'}
                </label>
                <input
                  type="checkbox"
                  checked={dataProtectionSettings.quarantineUnmatched}
                  onChange={e => setDataProtectionSettings(prev => ({ ...prev, quarantineUnmatched: e.target.checked }))}
                  className="rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                />
              </div>
              <p className="text-[11px] text-slate-500">
                {isRtl
                  ? 'نقل أي بريد وارد لا يحتوي على رقم مرجعي واضح لفرع أو طلب إلى قسم مراجعة البريد غير المرتبط.'
                  : 'Route unrecognized incoming emails directly to the Other/Review inbox for manual supervisor link.'}
              </p>
            </div>

            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
              <label className="block text-xs font-bold text-slate-900">
                {isRtl ? 'الحد الأقصى للاستجابة المستهدفة (SLA Hours)' : 'Target SLA Response Time (Hours)'}
              </label>
              <input
                type="number"
                min={1}
                max={72}
                value={dataProtectionSettings.slaHours}
                onChange={e => setDataProtectionSettings(prev => ({ ...prev, slaHours: parseInt(e.target.value, 10) || 10 }))}
                className="w-full text-xs bg-white border border-slate-200 rounded-xl px-3 py-2 text-slate-900"
              />
              <p className="text-[11px] text-slate-500">
                {isRtl ? 'المهلة الزمنية بالـ ساعات قبل وسم الطلب بالمتأخر (Overdue)' : 'Hours before marking active IPT requests as Overdue.'}
              </p>
            </div>

            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
              <label className="block text-xs font-bold text-slate-900">
                {isRtl ? 'الإغلاق التلقائي للطلبات المنجزة بعد (أيام)' : 'Auto-Close Inactive Resolved Requests (Days)'}
              </label>
              <input
                type="number"
                min={1}
                max={90}
                value={dataProtectionSettings.autoCloseResolvedDays}
                onChange={e => setDataProtectionSettings(prev => ({ ...prev, autoCloseResolvedDays: parseInt(e.target.value, 10) || 14 }))}
                className="w-full text-xs bg-white border border-slate-200 rounded-xl px-3 py-2 text-slate-900"
              />
              <p className="text-[11px] text-slate-500">
                {isRtl ? 'عدد الأيام لنقل الطلب المستجاب له إلى الأرشيف النهائي.' : 'Days before automatically archiving dormant completed requests.'}
              </p>
            </div>
          </div>
        </div>
      )}

      {/* SUB TAB 9: AUDIT LOG */}
      {activeSubTab === 'audit_log' && (
        <AuditLogsView />
      )}

      {/* MODAL: DIRECT ADD USER */}
      {showDirectAddModal && (
        <div className="fixed inset-0 bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-4 z-50 animate-in fade-in">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl max-w-md w-full p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-lg bg-blue-100 flex items-center justify-center text-blue-600">
                  <UserPlus className="w-4 h-4" />
                </div>
                <h3 className="font-bold text-slate-900 text-sm">
                  {isRtl ? 'إضافة مستخدم جديد للنظام' : 'Add New System User'}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setShowDirectAddModal(false)}
                className="text-slate-400 hover:text-slate-600 text-sm font-bold"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleExecuteDirectAdd} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  {isRtl ? 'الاسم الكامل' : 'Full Name'} *
                </label>
                <input
                  type="text"
                  value={directName}
                  onChange={e => setDirectName(e.target.value)}
                  required
                  placeholder={isRtl ? 'مثال: عبد الله السليمان' : 'e.g. Abdullah Al-Suleiman'}
                  className="w-full text-xs bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-slate-900 focus:outline-blue-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  {isRtl ? 'البريد الإلكتروني الرسمي' : 'Official Email Address'} *
                </label>
                <input
                  type="email"
                  value={directEmail}
                  onChange={e => setDirectEmail(e.target.value)}
                  required
                  placeholder="user@shatialwasl.com.sa"
                  className="w-full text-xs bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-slate-900 focus:outline-blue-500 font-mono"
                />
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="block text-xs font-semibold text-slate-700">
                    {isRtl ? 'كلمة المرور الابتدائية' : 'Initial Password'} *
                  </label>
                  <button
                    type="button"
                    onClick={() => setDirectPassword('Admin@2025')}
                    className="text-[11px] font-bold text-blue-600 hover:text-blue-700 underline"
                  >
                    {isRtl ? 'استخدام الافتراضية (Admin@2025)' : 'Use Default (Admin@2025)'}
                  </button>
                </div>
                <input
                  type="text"
                  value={directPassword}
                  onChange={e => setDirectPassword(e.target.value)}
                  required
                  placeholder="Admin@2025"
                  className="w-full text-xs bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-slate-900 focus:outline-blue-500 font-mono"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  {isRtl ? 'مستوى الصلاحية (الدور)' : 'System Role'} *
                </label>
                <select
                  value={directRole}
                  onChange={e => setDirectRole(e.target.value as any)}
                  className="w-full text-xs bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-slate-900 focus:outline-blue-500"
                >
                  <option value="employee">{isRtl ? 'موظف عمليات ومتابعة (Employee)' : 'IPT Employee'}</option>
                  <option value="admin">{isRtl ? 'مسؤول عمليات وصلاحيات (Admin)' : 'Operations Admin'}</option>
                  <option value="super_admin">{isRtl ? 'مدير عام للنظام (Super Admin)' : 'Super Admin'}</option>
                </select>
              </div>

              <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setShowDirectAddModal(false)}
                  className="px-3.5 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-xl transition-colors"
                >
                  {isRtl ? 'إلغاء' : 'Cancel'}
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="px-4 py-2 text-xs font-bold text-white bg-blue-600 hover:bg-blue-500 rounded-xl shadow-sm transition-all flex items-center gap-1.5 disabled:opacity-50"
                >
                  {isSubmitting ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <UserPlus className="w-3.5 h-3.5" />}
                  <span>{isRtl ? 'إنشاء وتفعيل الحساب' : 'Create & Activate'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: EDIT USER */}
      {editingUser && (
        <div className="fixed inset-0 bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-4 z-50 animate-in fade-in">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl max-w-md w-full p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-lg bg-blue-100 flex items-center justify-center text-blue-600">
                  <Edit2 className="w-4 h-4" />
                </div>
                <h3 className="font-bold text-slate-900 text-sm">{isRtl ? 'تعديل بيانات وصلاحيات المستخدم' : 'Edit User Profile & Role'}</h3>
              </div>
              <button
                type="button"
                onClick={() => setEditingUser(null)}
                className="text-slate-400 hover:text-slate-600 text-sm font-bold"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleExecuteEdit} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  {isRtl ? 'الاسم الكامل' : 'Full Name'} *
                </label>
                <input
                  type="text"
                  value={editName}
                  onChange={e => setEditName(e.target.value)}
                  required
                  className="w-full text-xs bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-slate-900 focus:outline-blue-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  {isRtl ? 'البريد الإلكتروني' : 'Email Address'} *
                </label>
                <input
                  type="email"
                  value={editEmail}
                  onChange={e => setEditEmail(e.target.value)}
                  required
                  className="w-full text-xs bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-slate-900 focus:outline-blue-500 font-mono"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  {isRtl ? 'مستوى الصلاحية (الدور)' : 'Role'} *
                </label>
                <select
                  value={editRole}
                  onChange={e => setEditRole(e.target.value as any)}
                  disabled={editingUser.email.toLowerCase() === 'suleimanabdo@shatialwasl.com.sa' || editingUser.userId === 'USR-SUPERADMIN'}
                  className="w-full text-xs bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-slate-900 focus:outline-blue-500 disabled:opacity-50"
                >
                  <option value="employee">{isRtl ? 'موظف عمليات ومتابعة (Employee)' : 'IPT Employee'}</option>
                  <option value="admin">{isRtl ? 'مسؤول عمليات وصلاحيات (Admin)' : 'Operations Admin'}</option>
                  <option value="super_admin">{isRtl ? 'مدير عام للنظام (Super Admin)' : 'Super Admin'}</option>
                </select>
              </div>

              <div className="flex items-center gap-2 pt-1">
                <input
                  type="checkbox"
                  id="edit-active-toggle"
                  checked={editActive}
                  onChange={e => setEditActive(e.target.checked)}
                  disabled={editingUser.email.toLowerCase() === 'suleimanabdo@shatialwasl.com.sa' || editingUser.userId === 'USR-SUPERADMIN'}
                  className="rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                />
                <label htmlFor="edit-active-toggle" className="text-xs text-slate-700 font-medium">
                  {isRtl ? 'الحساب مفعل ومصرح له بالدخول' : 'Account is active and authorized to log in'}
                </label>
              </div>

              <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setEditingUser(null)}
                  className="px-3.5 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-xl transition-colors"
                >
                  {isRtl ? 'إلغاء' : 'Cancel'}
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="px-4 py-2 text-xs font-bold text-white bg-blue-600 hover:bg-blue-500 rounded-xl shadow-sm transition-all flex items-center gap-1.5 disabled:opacity-50"
                >
                  {isSubmitting ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
                  <span>{isRtl ? 'حفظ التعديلات' : 'Save Changes'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: RESET USER PASSWORD */}
      {resettingPasswordUser && (
        <div className="fixed inset-0 bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-4 z-50 animate-in fade-in">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl max-w-md w-full p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-lg bg-purple-100 flex items-center justify-center text-purple-600">
                  <KeyRound className="w-4 h-4" />
                </div>
                <h3 className="font-bold text-slate-900 text-sm">
                  {isRtl ? 'إعادة تعيين وتشفير كلمة المرور' : 'Reset & Encrypt User Password'}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setResettingPasswordUser(null)}
                className="text-slate-400 hover:text-slate-600 text-sm font-bold"
              >
                ✕
              </button>
            </div>

            <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 text-xs space-y-1">
              <div className="flex justify-between">
                <span className="text-slate-500">{isRtl ? 'المستخدم:' : 'Target User:'}</span>
                <span className="font-bold text-slate-800">{resettingPasswordUser.fullName}</span>
              </div>
              <div className="flex justify-between font-mono text-[11px]">
                <span className="text-slate-500">{isRtl ? 'البريد:' : 'Email:'}</span>
                <span className="text-slate-700">{resettingPasswordUser.email}</span>
              </div>
            </div>

            <form onSubmit={handleExecuteResetPassword} className="space-y-4">
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="block text-xs font-semibold text-slate-700">
                    {isRtl ? 'كلمة المرور الجديدة' : 'New Password'} *
                  </label>
                  <button
                    type="button"
                    onClick={() => setNewResetPassword('Admin@2025')}
                    className="text-[11px] font-bold text-purple-600 hover:text-purple-700 underline"
                  >
                    {isRtl ? 'استخدام الافتراضية (Admin@2025)' : 'Use Default (Admin@2025)'}
                  </button>
                </div>
                <input
                  type="text"
                  value={newResetPassword}
                  onChange={e => setNewResetPassword(e.target.value)}
                  required
                  placeholder="Admin@2025"
                  className="w-full text-xs bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-slate-900 focus:outline-purple-500 font-mono"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setResettingPasswordUser(null)}
                  className="px-3.5 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-xl transition-colors"
                >
                  {isRtl ? 'إلغاء' : 'Cancel'}
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="px-4 py-2 text-xs font-bold text-white bg-purple-600 hover:bg-purple-500 rounded-xl shadow-sm transition-all flex items-center gap-1.5 disabled:opacity-50"
                >
                  {isSubmitting ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <KeyRound className="w-3.5 h-3.5" />}
                  <span>{isRtl ? 'تحديث وتشفير كلمة المرور' : 'Update & Hash Password'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
