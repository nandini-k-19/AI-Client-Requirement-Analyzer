import React, { useEffect, useState, useCallback, useRef } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Sparkles,
  Loader2,
  AlertCircle,
  CheckCircle2,
  Plus,
  FileDown,
  FileText,
  Save,
  History,
  ClipboardList,
  MessageSquare,
  PlayCircle,
  Pencil,
  Trash2,
  AlertTriangle,
  RefreshCw,
  Send,
  Download,
  X,
  Upload,
  Image as ImageIcon,
} from 'lucide-react';
import { api } from '../services/api';
import DevBriefLogo, { DevBriefBotAvatar } from '../components/DevBriefLogo';
import AmbientBackground from '../components/AmbientBackground';
import DemoWalkthroughPlayer from '../components/DemoWalkthroughPlayer';
import ProjectAIChat from '../components/ProjectAIChat';

const CATEGORIES = [
  'Restaurant Website',
  'E-commerce Website',
  'Portfolio Website',
  'Clinic / Healthcare Website',
  'Education / LMS Website',
  'SaaS Landing Page',
  'Other Website',
];

const LIST_FIELDS = [
  ['objectives', 'Objectives'],
  ['functional_requirements', 'Functional Requirements'],
  ['non_functional_requirements', 'Non-Functional Requirements'],
  ['user_roles', 'User Roles'],
  ['website_pages', 'Website Pages'],
  ['ui_ux_requirements', 'UI/UX Requirements'],
  ['technical_requirements', 'Technical Requirements'],
];

const DOC_CHAT_PROMPTS = [
  'Generate a complete 11-section specification from my analyzed requirements.',
  'Add online payments, order tracking, and an admin dashboard to the docs.',
  'Refine the technical requirements for React, FastAPI, and MySQL.',
];

function docChatStorageKey(projectId) {
  return `devbrief_doc_chat_${projectId}`;
}

