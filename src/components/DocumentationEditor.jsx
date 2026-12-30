import React, { useState, useEffect } from 'react';
import {
  Copy,
  Download,
  Save,
  Pencil,
  RefreshCw,
  Check,
  FileText,
  Eye,
} from 'lucide-react';
import {
  DOCUMENTATION_SECTIONS,
  formatDocumentationAsText,
} from '../utils/documentationGenerator';
import { exportDocumentationToPdf } from '../utils/pdfExporter';
import { useApp } from '../context/AppContext';

export default function DocumentationEditor({ project, onSave, onRegenerate }) {
  const { pushToast } = useApp();
  const [editMode, setEditMode] = useState(false);
  const [draft, setDraft] = useState(project.documentation || {});
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    setDraft(project.documentation || {});
  }, [project.id, project.documentation]);

  const handleSave = () => {
    onSave({ ...draft, lastGeneratedAt: new Date().toISOString() });
    setEditMode(false);
    pushToast('Documentation changes saved.', 'success');
  };

  const handleCopy = async () => {
    try {
      const text = formatDocumentationAsText(draft, project);
      await navigator.clipboard.writeText(text);
      setCopied(true);
      pushToast('Project documentation copied to clipboard.', 'success');
      setTimeout(() => setCopied(false), 2000);
    } catch {
      pushToast('Unable to copy automatically — please select text manually.', 'warning');
    }
  };

  const handleDownloadPdf = () => {
    try {
      exportDocumentationToPdf(project, draft);
      pushToast('PDF specification downloaded!', 'success');
    } catch (err) {
      console.error(err);
      pushToast('Could not generate PDF. Please try again.', 'error');
    }
  };

  return (
    <div className="card flex h-full flex-col overflow-hidden">
      {/* Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200/80 bg-slate-50/70 px-4 py-3 dark:border-slate-800 dark:bg-slate-800/50">
        <div className="flex items-center gap-2">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#2563EB] text-white">
            <FileText className="h-4 w-4" />
          </div>
          <div>
            <h2 className="text-sm font-bold text-slate-900 dark:text-white">
              Project Documentation Brief
            </h2>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              11-section spec built from accepted features only
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {editMode ? (
            <button onClick={handleSave} className="btn-success px-3 py-1.5 text-xs">
              <Save className="h-3.5 w-3.5" /> Save Changes
            </button>
          ) : (
            <button onClick={() => setEditMode(true)} className="btn-secondary px-3 py-1.5 text-xs">
              <Pencil className="h-3.5 w-3.5" /> Edit
            </button>
          )}

          {editMode && (
            <button
              onClick={() => {
                setDraft(project.documentation || {});
                setEditMode(false);
              }}
              className="btn-secondary px-2.5 py-1.5 text-xs"
            >
              <Eye className="h-3.5 w-3.5" /> Preview
            </button>
          )}

          <button
            onClick={onRegenerate}
            title="Regenerate brief from current accepted features"
            className="btn-secondary px-2.5 py-1.5 text-xs"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Regenerate</span>
          </button>

          <button onClick={handleCopy} className="btn-secondary px-2.5 py-1.5 text-xs">
            {copied ? <Check className="h-3.5 w-3.5 text-green-600" /> : <Copy className="h-3.5 w-3.5" />}
            <span className="hidden sm:inline">{copied ? 'Copied' : 'Copy'}</span>
          </button>

          <button onClick={handleDownloadPdf} className="btn-primary px-3 py-1.5 text-xs">
            <Download className="h-3.5 w-3.5" />
            <span>PDF</span>
          </button>
        </div>
      </div>

      {/* Document body */}
      <div className="flex-1 space-y-4 overflow-y-auto p-5">
        {DOCUMENTATION_SECTIONS.map((section) => (
          <div
            key={section.key}
            className="rounded-xl border border-slate-100 bg-slate-50/50 p-3.5 dark:border-slate-800 dark:bg-slate-800/30"
          >
            <div className="mb-1.5 flex items-center gap-2">
              <span className="h-3.5 w-1 rounded-full bg-gradient-to-b from-[#2563EB] to-[#06B6D4]" />
              <h3 className="text-xs font-bold uppercase tracking-wide text-slate-800 dark:text-slate-100">
                {section.label}
              </h3>
            </div>
            {editMode ? (
              <textarea
                rows={section.rows}
                value={draft[section.key] || ''}
                onChange={(e) =>
                  setDraft((prev) => ({ ...prev, [section.key]: e.target.value }))
                }
                className="input-field mt-1 font-mono text-xs leading-relaxed"
              />
            ) : (
              <p className="whitespace-pre-line text-sm leading-relaxed text-slate-700 dark:text-slate-300">
                {draft[section.key] || 'Not specified yet.'}
              </p>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
