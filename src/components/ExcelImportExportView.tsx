import React, { useState } from 'react';
import {
  FileSpreadsheet,
  Download,
  Upload,
  CheckCircle2,
  AlertTriangle,
  FileCheck,
  Building2,
  Users,
  Archive,
  History,
  Loader2,
  FileDown
} from 'lucide-react';
import { api } from '../api.js';
import { useAuth } from '../context/AuthContext.js';

export const ExcelImportExportView: React.FC = () => {
  const { t, language } = useAuth();

  // Import State
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [importType, setImportType] = useState<string>('branches');
  const [isValidating, setIsValidating] = useState(false);
  const [validationResult, setValidationResult] = useState<any | null>(null);
  const [isCommitting, setIsCommitting] = useState(false);
  const [commitSuccess, setCommitSuccess] = useState<string | null>(null);
  const [importError, setImportError] = useState<string | null>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      setSelectedFile(e.target.files[0]);
      setValidationResult(null);
      setCommitSuccess(null);
      setImportError(null);
    }
  };

  const handleValidate = async () => {
    if (!selectedFile) return;
    setIsValidating(true);
    setImportError(null);
    try {
      const res = await api.validateExcel(selectedFile, importType);
      setValidationResult(res);
    } catch (err: any) {
      setImportError(err.message || 'Validation failed');
    } finally {
      setIsValidating(false);
    }
  };

  const handleCommit = async () => {
    if (!validationResult) return;
    setIsCommitting(true);
    setImportError(null);
    try {
      const res = await api.commitExcelImport(validationResult);
      setCommitSuccess(`تم استيراد ${res.imported} سجل بنجاح!`);
      setSelectedFile(null);
      setValidationResult(null);
    } catch (err: any) {
      setImportError(err.message || 'Commit failed');
    } finally {
      setIsCommitting(false);
    }
  };

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-6">
      <div>
        <h1 className="text-lg font-bold text-slate-900">{t.nav.excelCenter}</h1>
        <p className="text-xs text-slate-500 mt-0.5">
          مركز التصدير والاستيراد المتقدم لملفات إكسل (XLSX) مع الفحص المسبق ومطابقة البيانات
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* EXPORT SECTION */}
        <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-2xs space-y-4">
          <div className="flex items-center gap-2 border-b border-slate-100 pb-3">
            <FileDown className="w-5 h-5 text-emerald-600" />
            <div>
              <h2 className="text-sm font-bold text-slate-900">تصدير التقارير إلى Excel</h2>
              <p className="text-[11px] text-slate-500">تحميل بيانات حقيقية مباشرة بصيغة Microsoft Excel</p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <a
              href={api.getExportUrl('requests')}
              download
              className="p-3.5 rounded-lg border border-slate-200 hover:border-emerald-500 hover:bg-emerald-50/40 transition-colors flex items-center justify-between group"
            >
              <div>
                <div className="text-xs font-bold text-slate-900 group-hover:text-emerald-800">
                  تقرير الطلبات النشطة
                </div>
                <div className="text-[10px] text-slate-400">جميع الطلبات المفتوحة وحالتها</div>
              </div>
              <Download className="w-4 h-4 text-slate-400 group-hover:text-emerald-600" />
            </a>

            <a
              href={api.getExportUrl('closed')}
              download
              className="p-3.5 rounded-lg border border-slate-200 hover:border-emerald-500 hover:bg-emerald-50/40 transition-colors flex items-center justify-between group"
            >
              <div>
                <div className="text-xs font-bold text-slate-900 group-hover:text-emerald-800">
                  أرشيف الطلبات المغلقة
                </div>
                <div className="text-[10px] text-slate-400">سجل الإنجاز والحلول</div>
              </div>
              <Download className="w-4 h-4 text-slate-400 group-hover:text-emerald-600" />
            </a>

            <a
              href={api.getExportUrl('branches')}
              download
              className="p-3.5 rounded-lg border border-slate-200 hover:border-emerald-500 hover:bg-emerald-50/40 transition-colors flex items-center justify-between group"
            >
              <div>
                <div className="text-xs font-bold text-slate-900 group-hover:text-emerald-800">
                  سجل الفروع والـ SLA
                </div>
                <div className="text-[10px] text-slate-400">بيانات الفروع الـ 21 وأدائها</div>
              </div>
              <Download className="w-4 h-4 text-slate-400 group-hover:text-emerald-600" />
            </a>

            <a
              href={api.getExportUrl('audit')}
              download
              className="p-3.5 rounded-lg border border-slate-200 hover:border-emerald-500 hover:bg-emerald-50/40 transition-colors flex items-center justify-between group"
            >
              <div>
                <div className="text-xs font-bold text-slate-900 group-hover:text-emerald-800">
                  سجل الرقابة والأمان
                </div>
                <div className="text-[10px] text-slate-400">Audit Logs التاريخي</div>
              </div>
              <Download className="w-4 h-4 text-slate-400 group-hover:text-emerald-600" />
            </a>
          </div>

          {/* Sample Templates */}
          <div className="pt-3 border-t border-slate-100">
            <h3 className="text-xs font-bold text-slate-700 mb-2">نماذج إكسل فارغة للاستيراد (Templates):</h3>
            <div className="flex flex-wrap gap-2">
              <a
                href={api.getTemplateUrl('branches')}
                download
                className="text-[11px] font-semibold text-blue-600 bg-blue-50 px-2.5 py-1 rounded-md hover:bg-blue-100 transition-colors"
              >
                📥 نموذج الفروع (Branches Template)
              </a>
              <a
                href={api.getTemplateUrl('employees')}
                download
                className="text-[11px] font-semibold text-blue-600 bg-blue-50 px-2.5 py-1 rounded-md hover:bg-blue-100 transition-colors"
              >
                📥 نموذج الموظفين (Employees Template)
              </a>
              <a
                href={api.getTemplateUrl('historical_requests')}
                download
                className="text-[11px] font-semibold text-blue-600 bg-blue-50 px-2.5 py-1 rounded-md hover:bg-blue-100 transition-colors"
              >
                📥 نموذج الطلبات التاريخية (Requests Template)
              </a>
            </div>
          </div>
        </div>

        {/* IMPORT SECTION */}
        <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-2xs space-y-4">
          <div className="flex items-center gap-2 border-b border-slate-100 pb-3">
            <Upload className="w-5 h-5 text-blue-600" />
            <div>
              <h2 className="text-sm font-bold text-slate-900">استيراد بيانات من ملف Excel</h2>
              <p className="text-[11px] text-slate-500">فحص الأعمدة وتدقيق البيانات قبل الإدخال الفعلي</p>
            </div>
          </div>

          {commitSuccess && (
            <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-lg text-xs text-emerald-800 flex items-center gap-2 font-bold">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
              <span>{commitSuccess}</span>
            </div>
          )}

          {importError && (
            <div className="p-3 bg-red-50 border border-red-200 rounded-lg text-xs text-red-800 flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-red-600 shrink-0" />
              <span>{importError}</span>
            </div>
          )}

          <div className="space-y-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">نوع البيانات المراد استيرادها:</label>
              <select
                value={importType}
                onChange={e => {
                  setImportType(e.target.value);
                  setValidationResult(null);
                }}
                className="w-full text-xs bg-slate-50 border border-slate-200 rounded-lg p-2.5"
              >
                <option value="branches">بيانات الفروع والمستودعات (Branches)</option>
                <option value="employees">بيانات الموظفين (Employees)</option>
                <option value="historical_requests">طلبات ومراسلات سابقة (Historical Requests)</option>
                <option value="actions">أنواع الطلبات (Action Types)</option>
              </select>
            </div>

            <div className="border-2 border-dashed border-slate-300 hover:border-blue-500 rounded-xl p-5 text-center cursor-pointer transition-colors bg-slate-50 relative">
              <input
                type="file"
                accept=".xlsx, .xls, .csv"
                onChange={handleFileChange}
                className="absolute inset-0 opacity-0 cursor-pointer w-full h-full"
              />
              <FileSpreadsheet className="w-7 h-7 mx-auto text-slate-400 mb-1" />
              <p className="text-xs text-slate-700 font-semibold">
                {selectedFile ? selectedFile.name : 'اختر ملف Excel (.xlsx) للفحص'}
              </p>
              {selectedFile && (
                <p className="text-[10px] text-slate-400 mt-0.5">
                  الحجم: {(selectedFile.size / 1024).toFixed(1)} KB
                </p>
              )}
            </div>

            {selectedFile && !validationResult && (
              <button
                onClick={handleValidate}
                disabled={isValidating}
                className="w-full py-2 px-4 text-xs font-bold text-white bg-blue-600 hover:bg-blue-500 rounded-lg shadow-2xs flex items-center justify-center gap-1.5 disabled:opacity-50"
              >
                {isValidating ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <FileCheck className="w-3.5 h-3.5" />}
                <span>فحص وتدقيق الملف (Pre-validation)</span>
              </button>
            )}

            {/* Validation Results Drawer */}
            {validationResult && (
              <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-xl space-y-3">
                <div className="flex items-center justify-between text-xs font-bold">
                  <span className="text-slate-800">نتيجة الفحص المسبق:</span>
                  <span className={validationResult.valid ? 'text-emerald-700' : 'text-red-600'}>
                    {validationResult.valid ? 'الملف جاهز للاستيراد' : 'يوجد أخطاء بالملف'}
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-2 text-xs">
                  <div className="bg-white p-2 rounded border border-slate-200">
                    <span className="text-slate-500 block text-[10px]">إجمالي الصفوف</span>
                    <span className="font-bold text-slate-800">{validationResult.totalRows}</span>
                  </div>
                  <div className="bg-white p-2 rounded border border-slate-200">
                    <span className="text-slate-500 block text-[10px]">الصفوف الصالحة</span>
                    <span className="font-bold text-emerald-700">{validationResult.validRows}</span>
                  </div>
                </div>

                {validationResult.errors && validationResult.errors.length > 0 && (
                  <div className="p-2.5 bg-red-50 text-red-800 rounded-lg text-xs space-y-1">
                    <div className="font-bold">الملاحظات والأخطاء:</div>
                    <ul className="list-disc list-inside text-[11px] space-y-0.5">
                      {validationResult.errors.map((err: string, i: number) => (
                        <li key={i}>{err}</li>
                      ))}
                    </ul>
                  </div>
                )}

                {validationResult.valid && (
                  <button
                    onClick={handleCommit}
                    disabled={isCommitting}
                    className="w-full py-2.5 px-4 text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-500 rounded-lg shadow-sm flex items-center justify-center gap-1.5 disabled:opacity-50"
                  >
                    {isCommitting ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <CheckCircle2 className="w-3.5 h-3.5" />}
                    <span>تأكيد واستيراد {validationResult.validRows} سجل إلى قاعدة البيانات</span>
                  </button>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
