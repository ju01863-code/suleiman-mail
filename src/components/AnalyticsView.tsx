import React, { useState, useEffect } from 'react';
import {
  BarChart3,
  TrendingUp,
  Clock,
  CheckCircle2,
  Building2,
  Users,
  Award,
  AlertTriangle,
  Loader2
} from 'lucide-react';
import { BranchPerformanceMetric, EmployeePerformanceMetric } from '../types.js';
import { api } from '../api.js';
import { useAuth } from '../context/AuthContext.js';

export const AnalyticsView: React.FC = () => {
  const { t, language } = useAuth();
  const [branchMetrics, setBranchMetrics] = useState<BranchPerformanceMetric[]>([]);
  const [empMetrics, setEmpMetrics] = useState<EmployeePerformanceMetric[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'branches' | 'employees'>('branches');

  const fetchAnalytics = async () => {
    setLoading(true);
    try {
      const [branches, employees] = await Promise.all([
        api.getBranchAnalytics(),
        api.getEmployeeAnalytics()
      ]);
      setBranchMetrics(branches);
      setEmpMetrics(employees);
    } catch (err: any) {
      console.error('Failed fetching analytics:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAnalytics();
  }, []);

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-lg font-bold text-slate-900">{t.nav.analytics}</h1>
          <p className="text-xs text-slate-500 mt-0.5">
            مؤشرات أداء الفروع الـ 21 ومعدلات الاستجابة، وسرعة معالجة موظفي الـ IPT
          </p>
        </div>

        <div className="flex items-center gap-1.5 bg-slate-100 p-1 rounded-lg text-xs">
          <button
            onClick={() => setActiveTab('branches')}
            className={`px-3 py-1.5 rounded-md font-semibold transition-colors flex items-center gap-1.5 ${
              activeTab === 'branches' ? 'bg-white text-blue-700 shadow-2xs' : 'text-slate-600'
            }`}
          >
            <Building2 className="w-3.5 h-3.5" />
            <span>أداء الفروع الـ 21</span>
          </button>

          <button
            onClick={() => setActiveTab('employees')}
            className={`px-3 py-1.5 rounded-md font-semibold transition-colors flex items-center gap-1.5 ${
              activeTab === 'employees' ? 'bg-white text-blue-700 shadow-2xs' : 'text-slate-600'
            }`}
          >
            <Users className="w-3.5 h-3.5" />
            <span>إنتاجية موظفي IPT</span>
          </button>
        </div>
      </div>

      {loading ? (
        <div className="p-12 text-center text-xs text-slate-400">
          <Loader2 className="w-6 h-6 animate-spin mx-auto text-blue-600 mb-2" />
          <p>{t.common.loading}</p>
        </div>
      ) : activeTab === 'branches' ? (
        <div className="bg-white rounded-xl border border-slate-200 shadow-2xs overflow-hidden">
          <div className="p-4 border-b border-slate-100 font-bold text-xs text-slate-800">
            جدول قياس سرعة استجابة وموثوقية الفروع والمستودعات
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-start">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-slate-600 font-semibold">
                  <th className="py-3 px-4 text-start">كود الفرع</th>
                  <th className="py-3 px-4 text-start">اسم الفرع</th>
                  <th className="py-3 px-4 text-center">إجمالي الطلبات</th>
                  <th className="py-3 px-4 text-center">طلبات مكتملة</th>
                  <th className="py-3 px-4 text-center">طلبات متأخرة</th>
                  <th className="py-3 px-4 text-center">متوسط زمن أول رد للفرع</th>
                  <th className="py-3 px-4 text-center">نسبة الالتزام بالـ SLA</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {branchMetrics.map(bm => (
                  <tr key={bm.branchId} className="hover:bg-slate-50">
                    <td className="py-3 px-4 font-mono font-bold text-blue-600">{bm.branchCode}</td>
                    <td className="py-3 px-4 font-bold text-slate-900">
                      {language === 'ar' ? bm.branchNameAr : bm.branchNameEn}
                    </td>
                    <td className="py-3 px-4 text-center font-semibold text-slate-800">{bm.totalRequests}</td>
                    <td className="py-3 px-4 text-center text-emerald-700 font-bold">{bm.completedRequests}</td>
                    <td className="py-3 px-4 text-center">
                      {bm.overdueRequests > 0 ? (
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-red-100 text-red-800">
                          {bm.overdueRequests}
                        </span>
                      ) : (
                        <span className="text-slate-400">0</span>
                      )}
                    </td>
                    <td className="py-3 px-4 text-center font-mono text-slate-700">
                      {bm.avgFirstReplyTimeHours > 0 ? `${bm.avgFirstReplyTimeHours} ساعة` : '-'}
                    </td>
                    <td className="py-3 px-4 text-center">
                      <span className={`px-2.5 py-1 rounded-full text-[11px] font-bold ${
                        bm.onTimePercentage >= 85
                          ? 'bg-emerald-100 text-emerald-800'
                          : bm.onTimePercentage >= 65
                          ? 'bg-amber-100 text-amber-800'
                          : 'bg-red-100 text-red-800'
                      }`}>
                        {bm.onTimePercentage}%
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <div className="bg-white rounded-xl border border-slate-200 shadow-2xs overflow-hidden">
          <div className="p-4 border-b border-slate-100 font-bold text-xs text-slate-800">
            جدول إنتاجية وسرعة إنجاز موظفي IPT
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-start">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-slate-600 font-semibold">
                  <th className="py-3 px-4 text-start">اسم الموظف</th>
                  <th className="py-3 px-4 text-center">الطلبات الموكلة</th>
                  <th className="py-3 px-4 text-center">الطلبات المنجزة</th>
                  <th className="py-3 px-4 text-center">الطلبات النشطة</th>
                  <th className="py-3 px-4 text-center">متوسط سرعة الإنجاز</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {empMetrics.map(em => (
                  <tr key={em.userId} className="hover:bg-slate-50">
                    <td className="py-3 px-4 font-bold text-slate-900 flex items-center gap-2">
                      <Award className="w-4 h-4 text-amber-500" />
                      <span>{em.userName}</span>
                    </td>
                    <td className="py-3 px-4 text-center font-bold text-slate-800">{em.assignedRequests}</td>
                    <td className="py-3 px-4 text-center text-emerald-700 font-bold">{em.completedRequests}</td>
                    <td className="py-3 px-4 text-center text-blue-700 font-bold">{em.activeRequests}</td>
                    <td className="py-3 px-4 text-center font-mono text-slate-700">
                      {em.avgResolutionTimeHours > 0 ? `${em.avgResolutionTimeHours} ساعة` : '-'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};
