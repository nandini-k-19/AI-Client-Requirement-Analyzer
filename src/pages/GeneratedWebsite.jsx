import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import {
  ArrowLeft,
  Code2,
  Eye,
  Copy,
  Check,
  Download,
  Save,
  RefreshCw,
  FileCode2,
  Info,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { generateWebsiteProject } from '../utils/websiteGenerator';
import DemoPreview from '../components/DemoPreview';

export default function GeneratedWebsite() {
  const { id } = useParams();
  const {
    projects,
    activeProject,
    getProjectById,
    setActiveProjectId,
    updateProject,
    pushToast,
  } = useApp();

  const project = (id ? getProjectById(id) : activeProject) || projects[0] || null;
  const [tab, setTab] = useState('preview'); // preview | code
  const [selectedPath, setSelectedPath] = useState('src/App.jsx');
  const [draftCode, setDraftCode] = useState('');
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (project?.id) {
      setActiveProjectId(project.id);
      if (!project.generatedWebsite) {
        const gen = generateWebsiteProject(project);
        updateProject(project.id, { generatedWebsite: gen });
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [project?.id]);

  const site = project?.generatedWebsite;
  const files = site?.files || [];
  const activeFile = files.find((f) => f.path === selectedPath) || files[0] || null;

  useEffect(() => {
    if (activeFile) {
      setDraftCode(activeFile.code);
    }
  }, [activeFile?.path, activeFile?.code]);

  if (!project) {
    return (
      <div className="card p-10 text-center">
        <h2 className="text-base font-semibold text-[#0F172A] dark:text-white">
          No project selected
        </h2>
        <Link to="/projects" className="btn-primary mt-4 text-xs">
          My Projects
        </Link>
      </div>
    );
  }

  const handleSaveFile = () => {
    if (!activeFile || !site) return;
    const nextFiles = files.map((f) =>
      f.path === activeFile.path ? { ...f, code: draftCode } : f
    );
    updateProject(
      project.id,
      { generatedWebsite: { ...site, files: nextFiles } },
      {
        type: 'website_generated',
        action: 'Generated Website Code Edited',
        detail: `Developer edited ${activeFile.path}.`,
      }
    );
    pushToast(`Saved changes to ${activeFile.path}.`, 'success');
  };

  const handleRegenerate = () => {
    const gen = generateWebsiteProject(project);
    updateProject(
      project.id,
      { generatedWebsite: gen },
      {
        type: 'website_generated',
        action: 'Website Project Regenerated',
        detail: `Regenerated ${gen.files.length} files (v${gen.revision}) from latest docs & features.`,
      }
    );
    pushToast(`Regenerated starter project (v${gen.revision}).`, 'success');
  };

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(draftCode);
      setCopied(true);
      pushToast(`Copied ${activeFile?.path}.`, 'success');
      setTimeout(() => setCopied(false), 1800);
    } catch {
      pushToast('Clipboard unavailable.', 'warning');
    }
  };

  const handleDownloadFile = () => {
    if (!activeFile) return;
    const blob = new Blob([draftCode], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = activeFile.path.split('/').pop() || 'file.jsx';
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-5 animate-fade-in">
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <Link
            to={`/projects/${project.id}/documentation`}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 hover:text-[#2563EB] dark:text-slate-400"
          >
            <ArrowLeft className="h-3.5 w-3.5" /> Back to Demo Preview
          </Link>
          <h1 className="mt-1 text-xl font-bold tracking-tight text-[#0F172A] dark:text-white sm:text-2xl">
            Generated Website — {project.name}
          </h1>
          <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
            {site?.summary || 'Working React + JSX + Tailwind starter code ready for developer review.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-lg border border-slate-200 bg-white p-0.5 dark:border-slate-700 dark:bg-slate-800">
            <button
              onClick={() => setTab('preview')}
              className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold ${
                tab === 'preview'
                  ? 'bg-[#2563EB] text-white'
                  : 'text-slate-600 hover:text-[#0F172A] dark:text-slate-300'
              }`}
            >
              <Eye className="h-3.5 w-3.5" /> Live Preview
            </button>
            <button
              onClick={() => setTab('code')}
              className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold ${
                tab === 'code'
                  ? 'bg-[#2563EB] text-white'
                  : 'text-slate-600 hover:text-[#0F172A] dark:text-slate-300'
              }`}
            >
              <Code2 className="h-3.5 w-3.5" /> Source Code ({files.length})
            </button>
          </div>
          <button onClick={handleRegenerate} className="btn-secondary px-3 py-1.5 text-xs">
            <RefreshCw className="h-3.5 w-3.5" /> Regenerate
          </button>
        </div>
      </div>

      {/* Honest Generator Notice */}
      <div className="flex items-start gap-2.5 rounded-xl border border-blue-200 bg-blue-50/70 px-4 py-3 text-xs text-slate-700 dark:border-blue-900/60 dark:bg-blue-950/25 dark:text-slate-300">
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#2563EB]" />
        <span>
          <strong>{site?.engineMode || 'Simulated Local Template Generator'}</strong> · Revision{' '}
          <strong className="font-mono">v{site?.revision || 1}</strong>. These starter React/JSX/Tailwind files are generated locally from your approved features and docs (no live AI code-gen backend is connected yet, and nothing is deployed or published automatically).
        </span>
      </div>

      {tab === 'preview' ? (
        <div className="min-h-[600px]">
          <DemoPreview project={project} />
        </div>
      ) : (
        <div className="card grid min-h-[600px] grid-cols-1 overflow-hidden lg:grid-cols-12">
          {/* File Tree */}
          <aside className="border-b border-slate-200 bg-slate-50/70 p-3 dark:border-slate-800 dark:bg-slate-800/40 lg:col-span-3 lg:border-b-0 lg:border-r">
            <div className="mb-2 px-2 text-[11px] font-semibold uppercase tracking-wide text-slate-500">
              Generated Files ({files.length})
            </div>
            <ul className="space-y-0.5">
              {files.map((file) => {
                const isSelected = activeFile?.path === file.path;
                return (
                  <li key={file.path}>
                    <button
                      onClick={() => setSelectedPath(file.path)}
                      className={`flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-left font-mono text-xs transition-colors ${
                        isSelected
                          ? 'bg-[#2563EB] font-semibold text-white'
                          : 'text-slate-600 hover:bg-slate-200/70 dark:text-slate-300 dark:hover:bg-slate-700'
                      }`}
                    >
                      <FileCode2 className="h-3.5 w-3.5 shrink-0" />
                      <span className="truncate">{file.path}</span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </aside>

          {/* Editable Code Panel */}
          <div className="flex flex-col lg:col-span-9">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 bg-white px-4 py-2.5 dark:border-slate-800 dark:bg-slate-900">
              <span className="font-mono text-xs font-semibold text-[#0F172A] dark:text-white">
                {activeFile?.path}
              </span>
              <div className="flex items-center gap-1.5">
                <button onClick={handleCopy} className="btn-secondary px-2.5 py-1 text-xs">
                  {copied ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Copy className="h-3.5 w-3.5" />}
                  {copied ? 'Copied' : 'Copy'}
                </button>
                <button onClick={handleDownloadFile} className="btn-secondary px-2.5 py-1 text-xs">
                  <Download className="h-3.5 w-3.5" /> Download
                </button>
                <button onClick={handleSaveFile} className="btn-primary px-3 py-1 text-xs">
                  <Save className="h-3.5 w-3.5" /> Save
                </button>
              </div>
            </div>
            <textarea
              value={draftCode}
              onChange={(e) => setDraftCode(e.target.value)}
              spellCheck={false}
              className="min-h-[540px] flex-1 resize-none bg-[#0F172A] p-4 font-mono text-xs leading-relaxed text-slate-100 focus:outline-none"
            />
          </div>
        </div>
      )}
    </div>
  );
}
