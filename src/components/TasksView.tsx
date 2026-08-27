import React, { useState, useEffect, useMemo } from 'react';
import {
  CheckSquare,
  Square,
  Plus,
  Trash2,
  Calendar,
  Clock,
  CheckCircle2,
  Loader2,
  Search,
  User,
  ListTodo,
  AlertCircle
} from 'lucide-react';
import { OperationalTask, User as UserType } from '../types.js';
import { api } from '../api.js';
import { useAuth } from '../context/AuthContext.js';

export const TasksView: React.FC = () => {
  const { t, language, user: currentUser } = useAuth();
  const [tasks, setTasks] = useState<OperationalTask[]>([]);
  const [users, setUsers] = useState<UserType[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeFrequency, setActiveFrequency] = useState<'all' | 'daily' | 'weekly' | 'monthly'>('all');
  const [statusFilter, setStatusFilter] = useState<'all' | 'pending' | 'completed'>('all');
  const [search, setSearch] = useState('');

  // New task form state
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [frequency, setFrequency] = useState<'daily' | 'weekly' | 'monthly'>('daily');
  const [assignedUserId, setAssignedUserId] = useState('');
  const [isAdding, setIsAdding] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const fetchTasksAndUsers = async () => {
    setLoading(true);
    try {
      const [tasksData, usersData] = await Promise.all([
        api.getTasks(),
        api.getUsers()
      ]);
      setTasks(tasksData);
      setUsers(usersData);
      if (currentUser && !assignedUserId) {
        setAssignedUserId(currentUser.userId);
      }
    } catch (err: any) {
      console.error('Failed fetching tasks or users:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTasksAndUsers();
  }, []);

  const handleToggleTask = async (task: OperationalTask) => {
    const isCurrentlyCompleted = task.completed || task.status === 'completed';
    const newCompleted = !isCurrentlyCompleted;

    // Optimistic UI update
    setTasks(prev =>
      prev.map(t =>
        t.taskId === task.taskId
          ? { ...t, completed: newCompleted, status: newCompleted ? 'completed' : 'pending' }
          : t
      )
    );

    try {
      await api.updateTask(task.taskId, {
        completed: newCompleted,
        status: newCompleted ? 'completed' : 'pending'
      });
    } catch (err: any) {
      console.error('Failed toggling task:', err);
      // Revert on error
      fetchTasksAndUsers();
    }
  };

  const handleAddTask = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;

    setIsAdding(true);
    setErrorMsg(null);
    try {
      const targetUserId = assignedUserId || (currentUser ? currentUser.userId : '');
      const newTask = await api.addTask({
        title: title.trim(),
        description: description.trim(),
        frequency,
        assignedUserId: targetUserId,
        period: new Date().toISOString().slice(0, 10),
        status: 'pending',
        completed: false
      });
      setTasks(prev => [newTask, ...prev]);
      setTitle('');
      setDescription('');
    } catch (err: any) {
      setErrorMsg(err.message || 'فشل إضافة المهمة');
    } finally {
      setIsAdding(false);
    }
  };

  const handleDeleteTask = async (taskId: string) => {
    if (!window.confirm('هل أنت متأكد من حذف هذه المهمة التشغيلية؟')) return;
    try {
      await api.deleteTask(taskId);
      setTasks(prev => prev.filter(t => t.taskId !== taskId));
    } catch (err: any) {
      alert(err.message || 'فشل حذف المهمة');
    }
  };

  // Filtered tasks
  const filteredTasks = useMemo(() => {
    return tasks.filter(t => {
      // Frequency
      if (activeFrequency !== 'all' && t.frequency !== activeFrequency) return false;

      // Status
      const isComp = t.completed || t.status === 'completed';
      if (statusFilter === 'pending' && isComp) return false;
      if (statusFilter === 'completed' && !isComp) return false;

      // Search
      if (search.trim()) {
        const s = search.toLowerCase().trim();
        const match =
          t.title.toLowerCase().includes(s) ||
          (t.description && t.description.toLowerCase().includes(s)) ||
          (t.assignedUserName && t.assignedUserName.toLowerCase().includes(s));
        if (!match) return false;
      }

      return true;
    });
  }, [tasks, activeFrequency, statusFilter, search]);

  // Completion stats
  const totalCount = tasks.length;
  const completedCount = tasks.filter(t => t.completed || t.status === 'completed').length;
  const percentCompleted = totalCount > 0 ? Math.round((completedCount / totalCount) * 100) : 0;

  return (
    <div className="p-4 sm:p-6 max-w-5xl mx-auto space-y-5">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-blue-600 text-white flex items-center justify-center shadow-xs">
              <ListTodo className="w-5 h-5" />
            </div>
            <div>
              <h1 className="text-lg font-bold text-slate-900">{t.nav.tasks}</h1>
              <p className="text-xs text-slate-500">
                المهام التشغيلية اليومية، الأسبوعية، والشهرية لفريق الـ IPT
              </p>
            </div>
          </div>
        </div>

        {/* Progress Badge */}
        <div className="flex items-center gap-3 bg-white p-2.5 rounded-xl border border-slate-200 shadow-2xs">
          <div className="text-xs">
            <span className="text-slate-500">نسبة الإنجاز: </span>
            <span className="font-bold text-slate-900">{completedCount} من {totalCount} ({percentCompleted}%)</span>
          </div>
          <div className="w-24 bg-slate-100 h-2 rounded-full overflow-hidden">
            <div
              className="bg-emerald-500 h-full rounded-full transition-all duration-300"
              style={{ width: `${percentCompleted}%` }}
            />
          </div>
        </div>
      </div>

      {/* Add Task Form */}
      <div className="bg-white rounded-xl border border-slate-200 p-4 sm:p-5 shadow-2xs space-y-3">
        <h3 className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
          <Plus className="w-4 h-4 text-blue-600" />
          <span>{t.tasks.addTask}</span>
        </h3>

        {errorMsg && (
          <div className="p-2.5 bg-red-50 border border-red-200 rounded-lg text-xs text-red-700 flex items-center gap-1.5">
            <AlertCircle className="w-3.5 h-3.5 shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}

        <form onSubmit={handleAddTask} className="grid grid-cols-1 sm:grid-cols-12 gap-3">
          <div className="sm:col-span-5">
            <label className="block text-[11px] font-semibold text-slate-600 mb-1">عنوان المهمة:</label>
            <input
              type="text"
              value={title}
              onChange={e => setTitle(e.target.value)}
              placeholder="مثال: فحص وتأكيد بريد الفروع الصباحي..."
              required
              className="w-full text-xs bg-slate-50 border border-slate-200 rounded-lg p-2.5 text-slate-900 focus:bg-white focus:border-blue-600"
            />
          </div>

          <div className="sm:col-span-3">
            <label className="block text-[11px] font-semibold text-slate-600 mb-1">الموظف المسؤول:</label>
            <select
              value={assignedUserId}
              onChange={e => setAssignedUserId(e.target.value)}
              className="w-full text-xs bg-slate-50 border border-slate-200 rounded-lg p-2.5 text-slate-900 focus:bg-white focus:border-blue-600"
            >
              {users.map(u => (
                <option key={u.userId} value={u.userId}>
                  {u.fullName} ({u.role === 'super_admin' ? 'Super Admin' : u.role === 'admin' ? 'Admin' : 'Employee'})
                </option>
              ))}
            </select>
          </div>

          <div className="sm:col-span-2">
            <label className="block text-[11px] font-semibold text-slate-600 mb-1">التكرار:</label>
            <select
              value={frequency}
              onChange={e => setFrequency(e.target.value as any)}
              className="w-full text-xs bg-slate-50 border border-slate-200 rounded-lg p-2.5 text-slate-900 focus:bg-white focus:border-blue-600"
            >
              <option value="daily">{t.tasks.daily}</option>
              <option value="weekly">{t.tasks.weekly}</option>
              <option value="monthly">{t.tasks.monthly}</option>
            </select>
          </div>

          <div className="sm:col-span-2 flex items-end">
            <button
              type="submit"
              disabled={isAdding || !title.trim()}
              className="w-full py-2.5 px-4 text-xs font-bold text-white bg-blue-600 hover:bg-blue-500 rounded-lg shadow-2xs flex items-center justify-center gap-1.5 disabled:opacity-50 transition-colors"
            >
              {isAdding ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Plus className="w-3.5 h-3.5" />}
              <span>إضافة</span>
            </button>
          </div>

          <div className="sm:col-span-12">
            <input
              type="text"
              value={description}
              onChange={e => setDescription(e.target.value)}
              placeholder="وصف تفصيلي اختياري للمهمة والملاحظات المتعلقة بها..."
              className="w-full text-xs bg-slate-50 border border-slate-200 rounded-lg p-2 text-slate-900 focus:bg-white focus:border-blue-600"
            />
          </div>
        </form>
      </div>

      {/* Filter toolbar */}
      <div className="bg-white rounded-xl border border-slate-200 p-3 shadow-2xs flex flex-col sm:flex-row items-center justify-between gap-3">
        <div className="flex items-center gap-1.5 bg-slate-100 p-1 rounded-lg text-xs w-full sm:w-auto overflow-x-auto">
          <button
            onClick={() => setActiveFrequency('all')}
            className={`px-3 py-1.5 rounded-md font-semibold transition-colors ${
              activeFrequency === 'all' ? 'bg-white text-slate-900 shadow-2xs' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            جميع المهام ({tasks.length})
          </button>
          <button
            onClick={() => setActiveFrequency('daily')}
            className={`px-3 py-1.5 rounded-md font-semibold transition-colors ${
              activeFrequency === 'daily' ? 'bg-white text-slate-900 shadow-2xs' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            {t.tasks.daily}
          </button>
          <button
            onClick={() => setActiveFrequency('weekly')}
            className={`px-3 py-1.5 rounded-md font-semibold transition-colors ${
              activeFrequency === 'weekly' ? 'bg-white text-slate-900 shadow-2xs' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            {t.tasks.weekly}
          </button>
          <button
            onClick={() => setActiveFrequency('monthly')}
            className={`px-3 py-1.5 rounded-md font-semibold transition-colors ${
              activeFrequency === 'monthly' ? 'bg-white text-slate-900 shadow-2xs' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            {t.tasks.monthly}
          </button>
        </div>

        <div className="flex items-center gap-2 w-full sm:w-auto">
          <div className="relative flex-1 sm:w-48">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute top-1/2 -translate-y-1/2 start-2.5" />
            <input
              type="text"
              value={search}
              onChange={e => setSearch(e.target.value)}
              placeholder="بحث في المهام..."
              className="w-full text-xs bg-slate-50 border border-slate-200 rounded-lg ps-8 pe-2.5 py-1.5 text-slate-900 focus:bg-white"
            />
          </div>

          <select
            value={statusFilter}
            onChange={e => setStatusFilter(e.target.value as any)}
            className="text-xs bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1.5 text-slate-900"
          >
            <option value="all">كل الحالات</option>
            <option value="pending">المعلقة</option>
            <option value="completed">المنجزة</option>
          </select>
        </div>
      </div>

      {/* Tasks List */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-2xs overflow-hidden">
        {loading ? (
          <div className="p-12 text-center text-xs text-slate-400">
            <Loader2 className="w-6 h-6 animate-spin mx-auto text-blue-600 mb-2" />
            <p>{t.common.loading}</p>
          </div>
        ) : filteredTasks.length === 0 ? (
          <div className="p-12 text-center text-slate-400 text-xs space-y-2">
            <CheckSquare className="w-10 h-10 mx-auto text-slate-300" />
            <p className="font-semibold text-slate-700">لا توجد مهام مطابقة</p>
            <p className="text-[11px] text-slate-400">أضف مهام تشغيلية جديدة لتعقب الإجراءات الدورية</p>
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {filteredTasks.map(task => {
              const isCompleted = task.completed || task.status === 'completed';

              return (
                <div
                  key={task.taskId}
                  className={`p-4 flex items-center justify-between gap-3 transition-colors ${
                    isCompleted ? 'bg-slate-50/70' : 'hover:bg-slate-50/80'
                  }`}
                >
                  <div className="flex items-start gap-3.5">
                    <button
                      onClick={() => handleToggleTask(task)}
                      className="mt-0.5 text-blue-600 hover:text-blue-700 focus:outline-hidden transition-transform active:scale-90"
                      title={isCompleted ? 'إعادة المهمة كمعلقة' : 'تعليم المهمة كمنجزة'}
                    >
                      {isCompleted ? (
                        <CheckCircle2 className="w-5 h-5 text-emerald-600" />
                      ) : (
                        <Square className="w-5 h-5 text-slate-400 hover:text-slate-600" />
                      )}
                    </button>

                    <div className="space-y-1">
                      <div className={`text-xs font-bold ${isCompleted ? 'line-through text-slate-400' : 'text-slate-900'}`}>
                        {task.title}
                      </div>

                      {task.description && (
                        <p className={`text-[11px] ${isCompleted ? 'text-slate-400' : 'text-slate-600'}`}>
                          {task.description}
                        </p>
                      )}

                      <div className="flex items-center gap-2.5 flex-wrap pt-0.5">
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-slate-100 text-slate-700">
                          {task.frequency === 'daily' ? t.tasks.daily : task.frequency === 'weekly' ? t.tasks.weekly : t.tasks.monthly}
                        </span>

                        {task.assignedUserName && (
                          <span className="text-[10px] text-slate-500 flex items-center gap-1">
                            <User className="w-3 h-3 text-slate-400" />
                            <span>{task.assignedUserName}</span>
                          </span>
                        )}

                        {task.lastUpdate && (
                          <span className="text-[10px] text-slate-400 flex items-center gap-1">
                            <Clock className="w-3 h-3" />
                            <span>آخر تحديث: {new Date(task.lastUpdate).toLocaleDateString()}</span>
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="shrink-0">
                    <button
                      onClick={() => handleDeleteTask(task.taskId)}
                      className="p-1.5 text-slate-400 hover:text-red-600 rounded-lg hover:bg-red-50 border border-transparent hover:border-red-200 transition-colors"
                      title="حذف المهمة"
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
    </div>
  );
};

