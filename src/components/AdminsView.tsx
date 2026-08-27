import React, { useState, useEffect } from 'react';
import {
  UserCheck,
  UserPlus,
  Shield,
  Copy,
  Check,
  Mail,
  KeyRound,
  AlertCircle,
  ShieldAlert,
  Loader2,
  Clock,
  Send,
  Trash2,
  RefreshCw,
  Ban,
  Search,
  Filter,
  CheckCircle2,
  Crown,
  Users,
  Lock,
  UserX,
  Edit2,
  ArrowUpRight,
  ArrowDownRight,
  Eye,
  EyeOff
} from 'lucide-react';
import { User, AdminInvitation, UserRole } from '../types.js';
import { api } from '../api.js';
import { useAuth } from '../context/AuthContext.js';

interface AdminsViewProps {
  users: User[];
  onRefresh: () => void;
}

export const AdminsView: React.FC<AdminsViewProps> = ({ users, onRefresh }) => {
  const { t, language, isSuperAdmin, user: currentUser } = useAuth();
  const isRtl = language === 'ar';

  const [activeSubTab, setActiveSubTab] = useState<'users' | 'invitations' | 'handover'>('users');
  const [invitations, setInvitations] = useState<AdminInvitation[]>([]);
  const [loadingInvitations, setLoadingInvitations] = useState(false);
  
  // Modals state
  const [showInviteModal, setShowInviteModal] = useState(false);
  const [showDirectAddModal, setShowDirectAddModal] = useState(false);
  const [editingUser, setEditingUser] = useState<User | null>(null);
  const [resettingPasswordUser, setResettingPasswordUser] = useState<User | null>(null);
  const [newResetPassword, setNewResetPassword] = useState('');
  const [showPasswordText, setShowPasswordText] = useState(false);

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

  // Invitation Form
  const [inviteEmail, setInviteEmail] = useState('');
  const [inviteName, setInviteName] = useState('');
  const [inviteRole, setInviteRole] = useState<UserRole>('admin');
  const [expiresInDays, setExpiresInDays] = useState<number>(7);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [modalFeedback, setModalFeedback] = useState<{
    inviteLink: string;
    emailSent: boolean;
    emailError?: string;
  } | null>(null);
  const [copiedLink, setCopiedLink] = useState(false);

  // Table Filters
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'pending' | 'accepted' | 'expired' | 'revoked'>('all');
  const [roleFilter, setRoleFilter] = useState<'all' | UserRole>('all');
  const [actionLoadingId, setActionLoadingId] = useState<string | null>(null);
  const [feedbackMessage, setFeedbackMessage] = useState<{ text: string; type: 'success' | 'error' } | null>(null);

  const fetchInvitations = async () => {
    setLoadingInvitations(true);
    try {
      const list = await api.getInvitations();
      setInvitations(list);
    } catch (err: any) {
      console.error('Failed fetching invitations:', err);
    } finally {
      setLoadingInvitations(false);
    }
  };

  useEffect(() => {
    fetchInvitations();
  }, []);

  const handleSendInvite = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inviteEmail.trim() || !inviteName.trim()) return;

    setIsSubmitting(true);
    setFeedbackMessage(null);
    try {
      const res = await api.sendInvitation(
        inviteEmail.trim(),
        inviteName.trim(),
        inviteRole,
        expiresInDays
      );

      setModalFeedback({
        inviteLink: res.inviteLink,
        emailSent: res.emailSent,
        emailError: res.emailError
      });

      await fetchInvitations();
      onRefresh();
    } catch (err: any) {
      setFeedbackMessage({
        text: err.message || (isRtl ? 'فشل إرسال الدعوة' : 'Invitation failed'),
        type: 'error'
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDirectAddUser = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!directEmail.trim() || !directName.trim() || !directPassword) return;

    setIsSubmitting(true);
    setFeedbackMessage(null);
    try {
      await api.createUser({
        fullName: directName.trim(),
        email: directEmail.trim(),
        password: directPassword,
        role: directRole,
        active: true
      });

      setFeedbackMessage({
        text: isRtl
          ? `تم إنشاء وتفعيل حساب ${directName} بنجاح برتبة (${directRole})`
          : `User ${directName} created successfully with role (${directRole})`,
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

  const handleOpenEditUser = (u: User) => {
    setEditingUser(u);
    setEditName(u.fullName);
    setEditEmail(u.email);
    setEditRole(u.role);
    setEditActive(u.active);
  };

  const handleSaveEditUser = async (e: React.FormEvent) => {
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
          ? `تم تحديث بيانات المستخدم ${editName} بنجاح`
          : `User ${editName} updated successfully`,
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

  const handlePromoteDemote = async (targetUser: User, newRole: UserRole) => {
    const isPrimarySuperAdmin = targetUser.email.toLowerCase() === 'infimartbd@gmail.com' || targetUser.userId === 'USR-SUPERADMIN';
    if (isPrimarySuperAdmin && newRole !== 'super_admin') {
      alert(isRtl ? 'لا يمكن تغيير دور Super Admin الأساسي' : 'Cannot change role of primary Super Admin');
      return;
    }

    setActionLoadingId(targetUser.userId);
    setFeedbackMessage(null);
    try {
      await api.updateUser(targetUser.userId, { role: newRole });
      setFeedbackMessage({
        text: isRtl
          ? `تم تغيير دور ${targetUser.fullName} فوراً إلى (${newRole})`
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
          ? `تم إعادة تعيين كلمة المرور للمستخدم ${resettingPasswordUser.fullName} بنجاح`
          : `Password reset successfully for ${resettingPasswordUser.fullName}`,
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

  const handleDeleteUser = async (targetUser: User) => {
    const isPrimarySuperAdmin = targetUser.email.toLowerCase() === 'infimartbd@gmail.com' || targetUser.userId === 'USR-SUPERADMIN' || targetUser.role === 'super_admin';
    if (isPrimarySuperAdmin) {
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
        text: isRtl ? `تم حذف المستخدم ${targetUser.fullName} نهائياً` : `User ${targetUser.fullName} deleted successfully`,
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

  const handleToggleUserStatus = async (targetUser: User) => {
    const isPrimarySuperAdmin = targetUser.email.toLowerCase() === 'infimartbd@gmail.com' || targetUser.userId === 'USR-SUPERADMIN';
    if (isPrimarySuperAdmin) {
      alert(isRtl ? 'لا يمكن تعطيل حساب Super Admin الأساسي' : 'Cannot disable primary Super Admin');
      return;
    }
    setActionLoadingId(targetUser.userId);
    try {
      await api.updateUser(targetUser.userId, { active: !targetUser.active });
      onRefresh();
      setFeedbackMessage({
        text: isRtl ? `تم تحديث حالة الحساب لـ ${targetUser.fullName}` : `User status updated for ${targetUser.fullName}`,
        type: 'success'
      });
    } catch (err: any) {
      setFeedbackMessage({
        text: err.message || 'Failed to update user',
        type: 'error'
      });
    } finally {
      setActionLoadingId(null);
    }
  };

  const handleResend = async (inv: AdminInvitation) => {
    setActionLoadingId(inv.invitationId);
    try {
      await api.resendInvitation(inv.invitationId, 7);
      setFeedbackMessage({
        text: isRtl
          ? `تم تجديد وإعادة إرسال الدعوة إلى ${inv.fullName} بنجاح`
          : `Invitation renewed and sent to ${inv.fullName}`,
        type: 'success'
      });
      await fetchInvitations();
    } catch (err: any) {
      setFeedbackMessage({
        text: err.message || (isRtl ? 'فشل تجديد الدعوة' : 'Failed to renew invitation'),
        type: 'error'
      });
    } finally {
      setActionLoadingId(null);
    }
  };

  const handleRevoke = async (inv: AdminInvitation) => {
    if (!confirm(isRtl ? `هل أنت متأكد من إلغاء دعوة ${inv.fullName}؟` : `Revoke invitation for ${inv.fullName}?`)) {
      return;
    }
    setActionLoadingId(inv.invitationId);
    try {
      await api.revokeInvitation(inv.invitationId);
      setFeedbackMessage({
        text: isRtl ? 'تم إلغاء الدعوة بنجاح' : 'Invitation revoked successfully',
        type: 'success'
      });
      await fetchInvitations();
    } catch (err: any) {
      setFeedbackMessage({
        text: err.message || 'Failed to revoke',
        type: 'error'
      });
    } finally {
      setActionLoadingId(null);
    }
  };

  const handleDeleteInvite = async (inv: AdminInvitation) => {
    if (!confirm(isRtl ? `هل أنت متأكد من حذف سجل هذه الدعوة نهائياً؟` : `Delete this invitation record?`)) {
      return;
    }
    setActionLoadingId(inv.invitationId);
    try {
      await api.deleteInvitation(inv.invitationId);
      setFeedbackMessage({
        text: isRtl ? 'تم حذف سجل الدعوة' : 'Invitation record deleted',
        type: 'success'
      });
      await fetchInvitations();
    } catch (err: any) {
      setFeedbackMessage({
        text: err.message || 'Failed to delete',
        type: 'error'
      });
    } finally {
      setActionLoadingId(null);
    }
  };

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 3000);
  };

  const getStatusBadge = (status: AdminInvitation['status']) => {
    switch (status) {
      case 'accepted':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800 border border-emerald-200">
            <CheckCircle2 className="w-3 h-3" />
            <span>{isRtl ? 'تم التفعيل والدخول' : 'Accepted & Active'}</span>
          </span>
        );
      case 'pending':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 text-amber-800 border border-amber-200">
            <Clock className="w-3 h-3" />
            <span>{isRtl ? 'بانتظار قبول الدعوة' : 'Pending Activation'}</span>
          </span>
        );
      case 'expired':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-slate-100 text-slate-700 border border-slate-200">
            <AlertCircle className="w-3 h-3" />
            <span>{isRtl ? 'منتهية الصلاحية' : 'Expired'}</span>
          </span>
        );
      case 'revoked':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-red-100 text-red-800 border border-red-200">
            <Ban className="w-3 h-3" />
            <span>{isRtl ? 'ملغاة' : 'Revoked'}</span>
          </span>
        );
    }
  };

  const getRoleBadge = (role: UserRole) => {
    switch (role) {
      case 'super_admin':
        return (
          <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-purple-100 text-purple-800 border border-purple-200 flex items-center gap-1 w-fit">
            <Crown className="w-3 h-3 text-purple-600" />
            <span>{t.roles.super_admin}</span>
          </span>
        );
      case 'admin':
        return (
          <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-blue-100 text-blue-800 border border-blue-200 flex items-center gap-1 w-fit">
            <Shield className="w-3 h-3 text-blue-600" />
            <span>{t.roles.admin}</span>
          </span>
        );
      default:
        return (
          <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-slate-100 text-slate-800 border border-slate-200 flex items-center gap-1 w-fit">
            <Users className="w-3 h-3 text-slate-600" />
            <span>{t.roles.employee}</span>
          </span>
        );
    }
  };

  // Filtered lists
  const filteredInvitations = invitations.filter(inv => {
    if (statusFilter !== 'all' && inv.status !== statusFilter) return false;
    if (roleFilter !== 'all' && inv.role !== roleFilter) return false;
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase().trim();
      return (
        inv.email.toLowerCase().includes(q) ||
        inv.fullName.toLowerCase().includes(q) ||
        inv.invitedByName.toLowerCase().includes(q)
      );
    }
    return true;
  });

  const filteredUsers = users.filter(u => {
    if (roleFilter !== 'all' && u.role !== roleFilter) return false;
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase().trim();
      return (
        u.email.toLowerCase().includes(q) ||
        u.fullName.toLowerCase().includes(q) ||
        u.userId.toLowerCase().includes(q)
      );
    }
    return true;
  });

  return (
    <div className="p-4 sm:p-6 max-w-7xl mx-auto space-y-6 animate-in fade-in duration-200">
      
      {/* Top Banner: Super Admin Authority & Access System */}
      <div className="bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 text-white rounded-2xl p-5 sm:p-6 border border-slate-800 shadow-xl relative overflow-hidden">
        <div className="absolute top-0 end-0 w-64 h-64 bg-blue-500/10 rounded-full blur-3xl pointer-events-none" />
        
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 relative z-10">
          <div className="flex items-start gap-4">
            <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-purple-600 to-blue-600 flex items-center justify-center shadow-lg shrink-0">
              <Crown className="w-6 h-6 text-white" />
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h1 className="text-lg sm:text-xl font-black tracking-tight">
                  {isRtl ? 'مركز إدارة المستخدمين والصلاحيات (Super Admin)' : 'User Management & Access Control Panel'}
                </h1>
                <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-purple-500/20 text-purple-300 border border-purple-400/30">
                  {isRtl ? 'تحكم كامل ومباشر' : 'Full Super Admin Control'}
                </span>
              </div>
              <p className="text-xs text-slate-300 mt-1 max-w-2xl leading-relaxed">
                {isRtl
                  ? 'إدارة متكاملة لجميع المسؤولين والموظفين: إضافة مستخدم جديد، ترقية/تنزيل الرتب، تعديل البيانات، إعادة تعيين كلمات المرور، والتحكم بحالة التفعيل والحذف دون الحاجة لتعديل قواعد البيانات يدوياً.'
                  : 'Complete user lifecycle management: Add users, promote/demote roles, edit profiles, reset passwords, and toggle active status directly with immediate database persistence.'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 flex-wrap shrink-0">
            {isSuperAdmin && (
              <button
                onClick={() => {
                  setDirectName('');
                  setDirectEmail('');
                  setDirectPassword('');
                  setDirectRole('employee');
                  setShowDirectAddModal(true);
                }}
                className="inline-flex items-center justify-center gap-2 px-3.5 py-2.5 text-xs font-bold text-slate-900 bg-emerald-400 hover:bg-emerald-300 rounded-xl shadow-lg transition-all hover:scale-[1.02] active:scale-[0.98]"
              >
                <UserPlus className="w-4 h-4" />
                <span>{isRtl ? 'إضافة مستخدم مباشر' : 'Add User Directly'}</span>
              </button>
            )}

            <button
              onClick={() => {
                setModalFeedback(null);
                setInviteEmail('');
                setInviteName('');
                setInviteRole('admin');
                setShowInviteModal(true);
              }}
              className="inline-flex items-center justify-center gap-2 px-3.5 py-2.5 text-xs font-bold text-white bg-blue-600 hover:bg-blue-500 rounded-xl shadow-lg shadow-blue-500/25 transition-all hover:scale-[1.02] active:scale-[0.98]"
            >
              <Send className="w-4 h-4" />
              <span>{isRtl ? 'إرسال دعوة رسمية' : 'Send Invite'}</span>
            </button>
          </div>
        </div>

        {/* Super Admin Status Bar */}
        <div className="mt-4 pt-4 border-t border-slate-800/80 flex flex-wrap items-center justify-between gap-3 text-xs">
          <div className="flex items-center gap-2 text-slate-300">
            <span className="text-slate-400">{isRtl ? 'المسؤول العام المحمي (Super Admin):' : 'Protected Super Admin:'}</span>
            <span className="font-mono text-purple-300 font-bold bg-purple-950/60 px-2.5 py-0.5 rounded-md border border-purple-800/60 flex items-center gap-1.5">
              <Shield className="w-3.5 h-3.5 text-purple-400" />
              <span>infimartbd@gmail.com</span>
            </span>
          </div>

          <div className="flex items-center gap-4 text-[11px] text-slate-400">
            <span className="flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
              <span>{isRtl ? 'حماية الحساب الأساسي مفعلة' : 'Root Protection Active'}</span>
            </span>
            <span>•</span>
            <span>{users.length} {isRtl ? 'مستخدم مسجل' : 'Registered Users'}</span>
            <span>•</span>
            <span>{invitations.length} {isRtl ? 'دعوة' : 'Invites'}</span>
          </div>
        </div>
      </div>

      {/* Global feedback message */}
      {feedbackMessage && (
        <div
          className={`p-3.5 rounded-xl text-xs flex items-center justify-between gap-2 animate-in fade-in shadow-xs ${
            feedbackMessage.type === 'success'
              ? 'bg-emerald-50 text-emerald-900 border border-emerald-200'
              : 'bg-red-50 text-red-900 border border-red-200'
          }`}
        >
          <div className="flex items-center gap-2">
            {feedbackMessage.type === 'success' ? (
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            ) : (
              <AlertCircle className="w-4 h-4 text-red-600 shrink-0" />
            )}
            <span className="font-medium">{feedbackMessage.text}</span>
          </div>
          <button
            onClick={() => setFeedbackMessage(null)}
            className="text-xs font-bold px-2 py-0.5 rounded-md hover:bg-black/5"
          >
            ✕
          </button>
        </div>
      )}

      {/* Sub Navigation Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-3">
        <div className="flex items-center gap-2">
          <button
            onClick={() => setActiveSubTab('users')}
            className={`px-4 py-2 text-xs font-bold rounded-xl transition-all flex items-center gap-2 ${
              activeSubTab === 'users'
                ? 'bg-slate-900 text-white shadow-md'
                : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
            }`}
          >
            <Users className="w-4 h-4" />
            <span>{isRtl ? 'إدارة المستخدمين والمسؤولين' : 'User Management'}</span>
            <span className={`px-1.5 py-0.2 rounded-full text-[10px] ${activeSubTab === 'users' ? 'bg-slate-700 text-white' : 'bg-slate-200 text-slate-700'}`}>
              {users.length}
            </span>
          </button>

          <button
            onClick={() => setActiveSubTab('invitations')}
            className={`px-4 py-2 text-xs font-bold rounded-xl transition-all flex items-center gap-2 ${
              activeSubTab === 'invitations'
                ? 'bg-slate-900 text-white shadow-md'
                : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
            }`}
          >
            <Mail className="w-4 h-4" />
            <span>{isRtl ? 'سجل الدعوات وبوابة الدخول' : 'Official Invitations'}</span>
            <span className={`px-1.5 py-0.2 rounded-full text-[10px] ${activeSubTab === 'invitations' ? 'bg-slate-700 text-white' : 'bg-slate-200 text-slate-700'}`}>
              {invitations.length}
            </span>
          </button>

          <button
            onClick={() => setActiveSubTab('handover')}
            className={`px-4 py-2 text-xs font-bold rounded-xl transition-all flex items-center gap-2 ${
              activeSubTab === 'handover'
                ? 'bg-slate-900 text-white shadow-md'
                : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
            }`}
          >
            <ShieldAlert className="w-4 h-4" />
            <span>{isRtl ? 'دليل التسليم والصلاحيات' : 'Handover Protocol'}</span>
          </button>
        </div>

        <button
          onClick={() => {
            onRefresh();
            fetchInvitations();
          }}
          className="p-2 text-slate-500 hover:text-slate-800 hover:bg-slate-100 rounded-xl transition-colors flex items-center gap-1.5 text-xs"
          title={isRtl ? 'تحديث القائمة' : 'Refresh'}
        >
          <RefreshCw className="w-3.5 h-3.5" />
          <span className="hidden sm:inline">{isRtl ? 'تحديث' : 'Refresh'}</span>
        </button>
      </div>

      {/* Filter Bar */}
      <div className="bg-slate-50 p-3 rounded-xl border border-slate-200 flex flex-wrap items-center justify-between gap-3">
        <div className="relative flex-1 min-w-[220px]">
          <Search className="w-4 h-4 text-slate-400 absolute top-1/2 -translate-y-1/2 start-3" />
          <input
            type="text"
            value={searchQuery}
            onChange={e => setSearchQuery(e.target.value)}
            placeholder={isRtl ? 'بحث بالاسم، البريد الإلكتروني، أو المعرف...' : 'Search by name, email, or ID...'}
            className="w-full text-xs bg-white border border-slate-200 rounded-lg py-2 ps-9 pe-3 text-slate-900 focus:outline-blue-500"
          />
        </div>

        <div className="flex items-center gap-2">
          <Filter className="w-3.5 h-3.5 text-slate-400" />
          <select
            value={roleFilter}
            onChange={e => setRoleFilter(e.target.value as any)}
            className="text-xs bg-white border border-slate-200 rounded-lg px-2.5 py-2 text-slate-700"
          >
            <option value="all">{isRtl ? 'جميع الرتب' : 'All Roles'}</option>
            <option value="super_admin">{t.roles.super_admin}</option>
            <option value="admin">{t.roles.admin}</option>
            <option value="employee">{t.roles.employee}</option>
          </select>

          {activeSubTab === 'invitations' && (
            <select
              value={statusFilter}
              onChange={e => setStatusFilter(e.target.value as any)}
              className="text-xs bg-white border border-slate-200 rounded-lg px-2.5 py-2 text-slate-700"
            >
              <option value="all">{isRtl ? 'جميع الحالات' : 'All Statuses'}</option>
              <option value="pending">{isRtl ? 'بانتظار القبول' : 'Pending'}</option>
              <option value="accepted">{isRtl ? 'تم التفعيل' : 'Accepted'}</option>
              <option value="expired">{isRtl ? 'منتهية' : 'Expired'}</option>
              <option value="revoked">{isRtl ? 'ملغاة' : 'Revoked'}</option>
            </select>
          )}
        </div>
      </div>

      {/* SUB TAB 1: USERS & ADMINS MANAGEMENT */}
      {activeSubTab === 'users' && (
        <div className="bg-white rounded-xl border border-slate-200 shadow-2xs overflow-hidden space-y-4">
          <div className="p-4 border-b border-slate-100 font-bold text-xs text-slate-800 flex items-center justify-between">
            <span>{isRtl ? 'قائمة المستخدمين والمسؤولين' : 'User List & Administration'} ({filteredUsers.length})</span>
            <span className="text-[11px] text-slate-500 font-normal">
              {isRtl ? 'تغيير الأدوار والصلاحيات يتم تطبيقه فوراً' : 'Role and permission changes take effect immediately'}
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-xs text-start">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-slate-600 font-semibold">
                  <th className="py-3 px-4 text-start">{isRtl ? 'المستخدم والمعرف' : 'User & ID'}</th>
                  <th className="py-3 px-4 text-start">{isRtl ? 'البريد الإلكتروني' : 'Email Address'}</th>
                  <th className="py-3 px-4 text-start">{isRtl ? 'مستوى الصلاحية (الدور)' : 'Role'}</th>
                  <th className="py-3 px-4 text-start">{isRtl ? 'ترقية / تنزيل الرتبة' : 'Role Promotion'}</th>
                  <th className="py-3 px-4 text-start">{isRtl ? 'آخر دخول' : 'Last Login'}</th>
                  <th className="py-3 px-4 text-start">{isRtl ? 'الحالة' : 'Status'}</th>
                  <th className="py-3 px-4 text-center">{isRtl ? 'الإجراءات والتحكم' : 'Actions'}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredUsers.map(u => {
                  const isPrimarySuperAdmin = u.email.toLowerCase() === 'infimartbd@gmail.com' || u.userId === 'USR-SUPERADMIN';
                  const isTargetSuperAdmin = u.role === 'super_admin' || isPrimarySuperAdmin;
                  const isLoading = actionLoadingId === u.userId;

                  return (
                    <tr key={u.userId} className="hover:bg-slate-50/80 transition-colors">
                      <td className="py-3 px-4">
                        <div className="font-bold text-slate-900 flex items-center gap-2">
                          {isPrimarySuperAdmin ? (
                            <Crown className="w-4 h-4 text-purple-600 shrink-0" />
                          ) : u.role === 'admin' ? (
                            <Shield className="w-4 h-4 text-blue-600 shrink-0" />
                          ) : (
                            <Users className="w-4 h-4 text-slate-500 shrink-0" />
                          )}
                          <span>{u.fullName}</span>
                        </div>
                        <div className="text-[10px] text-slate-400 font-mono">{u.userId}</div>
                      </td>

                      <td className="py-3 px-4">
                        <span className="font-mono text-slate-800 font-medium">{u.email}</span>
                      </td>

                      <td className="py-3 px-4">
                        {getRoleBadge(u.role)}
                      </td>

                      {/* Immediate Role Promote / Demote Controls */}
                      <td className="py-3 px-4">
                        {isPrimarySuperAdmin ? (
                          <span className="text-[10px] font-bold text-purple-700 bg-purple-50 px-2 py-0.5 rounded-md border border-purple-200">
                            {isRtl ? 'محمي دائم' : 'Protected Root'}
                          </span>
                        ) : (
                          <div className="flex items-center gap-1.5">
                            {u.role === 'employee' && (
                              <button
                                type="button"
                                disabled={isLoading || !isSuperAdmin}
                                onClick={() => handlePromoteDemote(u, 'admin')}
                                title={isRtl ? 'ترقية إلى مسؤول عمليات (Admin)' : 'Promote to Admin'}
                                className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-bold text-blue-700 bg-blue-50 hover:bg-blue-100 border border-blue-200 rounded-lg transition-colors disabled:opacity-50"
                              >
                                <ArrowUpRight className="w-3 h-3 text-blue-600" />
                                <span>{isRtl ? 'ترقية لمسؤول' : 'Promote to Admin'}</span>
                              </button>
                            )}

                            {u.role === 'admin' && (
                              <button
                                type="button"
                                disabled={isLoading || !isSuperAdmin}
                                onClick={() => handlePromoteDemote(u, 'employee')}
                                title={isRtl ? 'تنزيل الرتبة إلى موظف (Employee)' : 'Demote to Employee'}
                                className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-bold text-slate-700 bg-slate-100 hover:bg-slate-200 border border-slate-300 rounded-lg transition-colors disabled:opacity-50"
                              >
                                <ArrowDownRight className="w-3 h-3 text-slate-500" />
                                <span>{isRtl ? 'تنزيل لموظف' : 'Demote to Employee'}</span>
                              </button>
                            )}

                            {isSuperAdmin && u.role !== 'super_admin' && (
                              <button
                                type="button"
                                disabled={isLoading}
                                onClick={() => {
                                  if (confirm(isRtl ? `هل أنت متأكد من ترقية ${u.fullName} إلى Super Admin كامل الصلاحيات؟` : `Promote ${u.fullName} to Super Admin?`)) {
                                    handlePromoteDemote(u, 'super_admin');
                                  }
                                }}
                                title={isRtl ? 'ترقية إلى Super Admin' : 'Promote to Super Admin'}
                                className="p-1 text-purple-700 hover:bg-purple-50 rounded-md border border-purple-200"
                              >
                                <Crown className="w-3 h-3" />
                              </button>
                            )}
                          </div>
                        )}
                      </td>

                      <td className="py-3 px-4 text-slate-500 text-[11px]">
                        {u.lastLoginAt ? (
                          new Date(u.lastLoginAt).toLocaleDateString(language === 'ar' ? 'ar-SA' : 'en-US', {
                            month: 'short',
                            day: 'numeric',
                            hour: '2-digit',
                            minute: '2-digit'
                          })
                        ) : (
                          <span className="text-slate-400">{isRtl ? 'لم يسجل دخول' : 'Never logged in'}</span>
                        )}
                      </td>

                      <td className="py-3 px-4">
                        {u.active ? (
                          <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800 border border-emerald-200">
                            {isRtl ? 'نشط' : 'Active'}
                          </span>
                        ) : (
                          <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-red-100 text-red-800 border border-red-200">
                            {isRtl ? 'معلق' : 'Suspended'}
                          </span>
                        )}
                      </td>

                      {/* Action buttons: Edit, Reset Password, Toggle Active, Delete */}
                      <td className="py-3 px-4 text-center">
                        <div className="flex items-center justify-center gap-1">
                          
                          {/* Edit details */}
                          <button
                            type="button"
                            onClick={() => handleOpenEditUser(u)}
                            title={isRtl ? 'تعديل بيانات المستخدم' : 'Edit User'}
                            className="p-1.5 text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                          >
                            <Edit2 className="w-3.5 h-3.5" />
                          </button>

                          {/* Reset Password */}
                          <button
                            type="button"
                            onClick={() => {
                              setResettingPasswordUser(u);
                              setNewResetPassword('');
                            }}
                            title={isRtl ? 'إعادة تعيين كلمة المرور' : 'Reset Password'}
                            className="p-1.5 text-amber-600 hover:bg-amber-50 rounded-lg transition-colors"
                          >
                            <KeyRound className="w-3.5 h-3.5" />
                          </button>

                          {/* Toggle Active/Suspended */}
                          {!isPrimarySuperAdmin && (
                            <button
                              type="button"
                              disabled={isLoading}
                              onClick={() => handleToggleUserStatus(u)}
                              title={u.active ? (isRtl ? 'تعطيل الحساب' : 'Suspend') : (isRtl ? 'تفعيل الحساب' : 'Activate')}
                              className={`p-1.5 rounded-lg transition-colors disabled:opacity-50 ${
                                u.active
                                  ? 'text-amber-600 hover:bg-amber-50'
                                  : 'text-emerald-600 hover:bg-emerald-50'
                              }`}
                            >
                              {u.active ? <UserX className="w-3.5 h-3.5" /> : <UserCheck className="w-3.5 h-3.5" />}
                            </button>
                          )}

                          {/* Delete user */}
                          {!isPrimarySuperAdmin && !isTargetSuperAdmin && (
                            <button
                              type="button"
                              disabled={isLoading}
                              onClick={() => handleDeleteUser(u)}
                              title={isRtl ? 'حذف المستخدم نهائياً' : 'Delete User'}
                              className="p-1.5 text-red-600 hover:bg-red-50 rounded-lg transition-colors disabled:opacity-50"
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
      )}

      {/* SUB TAB 2: INVITATIONS */}
      {activeSubTab === 'invitations' && (
        <div className="bg-white rounded-xl border border-slate-200 shadow-2xs overflow-hidden space-y-4">
          <div className="p-4 border-b border-slate-100 font-bold text-xs text-slate-800 flex items-center justify-between">
            <span>{isRtl ? 'سجل الدعوات وتصاريح الدخول' : 'Official Invitations Register'} ({filteredInvitations.length})</span>
            <span className="text-[11px] text-slate-400 font-normal">
              {isRtl ? 'الدعوات الصادرة والموثقة' : 'Recorded invites and cryptographic tokens'}
            </span>
          </div>

          {loadingInvitations ? (
            <div className="p-8 text-center space-y-2">
              <Loader2 className="w-6 h-6 text-blue-600 animate-spin mx-auto" />
              <p className="text-xs text-slate-500">{isRtl ? 'جاري تحميل سجل الدعوات...' : 'Loading invitations...'}</p>
            </div>
          ) : filteredInvitations.length === 0 ? (
            <div className="p-8 text-center space-y-2">
              <Mail className="w-8 h-8 text-slate-300 mx-auto" />
              <p className="text-xs text-slate-500 font-medium">
                {isRtl ? 'لا توجد دعوات مطابقة للمعايير المحددة' : 'No invitations found matching filters'}
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-xs text-start">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-slate-600 font-semibold">
                    <th className="py-3 px-4 text-start">{isRtl ? 'الشخص المدعو والبريد' : 'Invitee & Email'}</th>
                    <th className="py-3 px-4 text-start">{isRtl ? 'الدور الممنوح' : 'Assigned Role'}</th>
                    <th className="py-3 px-4 text-start">{isRtl ? 'المرسل والتاريخ' : 'Invited By & Date'}</th>
                    <th className="py-3 px-4 text-start">{isRtl ? 'الصلاحية' : 'Expiry'}</th>
                    <th className="py-3 px-4 text-start">{isRtl ? 'الحالة' : 'Status'}</th>
                    <th className="py-3 px-4 text-center">{isRtl ? 'الإجراءات' : 'Actions'}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredInvitations.map(inv => {
                    const host = window.location.host;
                    const protocol = window.location.protocol;
                    const inviteLink = `${protocol}//${host}?inviteToken=${inv.token}`;
                    const isExpired = new Date(inv.expiresAt).getTime() < Date.now();

                    return (
                      <tr key={inv.invitationId} className="hover:bg-slate-50/80 transition-colors">
                        <td className="py-3 px-4">
                          <div className="font-bold text-slate-900">{inv.fullName}</div>
                          <div className="font-mono text-[11px] text-blue-600">{inv.email}</div>
                        </td>

                        <td className="py-3 px-4">
                          {getRoleBadge(inv.role)}
                        </td>

                        <td className="py-3 px-4 text-slate-600">
                          <div>{inv.invitedByName}</div>
                          <div className="text-[10px] text-slate-400">
                            {new Date(inv.invitedAt).toLocaleDateString(language === 'ar' ? 'ar-SA' : 'en-US', {
                              year: 'numeric',
                              month: 'short',
                              day: 'numeric',
                              hour: '2-digit',
                              minute: '2-digit'
                            })}
                          </div>
                        </td>

                        <td className="py-3 px-4">
                          <div className={`text-[11px] ${isExpired && inv.status === 'pending' ? 'text-red-600 font-bold' : 'text-slate-600'}`}>
                            {new Date(inv.expiresAt).toLocaleDateString(language === 'ar' ? 'ar-SA' : 'en-US', {
                              month: 'short',
                              day: 'numeric'
                            })}
                          </div>
                        </td>

                        <td className="py-3 px-4">
                          {getStatusBadge(inv.status)}
                        </td>

                        <td className="py-3 px-4">
                          <div className="flex items-center justify-center gap-1.5">
                            {/* Copy Link button */}
                            {inv.status === 'pending' && (
                              <button
                                type="button"
                                onClick={() => copyToClipboard(inviteLink)}
                                title={isRtl ? 'نسخ رابط الدعوة' : 'Copy Invite Link'}
                                className="p-1.5 text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                              >
                                <Copy className="w-3.5 h-3.5" />
                              </button>
                            )}

                            {/* Resend button */}
                            {inv.status !== 'accepted' && (
                              <button
                                type="button"
                                disabled={actionLoadingId === inv.invitationId}
                                onClick={() => handleResend(inv)}
                                title={isRtl ? 'تجديد وإعادة إرسال الدعوة' : 'Renew & Resend'}
                                className="p-1.5 text-emerald-600 hover:bg-emerald-50 rounded-lg transition-colors disabled:opacity-50"
                              >
                                <RefreshCw className={`w-3.5 h-3.5 ${actionLoadingId === inv.invitationId ? 'animate-spin' : ''}`} />
                              </button>
                            )}

                            {/* Revoke button */}
                            {inv.status === 'pending' && (
                              <button
                                type="button"
                                disabled={actionLoadingId === inv.invitationId}
                                onClick={() => handleRevoke(inv)}
                                title={isRtl ? 'إلغاء صلاحية الدعوة' : 'Revoke Invitation'}
                                className="p-1.5 text-amber-600 hover:bg-amber-50 rounded-lg transition-colors disabled:opacity-50"
                              >
                                <Ban className="w-3.5 h-3.5" />
                              </button>
                            )}

                            {/* Delete button */}
                            <button
                              type="button"
                              disabled={actionLoadingId === inv.invitationId}
                              onClick={() => handleDeleteInvite(inv)}
                              title={isRtl ? 'حذف السجل' : 'Delete Record'}
                              className="p-1.5 text-red-600 hover:bg-red-50 rounded-lg transition-colors disabled:opacity-50"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* SUB TAB 3: BOSS HANDOVER GUIDE */}
      {activeSubTab === 'handover' && (
        <div className="bg-gradient-to-r from-slate-900 to-indigo-950 text-white rounded-2xl p-6 border border-slate-800 space-y-6 shadow-xl">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-blue-500/20 border border-blue-400/30 flex items-center justify-center text-blue-400">
              <ShieldAlert className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold">{isRtl ? 'دليل تسليم الإدارة ونقل الصلاحيات الكاملة' : 'System Handover & Executive Ownership Transfer'}</h2>
              <p className="text-xs text-slate-300 mt-0.5">
                {isRtl ? 'خطوات رسمية معتمدة لتسليم إدارة سليمان ميل للمدير العام (Boss) واستلام النظام' : 'Standard executive protocol for delegating full system control and credentials'}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
            <div className="bg-slate-800/70 p-4 rounded-xl border border-slate-700 space-y-2">
              <div className="font-bold text-blue-300 flex items-center gap-1.5">
                <span className="w-5 h-5 rounded-full bg-blue-600 text-white text-[11px] flex items-center justify-center">1</span>
                <span>{isRtl ? 'إرسال دعوة Super Admin' : 'Dispatch Super Admin Invite'}</span>
              </div>
              <p className="text-slate-300 leading-relaxed text-[11px]">
                {isRtl
                  ? 'استخدم زر "إرسال دعوة رسمية"، أدخل البريد الرسمي للمدير مع اختيار دور "Super Admin" لتوليد رابط مباشر لتسجيل حسابه وكلمة مروره.'
                  : 'Use the Send Invitation button, enter the executive email with Super Admin role to grant root privileges.'}
              </p>
            </div>

            <div className="bg-slate-800/70 p-4 rounded-xl border border-slate-700 space-y-2">
              <div className="font-bold text-blue-300 flex items-center gap-1.5">
                <span className="w-5 h-5 rounded-full bg-blue-600 text-white text-[11px] flex items-center justify-center">2</span>
                <span>{isRtl ? 'ربط بريد العمل المركزي' : 'Configure Central Mailbox'}</span>
              </div>
              <p className="text-slate-300 leading-relaxed text-[11px]">
                {isRtl
                  ? 'من تبويب "إعدادات البريد والربط"، يمكن تحديث العنوان المركزي وكلمة مرور التطبيق (App Password) لـ SMTP و IMAP لإرسال واستقبال البريد باسم الشركة.'
                  : 'From Email Settings, configure the central mailbox address and App Passwords for full live SMTP/IMAP syncing.'}
              </p>
            </div>

            <div className="bg-slate-800/70 p-4 rounded-xl border border-slate-700 space-y-2">
              <div className="font-bold text-blue-300 flex items-center gap-1.5">
                <span className="w-5 h-5 rounded-full bg-blue-600 text-white text-[11px] flex items-center justify-center">3</span>
                <span>{isRtl ? 'تصدير التقارير والأرشفة' : 'Export Reports & Audit'}</span>
              </div>
              <p className="text-slate-300 leading-relaxed text-[11px]">
                {isRtl
                  ? 'تحميل كشوفات الإكسل وسجلات الرقابة الشاملة ومؤشرات SLA لجميع الفروع الـ 21 والموظفين لتوثيق الأداء التاريخي.'
                  : 'Download complete Excel reports and audit trail of all 21 branches and employee response SLAs.'}
              </p>
            </div>
          </div>
        </div>
      )}

      {/* MODAL 1: DIRECT ADD USER */}
      {showDirectAddModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl p-6 max-w-md w-full space-y-5 shadow-2xl border border-slate-100 animate-in fade-in zoom-in-95">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center">
                  <UserPlus className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-slate-900">
                    {isRtl ? 'إضافة مستخدم جديد مباشرة' : 'Add New User Directly'}
                  </h3>
                  <p className="text-[11px] text-slate-400">
                    {isRtl ? 'إنشاء فوري مع تعيين كلمة المرور' : 'Direct user provisioning'}
                  </p>
                </div>
              </div>
              <button onClick={() => setShowDirectAddModal(false)} className="text-slate-400 hover:text-slate-600 text-sm font-bold">
                ✕
              </button>
            </div>

            <form onSubmit={handleDirectAddUser} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  {isRtl ? 'الاسم الكامل' : 'Full Name'}
                </label>
                <input
                  type="text"
                  value={directName}
                  onChange={e => setDirectName(e.target.value)}
                  required
                  placeholder={isRtl ? 'مثال: عبد العزيز سليمان' : 'e.g. Abdulaziz Suleiman'}
                  className="w-full text-xs bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-slate-900 focus:outline-emerald-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  {isRtl ? 'البريد الإلكتروني' : 'Email Address'}
                </label>
                <input
                  type="email"
                  value={directEmail}
                  onChange={e => setDirectEmail(e.target.value)}
                  required
                  placeholder="user@suleimangroup.com"
                  className="w-full text-xs bg-slate-50 border border-slate-200 rounded-xl p-2.5 font-mono text-slate-900 focus:outline-emerald-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  {isRtl ? 'مستوى الصلاحية (الدور)' : 'Role'}
                </label>
                <select
                  value={directRole}
                  onChange={e => setDirectRole(e.target.value as any)}
                  className="w-full text-xs bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-slate-900 focus:outline-emerald-500"
                >
                  <option value="employee">{t.roles.employee} (موظف معالجة ومتابعة)</option>
                  <option value="admin">{t.roles.admin} (مسؤول عمليات)</option>
                  {isSuperAdmin && <option value="super_admin">{t.roles.super_admin} (مدير عام كامل الصلاحيات)</option>}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  {isRtl ? 'كلمة المرور الأولية (6 أحرف على الأقل)' : 'Initial Password (Min 6 chars)'}
                </label>
                <div className="relative">
                  <input
                    type={showPasswordText ? "text" : "password"}
                    value={directPassword}
                    onChange={e => setDirectPassword(e.target.value)}
                    required
                    placeholder="••••••••••••"
                    className="w-full text-xs bg-slate-50 border border-slate-200 rounded-xl p-2.5 pe-9 font-mono text-slate-900 focus:outline-emerald-500"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPasswordText(!showPasswordText)}
                    className="absolute top-1/2 -translate-y-1/2 end-3 text-slate-400 hover:text-slate-600"
                  >
                    {showPasswordText ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setShowDirectAddModal(false)}
                  className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-xl"
                >
                  {t.common.cancel}
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="px-5 py-2 text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-500 rounded-xl shadow-md transition-all flex items-center gap-2 disabled:opacity-50"
                >
                  {isSubmitting ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <>
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>{isRtl ? 'إنشاء وتفعيل الحساب' : 'Create & Activate'}</span>
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 2: EDIT USER DETAILS */}
      {editingUser && (
        <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl p-6 max-w-md w-full space-y-5 shadow-2xl border border-slate-100 animate-in fade-in zoom-in-95">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center">
                  <Edit2 className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-slate-900">
                    {isRtl ? 'تعديل بيانات المستخدم' : 'Edit User Profile'}
                  </h3>
                  <p className="text-[11px] text-slate-400 font-mono">
                    {editingUser.userId}
                  </p>
                </div>
              </div>
              <button onClick={() => setEditingUser(null)} className="text-slate-400 hover:text-slate-600 text-sm font-bold">
                ✕
              </button>
            </div>

            <form onSubmit={handleSaveEditUser} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  {isRtl ? 'الاسم الكامل' : 'Full Name'}
                </label>
                <input
                  type="text"
                  value={editName}
                  onChange={e => setEditName(e.target.value)}
                  required
                  className="w-full text-xs bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-slate-900 focus:outline-blue-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  {isRtl ? 'البريد الإلكتروني' : 'Email Address'}
                </label>
                <input
                  type="email"
                  value={editEmail}
                  onChange={e => setEditEmail(e.target.value)}
                  required
                  className="w-full text-xs bg-slate-50 border border-slate-200 rounded-xl p-2.5 font-mono text-slate-900 focus:outline-blue-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  {isRtl ? 'مستوى الصلاحية (الدور)' : 'Role'}
                </label>
                <select
                  value={editRole}
                  onChange={e => setEditRole(e.target.value as any)}
                  disabled={editingUser.email.toLowerCase() === 'infimartbd@gmail.com' || editingUser.userId === 'USR-SUPERADMIN'}
                  className="w-full text-xs bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-slate-900 focus:outline-blue-500 disabled:bg-slate-100 disabled:text-slate-400"
                >
                  <option value="employee">{t.roles.employee} (موظف)</option>
                  <option value="admin">{t.roles.admin} (مسؤول)</option>
                  {isSuperAdmin && <option value="super_admin">{t.roles.super_admin} (Super Admin)</option>}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  {isRtl ? 'حالة الحساب' : 'Account Status'}
                </label>
                <select
                  value={editActive ? 'active' : 'suspended'}
                  onChange={e => setEditActive(e.target.value === 'active')}
                  disabled={editingUser.email.toLowerCase() === 'infimartbd@gmail.com' || editingUser.userId === 'USR-SUPERADMIN'}
                  className="w-full text-xs bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-slate-900 focus:outline-blue-500 disabled:bg-slate-100 disabled:text-slate-400"
                >
                  <option value="active">{isRtl ? 'نشط ومصرح له بالدخول' : 'Active'}</option>
                  <option value="suspended">{isRtl ? 'معلق / موقوف عن العمل' : 'Suspended'}</option>
                </select>
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setEditingUser(null)}
                  className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-xl"
                >
                  {t.common.cancel}
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="px-5 py-2 text-xs font-bold text-white bg-blue-600 hover:bg-blue-500 rounded-xl shadow-md transition-all flex items-center gap-2 disabled:opacity-50"
                >
                  {isSubmitting ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <>
                      <Check className="w-3.5 h-3.5" />
                      <span>{isRtl ? 'حفظ التعديلات فوراً' : 'Save Changes'}</span>
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 3: RESET PASSWORD */}
      {resettingPasswordUser && (
        <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl p-6 max-w-md w-full space-y-5 shadow-2xl border border-slate-100 animate-in fade-in zoom-in-95">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-lg bg-amber-50 text-amber-600 flex items-center justify-center">
                  <KeyRound className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-slate-900">
                    {isRtl ? 'إعادة تعيين كلمة المرور' : 'Reset User Password'}
                  </h3>
                  <p className="text-[11px] text-slate-500">
                    {resettingPasswordUser.fullName} ({resettingPasswordUser.email})
                  </p>
                </div>
              </div>
              <button onClick={() => setResettingPasswordUser(null)} className="text-slate-400 hover:text-slate-600 text-sm font-bold">
                ✕
              </button>
            </div>

            <form onSubmit={handleExecuteResetPassword} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  {isRtl ? 'كلمة المرور الجديدة (6 أحرف على الأقل)' : 'New Password (Min 6 chars)'}
                </label>
                <div className="relative">
                  <input
                    type={showPasswordText ? "text" : "password"}
                    value={newResetPassword}
                    onChange={e => setNewResetPassword(e.target.value)}
                    required
                    placeholder="••••••••••••"
                    className="w-full text-xs bg-slate-50 border border-slate-200 rounded-xl p-2.5 pe-9 font-mono text-slate-900 focus:outline-amber-500"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPasswordText(!showPasswordText)}
                    className="absolute top-1/2 -translate-y-1/2 end-3 text-slate-400 hover:text-slate-600"
                  >
                    {showPasswordText ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    const generated = 'Pass@' + Math.random().toString(36).substring(2, 8) + '!';
                    setNewResetPassword(generated);
                    setShowPasswordText(true);
                  }}
                  className="text-[11px] text-blue-600 hover:underline font-bold"
                >
                  {isRtl ? 'توليد كلمة مرور قوية عشوائية' : 'Generate Strong Random Password'}
                </button>
              </div>

              <div className="p-3 bg-amber-50 border border-amber-200 rounded-xl text-[11px] text-amber-800">
                {isRtl
                  ? 'سيتم تشفير كلمة المرور فوراً بـ Bcrypt وتطبيقها. سيتمكن المستخدم من تسجيل الدخول بها مباشرة.'
                  : 'Password will be securely hashed and applied immediately for instant sign in.'}
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setResettingPasswordUser(null)}
                  className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-xl"
                >
                  {t.common.cancel}
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="px-5 py-2 text-xs font-bold text-white bg-amber-600 hover:bg-amber-500 rounded-xl shadow-md transition-all flex items-center gap-2 disabled:opacity-50"
                >
                  {isSubmitting ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <>
                      <KeyRound className="w-3.5 h-3.5" />
                      <span>{isRtl ? 'تأكيد وحفظ كلمة المرور' : 'Confirm Reset'}</span>
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 4: SEND INVITATION */}
      {showInviteModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl p-6 max-w-lg w-full space-y-5 shadow-2xl border border-slate-100 animate-in fade-in zoom-in-95">
            
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center">
                  <Send className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-slate-900">
                    {isRtl ? 'إرسال دعوة وتصريح دخول جديد' : 'Send App Invitation & Access Token'}
                  </h3>
                  <p className="text-[11px] text-slate-400">
                    {isRtl ? 'المخول بالإرسال: infimartbd@gmail.com (Super Admin)' : 'Authorized Inviter: infimartbd@gmail.com'}
                  </p>
                </div>
              </div>

              <button
                onClick={() => setShowInviteModal(false)}
                className="text-slate-400 hover:text-slate-600 text-sm font-bold"
              >
                ✕
              </button>
            </div>

            {!modalFeedback ? (
              <form onSubmit={handleSendInvite} className="space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    {isRtl ? 'الاسم الكامل للشخص المدعو' : 'Invitee Full Name'}
                  </label>
                  <input
                    type="text"
                    value={inviteName}
                    onChange={e => setInviteName(e.target.value)}
                    required
                    placeholder={isRtl ? 'مثال: عبد العزيز سليمان' : 'e.g. Abdulaziz Suleiman'}
                    className="w-full text-xs bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-slate-900 focus:outline-blue-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    {isRtl ? 'البريد الإلكتروني المصرح له بالدخول' : 'Authorized Email Address'}
                  </label>
                  <input
                    type="email"
                    value={inviteEmail}
                    onChange={e => setInviteEmail(e.target.value)}
                    required
                    placeholder="user@suleimangroup.com"
                    className="w-full text-xs bg-slate-50 border border-slate-200 rounded-xl p-2.5 font-mono text-slate-900 focus:outline-blue-500"
                  />
                  <p className="text-[10px] text-slate-400 mt-1">
                    {isRtl
                      ? 'سيتم تسجيل هذا البريد حصرياً في قاعدة البيانات كبريد معتمد للدخول'
                      : 'This email will be exclusively registered in the database as authorized.'}
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                      {isRtl ? 'مستوى الصلاحية الممنوح' : 'Assigned Role'}
                    </label>
                    <select
                      value={inviteRole}
                      onChange={e => setInviteRole(e.target.value as any)}
                      className="w-full text-xs bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-slate-900 focus:outline-blue-500"
                    >
                      <option value="employee">{t.roles.employee} (موظف معالجة ومتابعة)</option>
                      <option value="admin">{t.roles.admin} (مسؤول عمليات)</option>
                      <option value="super_admin">{t.roles.super_admin} (مدير عام كامل الصلاحيات)</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                      {isRtl ? 'صلاحية الرابط' : 'Link Expiry'}
                    </label>
                    <select
                      value={expiresInDays}
                      onChange={e => setExpiresInDays(parseInt(e.target.value, 10))}
                      className="w-full text-xs bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-slate-900 focus:outline-blue-500"
                    >
                      <option value={3}>{isRtl ? '3 أيام' : '3 Days'}</option>
                      <option value={7}>{isRtl ? '7 أيام (موصى به)' : '7 Days (Recommended)'}</option>
                      <option value={14}>{isRtl ? '14 يوماً' : '14 Days'}</option>
                      <option value={30}>{isRtl ? '30 يوماً' : '30 Days'}</option>
                    </select>
                  </div>
                </div>

                <div className="p-3 bg-blue-50/70 border border-blue-100 rounded-xl text-[11px] text-blue-800 leading-relaxed">
                  {isRtl
                    ? 'عند إرسال الدعوة، سيتم توليد رمز ورابط مشفر فريد، وإرسال بريد إلكتروني تلقائي للمدعو لتعيين كلمة مروره وتفعيل حسابه.'
                    : 'Dispatches a cryptographically secure token link and emails the invitee to set their credentials.'}
                </div>

                <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
                  <button
                    type="button"
                    onClick={() => setShowInviteModal(false)}
                    className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-xl"
                  >
                    {t.common.cancel}
                  </button>
                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="px-5 py-2 text-xs font-bold text-white bg-blue-600 hover:bg-blue-500 rounded-xl shadow-md transition-all flex items-center gap-2 disabled:opacity-50"
                  >
                    {isSubmitting ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <>
                        <Send className="w-3.5 h-3.5" />
                        <span>{isRtl ? 'إرسال وتوثيق الدعوة' : 'Dispatch Invitation'}</span>
                      </>
                    )}
                  </button>
                </div>
              </form>
            ) : (
              <div className="space-y-4">
                <div className="p-3.5 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-xl text-xs space-y-1">
                  <div className="font-bold flex items-center gap-1.5">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                    <span>{isRtl ? 'تم تسجيل وتوثيق الدعوة بنجاح في قاعدة البيانات!' : 'Invitation successfully registered!'}</span>
                  </div>
                  <p className="text-[11px] text-emerald-700">
                    {modalFeedback.emailSent
                      ? (isRtl ? 'تم إرسال رسالة الدعوة البريدية بنجاح إلى البريد المحدد.' : 'Invitation email sent via central mailbox.')
                      : (isRtl ? 'تم توليد الرابط الآمن وجاهز للمشاركة المباشرة عبر الواتساب أو البريد.' : 'Secure link ready to copy and share.')}
                  </p>
                </div>

                <div className="space-y-1.5">
                  <label className="block text-xs font-semibold text-slate-700">
                    {isRtl ? 'رابط التفعيل المباشر (Invite Link):' : 'Direct Activation Link:'}
                  </label>
                  <div className="p-2.5 bg-slate-100 border border-slate-200 rounded-xl font-mono text-xs break-all text-slate-800 select-all">
                    {modalFeedback.inviteLink}
                  </div>
                </div>

                <div className="flex items-center justify-between pt-2">
                  <button
                    type="button"
                    onClick={() => copyToClipboard(modalFeedback.inviteLink)}
                    className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold text-blue-700 bg-blue-50 hover:bg-blue-100 rounded-xl transition-colors"
                  >
                    {copiedLink ? <Check className="w-4 h-4 text-emerald-600" /> : <Copy className="w-4 h-4" />}
                    <span>{copiedLink ? (isRtl ? 'تم نسخ الرابط' : 'Copied!') : (isRtl ? 'نسخ رابط التفعيل' : 'Copy Link')}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setShowInviteModal(false)}
                    className="px-5 py-2 text-xs font-bold text-white bg-slate-900 hover:bg-slate-800 rounded-xl"
                  >
                    {isRtl ? 'إغلاق' : 'Close'}
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
