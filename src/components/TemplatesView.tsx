import React, { useState, useEffect } from 'react';
import { FileText, Edit2, Check, Loader2, Sparkles } from 'lucide-react';
import { EmailTemplate } from '../types.js';
import { api } from '../api.js';
import { useAuth } from '../context/AuthContext.js';

export const TemplatesView: React.FC = () => {
  const { t, language } = useAuth();
  const [templates, setTemplates] = useState<EmailTemplate[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedTemplate, setSelectedTemplate] = useState<EmailTemplate | null>(null);
  const [subjectTemplate, setSubjectTemplate] = useState('');
  const [bodyTemplate, setBodyTemplate] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);

  const fetchTemplates = async () => {
    setLoading(true);
    try {
      const data = await api.getTemplates();
      setTemplates(data);
      if (data.length > 0 && !selectedTemplate) {
        setSelectedTemplate(data[0]);
        setSubjectTemplate(data[0].subjectTemplate);
        setBodyTemplate(data[0].bodyTemplate);
      }
    } catch (err: any) {
      console.error('Failed fetching templates:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTemplates();
  }, []);

  const handleSelect = (tmpl: EmailTemplate) => {
    setSelectedTemplate(tmpl);
    setSubjectTemplate(tmpl.subjectTemplate);
    setBodyTemplate(tmpl.bodyTemplate);
    setSaveSuccess(false);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedTemplate) return;

    setIsSaving(true);
    try {
      const updated = await api.updateTemplate(selectedTemplate.templateId, {
        subjectTemplate,
        bodyTemplate
      });
      setTemplates(prev => prev.map(t => t.templateId === updated.templateId ? updated : t));
      setSelectedTemplate(updated);
      setSaveSuccess(true);
      setTimeout(() => setSaveSuccess(false), 3000);
    } catch (err: any) {
      alert(err.message || 'Failed saving template');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="p-6 max-w-6xl mx-auto space-y-4">
      <div>
        <h1 className="text-lg font-bold text-slate-900">{t.nav.emailTemplates}</h1>
        <p className="text-xs text-slate-500 mt-0.5">
          {language === 'ar'
            ? 'قوالب ونماذج الرسائل الصادرة التلقائية مع دعم المتغيرات الديناميكية'
            : 'Automated outbound email templates with dynamic variable interpolation'}
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* Left / Start Templates List */}
        <div className="bg-white rounded-xl border border-slate-200 shadow-2xs divide-y divide-slate-100 overflow-hidden">
          <div className="p-3 bg-slate-50 font-bold text-xs text-slate-700">
            {language === 'ar' ? 'القوالب المتاحة' : 'Available Templates'}
          </div>
          {templates.map(tmpl => (
            <div
              key={tmpl.templateId}
              onClick={() => handleSelect(tmpl)}
              className={`p-3 text-xs cursor-pointer transition-colors ${
                selectedTemplate?.templateId === tmpl.templateId
                  ? 'bg-blue-50/70 border-s-4 border-blue-600 font-bold'
                  : 'hover:bg-slate-50'
              }`}
            >
              <div className="font-bold text-slate-900">{tmpl.nameAr || tmpl.name}</div>
              <div className="text-[11px] text-slate-500 font-mono mt-0.5">{tmpl.templateKey || tmpl.templateId}</div>
            </div>
          ))}
        </div>

        {/* Right Editor */}
        <div className="lg:col-span-2 bg-white rounded-xl border border-slate-200 p-5 shadow-2xs space-y-4">
          {selectedTemplate ? (
            <form onSubmit={handleSave} className="space-y-4">
              <div>
                <h3 className="text-sm font-bold text-slate-900">{selectedTemplate.nameAr || selectedTemplate.name}</h3>
                <p className="text-xs text-slate-500">
                  {selectedTemplate.description || (language === 'ar' ? 'نموذج رسالة رسمي للفرع' : 'Official branch template')}
                </p>
              </div>

              {/* Dynamic Variables Badge List */}
              <div className="p-3 bg-slate-50 border border-slate-200 rounded-lg text-xs space-y-1.5">
                <div className="font-bold text-slate-700 flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5 text-amber-500" />
                  <span>{language === 'ar' ? 'المتغيرات المتاحة لهذا القالب:' : 'Available Dynamic Variables:'}</span>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {(selectedTemplate.variables && selectedTemplate.variables.length > 0
                    ? selectedTemplate.variables
                    : ['reference', 'branchName', 'actionName', 'ownerName', 'notes']
                  ).map(v => (
                    <span key={v} className="px-2 py-0.5 rounded-md bg-white border border-slate-200 font-mono text-[10px] text-blue-700 font-semibold shadow-2xs">
                      {`{{${v}}}`}
                    </span>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  {language === 'ar' ? 'هيكل موضوع الرسالة (Subject Template)' : 'Email Subject Template'}
                </label>
                <input
                  type="text"
                  value={subjectTemplate}
                  onChange={e => setSubjectTemplate(e.target.value)}
                  required
                  className="w-full text-xs bg-slate-50 border border-slate-200 rounded-lg p-2.5 font-mono"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  {language === 'ar' ? 'نص القالب (Body Template)' : 'Email Body Template'}
                </label>
                <textarea
                  rows={8}
                  value={bodyTemplate}
                  onChange={e => setBodyTemplate(e.target.value)}
                  required
                  className="w-full text-xs bg-slate-50 border border-slate-200 rounded-lg p-3 font-mono leading-relaxed"
                />
              </div>

              <div className="flex items-center justify-between pt-3 border-t border-slate-100">
                {saveSuccess ? (
                  <span className="text-xs font-bold text-emerald-600 flex items-center gap-1">
                    <Check className="w-4 h-4" />
                    <span>{language === 'ar' ? 'تم حفظ القالب بنجاح' : 'Template saved successfully'}</span>
                  </span>
                ) : <span />}

                <button
                  type="submit"
                  disabled={isSaving}
                  className="px-5 py-2 text-xs font-bold text-white bg-blue-600 hover:bg-blue-500 rounded-lg shadow-sm disabled:opacity-50 inline-flex items-center gap-1.5"
                >
                  {isSaving && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  <span>{language === 'ar' ? 'حفظ القالب' : 'Save Template'}</span>
                </button>
              </div>
            </form>
          ) : (
            <div className="p-12 text-center text-slate-400 text-xs">
              {language === 'ar' ? 'يرجى اختيار قالب من القائمة' : 'Please select a template from the list'}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