function loadDocChat(projectId) {
  try {
    const raw = localStorage.getItem(docChatStorageKey(projectId));
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export default function ProjectWorkspace() {
  const { id } = useParams();

  const [tab, setTab] = useState('screen1');
  const [project, setProject] = useState(null);
  const [analysis, setAnalysis] = useState(null);
  const [questions, setQuestions] = useState([]);
  const [features, setFeatures] = useState([]);
  const [brief, setBrief] = useState(null);
  const [demo, setDemo] = useState(null);
  const [syncStatus, setSyncStatus] = useState(null);
  const [images, setImages] = useState([]);
  const [imageUrls, setImageUrls] = useState({});
  const [videoConfigured, setVideoConfigured] = useState(false);

  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState('');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  // Screen 1 states
  const [newReqText, setNewReqText] = useState('');
  const [answerDrafts, setAnswerDrafts] = useState({});
  const [editingReq, setEditingReq] = useState(null);

  // Screen 2 split-screen states (AI Chatbox + Live Editable Docs)
  const [docMessages, setDocMessages] = useState(() => loadDocChat(id));
  const [docChatInput, setDocChatInput] = useState('');
  const [changedSections, setChangedSections] = useState([]);
  const [briefDraft, setBriefDraft] = useState(null);
  const docChatEndRef = useRef(null);

  // Screen 3 states
  const [recommendFocus, setRecommendFocus] = useState('');
  const [chatOpen, setChatOpen] = useState(false);
  const [buildStep, setBuildStep] = useState('');
  const [websitePreviewHtml, setWebsitePreviewHtml] = useState('');

  // Project rename / category modal
  const [editingMeta, setEditingMeta] = useState(false);
  const [metaDraft, setMetaDraft] = useState({ title: '', category: 'Restaurant Website' });

  const noticeTimerRef = useRef(null);

  const flash = useCallback((msg) => {
    setNotice(msg);
    if (noticeTimerRef.current) clearTimeout(noticeTimerRef.current);
    noticeTimerRef.current = setTimeout(() => setNotice(''), 4000);
  }, []);

  useEffect(() => () => {
    if (noticeTimerRef.current) clearTimeout(noticeTimerRef.current);
  }, []);

  useEffect(() => {
    setDocMessages(loadDocChat(id));
  }, [id]);

  useEffect(() => {
    try {
      localStorage.setItem(docChatStorageKey(id), JSON.stringify(docMessages));
    } catch {
      // Ignore quota errors cleanly.
    }
    if (tab === 'screen2' && typeof docChatEndRef.current?.scrollIntoView === 'function') {
      docChatEndRef.current.scrollIntoView({ behavior: 'smooth', block: 'end' });
    }
  }, [id, docMessages, tab]);

  const loadAll = useCallback(async ({ silent = false } = {}) => {
    if (!silent) setLoading(true);
    setError('');
    try {
      const [projData, analysisData, qData, fData, syncData, imgsData, healthData] = await Promise.all([
        api.getProject(id),
        api.getAnalysis(id),
        api.getQuestions(id),
        api.getFeatures(id),
        api.getSyncStatus(id).catch(() => null),
        api.listProjectImages(id).catch(() => []),
        api.health().catch(() => null),
      ]);
      setProject(projData);
      setAnalysis(analysisData);
      setQuestions(qData);
      setFeatures(fData);
      setSyncStatus(syncData);
      setImages(imgsData || []);
      setVideoConfigured(Boolean(healthData?.video_generation_configured));

      // Load authenticated thumbnail blobs safely
      if (Array.isArray(imgsData) && imgsData.length > 0) {
        const entries = await Promise.all(
          imgsData.map(async (img) => {
            try {
              const blob = await api.fetchProjectImageBlob(id, img.id);
              return [img.id, URL.createObjectURL(blob)];
            } catch {
              return [img.id, ''];
            }
          })
        );
        setImageUrls((prev) => {
          Object.values(prev).forEach((u) => { if (u) URL.revokeObjectURL(u); });
          return Object.fromEntries(entries);
        });
      } else {
        setImageUrls({});
      }

      if (projData.current_brief_version > 0) {
        const [bData, dData] = await Promise.all([
          api.getBrief(id).catch(() => null),
          api.getDemo(id).catch(() => null),
        ]);
        setBrief(bData);
        if (!silent) setBriefDraft(bData);
        setDemo(dData);
      } else {
        setBrief(null);
        if (!silent) setBriefDraft(null);
        setDemo(null);
      }
    } catch (err) {
      setError(err.message);
    } finally {
      if (!silent) setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const runAction = async (label, fn) => {
    setBusy(label);
    setError('');
    try {
      await fn();
    } catch (err) {
      setError(err.message || 'Action failed.');
    } finally {
      setBusy('');
    }
  };

  // --- Screen 1 Handlers ---
  const handleAddReq = (e) => {
    e.preventDefault();
    if (!newReqText.trim()) return;
    runAction('addReq', async () => {
      await api.addRequirement(id, { description: newReqText.trim(), status: 'confirmed' });
      setNewReqText('');
      await loadAll({ silent: true });
      flash('Requirement saved.');
    });
  };

  const handleSaveReqEdit = (e) => {
    e.preventDefault();
    if (!editingReq || !editingReq.description.trim()) return;
    runAction('editReq', async () => {
      await api.updateRequirement(id, editingReq.id, {
        description: editingReq.description.trim(),
        status: editingReq.status,
      });
      setEditingReq(null);
      await loadAll({ silent: true });
      flash('Requirement updated.');
    });
  };

  const handleDeleteReq = (reqId) => {
    if (!window.confirm('Delete this requirement?')) return;
    runAction(`delReq_${reqId}`, async () => {
      await api.deleteRequirement(id, reqId);
      await loadAll({ silent: true });
      flash('Requirement deleted.');
    });
  };

  const handleSaveMeta = (e) => {
    e.preventDefault();
    if (metaDraft.title.trim().length < 2) return;
    runAction('saveMeta', async () => {
      await api.updateProject(id, {
        title: metaDraft.title.trim(),
        category: metaDraft.category,
      });
      setEditingMeta(false);
      await loadAll({ silent: true });
      flash('Project title & category updated.');
    });
  };

  const handleAnalyze = () =>
    runAction('analyze', async () => {
      const res = await api.analyze(id);
      setAnalysis(res);
      await loadAll({ silent: true });
      flash('AI analysis completed and saved.');
    });

  const handleUploadMoreImages = (e) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;
    runAction('uploadImgs', async () => {
      await api.uploadProjectImages(id, files);
      await loadAll({ silent: true });
      flash('Reference image(s) uploaded and analyzed.');
    });
    e.target.value = '';
  };

  const handleDeleteImage = (imgId) => {
    if (!window.confirm('Remove this reference image?')) return;
    runAction(`delImg_${imgId}`, async () => {
      await api.deleteProjectImage(id, imgId);
      await loadAll({ silent: true });
      flash('Reference image removed.');
    });
  };

  const handleSaveAnswers = () => {
    const entries = Object.entries(answerDrafts)
      .filter(([, text]) => text && text.trim())
      .map(([qid, text]) => ({ question_id: Number(qid), answer_text: text.trim() }));
    if (entries.length === 0) return;
    runAction('answers', async () => {
      await api.submitAnswers(id, entries);
      setAnswerDrafts({});
      await loadAll({ silent: true });
      flash('Answers saved as confirmed requirements.');
    });
  };

  const handleConfirmAndNext = () =>
    runAction('confirm', async () => {
      await api.confirmRequirements(id);
      await loadAll({ silent: true });
      flash('Requirements confirmed! Continue in AI Chat & Live Documentation.');
      setTab('screen2');
    });

  // --- Screen 2 Handlers (AI Chatbox + Live Editable Docs) ---
  const sendDocChat = async (textOverride) => {
    const text = (textOverride ?? docChatInput).trim();
    if (!text || busy === 'docChat') return;

    const userMsg = {
      id: `u_${Date.now()}`,
      role: 'user',
      content: text,
      createdAt: new Date().toISOString(),
    };
    const nextMsgs = [...docMessages, userMsg];
    setDocMessages(nextMsgs);
    setDocChatInput('');

    await runAction('docChat', async () => {
      const res = await api.chatUpdateBrief(id, {
        message: text,
        history: nextMsgs.slice(-10, -1).map((m) => ({ role: m.role, content: m.content })),
        current_brief: briefDraft || null,
      });
      setBrief(res.brief);
      setBriefDraft(res.brief);
      setChangedSections(res.changed_sections || []);
      const d = await api.getDemo(id).catch(() => null);
      setDemo(d);
      setDocMessages((prev) => [
        ...prev,
        {
          id: `a_${Date.now()}`,
          role: 'assistant',
          content: res.reply,
          changed_sections: res.changed_sections || [],
          version: res.brief.version_number,
          createdAt: new Date().toISOString(),
        },
      ]);
      await loadAll({ silent: true });
      flash(`Documentation updated to v${res.brief.version_number} via AI Chatbox.`);
    });
  };

  const handleSaveBrief = () => {
    if (!briefDraft) return;
    runAction('saveBrief', async () => {
      const b = await api.updateBrief(id, {
        title: briefDraft.title,
        overview: briefDraft.overview,
        problem_statement: briefDraft.problem_statement,
        objectives: briefDraft.objectives || [],
        functional_requirements: briefDraft.functional_requirements || [],
        non_functional_requirements: briefDraft.non_functional_requirements || [],
        user_roles: briefDraft.user_roles || [],
        website_pages: briefDraft.website_pages || [],
        ui_ux_requirements: briefDraft.ui_ux_requirements || [],
        technical_requirements: briefDraft.technical_requirements || [],
        scope: briefDraft.scope || {},
      });
      setBrief(b);
      setBriefDraft(b);
      setChangedSections([]);
      const d = await api.getDemo(id).catch(() => null);
      setDemo(d);
      await loadAll({ silent: true });
      flash(`Saved manual edits as v${b.version_number}.`);
    });
  };

  const triggerBlobDownload = (blob, filename) => {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const handleDownloadPdf = () =>
    runAction('pdf', async () => {
      const blob = await api.downloadBriefPdf(id);
      const base = (project?.title || 'devbrief').replace(/\s+/g, '_');
      triggerBlobDownload(blob, `${base}_v${brief?.version_number || 1}.pdf`);
      flash('PDF documentation downloaded.');
    });

  const handleDownloadDocx = () =>
    runAction('docx', async () => {
      const blob = await api.downloadBriefDocx(id);
      const base = (project?.title || 'devbrief').replace(/\s+/g, '_');
      triggerBlobDownload(blob, `${base}_v${brief?.version_number || 1}.docx`);
      flash('Editable DOCX documentation downloaded.');
    });

  // --- Screen 3 Handlers (Demo Walkthrough + Create Website + Chat-Based Recommendations) ---
  const handleApproveAndCreateWebsite = () =>
    runAction('createSite', async () => {
      setBuildStep('Approving specification & preparing website…');
      if (!project.is_approved) {
        await api.approveDemo(id, 'Approved from Demo Walkthrough Player.');
      }
      setBuildStep('Generating responsive starter website…');
      const htmlBlob = await api.downloadWebsiteHtml(id);
      const htmlText = await htmlBlob.text();
      setWebsitePreviewHtml(htmlText);
      const base = (project?.title || 'devbrief').replace(/\s+/g, '_');
      triggerBlobDownload(htmlBlob, `${base}_website_v${brief?.version_number || 1}.html`);
      setBuildStep('Website generated and ready to preview!');
      await loadAll({ silent: true });
      flash('Demo approved and starter website generated!');
    });

  const handleAskAiToAddFeature = (feat) => {
    const prompt = `Please add the feature "${feat.name}" (${feat.description}) into our project documentation (Functional Requirements, Website Pages, Technical Requirements, and Scope).`;
    setTab('screen2');
    sendDocChat(prompt);
  };

  const handleRecommendMore = (e) => {
    if (e) e.preventDefault();
    runAction('recFeat', async () => {
      await api.recommendMoreFeatures(id, recommendFocus.trim());
      setRecommendFocus('');
      await loadAll({ silent: true });
      flash('Additional AI feature suggestions loaded — ask AI Chat to add any you want.');
    });
  };

  const handleSyncUpdate = () =>
    runAction('syncUpdate', async () => {
      const b = await api.syncUpdate(id);
      setBrief(b);
      setBriefDraft(b);
      const d = await api.getDemo(id).catch(() => null);
      setDemo(d);
      await loadAll({ silent: true });
      flash(`Documentation & demo synced as v${b.version_number}.`);
    });

  const handleApplyProposedAction = async (action) => {
    const p = action.payload || {};
    switch (action.action_type) {
      case 'add_requirement':
        await api.addRequirement(id, {
          description: p.description,
          requirement_type: p.requirement_type || 'Functional',
          status: p.status || 'unclear',
        });
        break;
      case 'update_requirement':
        await api.updateRequirement(id, action.target_id, {
          ...(p.description ? { description: p.description } : {}),
          ...(p.requirement_type ? { requirement_type: p.requirement_type } : {}),
          ...(p.status ? { status: p.status } : {}),
        });
        break;
      case 'delete_requirement':
        await api.deleteRequirement(id, action.target_id);
        break;
      case 'add_feature':
        await api.addFeature(id, {
          name: p.name,
          description: p.description,
          priority: p.priority || 'medium',
        });
        break;
      case 'update_feature':
        await api.updateFeature(id, action.target_id, {
          ...(p.name ? { name: p.name } : {}),
          ...(p.description ? { description: p.description } : {}),
          ...(p.priority ? { priority: p.priority } : {}),
          ...(p.selection ? { selection: p.selection } : {}),
        });
        break;
      case 'delete_feature':
        await api.deleteFeature(id, action.target_id);
        break;
      case 'answer_question':
        await api.submitAnswers(id, [
          { question_id: Number(action.target_id), answer_text: p.answer_text },
        ]);
        break;
      case 'reanalyze':
        await api.analyze(id);
        break;
      case 'recommend_features':
        await api.recommendMoreFeatures(id, p.focus || '');
        break;
      case 'update_docs_demo': {
        const b = await api.syncUpdate(id);
        setBrief(b);
        setBriefDraft(b);
        const d = await api.getDemo(id).catch(() => null);
        setDemo(d);
        break;
      }
      default:
        throw new Error(`Unsupported action type: ${action.action_type}`);
    }
    await loadAll({ silent: true });
    flash('Applied AI proposal successfully.');
  };

  if (loading) {
    return (
      <div className="relative flex min-h-screen flex-col items-center justify-center gap-3 bg-[#F6F5EF] text-sm text-[#68766C]">
        <AmbientBackground variant="subtle" />
        <DevBriefBotAvatar size="xl" className="animate-pulse-slow" />
        <p className="font-medium text-[#285943]">Loading DevBrief workspace…</p>
      </div>
    );
  }

  if (!project) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-[#F6F5EF] p-6 text-center">
        <AlertCircle className="h-10 w-10 text-amber-600" />
        <p className="mt-3 text-base font-semibold text-[#26332C]">{error || 'Project not found.'}</p>
        <Link to="/dashboard" className="db-btn-primary mt-4 px-4 py-2 text-sm">
          Back to Dashboard
        </Link>
      </div>
    );
  }

  const openQuestions = questions.filter((q) => q.status === 'open');
  const answeredQuestions = questions.filter((q) => q.status === 'answered');

  return (
    <div className="relative min-h-screen text-[#26332C]">
      <AmbientBackground variant="subtle" />

      {/* Top Bar */}
      <header className="sticky top-0 z-20 border-b border-[#DFE6DD] bg-[#F6F5EF]/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-6 py-3">
          <div className="flex items-center gap-3">
            <Link
              to="/dashboard"
              className="rounded-lg p-1.5 text-[#68766C] hover:bg-[#EEF2EB] hover:text-[#285943]"
              title="Back to Dashboard"
            >
              <ArrowLeft className="h-4 w-4" />
            </Link>
            <DevBriefLogo size="sm" />
            <div className="hidden h-6 w-px bg-[#DFE6DD] sm:block" />
            <div>
              <div className="flex items-center gap-1.5">
                <h1 className="text-sm font-bold text-[#26332C]">{project.title}</h1>
                <button
                  onClick={() => {
                    setMetaDraft({ title: project.title, category: project.category });
                    setEditingMeta(true);
                  }}
                  title="Rename project or change category"
                  className="rounded-md p-1 text-[#68766C] hover:bg-[#EEF2EB] hover:text-[#285943]"
                >
                  <Pencil className="h-3 w-3" />
                </button>
              </div>
              <p className="text-[11px] text-[#68766C]">
                {project.category} · Spec v{project.current_brief_version}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <nav className="flex items-center gap-1 rounded-xl border border-[#DFE6DD] bg-[#EEF2EB] p-1">
              {[
                { id: 'screen1', label: '1. Requirements', icon: ClipboardList, alert: false },
                { id: 'screen2', label: '2. AI Chat & Docs', icon: MessageSquare, alert: Boolean(syncStatus?.features_affected) },
                { id: 'screen3', label: '3. Demo & Features', icon: PlayCircle, alert: Boolean(syncStatus?.brief_outdated || syncStatus?.demo_outdated) },
              ].map((t) => {
                const Icon = t.icon;
                return (
                  <button
                    key={t.id}
                    onClick={() => setTab(t.id)}
                    className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                      tab === t.id
                        ? 'bg-white text-[#285943] shadow-xs ring-1 ring-[#DFE6DD]'
                        : 'text-[#68766C] hover:text-[#285943]'
                    }`}
                  >
                    <Icon className="h-3.5 w-3.5" /> {t.label}
                    {t.alert && <span className="h-2 w-2 rounded-full bg-amber-500" title="Needs review" />}
                  </button>
                );
              })}
            </nav>
            <button
              type="button"
              onClick={() => setChatOpen(true)}
              className="db-btn-secondary px-3 py-1.5 text-xs"
            >
              <Sparkles className="h-3.5 w-3.5" /> Quick Chat
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-6 py-6">
        {error && (
          <div className="mb-4 flex items-start gap-2 rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-900">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
            <span>{error}</span>
          </div>
        )}
        {notice && (
          <div className="mb-4 flex items-center gap-2 rounded-xl border border-[#A8BFA8] bg-[#EEF2EB] px-4 py-3 text-sm text-[#285943]">
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            <span>{notice}</span>
          </div>
        )}

        {/* ===================== SCREEN 1: Requirements & AI Analysis ===================== */}
        {tab === 'screen1' && (
          <div className="grid gap-6 lg:grid-cols-4">
            <div className="space-y-6 lg:col-span-3">
              <section className="db-surface rounded-2xl p-6">
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div>
                    <p className="text-xs font-bold uppercase tracking-wider text-[#789B82]">
                      Original Project Description (Immutable)
                    </p>
                    <p className="mt-2 text-sm leading-relaxed text-[#26332C]">
                      {project.original_description}
                    </p>
                  </div>
                  <button
                    onClick={handleAnalyze}
                    disabled={Boolean(busy)}
                    className="db-btn-primary shrink-0 px-4 py-2.5 text-sm shadow-glow"
                  >
                    {busy === 'analyze' ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <Sparkles className="h-4 w-4" />
                    )}
                    Run AI Analysis
                  </button>
                </div>

                {analysis?.intent && (
                  <div className="mt-4 rounded-xl border border-[#DFE6DD] bg-[#EEF2EB] p-3.5 text-sm text-[#26332C]">
                    <strong className="text-[#285943]">Detected Intent:</strong> {analysis.intent}
                    {analysis.summary && <p className="mt-1 text-[#68766C]">{analysis.summary}</p>}
                  </div>
                )}

                <form onSubmit={handleAddReq} className="mt-4 flex gap-2">
                  <input
                    value={newReqText}
                    onChange={(e) => setNewReqText(e.target.value)}
                    placeholder="Add a confirmed requirement…"
                    className="db-input flex-1 px-3.5 py-2 text-sm"
                  />
                  <button type="submit" disabled={busy === 'addReq'} className="db-btn-primary px-4 py-2 text-sm">
                    <Plus className="h-4 w-4" /> Add
                  </button>
                </form>

                {/* Reference Images Panel */}
                <div className="mt-5 border-t border-[#DFE6DD] pt-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3 className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#285943]">
                      <ImageIcon className="h-3.5 w-3.5" /> Reference Images ({images.length}/6)
                    </h3>
                    <label className="db-btn-secondary cursor-pointer px-3 py-1 text-[11px]">
                      {busy === 'uploadImgs' ? <Loader2 className="h-3 w-3 animate-spin" /> : <Upload className="h-3 w-3" />}
                      Upload Images
                      <input
                        type="file"
                        accept=".png,.jpg,.jpeg,.webp,image/png,image/jpeg,image/webp"
                        multiple
                        onChange={handleUploadMoreImages}
                        className="hidden"
                      />
                    </label>
                  </div>
                  {images.length === 0 ? (
                    <p className="mt-2 text-xs text-[#68766C]">
                      No reference images uploaded yet. Add layout, color, or logo references to enrich AI analysis.
                    </p>
                  ) : (
                    <div className="mt-3 grid gap-3 sm:grid-cols-3">
                      {images.map((img) => (
                        <div key={img.id} className="overflow-hidden rounded-xl border border-[#DFE6DD] bg-[#F6F5EF]/60">
                          {imageUrls[img.id] ? (
                            <img src={imageUrls[img.id]} alt={img.original_name} className="h-24 w-full object-cover" />
                          ) : (
                            <div className="flex h-24 items-center justify-center bg-[#EEF2EB] text-[10px] text-[#68766C]">
                              Loading preview…
                            </div>
                          )}
                          <div className="p-2 text-[11px]">
                            <div className="flex items-center justify-between gap-1">
                              <span className="truncate font-semibold text-[#26332C]">{img.original_name}</span>
                              <button
                                type="button"
                                onClick={() => handleDeleteImage(img.id)}
                                title="Remove image"
                                className="text-[#68766C] hover:text-rose-700"
                              >
                                <Trash2 className="h-3 w-3" />
                              </button>
                            </div>
                            {img.ai_description && (
                              <p className="mt-1 line-clamp-2 text-[10px] text-[#68766C]">{img.ai_description}</p>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </section>

              {/* Four requirement groups */}
              <div className="grid gap-4 sm:grid-cols-2">
                {[
                  { key: 'confirmed', label: 'Confirmed', tone: 'border-[#A8BFA8] bg-[#EEF2EB]/70', badge: 'text-[#285943]' },
                  { key: 'missing', label: 'Missing', tone: 'border-amber-200 bg-amber-50/60', badge: 'text-amber-800' },
                  { key: 'unclear', label: 'Unclear', tone: 'border-[#DFE6DD] bg-white', badge: 'text-[#26332C]' },
                  { key: 'conflicting', label: 'Conflicting', tone: 'border-rose-200 bg-rose-50/50', badge: 'text-rose-800' },
                ].map((grp) => {
                  const items = analysis?.[grp.key] || [];
                  return (
                    <div key={grp.key} className={`rounded-2xl border p-4 ${grp.tone}`}>
                      <div className="flex items-center justify-between">
                        <h3 className={`text-sm font-bold ${grp.badge}`}>{grp.label}</h3>
                        <span className="text-xs font-semibold text-[#68766C]">{items.length}</span>
                      </div>
                      {items.length === 0 ? (
                        <p className="mt-2 text-xs text-[#68766C]">No items in this group.</p>
                      ) : (
                        <ul className="mt-3 space-y-2">
                          {items.map((r) => (
                            <li key={r.id} className="rounded-xl border border-[#DFE6DD] bg-white p-2.5 text-xs text-[#26332C] shadow-xs">
                              {editingReq?.id === r.id ? (
                                <form onSubmit={handleSaveReqEdit} className="space-y-2">
                                  <textarea
                                    rows={2}
                                    value={editingReq.description}
                                    onChange={(e) => setEditingReq((p) => ({ ...p, description: e.target.value }))}
                                    className="db-input w-full px-2 py-1 text-xs"
                                  />
                                  <div className="flex items-center justify-between gap-2">
                                    <select
                                      value={editingReq.status}
                                      onChange={(e) => setEditingReq((p) => ({ ...p, status: e.target.value }))}
                                      className="db-input px-2 py-1 text-[11px]"
                                    >
                                      <option value="confirmed">confirmed</option>
                                      <option value="missing">missing</option>
                                      <option value="unclear">unclear</option>
                                      <option value="conflicting">conflicting</option>
                                    </select>
                                    <div className="flex gap-1.5">
                                      <button type="button" onClick={() => setEditingReq(null)} className="rounded border border-[#DFE6DD] px-2 py-1 text-[11px]">
                                        Cancel
                                      </button>
                                      <button type="submit" className="rounded bg-[#285943] px-2.5 py-1 text-[11px] font-semibold text-white">
                                        Save
                                      </button>
                                    </div>
                                  </div>
                                </form>
                              ) : (
                                <>
                                  <p>{r.description}</p>
                                  <div className="mt-1.5 flex items-center justify-between">
                                    <span className="text-[10px] font-semibold uppercase text-[#68766C]">
                                      {r.requirement_type}
                                    </span>
                                    <div className="flex items-center gap-1">
                                      <button
                                        type="button"
                                        title="Edit requirement"
                                        onClick={() => setEditingReq({ id: r.id, description: r.description, status: r.status })}
                                        className="rounded p-1 text-[#68766C] hover:bg-[#EEF2EB] hover:text-[#285943]"
                                      >
                                        <Pencil className="h-3 w-3" />
                                      </button>
                                      <button
                                        type="button"
                                        title="Delete requirement"
                                        onClick={() => handleDeleteReq(r.id)}
                                        className="rounded p-1 text-[#68766C] hover:bg-rose-50 hover:text-rose-700"
                                      >
                                        <Trash2 className="h-3 w-3" />
                                      </button>
                                    </div>
                                  </div>
                                </>
                              )}
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>
                  );
                })}
              </div>

              {/* Clarification Questions */}
              <section className="db-surface rounded-2xl p-6">
                <h2 className="text-base font-bold text-[#26332C]">
                  Clarification Questions ({openQuestions.length} Open · {answeredQuestions.length} Answered)
                </h2>
                {openQuestions.length > 0 ? (
                  <div className="mt-4 space-y-3">
                    {openQuestions.map((q) => (
                      <div key={q.id} className="rounded-xl border border-[#DFE6DD] bg-[#F6F5EF]/50 p-4">
                        <p className="text-sm font-medium text-[#26332C]">{q.question_text}</p>
                        <textarea
                          rows={2}
                          value={answerDrafts[q.id] || ''}
                          onChange={(e) => setAnswerDrafts((p) => ({ ...p, [q.id]: e.target.value }))}
                          placeholder="Type your answer…"
                          className="db-input mt-2 w-full px-3 py-2 text-sm"
                        />
                      </div>
                    ))}
                    <button onClick={handleSaveAnswers} disabled={busy === 'answers'} className="db-btn-primary px-4 py-2 text-sm">
                      Save Answers
                    </button>
                  </div>
                ) : (
                  <p className="mt-2 text-sm text-[#68766C]">No unanswered clarification questions right now.</p>
                )}

                {answeredQuestions.length > 0 && (
                  <div className="mt-5 border-t border-[#DFE6DD] pt-4">
                    <h3 className="text-xs font-bold uppercase tracking-wider text-[#68766C]">
                      Answered Questions
                    </h3>
                    <div className="mt-3 space-y-2">
                      {answeredQuestions.map((q) => (
                        <div key={q.id} className="rounded-xl bg-[#EEF2EB] p-3 text-sm">
                          <p className="font-medium text-[#26332C]">{q.question_text}</p>
                          <p className="mt-1 text-[#285943]">✓ {q.answer_text}</p>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                <div className="mt-6 flex justify-end border-t border-[#DFE6DD] pt-4">
                  <button onClick={handleConfirmAndNext} disabled={busy === 'confirm'} className="db-btn-primary px-5 py-2.5 text-sm shadow-glow">
                    <CheckCircle2 className="h-4 w-4" />
                    Continue to AI Chat &amp; Editable Docs →
                  </button>
                </div>
              </section>
            </div>

            {/* Revision Sidebar */}
            <aside className="space-y-4">
              <div className="db-surface rounded-2xl p-5">
                <h3 className="flex items-center gap-2 text-sm font-bold text-[#26332C]">
                  <History className="h-4 w-4 text-[#285943]" /> Revision History
                </h3>
                <ul className="mt-3 space-y-3">
                  {(project.revisions || []).map((r) => (
                    <li key={r.id} className="border-l-2 border-[#A8BFA8] pl-3 text-xs">
                      <p className="font-semibold text-[#26332C]">v{r.revision_number} · {r.changed_by}</p>
                      <p className="mt-0.5 text-[#68766C]">{r.description}</p>
                    </li>
                  ))}
                </ul>
              </div>
            </aside>
          </div>
        )}

        {/* ===================== SCREEN 2: AI Chatbox (Left) + Live Editable Docs (Right) ===================== */}
        {tab === 'screen2' && (
          <div className="grid gap-6 lg:grid-cols-12">
            {/* LEFT: AI Chatbox */}
            <section className="db-surface flex h-[calc(100vh-140px)] min-h-[560px] flex-col overflow-hidden rounded-2xl lg:col-span-5">
              <div
                className="flex items-center justify-between px-4 py-3 text-white"
                style={{ background: 'linear-gradient(135deg, #285943 0%, #3E725A 100%)' }}
              >
                <div className="flex items-center gap-2.5">
                  <DevBriefBotAvatar size="sm" light />
                  <div>
                    <h2 className="text-sm font-bold">AI Documentation Chatbox</h2>
                    <p className="text-[11px] text-[#EEF2EB]/80">Discuss requirements &amp; update live docs</p>
                  </div>
                </div>
                {docMessages.length > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      if (!window.confirm('Clear Screen 2 conversation history?')) return;
                      setDocMessages([]);
                    }}
                    className="rounded-lg p-1.5 text-[#EEF2EB]/80 hover:bg-white/15 hover:text-white"
                    title="Clear chat"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>

              <div className="flex-1 space-y-3 overflow-y-auto bg-[#F6F5EF]/60 p-4">
                {docMessages.length === 0 ? (
                  <div className="rounded-2xl border border-dashed border-[#A8BFA8] bg-white p-4 text-center">
                    <div className="flex justify-center">
                      <DevBriefBotAvatar size="lg" />
                    </div>
                    <p className="mt-2 text-xs font-semibold text-[#26332C]">
                      Talk to Gemini AI to build or refine your documentation
                    </p>
                    <p className="mt-1 text-[11px] text-[#68766C]">
                      Every instruction updates the live editor on the right while keeping your manual edits.
                    </p>
                    <div className="mt-3 space-y-1.5 text-left">
                      {DOC_CHAT_PROMPTS.map((prompt) => (
                        <button
                          key={prompt}
                          type="button"
                          onClick={() => sendDocChat(prompt)}
                          className="w-full rounded-xl border border-[#DFE6DD] bg-[#F6F5EF] px-3 py-2 text-[11px] text-[#26332C] transition hover:border-[#789B82] hover:bg-[#EEF2EB]"
                        >
                          {prompt}
                        </button>
                      ))}
                    </div>
                  </div>
                ) : (
                  docMessages.map((m) => (
                    <div key={m.id} className={`flex flex-col ${m.role === 'user' ? 'items-end' : 'items-start'}`}>
                      <div
                        className={`max-w-[92%] rounded-2xl px-3.5 py-2.5 text-xs leading-relaxed shadow-xs ${
                          m.role === 'user'
                            ? 'bg-[#285943] text-white'
                            : 'border border-[#DFE6DD] bg-white text-[#26332C]'
                        }`}
                      >
                        <p className="whitespace-pre-wrap">{m.content}</p>
                        {m.version && (
                          <p className="mt-1.5 text-[10px] font-semibold text-[#285943]">
                            Updated to Brief v{m.version}
                            {m.changed_sections?.length ? ` · ${m.changed_sections.join(', ')}` : ''}
                          </p>
                        )}
                        {m.createdAt && (
                          <p className={`mt-1 text-[9px] ${m.role === 'user' ? 'text-[#EEF2EB]/75' : 'text-[#8A978D]'}`}>
                            {new Date(m.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                          </p>
                        )}
                      </div>
                    </div>
                  ))
                )}
                {busy === 'docChat' && (
                  <div className="inline-flex items-center gap-2 rounded-2xl border border-[#DFE6DD] bg-white px-3.5 py-2 text-xs text-[#68766C]">
                    <Loader2 className="h-3.5 w-3.5 animate-spin text-[#285943]" />
                    Updating live documentation…
                  </div>
                )}
                <div ref={docChatEndRef} />
              </div>

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  sendDocChat();
                }}
                className="flex items-center gap-2 border-t border-[#DFE6DD] bg-white p-3"
              >
                <input
                  value={docChatInput}
                  onChange={(e) => setDocChatInput(e.target.value)}
                  disabled={busy === 'docChat'}
                  placeholder="Request features or documentation changes…"
                  className="db-input flex-1 px-3 py-2 text-xs"
                />
                <button
                  type="submit"
                  disabled={busy === 'docChat' || !docChatInput.trim()}
                  aria-label="Send chat message"
                  className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-[#285943] text-white hover:bg-[#1F4634] disabled:opacity-50"
                >
                  <Send className="h-4 w-4" />
                </button>
              </form>
            </section>

            {/* RIGHT: Live Editable Documentation Editor */}
            <section className="db-surface flex h-[calc(100vh-140px)] min-h-[560px] flex-col overflow-hidden rounded-2xl lg:col-span-7">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#DFE6DD] bg-[#EEF2EB]/70 px-5 py-3">
                <div>
                  <h2 className="text-sm font-bold text-[#26332C]">
                    Live Project Documentation {brief ? `(v${brief.version_number})` : ''}
                  </h2>
                  <p className="text-[11px] text-[#68766C]">
                    Fully editable even after AI updates — download as DOCX or PDF anytime.
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  {brief && (
                    <>
                      <button onClick={handleDownloadDocx} disabled={busy === 'docx'} className="db-btn-secondary px-3 py-1.5 text-xs">
                        <FileText className="h-3.5 w-3.5" /> DOWNLOAD DOCX
                      </button>
                      <button onClick={handleDownloadPdf} disabled={busy === 'pdf'} className="db-btn-secondary px-3 py-1.5 text-xs">
                        <FileDown className="h-3.5 w-3.5" /> DOWNLOAD PDF
                      </button>
                    </>
                  )}
                  <button
                    onClick={() => setTab('screen3')}
                    className="db-btn-primary px-3 py-1.5 text-xs"
                  >
                    Demo &amp; Features →
                  </button>
                </div>
              </div>

              <div className="flex-1 space-y-4 overflow-y-auto p-5">
                {!briefDraft ? (
                  <div className="flex h-full flex-col items-center justify-center rounded-2xl border border-dashed border-[#A8BFA8] bg-[#EEF2EB]/40 p-8 text-center">
                    <FileText className="h-10 w-10 text-[#789B82]" />
                    <h3 className="mt-3 text-base font-bold text-[#26332C]">No documentation draft yet</h3>
                    <p className="mt-1 max-w-md text-xs text-[#68766C]">
                      Send a message in the AI Chatbox on the left (or click below) to generate your complete 11-section editable specification.
                    </p>
                    <button
                      type="button"
                      onClick={() => sendDocChat(DOC_CHAT_PROMPTS[0])}
                      disabled={busy === 'docChat'}
                      className="db-btn-primary mt-4 px-5 py-2 text-xs shadow-glow"
                    >
                      <Sparkles className="h-3.5 w-3.5" /> Generate Initial Documentation
                    </button>
                  </div>
                ) : (
                  <>
                    <div className="grid gap-3 sm:grid-cols-2">
                      <div>
                        <label className="mb-1 block text-[11px] font-bold uppercase text-[#68766C]">Title</label>
                        <input
                          value={briefDraft.title || ''}
                          onChange={(e) => setBriefDraft((b) => ({ ...b, title: e.target.value }))}
                          className="db-input w-full px-3 py-2 text-sm"
                        />
                      </div>
                      <div>
                        <label className="mb-1 block text-[11px] font-bold uppercase text-[#68766C]">Status</label>
                        <div className="rounded-xl border border-[#DFE6DD] bg-[#EEF2EB] px-3 py-2 text-sm font-semibold text-[#285943]">
                          {brief?.is_finalized ? 'Approved' : 'Editable Draft'}
                        </div>
                      </div>
                    </div>

                    <div>
                      <label className="mb-1 flex items-center gap-2 text-[11px] font-bold uppercase text-[#68766C]">
                        Overview
                        {changedSections.includes('Overview') && (
                          <span className="rounded bg-[#EEF2EB] px-1.5 py-0.5 text-[10px] text-[#285943]">Updated by AI</span>
                        )}
                      </label>
                      <textarea
                        rows={3}
                        value={briefDraft.overview || ''}
                        onChange={(e) => setBriefDraft((b) => ({ ...b, overview: e.target.value }))}
                        className="db-input w-full px-3 py-2 text-sm"
                      />
                    </div>

                    <div>
                      <label className="mb-1 block text-[11px] font-bold uppercase text-[#68766C]">Problem Statement</label>
                      <textarea
                        rows={2}
                        value={briefDraft.problem_statement || ''}
                        onChange={(e) => setBriefDraft((b) => ({ ...b, problem_statement: e.target.value }))}
                        className="db-input w-full px-3 py-2 text-sm"
                      />
                    </div>

                    <div className="grid gap-3 sm:grid-cols-2">
                      {LIST_FIELDS.map(([key, label]) => (
                        <div key={key}>
                          <label className="mb-1 flex items-center gap-2 text-[11px] font-bold uppercase text-[#68766C]">
                            {label}
                            {changedSections.includes(label) && (
                              <span className="rounded bg-[#EEF2EB] px-1.5 py-0.5 text-[10px] text-[#285943]">Updated</span>
                            )}
                          </label>
                          <textarea
                            rows={4}
                            value={(briefDraft[key] || []).join('\n')}
                            onChange={(e) => setBriefDraft((b) => ({ ...b, [key]: e.target.value.split('\n') }))}
                            placeholder="One item per line…"
                            className="db-input w-full px-3 py-2 text-xs"
                          />
                        </div>
                      ))}
                    </div>

                    <div className="flex justify-end pt-2">
                      <button onClick={handleSaveBrief} disabled={busy === 'saveBrief'} className="db-btn-primary px-5 py-2 text-xs uppercase tracking-wide">
                        <Save className="h-4 w-4" /> Save Document
                      </button>
                    </div>
                  </>
                )}
              </div>
            </section>
          </div>
        )}

        {/* ===================== SCREEN 3: Demo Walkthrough + Create Website + Recommendations (NO YES/NO!) ===================== */}
        {tab === 'screen3' && (
          <div className="space-y-6">
            {(syncStatus?.brief_outdated || syncStatus?.demo_outdated) && (
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-900">
                <div className="flex items-start gap-2.5">
                  <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
                  <div>
                    <p className="font-bold">Requirements or documentation changed — demo needs refresh</p>
                    <p className="mt-0.5 text-xs text-amber-800">
                      Sync to generate a fresh versioned brief and updated demo walkthrough.
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={handleSyncUpdate}
                  disabled={busy === 'syncUpdate'}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-amber-600 px-4 py-2 text-xs font-semibold text-white hover:bg-amber-700"
                >
                  {busy === 'syncUpdate' ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <RefreshCw className="h-3.5 w-3.5" />}
                  Update Documentation &amp; Demo
                </button>
              </div>
            )}

            <section className="db-surface rounded-2xl p-6">
              {!brief ? (
                <div className="py-10 text-center">
                  <PlayCircle className="mx-auto h-10 w-10 text-[#789B82]" />
                  <h2 className="mt-3 text-base font-bold text-[#26332C]">Generate Documentation First</h2>
                  <p className="mt-1 text-sm text-[#68766C]">
                    Use Screen 2&apos;s AI Chatbox &amp; Documentation Editor to create your spec before launching the demo walkthrough.
                  </p>
                  <button onClick={() => setTab('screen2')} className="db-btn-primary mt-4 px-5 py-2 text-sm">
                    Go to AI Chat &amp; Docs →
                  </button>
                </div>
              ) : (
                <>
                  <DemoWalkthroughPlayer
                    demo={demo}
                    brief={brief}
                    busy={busy}
                    isApproved={project.is_approved}
                    videoConfigured={videoConfigured}
                    onRegenerate={handleSyncUpdate}
                    onApproveAndCreate={handleApproveAndCreateWebsite}
                    onRequestChanges={() => setChatOpen(true)}
                  />
                  {buildStep && (
                    <div className="mt-4 flex items-center gap-2 rounded-xl border border-[#A8BFA8] bg-[#EEF2EB] px-4 py-2.5 text-xs font-medium text-[#285943]">
                      {busy === 'createSite' ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      ) : (
                        <CheckCircle2 className="h-3.5 w-3.5" />
                      )}
                      {buildStep}
                    </div>
                  )}
                  {project.is_approved && (
                    <div className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#A8BFA8] bg-[#EEF2EB] px-4 py-3 text-xs text-[#285943]">
                      <span className="font-semibold">Starter website ready! Preview or re-download anytime:</span>
                      <div className="flex items-center gap-3">
                        <button
                          type="button"
                          onClick={handleApproveAndCreateWebsite}
                          className="inline-flex items-center gap-1 font-bold underline"
                        >
                          <Download className="h-3.5 w-3.5" /> Preview &amp; Download (.html)
                        </button>
                      </div>
                    </div>
                  )}
                </>
              )}
            </section>

            {/* AI Feature Recommendations — Read-Only Suggestions (NO YES/NO buttons!) */}
            <section className="db-surface rounded-2xl p-6">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-lg font-bold text-[#26332C]">AI Feature Recommendations</h2>
                  <p className="text-xs text-[#68766C]">
                    No YES/NO toggles needed — click below to ask the AI Chatbox to add any feature into your documentation and demo.
                  </p>
                </div>
                <form onSubmit={handleRecommendMore} className="flex flex-wrap gap-2">
                  <input
                    value={recommendFocus}
                    onChange={(e) => setRecommendFocus(e.target.value)}
                    placeholder="Optional focus (e.g. analytics, loyalty)…"
                    className="db-input px-3 py-1.5 text-xs"
                  />
                  <button type="submit" disabled={busy === 'recFeat'} className="db-btn-secondary px-3.5 py-1.5 text-xs">
                    {busy === 'recFeat' ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Sparkles className="h-3.5 w-3.5" />}
                    More Suggestions
                  </button>
                </form>
              </div>

              {features.length === 0 ? (
                <p className="mt-4 rounded-xl border border-dashed border-[#A8BFA8] py-8 text-center text-sm text-[#68766C]">
                  Run AI Analysis on Screen 1 or click &quot;More Suggestions&quot; to see tailored feature ideas.
                </p>
              ) : (
                <div className="mt-5 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                  {features.map((f) => (
                    <div key={f.id} className="flex flex-col justify-between rounded-2xl border border-[#DFE6DD] bg-[#F6F5EF]/50 p-4 transition hover:border-[#A8BFA8] hover:bg-white">
                      <div>
                        <div className="flex items-start justify-between gap-2">
                          <h3 className="text-sm font-bold text-[#26332C]">{f.name}</h3>
                          <span className="shrink-0 rounded-md border border-[#DFE6DD] bg-[#EEF2EB] px-2 py-0.5 text-[10px] font-bold uppercase text-[#285943]">
                            {f.priority}
                          </span>
                        </div>
                        <p className="mt-1.5 text-xs text-[#26332C]">{f.description}</p>
                        <p className="mt-2 text-[11px] text-[#68766C]">
                          <strong className="text-[#285943]">Why useful:</strong>{' '}
                          {f.reason || 'Strengthens core usability and completeness for this category.'}
                        </p>
                        <p className="mt-1 text-[11px] text-[#68766C]">
                          <strong className="text-[#285943]">Impact:</strong>{' '}
                          Improves user engagement and clarity when added via AI Chatbox.
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleAskAiToAddFeature(f)}
                        className="db-btn-secondary mt-4 w-full px-3 py-1.5 text-xs"
                      >
                        <MessageSquare className="h-3.5 w-3.5" /> Ask AI to Add Feature
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </section>
          </div>
        )}
      </main>

      {websitePreviewHtml && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#26332C]/50 p-4 backdrop-blur-[2px]">
          <div className="flex h-[85vh] w-full max-w-5xl flex-col overflow-hidden rounded-2xl border border-[#DFE6DD] bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-[#DFE6DD] bg-[#EEF2EB] px-5 py-3">
              <div>
                <h3 className="text-sm font-bold text-[#26332C]">Generated Starter Website Preview</h3>
                <p className="text-[11px] text-[#68766C]">Sandboxed safe preview — zero raw AI scripts executed.</p>
              </div>
              <button
                type="button"
                onClick={() => setWebsitePreviewHtml('')}
                aria-label="Close website preview"
                className="rounded-lg p-1.5 text-[#26332C] hover:bg-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <iframe
              title="Generated DevBrief Website Preview"
              sandbox=""
              srcDoc={websitePreviewHtml}
              className="h-full w-full bg-white"
            />
          </div>
        </div>
      )}

      {editingMeta && (
        <div className="fixed inset-0 z-30 flex items-center justify-center bg-[#26332C]/35 p-4 backdrop-blur-[2px]">
          <form onSubmit={handleSaveMeta} className="w-full max-w-md rounded-2xl border border-[#DFE6DD] bg-white p-6 shadow-card">
            <h2 className="text-lg font-bold text-[#26332C]">Edit Project Details</h2>
            <div className="mt-4 space-y-3">
              <div>
                <label className="mb-1 block text-xs font-semibold text-[#26332C]">Project Title</label>
                <input
                  required
                  minLength={2}
                  value={metaDraft.title}
                  onChange={(e) => setMetaDraft((p) => ({ ...p, title: e.target.value }))}
                  className="db-input w-full px-3.5 py-2 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-[#26332C]">Category</label>
                <select
                  value={metaDraft.category}
                  onChange={(e) => setMetaDraft((p) => ({ ...p, category: e.target.value }))}
                  className="db-input w-full px-3.5 py-2 text-sm"
                >
                  {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
                </select>
              </div>
            </div>
            <div className="mt-5 flex justify-end gap-2">
              <button type="button" onClick={() => setEditingMeta(false)} className="rounded-xl border border-[#DFE6DD] px-4 py-2 text-sm font-medium text-[#26332C]">
                Cancel
              </button>
              <button type="submit" disabled={busy === 'saveMeta'} className="db-btn-primary px-4 py-2 text-sm">
                Save Changes
              </button>
            </div>
          </form>
        </div>
      )}

      <ProjectAIChat
        projectId={id}
        screen={tab}
        isOpen={chatOpen}
        onClose={() => setChatOpen(false)}
        onApplyAction={handleApplyProposedAction}
      />
    </div>
  );
}
