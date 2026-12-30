import React, { useState, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Sparkles,
  Upload,
  FileText,
  X,
  ArrowRight,
  ShieldCheck,
  Wand2,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { PROJECT_CATEGORIES } from '../utils/constants';
import { SAMPLE_CLIENT_MESSAGES } from '../data/sampleRequirements';

export default function NewProject() {
  const { createProject, pushToast } = useApp();
  const navigate = useNavigate();
  const fileInputRef = useRef(null);

  const [name, setName] = useState('');
  const [clientReference, setClientReference] = useState('');
  const [category, setCategory] = useState('Restaurant Website');
  const [description, setDescription] = useState('');
  const [originalMessage, setOriginalMessage] = useState('');
  const [uploadedFile, setUploadedFile] = useState(null);
  const [dragOver, setDragOver] = useState(false);
  const [error, setError] = useState('');

  const handleLoadSample = (cat) => {
    setCategory(cat);
    const msg = SAMPLE_CLIENT_MESSAGES[cat] || '';
    setOriginalMessage(msg);
    if (!name.trim()) {
      const defaults = {
        'Restaurant Website': 'Saffron Ember Restaurant',
        'E-commerce Website': 'Crafted Goods Online Store',
        'College Management System': 'Vertex Engineering Portal',
        'Business Website': 'Vanguard Consulting Web',
        'Portfolio Website': 'Aanya Design Portfolio',
        'Hospital Management System': 'CarePulse Clinic Portal',
        'Custom Project': 'OpsFlow Approval Hub',
      };
      setName(defaults[cat] || 'New Client Project');
    }
    if (!clientReference.trim()) {
      setClientReference('Client Inquiry · WhatsApp / Email');
    }
    pushToast(`Loaded sample ${cat} requirement.`, 'info');
  };

  const processFile = (file) => {
    if (!file) return;
    const ext = file.name.split('.').pop()?.toLowerCase();
    if (!['pdf', 'txt', 'docx'].includes(ext)) {
      pushToast('Please upload a PDF, TXT, or DOCX file.', 'warning');
      return;
    }

    const sizeLabel =
      file.size < 1024 ? `${file.size} B` : `${(file.size / 1024).toFixed(1)} KB`;

    setUploadedFile({
      name: file.name,
      size: sizeLabel,
      type: file.type || ext.toUpperCase(),
    });

    if (ext === 'txt') {
      const reader = new FileReader();
      reader.onload = (ev) => {
        const text = (ev.target?.result || '').toString().trim();
        if (text) {
          setOriginalMessage((prev) => (prev.trim() ? `${prev}\n\n[From ${file.name}]\n${text}` : text));
          pushToast(`Imported text from ${file.name}.`, 'success');
        }
      };
      reader.readAsText(file);
    } else {
      pushToast(
        `${file.name} attached (binary PDF/DOCX extraction is simulated until backend parser is connected).`,
        'info'
      );
      if (!originalMessage.trim()) {
        setOriginalMessage(
          SAMPLE_CLIENT_MESSAGES[category] ||
            `[Uploaded requirement document: ${file.name}] — Paste key message excerpts here for focused analysis.`
        );
      }
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    setError('');
    if (!name.trim()) {
      setError('Please provide a project name.');
      return;
    }
    if (originalMessage.trim().length < 15) {
      setError('Please paste the client’s original message (at least 15 characters) so DevBrief can analyze it.');
      return;
    }

    const created = createProject({
      name,
      clientReference,
      category,
      description,
      originalMessage,
      uploadedFile,
    });

    pushToast('Project created! Launching Screen 1 analysis...', 'success');
    navigate(`/projects/${created.id}/requirements`, { state: { autoAnalyze: true } });
  };

  return (
    <div className="mx-auto max-w-4xl space-y-6 animate-fade-in">
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-blue-50 px-2.5 py-1 text-[11px] font-semibold text-[#2563EB] dark:bg-blue-950/60 dark:text-cyan-400">
            <ShieldCheck className="h-3.5 w-3.5" />
            Step 0 · Developer Intake Form
          </span>
          <h1 className="mt-2 text-2xl font-extrabold tracking-tight text-slate-900 dark:text-white">
            New Project Analysis
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Paste a client email, WhatsApp message, or document to start the three-screen DevBrief workflow.
          </p>
        </div>
        <button
          type="button"
          onClick={() => handleLoadSample(category)}
          className="btn-secondary text-xs"
        >
          <Wand2 className="h-4 w-4 text-[#7C3AED]" />
          Load Sample {category.split(' ')[0]} Brief
        </button>
      </div>

      {/* Form Card */}
      <form onSubmit={handleSubmit} className="card space-y-6 p-6 sm:p-8">
        {error && (
          <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-300">
            {error}
          </div>
        )}

        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
          <div>
            <label htmlFor="proj-name" className="label-text">
              Project Name *
            </label>
            <input
              id="proj-name"
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g., Spice Garden Bistro"
              className="input-field"
              required
            />
          </div>

          <div>
            <label htmlFor="client-ref" className="label-text">
              Client Name or Reference
            </label>
            <input
              id="client-ref"
              type="text"
              value={clientReference}
              onChange={(e) => setClientReference(e.target.value)}
              placeholder="e.g., Rohan Mehta · Email #402"
              className="input-field"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
          <div>
            <label htmlFor="proj-cat" className="label-text">
              Project Category *
            </label>
            <select
              id="proj-cat"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="input-field"
            >
              {PROJECT_CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="proj-desc" className="label-text">
              Short Project Description (Internal)
            </label>
            <input
              id="proj-desc"
              type="text"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="One-line developer summary of the build"
              className="input-field"
            />
          </div>
        </div>

        <div>
          <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2">
            <label htmlFor="orig-msg" className="label-text mb-0">
              Original Client Message *
            </label>
            <div className="flex flex-wrap gap-1.5">
              {['Restaurant Website', 'E-commerce Website', 'College Management System'].map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => handleLoadSample(preset)}
                  className="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-600 transition-colors hover:bg-blue-100 hover:text-[#2563EB] dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-blue-950"
                >
                  Try {preset.split(' ')[0]}
                </button>
              ))}
            </div>
          </div>
          <textarea
            id="orig-msg"
            rows={7}
            value={originalMessage}
            onChange={(e) => setOriginalMessage(e.target.value)}
            placeholder="Paste the original client email, WhatsApp message or project description here..."
            className="input-field resize-y leading-relaxed"
            required
          />
          <div className="mt-1.5 flex items-center justify-between text-[11px] text-slate-400">
            <span>Clients do not access DevBrief — paste their raw message verbatim.</span>
            <span>{originalMessage.length} characters</span>
          </div>
        </div>

        {/* Document Upload Dropzone */}
        <div>
          <label className="label-text">Upload Requirements Document (PDF, TXT, DOCX)</label>
          <div
            onDragOver={(e) => {
              e.preventDefault();
              setDragOver(true);
            }}
            onDragLeave={() => setDragOver(false)}
            onDrop={(e) => {
              e.preventDefault();
              setDragOver(false);
              processFile(e.dataTransfer.files?.[0]);
            }}
            onClick={() => fileInputRef.current?.click()}
            className={`flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed px-6 py-7 text-center transition-colors ${
              dragOver
                ? 'border-[#2563EB] bg-blue-50/70 dark:border-cyan-400 dark:bg-blue-950/30'
                : 'border-slate-300 bg-slate-50/60 hover:border-[#2563EB] dark:border-slate-700 dark:bg-slate-800/40'
            }`}
          >
            <input
              ref={fileInputRef}
              type="file"
              accept=".pdf,.txt,.docx"
              onChange={(e) => processFile(e.target.files?.[0])}
              className="hidden"
            />
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-white text-[#2563EB] shadow-sm ring-1 ring-slate-200 dark:bg-slate-900 dark:text-cyan-400 dark:ring-slate-700">
              <Upload className="h-5 w-5" />
            </div>
            <p className="mt-3 text-sm font-semibold text-slate-800 dark:text-slate-100">
              Drop a requirement document here, or <span className="text-[#2563EB] dark:text-cyan-400">browse files</span>
            </p>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              Supports .PDF, .TXT (auto-imports text), and .DOCX
            </p>
          </div>

          {uploadedFile && (
            <div className="mt-3 flex items-center justify-between rounded-xl border border-blue-200 bg-blue-50/60 px-4 py-2.5 text-xs dark:border-blue-900 dark:bg-blue-950/30">
              <div className="flex items-center gap-2.5">
                <FileText className="h-4 w-4 text-[#2563EB] dark:text-cyan-400" />
                <span className="font-semibold text-slate-800 dark:text-slate-100">
                  {uploadedFile.name}
                </span>
                <span className="text-slate-500 dark:text-slate-400">({uploadedFile.size})</span>
              </div>
              <button
                type="button"
                onClick={() => setUploadedFile(null)}
                className="rounded-md p-1 text-slate-400 hover:bg-white hover:text-red-600 dark:hover:bg-slate-800"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          )}
        </div>

        {/* Submit bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-5 dark:border-slate-800">
          <div className="text-xs text-slate-500 dark:text-slate-400">
            Powered by local <strong className="text-slate-700 dark:text-slate-200">Simulated AI Analyzer</strong> (ready for backend LLM API).
          </div>
          <button type="submit" className="btn-primary px-6 py-3 text-sm">
            <Sparkles className="h-4 w-4" />
            Analyze Requirements
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      </form>
    </div>
  );
}
