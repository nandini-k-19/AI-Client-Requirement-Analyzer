import React, { useState, useEffect, useMemo } from 'react';
import { useParams, useNavigate, useLocation, Link } from 'react-router-dom';
import {
  Search,
  Plus,
  ArrowRight,
  ArrowLeft,
  CheckCircle2,
  XCircle,
  Clock,
  HelpCircle,
  RefreshCw,
  X,
  Sparkles,
  MessageSquareWarning,
  Wand2,
  Loader2,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import {
  createCustomFeature,
  generateFeatureRecommendations,
  suggestAdditionalFeatures,
  inferFeatureCategory,
} from '../utils/analysisSimulator';
import { FEATURE_CATEGORIES } from '../utils/constants';
import ProgressStepper from '../components/ProgressStepper';
import FeatureCard from '../components/FeatureCard';
import StatusBadge from '../components/StatusBadge';
import ConfirmModal from '../components/ConfirmModal';

const STATUS_LABELS = {
  accepted: 'Accepted (YES)',
  rejected: 'Rejected (NO)',
  clarify: 'Needs Clarification',
  pending: 'Pending Review',
};

export default function FeatureRecommendations() {
  const { id } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const {
    projects,
    activeProject,
    getProjectById,
    setActiveProjectId,
    updateProject,
    regenerateProjectDocs,
    pushToast,
  } = useApp();

  const project = (id ? getProjectById(id) : activeProject) || projects[0] || null;

  const [search, setSearch] = useState('');
  const [filterStatus, setFilterStatus] = useState('All');
  const [categoryFilter, setCategoryFilter] = useState('All');
  const [addModalOpen, setAddModalOpen] = useState(false);
  const [featureToDelete, setFeatureToDelete] = useState(null);

  const [customName, setCustomName] = useState('');
  const [customDesc, setCustomDesc] = useState('');
  const [customCategory, setCustomCategory] = useState('Custom');
  const [customWhy, setCustomWhy] = useState('');
  const [customPriority, setCustomPriority] = useState('Medium');

  // AI suggestion panel state
  const [aiSuggestOpen, setAiSuggestOpen] = useState(false);
  const [aiLoading, setAiLoading] = useState(false);
  const [aiSuggestions, setAiSuggestions] = useState([]);

  const cameFromDemoReview =
    Boolean(location.state?.fromDemoReview) ||
    project?.demoReviewStatus === 'Changes Required' ||
    Boolean(project?.documentation);

  const reviewFeedbackNote =
    location.state?.feedbackNote || project?.demoFeedbackDraft || '';

  useEffect(() => {
    if (project?.id) {
      setActiveProjectId(project.id);
      if (!project.features || project.features.length === 0) {
        updateProject(project.id, {
          features: generateFeatureRecommendations(project.category),
        });
      }
    }
  }, [project?.id, project?.category, project?.features?.length, setActiveProjectId, updateProject]);

  const features = project?.features || [];

  const counts = useMemo(() => {
    return {
      accepted: features.filter((f) => f.status === 'accepted').length,
      rejected: features.filter((f) => f.status === 'rejected').length,
      pending: features.filter((f) => f.status === 'pending').length,
      clarify: features.filter((f) => f.status === 'clarify').length,
    };
  }, [features]);

  const availableCategories = useMemo(() => {
    const set = new Set(features.map((f) => f.category || inferFeatureCategory(f.key, f.name)));
    return ['All', ...Array.from(set)];
  }, [features]);

  const filteredFeatures = useMemo(() => {
    const q = search.trim().toLowerCase();
    return features.filter((f) => {
      const cat = f.category || inferFeatureCategory(f.key, f.name);
      if (filterStatus !== 'All' && f.status !== filterStatus) return false;
      if (categoryFilter !== 'All' && cat !== categoryFilter) return false;
      if (
        q &&
        !`${f.name} ${f.description} ${cat} ${f.whyRecommended} ${f.priority}`
          .toLowerCase()
          .includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [features, search, filterStatus, categoryFilter]);

  if (!project) {
    return (
      <div className="card p-10 text-center">
        <h2 className="text-lg font-bold text-slate-900 dark:text-white">No project selected</h2>
        <Link to="/projects/new" className="btn-primary mt-4">
          Create New Project
        </Link>
      </div>
    );
  }

  const handleStatusChange = (featId, nextStatus) => {
    const target = features.find((f) => f.id === featId);
    if (!target || target.status === nextStatus) return;

    const next = features.map((f) => (f.id === featId ? { ...f, status: nextStatus } : f));
    const hasExistingDocs = Boolean(project.documentation);

    updateProject(
      project.id,
      {
        features: next,
        pendingDemoRefresh: hasExistingDocs ? true : project.pendingDemoRefresh,
        status:
          project.status === 'Client Approved' ||
          project.status === 'Ready for Development' ||
          project.status === 'Demo Ready'
            ? project.status
            : 'Feature Selection Completed',
      },
      {
        type: 'feature_decision',
        action: 'Feature Decision Changed',
        detail: `"${target.name}" changed from ${STATUS_LABELS[target.status] || target.status} to ${STATUS_LABELS[nextStatus]}.`,
      }
    );
  };

  const handleEditFeature = (featId, patch) => {
    const target = features.find((f) => f.id === featId);
    if (!target) return;
    const oldCat = target.category || inferFeatureCategory(target.key, target.name);
    const changes = [];
    if (patch.name && patch.name !== target.name) {
      changes.push(`name "${target.name}" → "${patch.name}"`);
    }
    if (patch.category && patch.category !== oldCat) {
      changes.push(`category "${oldCat}" → "${patch.category}"`);
    }
    if (patch.description && patch.description !== target.description) {
      changes.push('description updated');
    }

    const next = features.map((f) => (f.id === featId ? { ...f, ...patch } : f));
    updateProject(
      project.id,
      {
        features: next,
        pendingDemoRefresh: Boolean(project.documentation) ? true : project.pendingDemoRefresh,
      },
      {
        type: 'feature_edited',
        action: 'Feature Edited',
        detail: `Updated "${patch.name || target.name}"${changes.length ? ` (${changes.join(', ')})` : ''}.`,
      }
    );
    pushToast(`Saved changes to "${patch.name || target.name}".`, 'success');
  };

  const confirmDeleteFeature = () => {
    if (!featureToDelete) return;
    const next = features.filter((f) => f.id !== featureToDelete.id);
    updateProject(
      project.id,
      {
        features: next,
        pendingDemoRefresh: Boolean(project.documentation) ? true : project.pendingDemoRefresh,
      },
      {
        type: 'feature_removed',
        action: 'Feature Removed',
        detail: `Removed "${featureToDelete.name}" (${featureToDelete.category || inferFeatureCategory(featureToDelete.key, featureToDelete.name)}) from project feature list.`,
      }
    );
    pushToast(`Removed "${featureToDelete.name}".`, 'info');
    setFeatureToDelete(null);
  };

  const handleAcceptAll = () => {
    const next = features.map((f) => ({ ...f, status: 'accepted' }));
    updateProject(
      project.id,
      {
        features: next,
        pendingDemoRefresh: Boolean(project.documentation) ? true : project.pendingDemoRefresh,
      },
      {
        type: 'feature_decision',
        action: 'Feature Decisions Updated',
        detail: `Marked all ${features.length} features as Accepted (YES).`,
      }
    );
    pushToast('All recommended features marked YES.', 'success');
  };

  const handleAddCustom = (e) => {
    e.preventDefault();
    if (!customName.trim() || !customDesc.trim()) {
      pushToast('Please enter both feature name and description.', 'warning');
      return;
    }
    const created = createCustomFeature({
      name: customName,
      description: customDesc,
      category: customCategory,
      whyRecommended: customWhy,
      priority: customPriority,
      status: 'accepted',
      isCustom: true,
    });
    updateProject(
      project.id,
      {
        features: [created, ...features],
        pendingDemoRefresh: Boolean(project.documentation) ? true : project.pendingDemoRefresh,
      },
      {
        type: 'feature_added',
        action: 'Feature Added',
        detail: `Added custom feature "${created.name}" [${created.category}] as Accepted.`,
      }
    );
    setCustomName('');
    setCustomDesc('');
    setCustomCategory('Custom');
    setCustomWhy('');
    setCustomPriority('Medium');
    setAddModalOpen(false);
    pushToast(`Added "${created.name}" to project scope.`, 'success');
  };

  const handleRequestAiSuggestions = async () => {
    setAiSuggestOpen(true);
    setAiLoading(true);
    try {
      const suggestions = await suggestAdditionalFeatures(project);
      setAiSuggestions(suggestions);
    } finally {
      setAiLoading(false);
    }
  };

  const handleAddAiSuggestion = (suggestion) => {
    const created = createCustomFeature({
      name: suggestion.name,
      description: suggestion.description,
      category: suggestion.category,
      whyRecommended: suggestion.whyRecommended,
      priority: suggestion.priority,
      status: 'accepted',
      isCustom: false,
    });
    updateProject(
      project.id,
      {
        features: [created, ...features],
        pendingDemoRefresh: Boolean(project.documentation) ? true : project.pendingDemoRefresh,
      },
      {
        type: 'feature_added',
        action: 'AI-Suggested Feature Added',
        detail: `Added "${created.name}" [${created.category}] from AI suggestions as Accepted.`,
      }
    );
    setAiSuggestions((prev) => prev.filter((item) => item.name !== suggestion.name));
    pushToast(`Added AI suggestion "${created.name}".`, 'success');
  };

  const handleUpdateDocsAndDemo = () => {
    if (counts.accepted === 0) {
      pushToast('Accept at least one feature (click YES) before updating documentation & demo.', 'warning');
      return;
    }
    const hasExistingDocs = Boolean(project.documentation);
    const shouldResetReview = Boolean(project.pendingDemoRefresh || hasExistingDocs);

    regenerateProjectDocs(project.id, {
      preserveEdits: hasExistingDocs,
      resetDemoReview: shouldResetReview,
    });

    navigate(`/projects/${project.id}/documentation`, {
      state: { demoUpdated: hasExistingDocs },
    });
  };

  const confirmedReqs = (project.analysis?.confirmed || []).slice(0, 4);

  return (
    <div className="space-y-6 animate-fade-in">
      <ProgressStepper projectId={project.id} activeStep={2} project={project} />

      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-2xl font-extrabold tracking-tight text-slate-900 dark:text-white">
              {project.name}
            </h1>
            <StatusBadge status={project.status} />
            {project.pendingDemoRefresh && (
              <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2.5 py-0.5 text-[11px] font-bold text-amber-800 dark:bg-amber-950/60 dark:text-amber-300">
                Unsynced feature changes
              </span>
            )}
          </div>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Add, edit, accept (YES), reject (NO), or remove features. Only accepted features appear in documentation &amp; demo preview.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button onClick={handleRequestAiSuggestions} className="btn-secondary text-xs">
            <Wand2 className="h-4 w-4 text-[#7C3AED]" />
            Suggest AI Features
          </button>
          <button onClick={() => setAddModalOpen(true)} className="btn-secondary text-xs">
            <Plus className="h-4 w-4" />
            Add Feature
          </button>
          <button onClick={handleUpdateDocsAndDemo} className="btn-primary text-xs sm:text-sm">
            <RefreshCw className="h-4 w-4" />
            {cameFromDemoReview ? 'Update Documentation & Demo' : 'Generate Project Documentation'}
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Screen 3 Modification Context Banner */}
      {(reviewFeedbackNote || project.demoReviewStatus === 'Changes Required') && (
        <div className="card border-l-4 border-l-orange-500 bg-orange-50/60 p-4 dark:bg-orange-950/20">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wide text-orange-700 dark:text-orange-400">
                <MessageSquareWarning className="h-4 w-4" />
                Editing Features from Screen 3 Demo Review
              </div>
              <p className="mt-1 text-sm font-medium text-slate-800 dark:text-slate-100">
                {reviewFeedbackNote
                  ? `Requested changes: “${reviewFeedbackNote}”`
                  : 'Modify features directly below — no need to revisit Screen 1. Click “Update Documentation & Demo” when ready.'}
              </p>
              <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
                All previous feature selections are preserved. When you click <strong>Update Documentation &amp; Demo</strong>, the demo review status resets to <strong>Pending Review</strong> for another check.
              </p>
            </div>
            <button onClick={handleUpdateDocsAndDemo} className="btn-primary shrink-0 px-3.5 py-2 text-xs">
              Update Documentation &amp; Demo
            </button>
          </div>
        </div>
      )}

      {/* Confirmed Requirements Context Strip */}
      {confirmedReqs.length > 0 && (
        <div className="card border-l-4 border-l-[#16A34A] p-4">
          <div className="text-xs font-bold uppercase tracking-wide text-[#16A34A]">
            Confirmed Requirements Context ({project.category})
          </div>
          <div className="mt-2 flex flex-wrap gap-2">
            {confirmedReqs.map((req) => (
              <span
                key={req.id}
                className="inline-flex items-center gap-1.5 rounded-lg bg-green-50 px-2.5 py-1 text-xs font-medium text-green-800 dark:bg-green-950/40 dark:text-green-300"
              >
                <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
                {req.text}
              </span>
            ))}
          </div>
        </div>
      )}

      {/* Counters */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div className="card flex items-center gap-3 p-4">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-green-50 text-[#16A34A] dark:bg-green-950/60">
            <CheckCircle2 className="h-5 w-5" />
          </div>
          <div>
            <div className="text-2xl font-extrabold text-slate-900 dark:text-white">
              {counts.accepted}
            </div>
            <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Accepted Features
            </div>
          </div>
        </div>

        <div className="card flex items-center gap-3 p-4">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-red-50 text-red-600 dark:bg-red-950/60 dark:text-red-400">
            <XCircle className="h-5 w-5" />
          </div>
          <div>
            <div className="text-2xl font-extrabold text-slate-900 dark:text-white">
              {counts.rejected}
            </div>
            <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Rejected Features
            </div>
          </div>
        </div>

        <div className="card flex items-center gap-3 p-4">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300">
            <Clock className="h-5 w-5" />
          </div>
          <div>
            <div className="text-2xl font-extrabold text-slate-900 dark:text-white">
              {counts.pending}
            </div>
            <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Pending Features
            </div>
          </div>
        </div>

        <div className="card flex items-center gap-3 p-4">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-50 text-amber-600 dark:bg-amber-950/60 dark:text-amber-400">
            <HelpCircle className="h-5 w-5" />
          </div>
          <div>
            <div className="text-2xl font-extrabold text-slate-900 dark:text-white">
              {counts.clarify}
            </div>
            <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Needs Clarification
            </div>
          </div>
        </div>
      </div>

      {/* Search & Filter bar */}
      <div className="card flex flex-col gap-3 p-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-1 flex-wrap items-center gap-2.5">
          <div className="relative min-w-[220px] flex-1">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search features by name, category, or keyword..."
              className="input-field pl-10"
            />
          </div>
          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            aria-label="Filter by feature category"
            className="input-field w-auto min-w-[165px]"
          >
            {availableCategories.map((cat) => (
              <option key={cat} value={cat}>
                {cat === 'All' ? 'All Categories' : cat}
              </option>
            ))}
          </select>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {[
            { id: 'All', label: 'All' },
            { id: 'accepted', label: 'Accepted' },
            { id: 'rejected', label: 'Rejected' },
            { id: 'pending', label: 'Pending' },
            { id: 'clarify', label: 'Clarify' },
          ].map((pill) => (
            <button
              key={pill.id}
              onClick={() => setFilterStatus(pill.id)}
              className={`rounded-full px-3 py-1.5 text-xs font-semibold transition-colors ${
                filterStatus === pill.id
                  ? 'bg-[#7C3AED] text-white'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300'
              }`}
            >
              {pill.label}
            </button>
          ))}
          <button
            onClick={handleAcceptAll}
            className="ml-1 rounded-full border border-green-200 bg-green-50 px-3 py-1.5 text-xs font-semibold text-green-700 hover:bg-green-100 dark:border-green-900 dark:bg-green-950/40 dark:text-green-300"
          >
            Accept All
          </button>
        </div>
      </div>

      {/* Feature Cards Grid */}
      {filteredFeatures.length === 0 ? (
        <div className="card p-10 text-center text-sm text-slate-500">
          No features match your current search or filter.
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {filteredFeatures.map((feat) => (
            <FeatureCard
              key={feat.id}
              feature={feat}
              onStatusChange={handleStatusChange}
              onEdit={handleEditFeature}
              onDelete={(item) => setFeatureToDelete(item)}
            />
          ))}
        </div>
      )}

      {/* Bottom Navigation Strip */}
      <div className="card flex flex-wrap items-center justify-between gap-3 p-5">
        <Link to={`/projects/${project.id}/requirements`} className="btn-secondary text-xs">
          <ArrowLeft className="h-4 w-4" />
          Back to Screen 1
        </Link>
        <div className="text-center text-xs text-slate-500 dark:text-slate-400">
          <strong className="text-slate-900 dark:text-white">{counts.accepted}</strong> accepted feature{counts.accepted === 1 ? '' : 's'} synced to documentation &amp; demo preview.
        </div>
        <button onClick={handleUpdateDocsAndDemo} className="btn-primary px-6 py-2.5 text-sm">
          <Sparkles className="h-4 w-4" />
          {cameFromDemoReview ? 'Update Documentation & Demo' : 'Generate Project Documentation'}
          <ArrowRight className="h-4 w-4" />
        </button>
      </div>

      {/* Add Custom Feature Modal */}
      {addModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs">
          <form onSubmit={handleAddCustom} className="card w-full max-w-lg p-6 shadow-2xl animate-slide-up">
            <div className="flex items-start justify-between">
              <div>
                <h3 className="text-lg font-bold text-slate-900 dark:text-white">
                  Add New Feature
                </h3>
                <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                  Add a custom project feature directly to this project&apos;s feature list.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setAddModalOpen(false)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-5 space-y-4">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="label-text">Feature Name *</label>
                  <input
                    type="text"
                    value={customName}
                    onChange={(e) => setCustomName(e.target.value)}
                    placeholder="e.g., WhatsApp Order Confirmation"
                    className="input-field"
                    required
                  />
                </div>
                <div>
                  <label className="label-text">Feature Category *</label>
                  <select
                    value={customCategory}
                    onChange={(e) => setCustomCategory(e.target.value)}
                    className="input-field"
                  >
                    {FEATURE_CATEGORIES.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="label-text">Description *</label>
                <textarea
                  rows={3}
                  value={customDesc}
                  onChange={(e) => setCustomDesc(e.target.value)}
                  placeholder="Explain clearly what this feature does..."
                  className="input-field"
                  required
                />
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="label-text">Priority</label>
                  <select
                    value={customPriority}
                    onChange={(e) => setCustomPriority(e.target.value)}
                    className="input-field"
                  >
                    <option>Critical</option>
                    <option>High</option>
                    <option>Medium</option>
                    <option>Low</option>
                  </select>
                </div>
                <div>
                  <label className="label-text">Rationale (Optional)</label>
                  <input
                    type="text"
                    value={customWhy}
                    onChange={(e) => setCustomWhy(e.target.value)}
                    placeholder="Requested during demo review"
                    className="input-field"
                  />
                </div>
              </div>
            </div>

            <div className="mt-6 flex justify-end gap-2">
              <button type="button" onClick={() => setAddModalOpen(false)} className="btn-secondary">
                Cancel
              </button>
              <button type="submit" className="btn-primary">
                <Plus className="h-4 w-4" /> Add &amp; Accept
              </button>
            </div>
          </form>
        </div>
      )}

      {/* AI Feature Suggestions Modal */}
      {aiSuggestOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs">
          <div className="card flex max-h-[85vh] w-full max-w-2xl flex-col overflow-hidden shadow-2xl animate-slide-up">
            <div className="flex items-start justify-between border-b border-slate-200 px-6 py-4 dark:border-slate-800">
              <div>
                <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wide text-[#7C3AED] dark:text-purple-400">
                  <Sparkles className="h-4 w-4" /> Simulated AI Suggestions
                </div>
                <h3 className="mt-1 text-lg font-bold text-slate-900 dark:text-white">
                  Context-Aware Feature Ideas for {project.name}
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Generated from project category, current features, and any Screen 3 review feedback.
                </p>
              </div>
              <button
                onClick={() => setAiSuggestOpen(false)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-6">
              {aiLoading ? (
                <div className="flex flex-col items-center justify-center py-12 text-center">
                  <Loader2 className="h-8 w-8 animate-spin text-[#7C3AED]" />
                  <p className="mt-3 text-sm font-semibold text-slate-700 dark:text-slate-200">
                    Analyzing project context &amp; feedback notes...
                  </p>
                </div>
              ) : aiSuggestions.length === 0 ? (
                <div className="rounded-xl bg-slate-50 p-6 text-center text-sm text-slate-500 dark:bg-slate-800/50">
                  All preset AI suggestions for <strong>{project.category}</strong> are already in your feature list! Use <strong>Add Feature</strong> to create custom items anytime.
                </div>
              ) : (
                <div className="space-y-3">
                  {aiSuggestions.map((item) => (
                    <div
                      key={item.name}
                      className="flex flex-col justify-between gap-3 rounded-xl border border-slate-200 p-4 sm:flex-row sm:items-center dark:border-slate-700"
                    >
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <h4 className="text-sm font-bold text-slate-900 dark:text-white">
                            {item.name}
                          </h4>
                          <span className="rounded-md bg-purple-50 px-2 py-0.5 text-[10px] font-semibold text-purple-700 dark:bg-purple-950/60 dark:text-purple-300">
                            {item.category}
                          </span>
                          <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                            {item.priority}
                          </span>
                        </div>
                        <p className="mt-1 text-xs text-slate-600 dark:text-slate-300">
                          {item.description}
                        </p>
                        <p className="mt-1 text-[11px] text-[#2563EB] dark:text-cyan-400">
                          {item.whyRecommended}
                        </p>
                      </div>
                      <button
                        onClick={() => handleAddAiSuggestion(item)}
                        className="btn-success shrink-0 px-3 py-2 text-xs"
                      >
                        <Plus className="h-3.5 w-3.5" /> Add &amp; Accept
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="flex justify-end border-t border-slate-200 px-6 py-3 dark:border-slate-800">
              <button onClick={() => setAiSuggestOpen(false)} className="btn-secondary text-xs">
                Done
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Remove Feature Confirmation Modal */}
      <ConfirmModal
        open={Boolean(featureToDelete)}
        title="Remove Feature"
        message={
          featureToDelete ? (
            <>
              Are you sure you want to remove <strong>{featureToDelete.name}</strong> from this project? It will be excluded from documentation and the demo preview when you click <strong>Update Documentation &amp; Demo</strong>.
            </>
          ) : (
            ''
          )
        }
        confirmLabel="Remove Feature"
        onCancel={() => setFeatureToDelete(null)}
        onConfirm={confirmDeleteFeature}
      />
    </div>
  );
}
