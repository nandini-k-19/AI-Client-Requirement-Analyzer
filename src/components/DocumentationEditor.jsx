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
  generateDocumentation,
  normalizeDocumentation,
} from '../utils/documentationGenerator';
import { exportDocumentationToPdf } from '../utils/pdfExporter';
import { useApp } from '../context/AppContext';

export default function DocumentationEditor({ project, onSave, onRegenerate }) {
  const { pushToast } = useApp();
  const [editMode, setEditMode] = useState(false);
  const [draft, setDraft] = useState(
    () => normalizeDocumentation(project, project.documentation) || {}
  );
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    setDraft(normalizeDocumentation(project, project.documentation) || {});
  }, [project.id, project.documentation]);

  const handleSave = () => {
    onSave({ ...draft, lastGeneratedAt: new Date().toISOString() });
    setEditMode(false);
    pushToast('Documentation saved.', 'success');
  };

  const handleRegenerateSection = (sectionKey, sectionLabel) => {
    const fresh = generateDocumentation(project);
    const updated = {
      ...draft,
      [sectionKey]: fresh[sectionKey],
      lastGeneratedAt: new Date().toISOString(),
    };
    setDraft(updated);
    onSave(updated);
    pushToast(`Regenerated "${sectionLabel}".`, 'info');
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
      pushToast('PDF documentation downloaded.', 'success');
    } catch (err) {
      console.error(err);
      pushToast('Could not generate PDF. Please try again.', 'error');
    }
  };

  return (
    <div className="card flex h-full flex-col overflow-hidden">
      {/* Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200/80 bg-slate-50/70 px-4 py-3 dark:border-slate-800 dark:bg-slate-800/40">
        <div className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#2563EB] text-white">
            <FileText className="h-4 w-4" />
          </div>
          <div>
            <h2 className="text-sm font-semibold text-[#0F172A] dark:text-white">
              Project Documentation
            </h2>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              11-section editable specification
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {editMode ? (
            <>
              <button onClick={handleSave} className="btn-success px-3 py-1.5 text-xs">
                <Save className="h-3.5 w-3.5" /> Save
              </button>
              <button
                onClick={() => {
                  setDraft(normalizeDocumentation(project, project.documentation) || {});
                  setEditMode(false);
                }}
                className="btn-secondary px-2.5 py-1.5 text-xs"
              >
                <Eye className="h-3.5 w-3.5" /> Done
              </button>
            </>
          ) : (
            <button onClick={() => setEditMode(true)} className="btn-secondary px-3 py-1.5 text-xs">
              <Pencil className="h-3.5 w-3.5" /> Edit
            </button>
          )}

          {onRegenerate && (
            <button
              onClick={onRegenerate}
              title="Regenerate documentation from latest features"
              className="btn-secondary px-2.5 py-1.5 text-xs"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Regenerate All</span>
            </button>
          )}

          <button onClick={handleCopy} className="btn-secondary px-2.5 py-1.5 text-xs">
            {copied ? (
              <Check className="h-3.5 w-3.5 text-emerald-600" />
            ) : (
              <Copy className="h-3.5 w-3.5" />
            )}
            <span className="hidden sm:inline">{copied ? 'Copied' : 'Copy'}</span>
          </button>

          <button onClick={handleDownloadPdf} className="btn-primary px-3 py-1.5 text-xs">
            <Download className="h-3.5 w-3.5" />
            PDF
          </button>
        </div>
      </div>

      {/* Document Body */}
      <div className="flex-1 space-y-3.5 overflow-y-auto p-5">
        {DOCUMENTATION_SECTIONS.map((section) => {
          const needsReview = (project.syncState?.affectedDocSections || []).includes(
            section.key
          );
          return (
            <div
              key={section.key}
              className={`rounded-lg border p-4 ${
                needsReview
                  ? 'border-amber-300 bg-amber-50/35 dark:border-amber-800/70 dark:bg-amber-950/15'
                  : 'border-slate-200/80 bg-slate-50/40 dark:border-slate-800 dark:bg-slate-800/25'
              }`}
            >
              <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <h3 className="text-xs font-bold uppercase tracking-wide text-[#0F172A] dark:text-slate-100">
                    {section.label}
                  </h3>
                  {needsReview && (
                    <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-semibold text-amber-800 dark:bg-amber-950/60 dark:text-amber-300">
                      Needs Review
                    </span>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => handleRegenerateSection(section.key, section.label)}
                  title={`Regenerate ${section.label}`}
                  className="inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[11px] font-medium text-slate-500 transition-colors hover:bg-slate-200/70 hover:text-[#2563EB] dark:text-slate-400 dark:hover:bg-slate-700"
                >
                  <RefreshCw className="h-3 w-3" />
                  Regenerate
                </button>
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
          );
        })}
      </div>
    </div>
  );
}
