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
  Save,
  Eye,
  ThumbsUp,
  RotateCcw,
  History,
  ClipboardList,
  Layers,
  FileCheck2,
  Pencil,
  Trash2,
  MessageSquare,
  AlertTriangle,
  RefreshCw,
} from 'lucide-react';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';
import InteractiveDemoPreview from '../components/InteractiveDemoPreview';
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

export default function ProjectWorkspace() {
  const { id } = useParams();
  const { user } = useAuth();
  const isClient = user?.role === 'client';

  const [tab, setTab] = useState(isClient ? 'screen1' : 'screen3');
  const [project, setProject] = useState(null);
  const [analysis, setAnalysis] = useState(null);
  const [questions, setQuestions] = useState([]);
  const [features, setFeatures] = useState([]);
  const [brief, setBrief] = useState(null);
  const [demo, setDemo] = useState(null);
  const [syncStatus, setSyncStatus] = useState(null);
  const [chatOpen, setChatOpen] = useState(false);

  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState('');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  // Form states
  const [newReqText, setNewReqText] = useState('');
  const [answerDrafts, setAnswerDrafts] = useState({});
  const [customFeat, setCustomFeat] = useState({ name: '', description: '', priority: 'medium' });
  const [recommendFocus, setRecommendFocus] = useState('');
  const [editingFeat, setEditingFeat] = useState(null);
  const [briefDraft, setBriefDraft] = useState(null);
  const [changeFeedback, setChangeFeedback] = useState('');
  const [approvalComment, setApprovalComment] = useState('');

  // Requirement inline editing
  const [editingReq, setEditingReq] = useState(null);

  // Project rename / category editing
  const [editingMeta, setEditingMeta] = useState(false);
  const [metaDraft, setMetaDraft] = useState({ title: '', category: 'Restaurant Website' });

  const noticeTimerRef = useRef(null);

  const flash = useCallback((msg) => {
    setNotice(msg);
    if (noticeTimerRef.current) clearTimeout(noticeTimerRef.current);
    noticeTimerRef.current = setTimeout(() => setNotice(''), 3500);
  }, []);

  useEffect(() => () => {
    if (noticeTimerRef.current) clearTimeout(noticeTimerRef.current);
  }, []);

  const loadAll = useCallback(async ({ silent = false } = {}) => {
    if (!silent) setLoading(true);
    setError('');
    try {
      const [projData, analysisData, qData, fData, syncData] = await Promise.all([
        api.getProject(id),
        api.getAnalysis(id),
        api.getQuestions(id),
        api.getFeatures(id),
        api.getSyncStatus(id).catch(() => null),
      ]);
      setProject(projData);
      setAnalysis(analysisData);
      setQuestions(qData);
      setFeatures(fData);
      setSyncStatus(syncData);

      // Avoid unnecessary 404 console errors before a brief has been generated.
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
        setBriefDraft(null);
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
      flash('Confirmed requirement saved.');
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
      flash('AI analysis completed and saved to database.');
    });

  const handleSaveAnswers = () => {
    const entries = Object.entries(answerDrafts)
      .filter(([, text]) => text && text.trim())
      .map(([qid, text]) => ({ question_id: Number(qid), answer_text: text.trim() }));
    if (entries.length === 0) return;
    runAction('answers', async () => {
      await api.submitAnswers(id, entries);
      setAnswerDrafts({});
      await loadAll({ silent: true });
      flash('Answers saved and added as confirmed requirements.');
    });
  };

  const handleConfirmReqs = () =>
    runAction('confirm', async () => {
      await api.confirmRequirements(id);
      await loadAll({ silent: true });
      flash('Requirements confirmed! You can now review Screen 2 features.');
      setTab('screen2');
    });

  // --- Screen 2 Handlers ---
  const handleSelectFeature = (featureId, selection) =>
    runAction(`feat_${featureId}`, async () => {
      await api.updateFeature(id, featureId, { selection });
      await loadAll({ silent: true });
    });

  const handleAddCustomFeature = (e) => {
    e.preventDefault();
    if (!customFeat.name.trim() || !customFeat.description.trim()) return;
    runAction('addFeat', async () => {
      await api.addFeature(id, {
        name: customFeat.name.trim(),
        description: customFeat.description.trim(),
        priority: customFeat.priority,
      });
      setCustomFeat({ name: '', description: '', priority: 'medium' });
      await loadAll({ silent: true });
      flash('Custom feature added.');
    });
  };

  const handleSaveFeatureEdit = (e) => {
    e.preventDefault();
    if (!editingFeat || !editingFeat.name.trim() || !editingFeat.description.trim()) return;
    runAction('editFeat', async () => {
      await api.updateFeature(id, editingFeat.id, {
        name: editingFeat.name.trim(),
        description: editingFeat.description.trim(),
        priority: editingFeat.priority,
      });
      setEditingFeat(null);
      await loadAll({ silent: true });
      flash('Feature updated.');
    });
  };

  const handleDeleteFeature = (featureId) => {
    if (!window.confirm('Delete this feature?')) return;
    runAction(`delFeat_${featureId}`, async () => {
      await api.deleteFeature(id, featureId);
      await loadAll({ silent: true });
      flash('Feature removed.');
    });
  };

  const handleRecommendMore = (e) => {
    if (e) e.preventDefault();
    runAction('recFeat', async () => {
      await api.recommendMoreFeatures(id, recommendFocus.trim());
      setRecommendFocus('');
      await loadAll({ silent: true });
      flash('Additional AI feature recommendations added (existing decisions preserved).');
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
      flash(`Documentation & demo updated as v${b.version_number}. Previous approval reset for review.`);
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
        flash('Requirement added from AI proposal.');
        break;
      case 'update_requirement':
        await api.updateRequirement(id, action.target_id, {
          ...(p.description ? { description: p.description } : {}),
          ...(p.requirement_type ? { requirement_type: p.requirement_type } : {}),
          ...(p.status ? { status: p.status } : {}),
        });
        flash('Requirement updated from AI proposal.');
        break;
      case 'delete_requirement':
        await api.deleteRequirement(id, action.target_id);
        flash('Requirement deleted.');
        break;
      case 'add_feature':
        await api.addFeature(id, {
          name: p.name,
          description: p.description,
          priority: p.priority || 'medium',
        });
        flash('Feature added from AI proposal.');
        break;
      case 'update_feature':
        await api.updateFeature(id, action.target_id, {
          ...(p.name ? { name: p.name } : {}),
          ...(p.description ? { description: p.description } : {}),
          ...(p.priority ? { priority: p.priority } : {}),
          ...(p.selection ? { selection: p.selection } : {}),
        });
        flash('Feature updated from AI proposal.');
        break;
      case 'delete_feature':
        await api.deleteFeature(id, action.target_id);
        flash('Feature removed.');
        break;
      case 'answer_question':
        await api.submitAnswers(id, [
          { question_id: Number(action.target_id), answer_text: p.answer_text },
        ]);
        flash('Clarification answer saved.');
        break;
      case 'reanalyze':
        await api.analyze(id);
        flash('AI reanalysis completed.');
        break;
      case 'recommend_features':
        await api.recommendMoreFeatures(id, p.focus || '');
        flash('Additional AI feature recommendations added.');
        break;
      case 'update_docs_demo': {
        const b = await api.syncUpdate(id);
        setBrief(b);
        setBriefDraft(b);
        const d = await api.getDemo(id).catch(() => null);
        setDemo(d);
        flash(`Documentation & demo updated as v${b.version_number}.`);
        break;
      }
      default:
        throw new Error(`Unsupported action type: ${action.action_type}`);
    }
    await loadAll({ silent: true });
  };

  // --- Screen 3 Handlers ---
  const handleGenerateBrief = () =>
    runAction('genBrief', async () => {
      const b = await api.generateBrief(id);
      setBrief(b);
      setBriefDraft(b);
      const d = await api.getDemo(id);
      setDemo(d);
      await loadAll({ silent: true });
      flash(`Brief v${b.version_number} generated from confirmed requirements.`);
    });

  const handleSaveBrief = () =>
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
      await loadAll({ silent: true });
      flash(`Saved as brief v${b.version_number}.`);
    });

  const handleDownloadPdf = () =>
    runAction('pdf', async () => {
      const blob = await api.downloadBriefPdf(id);
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${(project?.title || 'devbrief').replace(/\s+/g, '_')}_v${brief?.version_number || 1}.pdf`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      flash('PDF downloaded.');
    });

  const handleApproveDemo = () =>
    runAction('approve', async () => {
      await api.approveDemo(id, approvalComment.trim());
      setApprovalComment('');
      await loadAll({ silent: true });
      flash('Demo & brief approved! Developers can now view it.');
    });

  const handleRequestChanges = () => {
    if (changeFeedback.trim().length < 5) {
      setError('Please describe the requested changes (at least 5 characters).');
      return;
    }
    runAction('changes', async () => {
      await api.requestChanges(id, changeFeedback.trim());
      setChangeFeedback('');
      await loadAll({ silent: true });
      flash('Change request recorded and revision log updated.');
    });
  };

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50 text-sm text-slate-500">
        <Loader2 className="mr-2 h-5 w-5 animate-spin text-blue-600" /> Loading project workspace…
      </div>
    );
  }

  if (!project) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-slate-50 p-6 text-center">
        <AlertCircle className="h-10 w-10 text-red-500" />
        <p className="mt-3 text-base font-semibold text-slate-800">{error || 'Project not found.'}</p>
        <Link to="/dashboard" className="mt-4 rounded-xl bg-slate-900 px-4 py-2 text-sm text-white">
          Back to Dashboard
        </Link>
      </div>
    );
  }

  const openQuestions = questions.filter((q) => q.status === 'open');
  const answeredQuestions = questions.filter((q) => q.status === 'answered');

  return (
    <div className="min-h-screen bg-slate-50">
      {/* Top Bar */}
      <header className="sticky top-0 z-20 border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-6 py-3.5">
          <div className="flex items-center gap-3">
            <Link
              to="/dashboard"
              className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900"
            >
              <ArrowLeft className="h-4 w-4" />
            </Link>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-base font-bold text-slate-900">{project.title}</h1>
                {isClient && (
                  <button
                    onClick={() => {
                      setMetaDraft({ title: project.title, category: project.category });
                      setEditingMeta(true);
                    }}
                    title="Rename project or change category"
                    className="rounded-md p-1 text-slate-400 hover:bg-slate-100 hover:text-blue-600"
                  >
                    <Pencil className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
              <p className="text-xs text-slate-500">
                {project.category} · Status: <strong>{project.status.replace(/_/g, ' ')}</strong> ·
                Brief v{project.current_brief_version}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center gap-2 rounded-xl bg-slate-100 p-1">
              {[
                { id: 'screen1', label: '1. Requirements', icon: ClipboardList, alert: false },
                {
                  id: 'screen2',
                  label: '2. Features',
                  icon: Layers,
                  alert: Boolean(syncStatus?.features_affected),
                },
                {
                  id: 'screen3',
                  label: '3. Brief & Demo',
                  icon: FileCheck2,
                  alert: Boolean(syncStatus?.brief_outdated || syncStatus?.demo_outdated),
                },
              ].map((t) => {
                const Icon = t.icon;
                return (
                  <button
                    key={t.id}
                    onClick={() => setTab(t.id)}
                    className={`relative inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                      tab === t.id
                        ? 'bg-white text-blue-700 shadow-sm'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    <Icon className="h-3.5 w-3.5" /> {t.label}
                    {t.alert && (
                      <span
                        title="Updates need review on this screen"
                        className="h-2 w-2 rounded-full bg-amber-500"
                      />
                    )}
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              onClick={() => setChatOpen((o) => !o)}
              className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 px-3.5 py-2 text-xs font-semibold text-white shadow-sm hover:opacity-95"
            >
              <MessageSquare className="h-3.5 w-3.5" /> AI Chat
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto grid max-w-7xl gap-6 px-6 py-6 lg:grid-cols-4">
        <div className="space-y-6 lg:col-span-3">
          {error && (
            <div className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}
          {notice && (
            <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700">
              <CheckCircle2 className="h-4 w-4 shrink-0" />
              <span>{notice}</span>
            </div>
          )}

          {/* ===================== SCREEN 1 ===================== */}
          {tab === 'screen1' && (
            <div className="space-y-6">
              <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div>
                    <p className="text-xs font-bold uppercase tracking-wider text-blue-600">
                      Original Client Description (Immutable)
                    </p>
                    <p className="mt-2 text-sm leading-relaxed text-slate-800">
                      {project.original_description}
                    </p>
                  </div>
                  {isClient && (
                    <button
                      onClick={handleAnalyze}
                      disabled={Boolean(busy)}
                      className="inline-flex shrink-0 items-center gap-2 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:opacity-95 disabled:opacity-60"
                    >
                      {busy === 'analyze' ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : (
                        <Sparkles className="h-4 w-4" />
                      )}
                      Run AI Analysis
                    </button>
                  )}
                </div>

                {analysis?.intent && (
                  <div className="mt-4 rounded-xl bg-blue-50 p-3.5 text-sm text-blue-900">
                    <strong>Detected Intent:</strong> {analysis.intent}
                    {analysis.summary && <p className="mt-1 text-blue-800">{analysis.summary}</p>}
                  </div>
                )}

                {isClient && (
                  <form onSubmit={handleAddReq} className="mt-4 flex gap-2">
                    <input
                      value={newReqText}
                      onChange={(e) => setNewReqText(e.target.value)}
                      placeholder="Add a confirmed requirement manually…"
                      className="flex-1 rounded-xl border border-slate-300 px-3.5 py-2 text-sm focus:border-blue-500 focus:outline-none"
                    />
                    <button
                      type="submit"
                      disabled={busy === 'addReq'}
                      className="inline-flex items-center gap-1 rounded-xl bg-slate-900 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-800"
                    >
                      <Plus className="h-4 w-4" /> Add
                    </button>
                  </form>
                )}
              </section>

              {/* Four requirement groups */}
              <div className="grid gap-4 sm:grid-cols-2">
                {[
                  { key: 'confirmed', label: 'Confirmed', tone: 'border-emerald-200 bg-emerald-50/40', badge: 'text-emerald-700' },
                  { key: 'missing', label: 'Missing', tone: 'border-amber-200 bg-amber-50/40', badge: 'text-amber-700' },
                  { key: 'unclear', label: 'Unclear', tone: 'border-blue-200 bg-blue-50/40', badge: 'text-blue-700' },
                  { key: 'conflicting', label: 'Conflicting', tone: 'border-red-200 bg-red-50/40', badge: 'text-red-700' },
                ].map((grp) => {
                  const items = analysis?.[grp.key] || [];
                  return (
                    <div key={grp.key} className={`rounded-2xl border p-4 ${grp.tone}`}>
                      <div className="flex items-center justify-between">
                        <h3 className={`text-sm font-bold ${grp.badge}`}>{grp.label}</h3>
                        <span className="text-xs font-semibold text-slate-600">{items.length}</span>
                      </div>
                      {items.length === 0 ? (
                        <p className="mt-2 text-xs text-slate-500">No items in this group.</p>
                      ) : (
                        <ul className="mt-3 space-y-2">
                          {items.map((r) => (
                            <li
                              key={r.id}
                              className="rounded-lg border border-white bg-white p-2.5 text-xs text-slate-800 shadow-sm"
                            >
                              {editingReq?.id === r.id ? (
                                <form onSubmit={handleSaveReqEdit} className="space-y-2">
                                  <textarea
                                    rows={2}
                                    value={editingReq.description}
                                    onChange={(e) =>
                                      setEditingReq((prev) => ({
                                        ...prev,
                                        description: e.target.value,
                                      }))
                                    }
                                    className="w-full rounded border border-slate-300 px-2 py-1 text-xs"
                                  />
                                  <div className="flex items-center justify-between gap-2">
                                    <select
                                      value={editingReq.status}
                                      onChange={(e) =>
                                        setEditingReq((prev) => ({
                                          ...prev,
                                          status: e.target.value,
                                        }))
                                      }
                                      className="rounded border border-slate-300 bg-white px-2 py-1 text-[11px]"
                                    >
                                      <option value="confirmed">confirmed</option>
                                      <option value="missing">missing</option>
                                      <option value="unclear">unclear</option>
                                      <option value="conflicting">conflicting</option>
                                    </select>
                                    <div className="flex gap-1.5">
                                      <button
                                        type="button"
                                        onClick={() => setEditingReq(null)}
                                        className="rounded border border-slate-200 px-2 py-1 text-[11px]"
                                      >
                                        Cancel
                                      </button>
                                      <button
                                        type="submit"
                                        className="rounded bg-blue-600 px-2.5 py-1 text-[11px] font-semibold text-white"
                                      >
                                        Save
                                      </button>
                                    </div>
                                  </div>
                                </form>
                              ) : (
                                <>
                                  <p>{r.description}</p>
                                  <div className="mt-1.5 flex items-center justify-between">
                                    <span className="text-[10px] font-semibold uppercase text-slate-400">
                                      {r.source} · {r.requirement_type}
                                    </span>
                                    {isClient && (
                                      <div className="flex items-center gap-1">
                                        <button
                                          type="button"
                                          title="Edit requirement"
                                          onClick={() =>
                                            setEditingReq({
                                              id: r.id,
                                              description: r.description,
                                              status: r.status,
                                            })
                                          }
                                          className="rounded p-1 text-slate-400 hover:bg-blue-50 hover:text-blue-600"
                                        >
                                          <Pencil className="h-3 w-3" />
                                        </button>
                                        <button
                                          type="button"
                                          title="Delete requirement"
                                          onClick={() => handleDeleteReq(r.id)}
                                          className="rounded p-1 text-slate-400 hover:bg-red-50 hover:text-red-600"
                                        >
                                          <Trash2 className="h-3 w-3" />
                                        </button>
                                      </div>
                                    )}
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
              <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
                <h2 className="text-base font-bold text-slate-900">
                  Clarification Questions ({openQuestions.length} Open · {answeredQuestions.length} Answered)
                </h2>
                {openQuestions.length > 0 ? (
                  <div className="mt-4 space-y-4">
                    {openQuestions.map((q) => (
                      <div key={q.id} className="rounded-xl border border-slate-200 p-4">
                        <p className="text-sm font-medium text-slate-900">{q.question_text}</p>
                        <p className="mt-0.5 text-xs uppercase text-slate-400">{q.category}</p>
                        {isClient && (
                          <textarea
                            rows={2}
                            value={answerDrafts[q.id] || ''}
                            onChange={(e) =>
                              setAnswerDrafts((prev) => ({ ...prev, [q.id]: e.target.value }))
                            }
                            placeholder="Type your answer…"
                            className="mt-2 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none"
                          />
                        )}
                      </div>
                    ))}
                    {isClient && (
                      <button
                        onClick={handleSaveAnswers}
                        disabled={busy === 'answers'}
                        className="rounded-xl bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700"
                      >
                        Save Answers
                      </button>
                    )}
                  </div>
                ) : (
                  <p className="mt-2 text-sm text-slate-500">
                    No unanswered clarification questions right now.
                  </p>
                )}

                {answeredQuestions.length > 0 && (
                  <div className="mt-6 border-t border-slate-100 pt-4">
                    <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                      Previous Answers (Never Repeated)
                    </h3>
                    <div className="mt-3 space-y-2">
                      {answeredQuestions.map((q) => (
                        <div key={q.id} className="rounded-lg bg-slate-50 p-3 text-sm">
                          <p className="font-medium text-slate-700">{q.question_text}</p>
                          <p className="mt-1 text-emerald-700">✓ {q.answer_text}</p>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {isClient && (
                  <div className="mt-6 flex justify-end border-t border-slate-100 pt-4">
                    <button
                      onClick={handleConfirmReqs}
                      disabled={busy === 'confirm'}
                      className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-emerald-700"
                    >
                      <CheckCircle2 className="h-4 w-4" />
                      {project.requirements_confirmed
                        ? 'Requirements Confirmed — Go to Features'
                        : 'Confirm Requirements'}
                    </button>
                  </div>
                )}
              </section>
            </div>
          )}

          {/* ===================== SCREEN 2 ===================== */}
          {tab === 'screen2' && (
            <div className="space-y-6">
              {syncStatus?.features_affected && (
                <div className="flex flex-wrap items-start justify-between gap-3 rounded-2xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-900">
                  <div className="flex items-start gap-2.5">
                    <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
                    <div>
                      <p className="font-bold">Requirements changed — review affected features</p>
                      <p className="mt-0.5 text-xs text-amber-800">
                        Screen 1 was updated after your last feature review. Your existing YES/NO
                        decisions are preserved; request new AI suggestions or edit features below.
                      </p>
                    </div>
                  </div>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => setTab('screen1')}
                      className="rounded-lg border border-amber-300 bg-white px-3 py-1.5 text-xs font-semibold text-amber-900 hover:bg-amber-100"
                    >
                      View Screen 1
                    </button>
                    <button
                      type="button"
                      onClick={() => setChatOpen(true)}
                      className="rounded-lg bg-amber-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-amber-700"
                    >
                      Ask AI About Impact
                    </button>
                  </div>
                </div>
              )}

              <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h2 className="text-lg font-bold text-slate-900">Feature Recommendations</h2>
                    <p className="text-sm text-slate-600">
                      Say YES or NO to AI-suggested features, edit or remove features, or request more suggestions.
                    </p>
                  </div>
                  <div className="text-xs font-semibold text-slate-600">
                    {features.filter((f) => f.selection === 'yes').length} Yes ·{' '}
                    {features.filter((f) => f.selection === 'no').length} No ·{' '}
                    {features.filter((f) => f.selection === 'pending').length} Pending
                  </div>
                </div>

                {isClient && (
                  <form onSubmit={handleRecommendMore} className="mt-4 flex flex-wrap gap-2">
                    <input
                      value={recommendFocus}
                      onChange={(e) => setRecommendFocus(e.target.value)}
                      placeholder="Optional focus for more AI suggestions (e.g. loyalty, analytics, accessibility)…"
                      className="min-w-[220px] flex-1 rounded-xl border border-slate-300 px-3.5 py-2 text-xs focus:border-blue-500 focus:outline-none"
                    />
                    <button
                      type="submit"
                      disabled={busy === 'recFeat'}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:opacity-95 disabled:opacity-60"
                    >
                      {busy === 'recFeat' ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      ) : (
                        <Sparkles className="h-3.5 w-3.5" />
                      )}
                      Request More AI Suggestions
                    </button>
                  </form>
                )}

                {features.length === 0 ? (
                  <p className="mt-6 rounded-xl border border-dashed border-slate-300 py-10 text-center text-sm text-slate-500">
                    Run AI Analysis on Screen 1 to generate tailored feature recommendations, or add a custom feature below.
                  </p>
                ) : (
                  <div className="mt-5 grid gap-4 md:grid-cols-2">
                    {features.map((f) => (
                      <div key={f.id} className="flex flex-col justify-between rounded-xl border border-slate-200 p-4">
                        {editingFeat?.id === f.id ? (
                          <form onSubmit={handleSaveFeatureEdit} className="space-y-2.5">
                            <input
                              required
                              value={editingFeat.name}
                              onChange={(e) =>
                                setEditingFeat((prev) => ({ ...prev, name: e.target.value }))
                              }
                              className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs font-semibold"
                            />
                            <textarea
                              required
                              rows={2}
                              value={editingFeat.description}
                              onChange={(e) =>
                                setEditingFeat((prev) => ({ ...prev, description: e.target.value }))
                              }
                              className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs"
                            />
                            <div className="flex items-center justify-between gap-2">
                              <select
                                value={editingFeat.priority}
                                onChange={(e) =>
                                  setEditingFeat((prev) => ({ ...prev, priority: e.target.value }))
                                }
                                className="rounded-lg border border-slate-300 bg-white px-2 py-1 text-xs"
                              >
                                <option value="high">high</option>
                                <option value="medium">medium</option>
                                <option value="low">low</option>
                              </select>
                              <div className="flex gap-1.5">
                                <button
                                  type="button"
                                  onClick={() => setEditingFeat(null)}
                                  className="rounded-lg border border-slate-200 px-2.5 py-1 text-xs"
                                >
                                  Cancel
                                </button>
                                <button
                                  type="submit"
                                  disabled={busy === 'editFeat'}
                                  className="rounded-lg bg-blue-600 px-3 py-1 text-xs font-semibold text-white"
                                >
                                  Save
                                </button>
                              </div>
                            </div>
                          </form>
                        ) : (
                          <>
                            <div>
                              <div className="flex items-start justify-between gap-2">
                                <h3 className="text-sm font-bold text-slate-900">{f.name}</h3>
                                <div className="flex shrink-0 items-center gap-1">
                                  <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[10px] font-bold uppercase text-slate-600">
                                    {f.source} · {f.priority}
                                  </span>
                                  {isClient && (
                                    <>
                                      <button
                                        type="button"
                                        title="Edit feature"
                                        onClick={() =>
                                          setEditingFeat({
                                            id: f.id,
                                            name: f.name,
                                            description: f.description,
                                            priority: f.priority,
                                          })
                                        }
                                        className="rounded p-1 text-slate-400 hover:bg-blue-50 hover:text-blue-600"
                                      >
                                        <Pencil className="h-3 w-3" />
                                      </button>
                                      <button
                                        type="button"
                                        title="Delete feature"
                                        onClick={() => handleDeleteFeature(f.id)}
                                        className="rounded p-1 text-slate-400 hover:bg-red-50 hover:text-red-600"
                                      >
                                        <Trash2 className="h-3 w-3" />
                                      </button>
                                    </>
                                  )}
                                </div>
                              </div>
                              <p className="mt-1.5 text-xs text-slate-600">{f.description}</p>
                              {f.reason && <p className="mt-1.5 text-[11px] italic text-slate-500">{f.reason}</p>}
                            </div>
                            <div className="mt-4 flex gap-2">
                              <button
                                disabled={!isClient}
                                onClick={() => handleSelectFeature(f.id, 'yes')}
                                className={`flex-1 rounded-lg px-3 py-1.5 text-xs font-bold transition ${
                                  f.selection === 'yes'
                                    ? 'bg-emerald-600 text-white'
                                    : 'border border-slate-200 text-slate-700 hover:bg-emerald-50'
                                }`}
                              >
                                YES
                              </button>
                              <button
                                disabled={!isClient}
                                onClick={() => handleSelectFeature(f.id, 'no')}
                                className={`flex-1 rounded-lg px-3 py-1.5 text-xs font-bold transition ${
                                  f.selection === 'no'
                                    ? 'bg-red-600 text-white'
                                    : 'border border-slate-200 text-slate-700 hover:bg-red-50'
                                }`}
                              >
                                NO
                              </button>
                            </div>
                          </>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </section>

              {isClient && (
                <form
                  onSubmit={handleAddCustomFeature}
                  className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"
                >
                  <h3 className="text-base font-bold text-slate-900">Add Custom Feature</h3>
                  <div className="mt-3 grid gap-3 sm:grid-cols-3">
                    <input
                      required
                      value={customFeat.name}
                      onChange={(e) => setCustomFeat((p) => ({ ...p, name: e.target.value }))}
                      placeholder="Feature name"
                      className="rounded-xl border border-slate-300 px-3 py-2 text-sm sm:col-span-2"
                    />
                    <select
                      value={customFeat.priority}
                      onChange={(e) => setCustomFeat((p) => ({ ...p, priority: e.target.value }))}
                      className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm"
                    >
                      <option value="high">High priority</option>
                      <option value="medium">Medium priority</option>
                      <option value="low">Low priority</option>
                    </select>
                  </div>
                  <textarea
                    required
                    rows={2}
                    value={customFeat.description}
                    onChange={(e) => setCustomFeat((p) => ({ ...p, description: e.target.value }))}
                    placeholder="Describe what this custom feature should do…"
                    className="mt-3 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                  />
                  <div className="mt-3 flex justify-between">
                    <button
                      type="submit"
                      disabled={busy === 'addFeat'}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-800"
                    >
                      <Plus className="h-4 w-4" /> Add Feature
                    </button>
                    <button
                      type="button"
                      onClick={() => setTab('screen3')}
                      className="rounded-xl bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700"
                    >
                      Continue to Brief &amp; Demo →
                    </button>
                  </div>
                </form>
              )}
            </div>
          )}

          {/* ===================== SCREEN 3 ===================== */}
          {tab === 'screen3' && (
            <div className="space-y-6">
              {syncStatus?.approval_was_reset && (
                <div className="flex items-start gap-2.5 rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-900">
                  <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-red-600" />
                  <div>
                    <p className="font-bold">Previous demo approval was reset</p>
                    <p className="mt-0.5 text-xs text-red-800">
                      Requirements, features, or documentation changed after the last approval. Review
                      and re-approve the updated brief &amp; demo before handing off to developers.
                    </p>
                  </div>
                </div>
              )}

              {(syncStatus?.brief_outdated || syncStatus?.demo_outdated) && (
                <div className="flex flex-wrap items-start justify-between gap-4 rounded-2xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-900">
                  <div className="space-y-1.5">
                    <p className="flex items-center gap-2 font-bold">
                      <AlertTriangle className="h-4 w-4 text-amber-600" />
                      Documentation &amp; Demo need review
                    </p>
                    {syncStatus.outdated_sections?.length > 0 && (
                      <div className="flex flex-wrap gap-1.5">
                        {syncStatus.outdated_sections.map((sec) => (
                          <span
                            key={sec}
                            className="rounded-full bg-amber-200/70 px-2.5 py-0.5 text-[11px] font-semibold text-amber-900"
                          >
                            Outdated: {sec}
                          </span>
                        ))}
                      </div>
                    )}
                    {syncStatus.recent_changes?.length > 0 && (
                      <ul className="list-disc pl-4 text-xs text-amber-800">
                        {syncStatus.recent_changes.slice(0, 3).map((ch) => (
                          <li key={ch}>{ch}</li>
                        ))}
                      </ul>
                    )}
                  </div>
                  {isClient && (
                    <button
                      type="button"
                      onClick={handleSyncUpdate}
                      disabled={busy === 'syncUpdate'}
                      className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-amber-600 px-4 py-2 text-xs font-semibold text-white shadow-sm hover:bg-amber-700 disabled:opacity-60"
                    >
                      {busy === 'syncUpdate' ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      ) : (
                        <RefreshCw className="h-3.5 w-3.5" />
                      )}
                      Update Documentation &amp; Demo
                    </button>
                  )}
                </div>
              )}

              <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h2 className="text-lg font-bold text-slate-900">
                      Developer-Ready Project Brief {brief ? `(v${brief.version_number})` : ''}
                    </h2>
                    <p className="text-sm text-slate-600">
                      Generated from confirmed requirements and accepted features.
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {isClient && (
                      <button
                        onClick={handleGenerateBrief}
                        disabled={busy === 'genBrief'}
                        className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 px-4 py-2 text-xs font-semibold text-white"
                      >
                        {busy === 'genBrief' ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Sparkles className="h-3.5 w-3.5" />}
                        {brief ? 'Regenerate Brief' : 'Generate Brief'}
                      </button>
                    )}
                    {brief && (
                      <button
                        onClick={handleDownloadPdf}
                        disabled={busy === 'pdf'}
                        className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50"
                      >
                        <FileDown className="h-3.5 w-3.5" /> Download PDF
                      </button>
                    )}
                  </div>
                </div>

                {!briefDraft ? (
                  <p className="mt-6 rounded-xl border border-dashed border-slate-300 py-10 text-center text-sm text-slate-500">
                    Confirm requirements on Screen 1, then click <strong>Generate Brief</strong> to create your 11-section documentation.
                  </p>
                ) : (
                  <div className="mt-6 space-y-4">
                    <div className="grid gap-4 sm:grid-cols-2">
                      <div>
                        <label className="mb-1 block text-xs font-bold uppercase text-slate-500">Title</label>
                        <input
                          disabled={!isClient}
                          value={briefDraft.title}
                          onChange={(e) => setBriefDraft((b) => ({ ...b, title: e.target.value }))}
                          className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm disabled:bg-slate-50"
                        />
                      </div>
                      <div>
                        <label className="mb-1 block text-xs font-bold uppercase text-slate-500">Finalized</label>
                        <div className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm font-semibold text-slate-700">
                          {brief.is_finalized ? 'Yes — Approved' : 'Draft — Awaiting Approval'}
                        </div>
                      </div>
                    </div>

                    <div>
                      <label className="mb-1 flex items-center gap-2 text-xs font-bold uppercase text-slate-500">
                        Overview
                        {syncStatus?.outdated_sections?.includes('Overview') && (
                          <span className="rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-bold text-amber-800">
                            Review
                          </span>
                        )}
                      </label>
                      <textarea
                        disabled={!isClient}
                        rows={3}
                        value={briefDraft.overview}
                        onChange={(e) => setBriefDraft((b) => ({ ...b, overview: e.target.value }))}
                        className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm disabled:bg-slate-50"
                      />
                    </div>

                    <div>
                      <label className="mb-1 block text-xs font-bold uppercase text-slate-500">Problem Statement</label>
                      <textarea
                        disabled={!isClient}
                        rows={2}
                        value={briefDraft.problem_statement}
                        onChange={(e) => setBriefDraft((b) => ({ ...b, problem_statement: e.target.value }))}
                        className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm disabled:bg-slate-50"
                      />
                    </div>

                    <div className="grid gap-4 sm:grid-cols-2">
                      {LIST_FIELDS.map(([key, label]) => (
                        <div key={key}>
                          <label className="mb-1 flex items-center gap-2 text-xs font-bold uppercase text-slate-500">
                            {label} (one per line)
                            {syncStatus?.outdated_sections?.includes(label) && (
                              <span className="rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-bold text-amber-800">
                                Review
                              </span>
                            )}
                          </label>
                          <textarea
                            disabled={!isClient}
                            rows={4}
                            value={(briefDraft[key] || []).join('\n')}
                            onChange={(e) =>
                              setBriefDraft((b) => ({
                                ...b,
                                [key]: e.target.value.split('\n'),
                              }))
                            }
                            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs disabled:bg-slate-50"
                          />
                        </div>
                      ))}
                    </div>

                    {isClient && (
                      <div className="flex justify-end">
                        <button
                          onClick={handleSaveBrief}
                          disabled={busy === 'saveBrief'}
                          className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-5 py-2 text-sm font-semibold text-white hover:bg-slate-800"
                        >
                          <Save className="h-4 w-4" /> Save New Brief Version
                        </button>
                      </div>
                    )}
                  </div>
                )}
              </section>

              {/* Safe Demo Preview */}
              {demo && (
                <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
                  <div className="flex items-center justify-between gap-2">
                    <h2 className="inline-flex items-center gap-2 text-lg font-bold text-slate-900">
                      <Eye className="h-5 w-5 text-blue-600" /> Safe Demo Preview (v{demo.brief_version})
                    </h2>
                    <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-bold uppercase text-slate-700">
                      {demo.demo_status.replace(/_/g, ' ')}
                    </span>
                  </div>

                  <InteractiveDemoPreview demo={demo} />

                  {isClient && (
                    <div className="mt-5 grid gap-4 sm:grid-cols-2">
                      <div className="rounded-xl border border-emerald-200 bg-emerald-50/60 p-4">
                        <p className="text-xs font-bold uppercase text-emerald-800">Approve Demo &amp; Brief</p>
                        <input
                          value={approvalComment}
                          onChange={(e) => setApprovalComment(e.target.value)}
                          placeholder="Optional approval note…"
                          className="mt-2 w-full rounded-lg border border-emerald-200 bg-white px-3 py-2 text-sm"
                        />
                        <button
                          onClick={handleApproveDemo}
                          disabled={busy === 'approve' || project.is_approved}
                          className="mt-3 inline-flex w-full items-center justify-center gap-1.5 rounded-lg bg-emerald-600 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"
                        >
                          <ThumbsUp className="h-4 w-4" />
                          {project.is_approved ? 'Already Approved' : 'Approve Demo'}
                        </button>
                      </div>

                      <div className="rounded-xl border border-amber-200 bg-amber-50/60 p-4">
                        <p className="text-xs font-bold uppercase text-amber-800">Request Changes</p>
                        <input
                          value={changeFeedback}
                          onChange={(e) => setChangeFeedback(e.target.value)}
                          placeholder="Describe changes needed…"
                          className="mt-2 w-full rounded-lg border border-amber-200 bg-white px-3 py-2 text-sm"
                        />
                        <button
                          onClick={handleRequestChanges}
                          disabled={busy === 'changes'}
                          className="mt-3 inline-flex w-full items-center justify-center gap-1.5 rounded-lg bg-amber-600 px-4 py-2 text-sm font-semibold text-white hover:bg-amber-700 disabled:opacity-50"
                        >
                          <RotateCcw className="h-4 w-4" /> Request Changes
                        </button>
                      </div>
                    </div>
                  )}
                </section>
              )}
            </div>
          )}
        </div>

        {/* Revision History Sidebar */}
        <aside className="space-y-4">
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <h3 className="flex items-center gap-2 text-sm font-bold text-slate-900">
              <History className="h-4 w-4 text-blue-600" /> Revision History
            </h3>
            <ul className="mt-3 space-y-3">
              {(project.revisions || []).map((r) => (
                <li key={r.id} className="border-l-2 border-blue-200 pl-3 text-xs">
                  <p className="font-semibold text-slate-800">
                    v{r.revision_number} · {r.changed_by}
                  </p>
                  <p className="mt-0.5 text-slate-600">{r.description}</p>
                </li>
              ))}
            </ul>
          </div>
        </aside>
      </main>

      {editingMeta && (
        <div className="fixed inset-0 z-30 flex items-center justify-center bg-slate-900/40 p-4">
          <form
            onSubmit={handleSaveMeta}
            className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-xl"
          >
            <h2 className="text-lg font-bold text-slate-900">Edit Project Details</h2>
            <div className="mt-4 space-y-3">
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">Project Title</label>
                <input
                  required
                  minLength={2}
                  value={metaDraft.title}
                  onChange={(e) => setMetaDraft((p) => ({ ...p, title: e.target.value }))}
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm focus:border-blue-500 focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">Category</label>
                <select
                  value={metaDraft.category}
                  onChange={(e) => setMetaDraft((p) => ({ ...p, category: e.target.value }))}
                  className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm focus:border-blue-500 focus:outline-none"
                >
                  {CATEGORIES.map((c) => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </select>
              </div>
            </div>
            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setEditingMeta(false)}
                className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={busy === 'saveMeta'}
                className="rounded-xl bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700"
              >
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
        isClient={isClient}
        onClose={() => setChatOpen(false)}
        onApplyAction={handleApplyProposedAction}
      />
    </div>
  );
}
