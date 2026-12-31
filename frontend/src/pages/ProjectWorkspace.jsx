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
  Palette,
  Layout,
  Zap,
  ShieldCheck,
  Eye,
  Globe,
  Layers,
  Mic,
  Plug,
  Github,
  Server,
  Triangle,
  HardDrive,
  Figma,
  Paperclip,
  Copy,
  CheckSquare,
  Square,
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

function getQuickAnswerOptions(questionText = '') {
  const t = questionText.toLowerCase();
  if (/payment|pay online|checkout|stripe|razorpay/.test(t)) {
    return ['Yes, online payments', 'Pay in person / later', 'Not sure yet'];
  }
  if (/login|account|sign ?in|register|profile/.test(t)) {
    return ['Yes, user accounts', 'No login needed', 'Only for admin'];
  }
  if (/mobile|phone|tablet|responsive|device/.test(t)) {
    return ['Mobile & Desktop', 'Mainly mobile', 'Mainly desktop'];
  }
  if (/color|theme|style|design|look|modern|minimal/.test(t)) {
    return ['Clean & minimal', 'Warm & welcoming', 'Modern & bold'];
  }
  if (/language|multilingual/.test(t)) {
    return ['English only', 'Multiple languages'];
  }
  if (/admin|dashboard|manage|edit content/.test(t)) {
    return ['Yes, simple admin panel', 'No, I will ask to update', 'Not sure yet'];
  }
  if (/book|reserv|appointment|schedule/.test(t)) {
    return ['Yes, online booking', 'Call / contact form only', 'Not sure yet'];
  }
  if (/order|deliver|cart|shop|buy/.test(t)) {
    return ['Yes, online ordering', 'Display only (no ordering)', 'Not sure yet'];
  }
  if (/^(do |should |will |would |is |are |can |does |need )/.test(t)) {
    return ['Yes', 'No', 'Not sure yet'];
  }
  return [];
}

function buildProjectRecommendations({ project, analysis, features, brief, images }) {
  const category = (project?.category || 'website').toLowerCase();
  const isRestaurant = /restaurant|cafe|food|dining/.test(category);
  const isEcom = /e-?commerce|shop|store/.test(category);
  const isPortfolio = /portfolio|personal/.test(category);
  const isClinic = /clinic|health|medical/.test(category);
  const isEdu = /edu|lms|course|school/.test(category);

  const defaultPages = isRestaurant
    ? ['Home & Hero', 'Menu', 'Table Reservations', 'About Us', 'Contact & Hours']
    : isEcom
    ? ['Home & Featured', 'Product Catalog', 'Product Details', 'Cart & Checkout', 'Support & FAQ']
    : isPortfolio
    ? ['Home & Intro', 'Featured Projects', 'About & Skills', 'Case Studies', 'Contact']
    : isClinic
    ? ['Home', 'Services & Specialties', 'Doctors', 'Appointment Booking', 'Contact & Location']
    : isEdu
    ? ['Home', 'Course Catalog', 'Course Details', 'Instructors', 'Enroll & Contact']
    : ['Home', 'Features', 'About', 'Pricing / Plans', 'Contact'];

  const suggestedPages = (brief?.website_pages?.length ? brief.website_pages : defaultPages).slice(0, 6);
  const missingItems = (analysis?.missing || []).map((m) => m.description).slice(0, 3);
  const uiNotes = brief?.ui_ux_requirements?.slice(0, 3) || [];

  const groups = [
    {
      id: 'ux',
      title: 'UI/UX Improvements',
      icon: Palette,
      badge: 'Design',
      items: uiNotes.length
        ? uiNotes
        : [
            `Use a cohesive color palette and clear visual hierarchy tailored to a ${project?.category || 'modern website'}${images?.length ? ' aligned with your uploaded reference images' : ''}.`,
            'Add a clear call-to-action above the fold and consistent spacing across all sections.',
            'Design mobile-first cards, forms, and navigation for effortless thumb browsing.',
          ],
    },
    {
      id: 'pages',
      title: 'Suggested Pages & Sections',
      icon: Layout,
      badge: 'Structure',
      items: suggestedPages,
    },
    {
      id: 'functional',
      title: 'Functional Enhancements',
      icon: Layers,
      badge: 'Functionality',
      items: missingItems.length
        ? missingItems
        : [
            'Include clear confirmation feedback on forms and interactive actions.',
            'Add intuitive search or filtering as your content and offerings grow.',
            'Provide direct contact channels and clear next steps on every key page.',
          ],
    },
    {
      id: 'performance',
      title: 'Performance Improvements',
      icon: Zap,
      badge: 'Speed',
      items: [
        'Compress and lazy-load hero and gallery images in modern WebP format.',
        'Keep page layouts lightweight with minimal third-party scripts for fast initial load.',
      ],
    },
    {
      id: 'security',
      title: 'Security Recommendations',
      icon: ShieldCheck,
      badge: 'Security',
      items: [
        'Serve all pages over HTTPS and validate every form input on both client and server.',
        'Protect account routes and store any credentials securely in environment variables.',
      ],
    },
    {
      id: 'accessibility',
      title: 'Accessibility Improvements',
      icon: Eye,
      badge: 'A11y',
      items: [
        'Maintain strong text-to-background contrast, readable font sizes, and full keyboard focus states.',
        'Add descriptive alt text to all images and clear labels for every form control.',
      ],
    },
  ];

  return { featureCards: features || [], groups };
}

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
  const [connectors, setConnectors] = useState([]);
  const [activeConnector, setActiveConnector] = useState(null);
  const [videoConfigured, setVideoConfigured] = useState(false);

  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState('');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  // Screen 1 states
  const [newReqText, setNewReqText] = useState('');
  const [answerDrafts, setAnswerDrafts] = useState({});
  const [editingReq, setEditingReq] = useState(null);
  const [reanalyzingOpen, setReanalyzingOpen] = useState(false);
  const [reanalyzeText, setReanalyzeText] = useState('');
  const [reanalysisDiff, setReanalysisDiff] = useState(null);
  const [editingQuestion, setEditingQuestion] = useState(null);
  const [clientMsgText, setClientMsgText] = useState('');
  const [newDeliverable, setNewDeliverable] = useState('');
  const [newQuestionText, setNewQuestionText] = useState('');
  const [highlightedEvidence, setHighlightedEvidence] = useState('');
  const [newScopeChange, setNewScopeChange] = useState('');
  const [scopeReportText, setScopeReportText] = useState('');

  // Screen 2 states (Recommendations + Live Editable Docs + Reference Files + Integrations)
  const [docMessages, setDocMessages] = useState(() => loadDocChat(id));
  const [docChatInput, setDocChatInput] = useState('');
  const [changedSections, setChangedSections] = useState([]);
  const [briefDraft, setBriefDraft] = useState(null);
  const [docEditMode, setDocEditMode] = useState(false);
  const docChatEndRef = useRef(null);

  // Screen 3 states
  const [recommendFocus, setRecommendFocus] = useState('');
  const [chatOpen, setChatOpen] = useState(false);
  const [buildStep, setBuildStep] = useState('');
  const [websitePreviewHtml, setWebsitePreviewHtml] = useState('');
  const [websiteJustGenerated, setWebsiteJustGenerated] = useState(false);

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
      const [projData, analysisData, qData, fData, syncData, imgsData, healthData, connData] = await Promise.all([
        api.getProject(id),
        api.getAnalysis(id),
        api.getQuestions(id),
        api.getFeatures(id),
        api.getSyncStatus(id).catch(() => null),
        api.listProjectImages(id).catch(() => []),
        api.health().catch(() => null),
        api.workspaceConnectors().catch(() => []),
      ]);
      setProject(projData);
      setAnalysis(analysisData);
      setQuestions(qData);
      setFeatures(fData);
      setSyncStatus(syncData);
      setImages(imgsData || []);
      setConnectors(Array.isArray(connData) ? connData : []);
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
      setReanalysisDiff(res.reanalysis_diff || null);
      await loadAll({ silent: true });
      flash('AI analysis completed and saved.');
    });

  const handleReanalyze = (e) => {
    e.preventDefault();
    if (!reanalyzeText.trim() || reanalyzeText.trim().length < 10) return;
    runAction('reanalyze', async () => {
      const res = await api.reanalyze(id, reanalyzeText.trim());
      setAnalysis(res);
      setReanalysisDiff(res.reanalysis_diff || null);
      setReanalyzingOpen(false);
      await loadAll({ silent: true });
      flash('Updated request archived & re-analyzed. Review the changes below.');
    });
  };

  const handleSaveQuestionEdit = (e) => {
    e.preventDefault();
    if (!editingQuestion || editingQuestion.text.trim().length < 5) return;
    runAction('editQ', async () => {
      await api.updateQuestion(id, editingQuestion.id, editingQuestion.text.trim());
      setEditingQuestion(null);
      await loadAll({ silent: true });
      flash('Clarification question updated.');
    });
  };

  const handleAddQuestion = (e) => {
    e.preventDefault();
    if (newQuestionText.trim().length < 5) return;
    runAction('addQ', async () => {
      await api.addQuestion(id, { question_text: newQuestionText.trim(), category: 'missing' });
      setNewQuestionText('');
      await loadAll({ silent: true });
      flash('Custom clarification question added.');
    });
  };

  const handleDeleteQuestion = (qid) => {
    runAction(`delQ_${qid}`, async () => {
      await api.deleteQuestion(id, qid);
      await loadAll({ silent: true });
      flash('Clarification question removed.');
    });
  };

  const handleAddScopeChange = (e) => {
    e.preventDefault();
    const text = newScopeChange.trim();
    if (!text || !briefDraft) return;
    const prev = Array.isArray(briefDraft.scope?.scope_changes) ? briefDraft.scope.scope_changes : [];
    const next = [
      ...prev,
      {
        id: `sc_${Date.now()}`,
        request: text,
        status: 'unapproved',
        created_at: new Date().toISOString(),
      },
    ];
    setBriefDraft((b) => ({ ...b, scope: { ...(b.scope || {}), scope_changes: next } }));
    setNewScopeChange('');
    flash('Added scope change request (unapproved until client confirms). Click Save Changes to persist.');
  };

  const handleCopyFullBrief = () => {
    if (!briefDraft) return;
    const sections = [
      `# ${briefDraft.title}`,
      ``,
      `## Overview\n${briefDraft.overview || 'To be confirmed'}`,
      ``,
      `## Problem Statement\n${briefDraft.problem_statement || 'To be confirmed'}`,
      ...LIST_FIELDS.map(
        ([k, label]) => `## ${label}\n${(briefDraft[k] || []).length ? briefDraft[k].map((x) => `- ${x}`).join('\n') : '- To be confirmed'}`
      ),
      `## Timeline\n${briefDraft.scope?.timeline || 'To be confirmed'}`,
      `## Responsibilities\n${briefDraft.scope?.responsibilities || 'To be confirmed'}`,
    ];
    copyToClipboard(sections.join('\n\n'), 'complete brief');
  };

  const copyToClipboard = async (text, label) => {
    try {
      await navigator.clipboard.writeText(text);
      flash(`Copied ${label}.`);
    } catch {
      flash('Copy ready — select and copy the text manually.');
    }
  };

  const buildClarificationMessage = (qsList) => {
    const groups = { high: [], medium: [], low: [] };
    qsList.forEach((q) => {
      const p = (q.priority || 'medium').toLowerCase();
      (groups[p] || groups.medium).push(q.question_text);
    });
    const lines = [
      `Hi,`,
      ``,
      `Thank you for sharing your request for "${project?.title || 'your website'}". To make sure we build exactly what you need without making assumptions, could you please confirm the following details?`,
      ``,
    ];
    for (const [key, label] of [
      ['high', 'High Priority'],
      ['medium', 'Medium Priority'],
      ['low', 'Low Priority'],
    ]) {
      if (groups[key].length > 0) {
        lines.push(`${label}:`);
        groups[key].forEach((qt, idx) => lines.push(`${idx + 1}. ${qt}`));
        lines.push('');
      }
    }
    lines.push('Once confirmed, we will finalize the project brief and timeline. Thank you!');
    return lines.join('\n');
  };

  const updateDeliverablesList = (nextDeliverables) => {
    setBriefDraft((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        scope: { ...(prev.scope || {}), deliverables: nextDeliverables },
      };
    });
  };

  const handleAddDeliverable = (e) => {
    e.preventDefault();
    const titleText = newDeliverable.trim();
    if (!titleText || !briefDraft) return;
    const current = Array.isArray(briefDraft.scope?.deliverables) ? briefDraft.scope.deliverables : [];
    updateDeliverablesList([
      ...current,
      { id: `del_${Date.now()}`, title: titleText, completed: false, confirmed: false },
    ]);
    setNewDeliverable('');
  };

  const handleExportChecklist = () => {
    const list = Array.isArray(briefDraft?.scope?.deliverables) ? briefDraft.scope.deliverables : [];
    const lines = [
      `# Deliverables Checklist — ${project?.title || 'Project'}`,
      ``,
      ...list.map((d) => `- [${d.completed ? 'x' : ' '}] ${d.title} (${d.confirmed ? 'Confirmed' : 'To be confirmed'})`),
    ];
    const blob = new Blob([lines.join('\n')], { type: 'text/markdown;charset=utf-8' });
    triggerBlobDownload(blob, `${(project?.title || 'project').replace(/\s+/g, '_')}_deliverables.md`);
    flash('Deliverables checklist exported (.md).');
  };

  const handleUploadMoreImages = (e) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;
    runAction('uploadImgs', async () => {
      await api.uploadProjectImages(id, files);
      await loadAll({ silent: true });
      flash('Reference file(s) uploaded.');
    });
    e.target.value = '';
  };

  const handleReplaceReferenceFile = (imgId, e) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;
    runAction(`repImg_${imgId}`, async () => {
      await api.deleteProjectImage(id, imgId);
      await api.uploadProjectImages(id, files);
      await loadAll({ silent: true });
      flash('Reference file replaced.');
    });
    e.target.value = '';
  };

  const handleDeleteImage = (imgId) => {
    if (!window.confirm('Remove this reference file?')) return;
    runAction(`delImg_${imgId}`, async () => {
      await api.deleteProjectImage(id, imgId);
      await loadAll({ silent: true });
      flash('Reference file removed.');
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

  // --- Screen 2 Handlers (Recommendations + Live Editable Docs) ---
  const handleGenerateBrief = () =>
    runAction('genBrief', async () => {
      const b = await api.generateBrief(id);
      setBrief(b);
      setBriefDraft(b);
      setChangedSections([]);
      const d = await api.getDemo(id).catch(() => null);
      setDemo(d);
      await loadAll({ silent: true });
      flash(`Generated Project Documentation v${b.version_number}.`);
    });

  const handleOpenWebsitePreview = () => {
    if (!brief) {
      setError('Generate documentation first to preview your website.');
      return;
    }
    runAction('previewSite', async () => {
      const htmlBlob = await api.downloadWebsiteHtml(id);
      const htmlText = await htmlBlob.text();
      setWebsitePreviewHtml(htmlText);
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
      setDocEditMode(false);
      setChangedSections([]);
      const d = await api.getDemo(id).catch(() => null);
      setDemo(d);
      await loadAll({ silent: true });
      flash(`Saved changes as v${b.version_number}.`);
    });
  };

  const handleCancelEditBrief = () => {
    setBriefDraft(brief);
    setDocEditMode(false);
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

  // --- Screen 3 Handlers (Single Demo Video + Create Website + Multi-Format Downloads) ---
  const handleDownloadWebsiteFormat = (fmt) =>
    runAction(`dl_${fmt}`, async () => {
      if (fmt === 'pdf') {
        await handleDownloadPdf();
        return;
      }
      const blob = await api.downloadWebsiteFormat(id, fmt);
      const base = (project?.title || 'devbrief').replace(/\s+/g, '_');
      const ext = fmt === 'js' ? 'script.js' : fmt === 'css' ? 'styles.css' : fmt === 'html' ? 'index.html' : `website_v${brief?.version_number || 1}.zip`;
      triggerBlobDownload(blob, `${base}_${ext}`);
      flash(`Downloaded ${fmt.toUpperCase()} website file.`);
    });

  const handleApproveAndCreateWebsite = () =>
    runAction('createSite', async () => {
      setWebsiteJustGenerated(false);
      setBuildStep('Approving specification & preparing website…');
      if (!project.is_approved) {
        await api.approveDemo(id, 'Approved and created website from Screen 3.');
      }
      setBuildStep('Generating responsive website bundle (ZIP, HTML, CSS, JS)…');
      const htmlBlob = await api.downloadWebsiteHtml(id);
      const htmlText = await htmlBlob.text();
      setWebsitePreviewHtml(htmlText);
      setWebsiteJustGenerated(true);
      setBuildStep('');
      await loadAll({ silent: true });
      flash('Your Website Is Ready! Preview or download in any format.');
    });

  const handleAskAiToAddFeature = (feat) => {
    setBriefDraft((prev) => {
      if (!prev) return prev;
      const line = `${feat.name}: ${feat.description}`;
      const existing = prev.functional_requirements || [];
      if (existing.some((x) => x.toLowerCase().includes(feat.name.toLowerCase()))) {
        return prev;
      }
      return { ...prev, functional_requirements: [...existing, line] };
    });
    setTab('screen2');
    flash(
      briefDraft
        ? `Added "${feat.name}" to your documentation draft — click Save Document to persist.`
        : `Switched to Recommendations & Docs. Generate initial documentation to include "${feat.name}".`
    );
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
                { id: 'screen1', label: '1. Requirements & AI Analysis', icon: ClipboardList, alert: false },
                { id: 'screen2', label: '2. Recommendations & Documentation', icon: Sparkles, alert: Boolean(syncStatus?.features_affected) },
                { id: 'screen3', label: '3. Demo & Create Website', icon: PlayCircle, alert: Boolean(syncStatus?.brief_outdated || syncStatus?.demo_outdated) },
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
              <Mic className="h-3.5 w-3.5 text-[#789B82]" /> AI Assistant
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
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-bold uppercase tracking-wider text-[#789B82]">
                      Original Project Request (Preserved in History)
                    </p>
                    <p className="mt-2 text-sm leading-relaxed text-[#26332C]">
                      {(() => {
                        const src = project.original_description || '';
                        const needle = (highlightedEvidence || '').trim();
                        if (!needle || needle === 'Not specified in the original request.') return src;
                        const idx = src.toLowerCase().indexOf(needle.toLowerCase());
                        if (idx === -1) return src;
                        return (
                          <>
                            {src.slice(0, idx)}
                            <mark className="rounded bg-amber-200 px-1 text-[#26332C]">
                              {src.slice(idx, idx + needle.length)}
                            </mark>
                            {src.slice(idx + needle.length)}
                          </>
                        );
                      })()}
                    </p>
                    {highlightedEvidence && (
                      <button
                        type="button"
                        onClick={() => setHighlightedEvidence('')}
                        className="mt-1.5 text-[11px] font-semibold text-[#285943] hover:underline"
                      >
                        Clear highlight
                      </button>
                    )}
                  </div>
                  <div className="flex shrink-0 flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setReanalyzeText(project.original_description || '');
                        setReanalyzingOpen((v) => !v);
                      }}
                      className="db-btn-secondary px-3 py-2 text-xs"
                    >
                      <Pencil className="h-3.5 w-3.5" /> Update &amp; Re-analyze
                    </button>
                    <button
                      onClick={handleAnalyze}
                      disabled={Boolean(busy)}
                      className="db-btn-primary px-4 py-2 text-sm shadow-glow"
                    >
                      {busy === 'analyze' ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : (
                        <Sparkles className="h-4 w-4" />
                      )}
                      Run AI Analysis
                    </button>
                  </div>
                </div>

                {reanalyzingOpen && (
                  <form onSubmit={handleReanalyze} className="mt-4 rounded-xl border border-[#A8BFA8] bg-[#EEF2EB]/60 p-4 space-y-2.5">
                    <label className="block text-xs font-bold text-[#285943]">
                      Update Request &amp; Re-analyze (previous text is archived in Revision History)
                    </label>
                    <textarea
                      required
                      minLength={10}
                      rows={3}
                      value={reanalyzeText}
                      onChange={(e) => setReanalyzeText(e.target.value)}
                      className="db-input w-full px-3 py-2 text-sm"
                    />
                    <div className="flex justify-end gap-2">
                      <button type="button" onClick={() => setReanalyzingOpen(false)} className="rounded-lg border border-[#DFE6DD] bg-white px-3 py-1.5 text-xs">
                        Cancel
                      </button>
                      <button type="submit" disabled={busy === 'reanalyze'} className="db-btn-primary px-4 py-1.5 text-xs">
                        {busy === 'reanalyze' && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                        Re-analyze Request
                      </button>
                    </div>
                  </form>
                )}

                {reanalysisDiff && (
                  <div className="mt-4 grid gap-2 rounded-xl border border-[#A8BFA8] bg-[#F6F5EF] p-3.5 text-xs sm:grid-cols-2">
                    <div>
                      <p className="font-bold text-[#285943]">Newly Identified ({reanalysisDiff.newly_identified?.length || 0})</p>
                      <p className="mt-0.5 text-[#68766C]">{reanalysisDiff.newly_identified?.join('; ') || 'None'}</p>
                    </div>
                    <div>
                      <p className="font-bold text-amber-800">Modified ({reanalysisDiff.modified?.length || 0})</p>
                      <p className="mt-0.5 text-[#68766C]">{reanalysisDiff.modified?.join('; ') || 'None'}</p>
                    </div>
                    <div>
                      <p className="font-bold text-[#285943]">Previously Confirmed ({reanalysisDiff.previously_confirmed?.length || 0})</p>
                      <p className="mt-0.5 text-[#68766C]">{reanalysisDiff.previously_confirmed?.join('; ') || 'None'}</p>
                    </div>
                    <div>
                      <p className="font-bold text-rose-800">Newly Missing / Unclear ({reanalysisDiff.newly_missing_or_unclear?.length || 0})</p>
                      <p className="mt-0.5 text-[#68766C]">{reanalysisDiff.newly_missing_or_unclear?.join('; ') || 'None'}</p>
                    </div>
                  </div>
                )}

                {analysis?.vague_terms?.length > 0 && (
                  <div className="mt-4 rounded-xl border border-amber-300 bg-amber-50/70 p-3.5">
                    <p className="text-xs font-bold text-amber-900">
                      Vague Terminology Detected ({analysis.vague_terms.length})
                    </p>
                    <div className="mt-2 grid gap-2 sm:grid-cols-2">
                      {analysis.vague_terms.map((vt) => (
                        <div key={vt.term} className="rounded-lg border border-amber-200 bg-white p-2.5 text-[11px]">
                          <p className="font-bold text-amber-900">
                            &ldquo;{vt.term}&rdquo; <span className="font-normal text-[#68766C]">— Unclear</span>
                          </p>
                          <p className="mt-0.5 text-[#26332C]">Phrase: &ldquo;{vt.original_phrase}&rdquo;</p>
                          <p className="mt-0.5 text-[#68766C]">{vt.reason}</p>
                          <p className="mt-1 font-medium text-[#285943]">Ask: {vt.suggested_question}</p>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {analysis?.quality_report && (
                  <div className="mt-4 rounded-xl border border-[#DFE6DD] bg-[#F6F5EF] p-3.5">
                    <p className="text-xs font-bold text-[#26332C]">Analysis Quality Report</p>
                    <div className="mt-2 grid grid-cols-2 gap-2 text-[11px] sm:grid-cols-4">
                      <div className="rounded-lg bg-white p-2 border border-[#DFE6DD]">
                        <span className="text-[#68766C]">Total</span>
                        <p className="text-sm font-bold text-[#26332C]">{analysis.quality_report.total_requirements}</p>
                      </div>
                      <div className="rounded-lg bg-[#EEF2EB] p-2 border border-[#A8BFA8]">
                        <span className="text-[#285943]">Evidence Coverage</span>
                        <p className="text-sm font-bold text-[#285943]">{analysis.quality_report.evidence_coverage_pct}%</p>
                      </div>
                      <div className="rounded-lg bg-amber-50 p-2 border border-amber-200">
                        <span className="text-amber-800">Needs Review</span>
                        <p className="text-sm font-bold text-amber-800">{analysis.quality_report.needs_human_confirmation}</p>
                      </div>
                      <div className="rounded-lg bg-rose-50 p-2 border border-rose-200">
                        <span className="text-rose-800">Critical Questions</span>
                        <p className="text-sm font-bold text-rose-800">{analysis.quality_report.unresolved_critical_questions}</p>
                      </div>
                    </div>
                    <p className="mt-1.5 text-[10px] text-[#68766C]">{analysis.quality_report.note}</p>
                  </div>
                )}

                {analysis?.gap_analysis?.length > 0 && (
                  <div className="mt-4 rounded-xl border border-[#DFE6DD] bg-white p-3.5">
                    <p className="text-xs font-bold text-[#26332C]">
                      Requirement Gap Analysis ({analysis.gap_analysis.length} missing decision{analysis.gap_analysis.length === 1 ? '' : 's'})
                    </p>
                    <div className="mt-2 grid gap-2 sm:grid-cols-2">
                      {analysis.gap_analysis.slice(0, 6).map((gap) => (
                        <div key={gap.area} className="rounded-lg border border-[#DFE6DD] bg-[#F6F5EF]/60 p-2.5 text-[11px]">
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-bold text-[#26332C]">{gap.area}</span>
                            <span className={`rounded px-1.5 py-0.5 text-[9px] font-bold uppercase ${gap.priority === 'high' ? 'bg-rose-50 text-rose-800 border border-rose-200' : gap.priority === 'low' ? 'bg-[#EEF2EB] text-[#285943]' : 'bg-amber-50 text-amber-800 border border-amber-200'}`}>
                              {gap.priority}
                            </span>
                          </div>
                          <p className="mt-0.5 text-[#26332C]">{gap.missing_information}</p>
                          <p className="mt-0.5 text-[#68766C]">{gap.why_it_matters}</p>
                          <p className="mt-1 font-medium text-[#285943]">Ask: {gap.suggested_question}</p>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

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

              {/* Requirement groups + Clarification Questions */}
              <div className="grid gap-4 sm:grid-cols-2">
                {[
                  { key: 'confirmed', label: 'Confirmed', tone: 'border-[#A8BFA8] bg-[#EEF2EB]/80', badge: 'text-[#285943]' },
                  { key: 'unclear', label: 'Unclear', tone: 'border-amber-300 bg-amber-50/70', badge: 'text-amber-800' },
                  { key: 'missing', label: 'Missing', tone: 'border-rose-300 bg-rose-50/60', badge: 'text-rose-800' },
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
                                  <button
                                    type="button"
                                    onClick={() => setHighlightedEvidence(r.evidence_phrase || '')}
                                    className="mt-1 block w-full rounded bg-[#F6F5EF] px-2 py-1 text-left text-[10px] text-[#68766C] hover:bg-[#EEF2EB]"
                                    title="Click to highlight phrase in source request"
                                  >
                                    <strong className="text-[#26332C]">Evidence:</strong>{' '}
                                    {r.status === 'missing'
                                      ? 'Not specified in the original request.'
                                      : r.evidence_phrase || 'Not specified in the original request.'}
                                  </button>
                                  {r.status === 'unclear' && r.clarification_needed && (
                                    <p className="mt-1 text-[10px] text-amber-800">
                                      <strong>Clarify:</strong> {r.clarification_needed}
                                    </p>
                                  )}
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

                {/* Simple Clarification Questions (replaces Conflicting Requirements) */}
                <section className="rounded-2xl border border-[#A8BFA8] bg-[#EEF2EB]/55 p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3 className="text-sm font-bold text-[#285943]">
                      Clarification Questions ({openQuestions.length})
                    </h3>
                    {openQuestions.length > 0 && (
                      <div className="flex flex-wrap gap-1">
                        <button
                          type="button"
                          onClick={() =>
                            copyToClipboard(
                              openQuestions.map((q, i) => `${i + 1}. [${(q.priority || 'medium').toUpperCase()}] ${q.question_text}`).join('\n'),
                              'all questions'
                            )
                          }
                          className="rounded-lg border border-[#DFE6DD] bg-white px-2 py-0.5 text-[10px] font-semibold text-[#285943] hover:bg-[#EEF2EB]"
                        >
                          <Copy className="mr-1 inline h-2.5 w-2.5" /> Copy All
                        </button>
                        <button
                          type="button"
                          onClick={() => setClientMsgText(buildClarificationMessage(openQuestions))}
                          className="rounded-lg border border-[#DFE6DD] bg-white px-2 py-0.5 text-[10px] font-semibold text-[#285943] hover:bg-[#EEF2EB]"
                        >
                          Draft Message
                        </button>
                      </div>
                    )}
                  </div>

                  {clientMsgText && (
                    <div className="mt-2.5 rounded-xl border border-[#A8BFA8] bg-white p-2.5 text-[11px]">
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-[#285943]">Client Clarification Message</span>
                        <div className="flex gap-1.5">
                          <button
                            type="button"
                            onClick={() => copyToClipboard(clientMsgText, 'client message')}
                            className="font-semibold text-[#285943] hover:underline"
                          >
                            Copy
                          </button>
                          <button
                            type="button"
                            onClick={() => setClientMsgText('')}
                            className="text-[#68766C] hover:text-[#26332C]"
                          >
                            Close
                          </button>
                        </div>
                      </div>
                      <textarea
                        rows={5}
                        value={clientMsgText}
                        onChange={(e) => setClientMsgText(e.target.value)}
                        className="db-input mt-1.5 w-full px-2 py-1.5 text-[11px]"
                      />
                    </div>
                  )}

                  {openQuestions.length > 0 ? (
                    <div className="mt-3 space-y-2.5">
                      {openQuestions.map((q) => {
                        const quickOptions = getQuickAnswerOptions(q.question_text);
                        const draftValue = answerDrafts[q.id] || '';
                        const pr = (q.priority || 'medium').toLowerCase();
                        const prClass =
                          pr === 'high'
                            ? 'bg-rose-50 text-rose-800 border-rose-200'
                            : pr === 'low'
                            ? 'bg-[#EEF2EB] text-[#285943] border-[#DFE6DD]'
                            : 'bg-amber-50 text-amber-800 border-amber-200';
                        return (
                          <div key={q.id} className="rounded-xl border border-[#DFE6DD] bg-white p-3 text-xs shadow-xs">
                            {editingQuestion?.id === q.id ? (
                              <form onSubmit={handleSaveQuestionEdit} className="space-y-1.5">
                                <input
                                  value={editingQuestion.text}
                                  onChange={(e) => setEditingQuestion((p) => ({ ...p, text: e.target.value }))}
                                  className="db-input w-full px-2 py-1 text-xs"
                                />
                                <div className="flex justify-end gap-1.5">
                                  <button type="button" onClick={() => setEditingQuestion(null)} className="rounded border border-[#DFE6DD] px-2 py-0.5 text-[10px]">
                                    Cancel
                                  </button>
                                  <button type="submit" disabled={busy === 'editQ'} className="rounded bg-[#285943] px-2 py-0.5 text-[10px] font-semibold text-white">
                                    Save
                                  </button>
                                </div>
                              </form>
                            ) : (
                              <div className="flex items-start justify-between gap-2">
                                <p className="font-medium leading-snug text-[#26332C]">
                                  {q.question_text}
                                </p>
                                <div className="flex shrink-0 items-center gap-1">
                                  <span className={`rounded border px-1.5 py-0.5 text-[9px] font-bold uppercase ${prClass}`}>
                                    {pr}
                                  </span>
                                  <button
                                    type="button"
                                    title="Edit question"
                                    onClick={() => setEditingQuestion({ id: q.id, text: q.question_text })}
                                    className="rounded p-0.5 text-[#68766C] hover:bg-[#EEF2EB] hover:text-[#285943]"
                                  >
                                    <Pencil className="h-3 w-3" />
                                  </button>
                                  <button
                                    type="button"
                                    title="Copy question"
                                    onClick={() => copyToClipboard(q.question_text, 'question')}
                                    className="rounded p-0.5 text-[#68766C] hover:bg-[#EEF2EB] hover:text-[#285943]"
                                  >
                                    <Copy className="h-3 w-3" />
                                  </button>
                                  <button
                                    type="button"
                                    title="Delete question"
                                    onClick={() => handleDeleteQuestion(q.id)}
                                    className="rounded p-0.5 text-[#68766C] hover:bg-rose-50 hover:text-rose-700"
                                  >
                                    <Trash2 className="h-3 w-3" />
                                  </button>
                                </div>
                              </div>
                            )}
                            {quickOptions.length > 0 && (
                              <div className="mt-2 flex flex-wrap gap-1.5">
                                {quickOptions.map((opt) => {
                                  const selected = draftValue === opt;
                                  return (
                                    <button
                                      key={opt}
                                      type="button"
                                      onClick={() =>
                                        setAnswerDrafts((p) => ({
                                          ...p,
                                          [q.id]: opt,
                                        }))
                                      }
                                      className={`rounded-full border px-2.5 py-1 text-[11px] font-medium transition ${
                                        selected
                                          ? 'border-[#285943] bg-[#285943] text-white'
                                          : 'border-[#DFE6DD] bg-[#F6F5EF] text-[#26332C] hover:border-[#A8BFA8] hover:bg-[#EEF2EB]'
                                      }`}
                                    >
                                      {opt}
                                    </button>
                                  );
                                })}
                              </div>
                            )}
                            <input
                              type="text"
                              value={draftValue}
                              onChange={(e) => setAnswerDrafts((p) => ({ ...p, [q.id]: e.target.value }))}
                              placeholder="Type your answer…"
                              className="db-input mt-2 w-full px-2.5 py-1.5 text-xs"
                            />
                          </div>
                        );
                      })}
                      <button
                        type="button"
                        onClick={handleSaveAnswers}
                        disabled={busy === 'answers'}
                        className="db-btn-primary w-full py-2 text-xs"
                      >
                        {busy === 'answers' && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                        Save Answers
                      </button>
                    </div>
                  ) : (
                    <p className="mt-2 text-xs text-[#68766C]">
                      {answeredQuestions.length > 0
                        ? 'All questions answered — you are ready to continue.'
                        : 'Click Run AI Analysis above to get simple questions tailored to your website.'}
                    </p>
                  )}

                  <form onSubmit={handleAddQuestion} className="mt-3 flex gap-1.5 border-t border-[#DFE6DD] pt-2.5">
                    <input
                      value={newQuestionText}
                      onChange={(e) => setNewQuestionText(e.target.value)}
                      placeholder="Add a custom question…"
                      className="db-input flex-1 px-2.5 py-1 text-[11px]"
                    />
                    <button type="submit" disabled={busy === 'addQ'} className="rounded-lg bg-white border border-[#DFE6DD] px-2.5 py-1 text-[10px] font-semibold text-[#285943] hover:bg-[#EEF2EB]">
                      Add
                    </button>
                  </form>

                  {answeredQuestions.length > 0 && (
                    <div className="mt-3 border-t border-[#DFE6DD] pt-2.5">
                      <p className="text-[10px] font-bold uppercase tracking-wider text-[#68766C]">
                        Saved Answers
                      </p>
                      <div className="mt-2 space-y-1.5">
                        {answeredQuestions.map((q) => (
                          <div key={q.id} className="rounded-lg bg-white/85 px-2.5 py-2 text-[11px]">
                            <p className="font-medium text-[#26332C]">{q.question_text}</p>
                            <p className="mt-0.5 text-[#285943]">✓ {q.answer_text}</p>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </section>
              </div>

              <div className="flex justify-end pt-1">
                <button onClick={handleConfirmAndNext} disabled={busy === 'confirm'} className="db-btn-primary px-5 py-2.5 text-sm shadow-glow">
                  <CheckCircle2 className="h-4 w-4" />
                  Continue to Recommendations &amp; Docs →
                </button>
              </div>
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

        {/* ===================== SCREEN 2: Recommendations (Left) + Live Project Documentation (Center) + Reference Files & Integrations (Right) ===================== */}
        {tab === 'screen2' && (() => {
          const { featureCards, groups } = buildProjectRecommendations({
            project,
            analysis,
            features,
            brief: briefDraft || brief,
            images,
          });
          const connectorIcons = {
            gemini: Sparkles,
            github: Github,
            railway: Server,
            vercel: Triangle,
            gdrive: HardDrive,
            figma: Figma,
          };
          const fallbackConnectors = [
            { id: 'gemini', name: 'Gemini AI', description: 'AI requirement analysis & docs', status: 'not_configured', detail: 'Configure GEMINI_API_KEY in backend environment variables.' },
            { id: 'github', name: 'GitHub', description: 'Source repository sync', status: 'not_configured', detail: 'Connect GitHub OAuth credentials to enable repository sync.' },
            { id: 'railway', name: 'Railway', description: 'API & MySQL hosting', status: 'not_configured', detail: 'Configure Railway API token to inspect deployments.' },
            { id: 'vercel', name: 'Vercel', description: 'Frontend deployments', status: 'not_configured', detail: 'Configure Vercel integration token to manage deployments.' },
            { id: 'gdrive', name: 'Google Drive', description: 'Document storage', status: 'not_configured', detail: 'Configure Google OAuth credentials to sync exported specs.' },
            { id: 'figma', name: 'Figma', description: 'Design references', status: 'not_configured', detail: 'Configure Figma access token to import design frames.' },
          ];
          const displayConnectors = connectors.length > 0 ? connectors : fallbackConnectors;

          return (
            <div className="space-y-5">
              <div className="grid gap-5 lg:grid-cols-12">
                {/* LEFT: Recommendations */}
                <section className="db-surface flex flex-col overflow-hidden rounded-2xl lg:col-span-3 lg:max-h-[calc(100vh-195px)]">
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#DFE6DD] bg-[#EEF2EB]/70 px-4 py-3">
                    <div className="flex items-center gap-2">
                      <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#285943] text-white">
                        <Sparkles className="h-3.5 w-3.5" />
                      </span>
                      <div>
                        <h2 className="text-xs font-bold text-[#26332C]">Recommendations</h2>
                        <p className="text-[10px] text-[#68766C]">AI guidance for your site</p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={handleRecommendMore}
                      disabled={busy === 'recFeat'}
                      className="db-btn-secondary px-2.5 py-1 text-[10px]"
                    >
                      {busy === 'recFeat' ? (
                        <Loader2 className="h-3 w-3 animate-spin" />
                      ) : (
                        <RefreshCw className="h-3 w-3" />
                      )}
                      Refresh
                    </button>
                  </div>

                  <div className="flex-1 space-y-3 overflow-y-auto bg-[#F6F5EF]/50 p-3">
                    {/* Recommended Website Features (Real Gemini output) */}
                    <div className="space-y-2">
                      <div className="flex items-center justify-between">
                        <h3 className="text-[10px] font-bold uppercase tracking-wider text-[#285943]">
                          Recommended Features
                        </h3>
                        <span className="rounded-full bg-[#EEF2EB] px-2 py-0.5 text-[10px] font-bold text-[#285943]">
                          {featureCards.length}
                        </span>
                      </div>
                      {featureCards.length === 0 ? (
                        <div className="rounded-xl border border-dashed border-[#A8BFA8] bg-white p-3 text-center text-[11px] text-[#68766C]">
                          Click <strong>Refresh</strong> to generate tailored AI features.
                        </div>
                      ) : (
                        featureCards.map((f) => (
                          <div key={f.id} className="rounded-xl border border-[#DFE6DD] bg-white p-3 shadow-xs">
                            <div className="flex items-start justify-between gap-1.5">
                              <h4 className="text-xs font-bold text-[#26332C]">{f.name}</h4>
                              <span className="shrink-0 rounded bg-[#EEF2EB] px-1.5 py-0.5 text-[9px] font-bold uppercase text-[#285943]">
                                {f.priority}
                              </span>
                            </div>
                            <p className="mt-1 text-[11px] leading-snug text-[#68766C]">{f.description}</p>
                            {briefDraft && (
                              <button
                                type="button"
                                onClick={() => handleAskAiToAddFeature(f)}
                                className="mt-2 inline-flex items-center gap-1 rounded-lg border border-[#DFE6DD] bg-[#F6F5EF] px-2 py-0.5 text-[10px] font-semibold text-[#285943] hover:bg-[#EEF2EB]"
                              >
                                <Plus className="h-2.5 w-2.5" /> Add to Docs
                              </button>
                            )}
                          </div>
                        ))
                      )}
                    </div>

                    {/* Structured Recommendation Categories */}
                    <div className="space-y-2 border-t border-[#DFE6DD] pt-3">
                      {groups.map((grp) => {
                        const Icon = grp.icon;
                        return (
                          <div key={grp.id} className="rounded-xl border border-[#DFE6DD] bg-white p-3 shadow-xs">
                            <div className="flex items-center gap-1.5">
                              <span className="flex h-6 w-6 items-center justify-center rounded-md bg-[#EEF2EB] text-[#285943]">
                                <Icon className="h-3 w-3" />
                              </span>
                              <h3 className="text-[11px] font-bold text-[#26332C]">{grp.title}</h3>
                            </div>
                            <ul className="mt-2 space-y-1 text-[11px] text-[#68766C]">
                              {grp.items.map((item, idx) => (
                                <li key={`${grp.id}-${idx}`} className="flex items-start gap-1.5 leading-snug">
                                  <CheckCircle2 className="mt-0.5 h-2.5 w-2.5 shrink-0 text-[#789B82]" />
                                  <span>{item}</span>
                                </li>
                              ))}
                            </ul>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </section>

                {/* CENTER (MAIN): Live Project Documentation */}
                <section className="db-surface flex flex-col overflow-hidden rounded-2xl lg:col-span-6 lg:max-h-[calc(100vh-195px)]">
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#DFE6DD] bg-[#EEF2EB]/70 px-5 py-3.5">
                    <div>
                      <h2 className="text-sm font-bold text-[#26332C]">
                        Live Project Documentation {brief ? `(v${brief.version_number})` : ''}
                      </h2>
                      <p className="text-[11px] text-[#68766C]">
                        Review, edit manually, or export as DOCX and PDF.
                      </p>
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {brief && !docEditMode && (
                        <button
                          type="button"
                          onClick={() => setDocEditMode(true)}
                          className="db-btn-primary px-3 py-1.5 text-xs"
                        >
                          <Pencil className="h-3.5 w-3.5" /> Edit Document
                        </button>
                      )}
                      {brief && (
                        <>
                          <button onClick={handleDownloadDocx} disabled={busy === 'docx'} className="db-btn-secondary px-2.5 py-1.5 text-xs">
                            <FileText className="h-3.5 w-3.5" /> DOCX
                          </button>
                          <button onClick={handleDownloadPdf} disabled={busy === 'pdf'} className="db-btn-secondary px-2.5 py-1.5 text-xs">
                            <FileDown className="h-3.5 w-3.5" /> PDF
                          </button>
                          <button type="button" onClick={handleCopyFullBrief} className="db-btn-secondary px-2.5 py-1.5 text-xs">
                            <Copy className="h-3.5 w-3.5" /> Copy
                          </button>
                          <button type="button" onClick={() => window.print()} className="db-btn-secondary px-2.5 py-1.5 text-xs">
                            Print
                          </button>
                        </>
                      )}
                      <button
                        type="button"
                        onClick={() => setChatOpen(true)}
                        className="db-btn-secondary px-2.5 py-1.5 text-xs"
                        title="Open Text & Voice AI Assistant"
                      >
                        <Mic className="h-3.5 w-3.5 text-[#285943]" /> Voice / AI
                      </button>
                    </div>
                  </div>

                  <div className="flex-1 space-y-4 overflow-y-auto p-5">
                    {!briefDraft ? (
                      <div className="flex min-h-[340px] flex-col items-center justify-center rounded-2xl border border-dashed border-[#A8BFA8] bg-[#EEF2EB]/40 p-8 text-center">
                        <FileText className="h-10 w-10 text-[#789B82]" />
                        <h3 className="mt-3 text-base font-bold text-[#26332C]">No documentation draft yet</h3>
                        <p className="mt-1 max-w-md text-xs text-[#68766C]">
                          Generate your complete editable specification directly from your Screen 1 requirements, reference files, and AI recommendations.
                        </p>
                        <button
                          type="button"
                          onClick={handleGenerateBrief}
                          disabled={busy === 'genBrief'}
                          className="db-btn-primary mt-5 px-5 py-2.5 text-xs shadow-glow"
                        >
                          {busy === 'genBrief' ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Sparkles className="h-3.5 w-3.5" />}
                          Generate Initial Documentation
                        </button>
                      </div>
                    ) : docEditMode ? (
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
                              Editing Draft
                            </div>
                          </div>
                        </div>

                        <div>
                          <label className="mb-1 block text-[11px] font-bold uppercase text-[#68766C]">Overview</label>
                          <textarea
                            rows={3}
                            value={briefDraft.overview || ''}
                            onChange={(e) => setBriefDraft((b) => ({ ...b, overview: e.target.value }))}
                            className="db-input w-full px-3 py-2 text-sm leading-relaxed"
                          />
                        </div>

                        <div>
                          <label className="mb-1 block text-[11px] font-bold uppercase text-[#68766C]">Problem Statement</label>
                          <textarea
                            rows={2}
                            value={briefDraft.problem_statement || ''}
                            onChange={(e) => setBriefDraft((b) => ({ ...b, problem_statement: e.target.value }))}
                            className="db-input w-full px-3 py-2 text-sm leading-relaxed"
                          />
                        </div>

                        <div className="grid gap-3 sm:grid-cols-2">
                          {LIST_FIELDS.map(([key, label]) => (
                            <div key={key}>
                              <label className="mb-1 block text-[11px] font-bold uppercase text-[#68766C]">{label}</label>
                              <textarea
                                rows={4}
                                value={(briefDraft[key] || []).join('\n')}
                                onChange={(e) => setBriefDraft((b) => ({ ...b, [key]: e.target.value.split('\n') }))}
                                placeholder="One item per line…"
                                className="db-input w-full px-3 py-2 text-xs leading-relaxed"
                              />
                            </div>
                          ))}
                        </div>

                        <div className="flex flex-wrap justify-end gap-2 border-t border-[#DFE6DD] pt-3">
                          <button
                            type="button"
                            onClick={handleCancelEditBrief}
                            className="rounded-xl border border-[#DFE6DD] bg-white px-4 py-2 text-xs font-semibold text-[#26332C] hover:bg-[#EEF2EB]"
                          >
                            Cancel
                          </button>
                          <button
                            type="button"
                            onClick={handleSaveBrief}
                            disabled={busy === 'saveBrief'}
                            className="db-btn-primary px-5 py-2 text-xs"
                          >
                            {busy === 'saveBrief' ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
                            Save Changes
                          </button>
                        </div>
                      </>
                    ) : (
                      <div className="space-y-5 text-sm text-[#26332C]">
                        <div className="flex flex-wrap items-start justify-between gap-2 border-b border-[#DFE6DD] pb-3">
                          <div>
                            <h3 className="text-xl font-bold text-[#26332C]">{briefDraft.title}</h3>
                            <p className="mt-0.5 text-xs text-[#68766C]">
                              {brief?.is_finalized ? 'Approved specification' : 'Editable draft'} · Version {brief?.version_number || 1}
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={handleGenerateBrief}
                            disabled={busy === 'genBrief'}
                            className="db-btn-secondary px-2.5 py-1 text-[11px]"
                          >
                            {busy === 'genBrief' ? <Loader2 className="h-3 w-3 animate-spin" /> : <RefreshCw className="h-3 w-3" />}
                            Regenerate
                          </button>
                        </div>

                        <div>
                          <h4 className="text-[11px] font-bold uppercase tracking-wider text-[#285943]">Overview</h4>
                          <p className="mt-1.5 text-xs leading-relaxed text-[#26332C]">{briefDraft.overview}</p>
                        </div>

                        <div>
                          <h4 className="text-[11px] font-bold uppercase tracking-wider text-[#285943]">Problem Statement</h4>
                          <p className="mt-1.5 text-xs leading-relaxed text-[#68766C]">{briefDraft.problem_statement}</p>
                        </div>

                        <div className="grid gap-4 sm:grid-cols-2">
                          {LIST_FIELDS.map(([key, label]) => {
                            const vals = briefDraft[key] || [];
                            return (
                              <div key={key} className="rounded-xl border border-[#DFE6DD] bg-[#F6F5EF]/60 p-3.5">
                                <h4 className="text-[11px] font-bold uppercase tracking-wider text-[#285943]">
                                  {label}
                                </h4>
                                {vals.length === 0 ? (
                                  <p className="mt-1.5 text-[11px] text-[#68766C]">To be confirmed.</p>
                                ) : (
                                  <ul className="mt-2 space-y-1 text-xs text-[#26332C]">
                                    {vals.map((item, i) => (
                                      <li key={`${key}-${i}`} className="flex items-start gap-1.5 leading-snug">
                                        <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#789B82]" />
                                        <span>{item}</span>
                                      </li>
                                    ))}
                                  </ul>
                                )}
                              </div>
                            );
                          })}
                        </div>

                        {/* Evidence-based Metadata: Timeline, Responsibilities, Acceptance Criteria & Deliverables Checklist */}
                        <div className="grid gap-3 sm:grid-cols-2">
                          <div className="rounded-xl border border-[#DFE6DD] bg-[#EEF2EB]/50 p-3.5">
                            <h4 className="text-[11px] font-bold uppercase tracking-wider text-[#285943]">Timeline</h4>
                            <p className="mt-1 text-xs text-[#26332C]">{briefDraft.scope?.timeline || 'To be confirmed'}</p>
                          </div>
                          <div className="rounded-xl border border-[#DFE6DD] bg-[#EEF2EB]/50 p-3.5">
                            <h4 className="text-[11px] font-bold uppercase tracking-wider text-[#285943]">Responsibilities</h4>
                            <p className="mt-1 text-xs text-[#26332C]">{briefDraft.scope?.responsibilities || 'To be confirmed'}</p>
                          </div>
                        </div>

                        <div className="rounded-xl border border-[#DFE6DD] bg-white p-3.5">
                          <h4 className="text-[11px] font-bold uppercase tracking-wider text-[#285943]">
                            Acceptance Criteria (From Confirmed Requirements)
                          </h4>
                          <ul className="mt-2 space-y-1 text-xs text-[#26332C]">
                            {(briefDraft.scope?.acceptance_criteria?.length ? briefDraft.scope.acceptance_criteria : ['To be confirmed']).map((ac, i) => (
                              <li key={`ac-${i}`} className="flex items-start gap-1.5">
                                <CheckCircle2 className="mt-0.5 h-3 w-3 shrink-0 text-[#789B82]" />
                                <span>{ac}</span>
                              </li>
                            ))}
                          </ul>
                        </div>

                        <div className="rounded-xl border border-[#A8BFA8] bg-[#EEF2EB]/40 p-4 space-y-3">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <h4 className="text-[11px] font-bold uppercase tracking-wider text-[#285943]">
                              Deliverables Checklist
                            </h4>
                            <div className="flex gap-1.5">
                              <button type="button" onClick={handleExportChecklist} className="rounded-lg border border-[#DFE6DD] bg-white px-2.5 py-1 text-[10px] font-semibold text-[#285943] hover:bg-[#EEF2EB]">
                                Export Checklist
                              </button>
                              <button type="button" onClick={handleSaveBrief} disabled={busy === 'saveBrief'} className="rounded-lg bg-[#285943] px-2.5 py-1 text-[10px] font-semibold text-white">
                                Save Checklist
                              </button>
                            </div>
                          </div>

                          <form onSubmit={handleAddDeliverable} className="flex gap-2">
                            <input
                              value={newDeliverable}
                              onChange={(e) => setNewDeliverable(e.target.value)}
                              placeholder="Add a deliverable (marked To be confirmed by default)…"
                              className="db-input flex-1 px-2.5 py-1.5 text-xs"
                            />
                            <button type="submit" className="db-btn-secondary px-3 py-1.5 text-xs">
                              <Plus className="h-3.5 w-3.5" /> Add
                            </button>
                          </form>

                          <ul className="space-y-2">
                            {(briefDraft.scope?.deliverables || []).map((d, idx) => (
                              <li key={d.id || idx} className="flex items-center gap-2 rounded-lg border border-[#DFE6DD] bg-white px-2.5 py-2 text-xs">
                                <button
                                  type="button"
                                  aria-label={`Toggle ${d.title}`}
                                  onClick={() => {
                                    const next = [...(briefDraft.scope?.deliverables || [])];
                                    next[idx] = { ...d, completed: !d.completed };
                                    updateDeliverablesList(next);
                                  }}
                                  className="text-[#285943]"
                                >
                                  {d.completed ? <CheckSquare className="h-4 w-4" /> : <Square className="h-4 w-4 text-[#8A978D]" />}
                                </button>
                                <input
                                  value={d.title || ''}
                                  onChange={(e) => {
                                    const next = [...(briefDraft.scope?.deliverables || [])];
                                    next[idx] = { ...d, title: e.target.value };
                                    updateDeliverablesList(next);
                                  }}
                                  className={`flex-1 bg-transparent outline-none ${d.completed ? 'line-through text-[#68766C]' : 'text-[#26332C]'}`}
                                />
                                <span className={`shrink-0 rounded px-1.5 py-0.5 text-[9px] font-bold uppercase ${d.confirmed ? 'bg-[#EEF2EB] text-[#285943]' : 'bg-amber-50 text-amber-800 border border-amber-200'}`}>
                                  {d.confirmed ? 'Confirmed' : 'To be confirmed'}
                                </span>
                                <button
                                  type="button"
                                  aria-label={`Delete ${d.title}`}
                                  onClick={() => {
                                    const next = (briefDraft.scope?.deliverables || []).filter((_, i) => i !== idx);
                                    updateDeliverablesList(next);
                                  }}
                                  className="text-[#68766C] hover:text-rose-700"
                                >
                                  <Trash2 className="h-3.5 w-3.5" />
                                </button>
                              </li>
                            ))}
                          </ul>
                        </div>

                        {/* Scope Change Tracker */}
                        <div className="rounded-xl border border-[#DFE6DD] bg-white p-4 space-y-3">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <h4 className="text-[11px] font-bold uppercase tracking-wider text-[#285943]">
                              Scope Change Tracker
                            </h4>
                            <div className="flex gap-1.5">
                              <button
                                type="button"
                                onClick={() => {
                                  const changes = briefDraft.scope?.scope_changes || [];
                                  const report = [
                                    `Scope Change Report — ${project.title}`,
                                    `Brief Version: v${brief?.version_number || 1}`,
                                    ``,
                                    changes.length
                                      ? changes.map((c, i) => `${i + 1}. [${(c.status || 'unapproved').toUpperCase()}] ${c.request}`).join('\n')
                                      : 'No post-brief scope changes recorded.',
                                  ].join('\n');
                                  setScopeReportText(report);
                                }}
                                className="rounded-lg border border-[#DFE6DD] bg-[#F6F5EF] px-2.5 py-1 text-[10px] font-semibold text-[#285943] hover:bg-[#EEF2EB]"
                              >
                                Generate Report
                              </button>
                              <button type="button" onClick={handleSaveBrief} disabled={busy === 'saveBrief'} className="rounded-lg bg-[#285943] px-2.5 py-1 text-[10px] font-semibold text-white">
                                Save
                              </button>
                            </div>
                          </div>

                          <form onSubmit={handleAddScopeChange} className="flex gap-2">
                            <input
                              value={newScopeChange}
                              onChange={(e) => setNewScopeChange(e.target.value)}
                              placeholder="Log a new client request after initial brief…"
                              className="db-input flex-1 px-2.5 py-1.5 text-xs"
                            />
                            <button type="submit" className="db-btn-secondary px-3 py-1.5 text-xs">
                              <Plus className="h-3.5 w-3.5" /> Log Change
                            </button>
                          </form>

                          {(briefDraft.scope?.scope_changes || []).length === 0 ? (
                            <p className="text-[11px] text-[#68766C]">No post-brief scope changes logged yet.</p>
                          ) : (
                            <ul className="space-y-2">
                              {(briefDraft.scope?.scope_changes || []).map((sc, idx) => (
                                <li key={sc.id || idx} className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[#DFE6DD] bg-[#F6F5EF]/60 px-3 py-2 text-xs">
                                  <span className="text-[#26332C]">{sc.request}</span>
                                  <div className="flex items-center gap-1.5">
                                    <button
                                      type="button"
                                      onClick={() => {
                                        const next = [...(briefDraft.scope?.scope_changes || [])];
                                        next[idx] = { ...sc, status: sc.status === 'approved' ? 'unapproved' : 'approved' };
                                        setBriefDraft((b) => ({ ...b, scope: { ...(b.scope || {}), scope_changes: next } }));
                                      }}
                                      className={`rounded-full px-2 py-0.5 text-[9px] font-bold uppercase ${sc.status === 'approved' ? 'bg-[#285943] text-white' : 'border border-amber-300 bg-amber-50 text-amber-800'}`}
                                    >
                                      {sc.status === 'approved' ? 'Client Approved' : 'Unapproved'}
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => {
                                        const next = (briefDraft.scope?.scope_changes || []).filter((_, i) => i !== idx);
                                        setBriefDraft((b) => ({ ...b, scope: { ...(b.scope || {}), scope_changes: next } }));
                                      }}
                                      className="text-[#68766C] hover:text-rose-700"
                                      title="Remove scope change"
                                    >
                                      <Trash2 className="h-3 w-3" />
                                    </button>
                                  </div>
                                </li>
                              ))}
                            </ul>
                          )}

                          {scopeReportText && (
                            <div className="rounded-lg border border-[#A8BFA8] bg-[#EEF2EB]/60 p-2.5 text-[11px]">
                              <div className="flex items-center justify-between">
                                <span className="font-bold text-[#285943]">Scope Change Report</span>
                                <div className="flex gap-2">
                                  <button type="button" onClick={() => copyToClipboard(scopeReportText, 'scope change report')} className="font-semibold text-[#285943] hover:underline">Copy</button>
                                  <button type="button" onClick={() => setScopeReportText('')} className="text-[#68766C]">Close</button>
                                </div>
                              </div>
                              <pre className="mt-1 whitespace-pre-wrap font-sans text-[#26332C]">{scopeReportText}</pre>
                            </div>
                          )}
                        </div>
                      </div>
                    )}
                  </div>
                </section>

                {/* RIGHT: Reference Files + Integrations */}
                <aside className="flex flex-col gap-5 lg:col-span-3 lg:max-h-[calc(100vh-195px)] lg:overflow-y-auto">
                  {/* Reference Files (PDF + Images) */}
                  <section className="db-surface rounded-2xl p-4">
                    <div className="flex items-center justify-between gap-2">
                      <h2 className="flex items-center gap-1.5 text-xs font-bold text-[#26332C]">
                        <Paperclip className="h-3.5 w-3.5 text-[#285943]" />
                        Reference Files ({images.length}/6)
                      </h2>
                      <label className="db-btn-secondary cursor-pointer px-2.5 py-1 text-[10px]">
                        {busy === 'uploadImgs' ? <Loader2 className="h-3 w-3 animate-spin" /> : <Upload className="h-3 w-3" />}
                        Upload
                        <input
                          type="file"
                          accept=".pdf,.png,.jpg,.jpeg,.webp,application/pdf,image/png,image/jpeg,image/webp"
                          multiple
                          onChange={handleUploadMoreImages}
                          className="hidden"
                        />
                      </label>
                    </div>
                    <p className="mt-1 text-[10px] text-[#68766C]">PDF, PNG, JPG, JPEG, WEBP (max 5 MB each).</p>

                    {images.length === 0 ? (
                      <div className="mt-3 rounded-xl border border-dashed border-[#A8BFA8] bg-[#F6F5EF]/60 px-3 py-5 text-center text-[11px] text-[#68766C]">
                        No reference files yet. Upload a PDF brief or design images.
                      </div>
                    ) : (
                      <div className="mt-3 space-y-2.5">
                        {images.map((file) => {
                          const isPdf = file.file_type === 'pdf' || file.mime_type === 'application/pdf' || /\.pdf$/i.test(file.original_name || '');
                          return (
                            <div key={file.id} className="overflow-hidden rounded-xl border border-[#DFE6DD] bg-white">
                              {isPdf ? (
                                <div className="flex items-center gap-2 bg-[#EEF2EB]/70 px-3 py-2.5 text-[#285943]">
                                  <FileText className="h-5 w-5 shrink-0" />
                                  <span className="truncate text-[11px] font-semibold">PDF Document</span>
                                </div>
                              ) : imageUrls[file.id] ? (
                                <img src={imageUrls[file.id]} alt={file.original_name} className="h-20 w-full object-cover" />
                              ) : (
                                <div className="flex h-20 items-center justify-center bg-[#EEF2EB] text-[10px] text-[#68766C]">
                                  Image preview
                                </div>
                              )}
                              <div className="p-2.5 text-[11px]">
                                <p className="truncate font-semibold text-[#26332C]" title={file.original_name}>
                                  {file.original_name}
                                </p>
                                <div className="mt-1 flex items-center justify-between gap-2">
                                  <span className="rounded bg-[#EEF2EB] px-1.5 py-0.5 text-[9px] font-bold uppercase text-[#285943]">
                                    {isPdf ? 'PDF' : 'Image'}
                                  </span>
                                  <div className="flex items-center gap-1.5">
                                    <label className="cursor-pointer text-[10px] font-semibold text-[#285943] hover:underline">
                                      Replace
                                      <input
                                        type="file"
                                        accept=".pdf,.png,.jpg,.jpeg,.webp,application/pdf,image/png,image/jpeg,image/webp"
                                        onChange={(e) => handleReplaceReferenceFile(file.id, e)}
                                        className="hidden"
                                      />
                                    </label>
                                    <button
                                      type="button"
                                      onClick={() => handleDeleteImage(file.id)}
                                      className="text-[#68766C] hover:text-rose-700"
                                      title="Remove file"
                                    >
                                      <Trash2 className="h-3 w-3" />
                                    </button>
                                  </div>
                                </div>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </section>

                  {/* Integrations */}
                  <section className="db-surface rounded-2xl p-4">
                    <div className="flex items-center justify-between">
                      <h2 className="flex items-center gap-1.5 text-xs font-bold text-[#26332C]">
                        <Plug className="h-3.5 w-3.5 text-[#285943]" />
                        Integrations
                      </h2>
                    </div>
                    <p className="mt-1 text-[10px] text-[#68766C]">
                      APIs, databases &amp; hosting status.
                    </p>

                    <div className="mt-3 space-y-2">
                      {displayConnectors.map((c) => {
                        const Icon = connectorIcons[c.id] || Plug;
                        const connected = c.status === 'connected';
                        const isOpenInfo = activeConnector === c.id;
                        return (
                          <div key={c.id} className="rounded-xl border border-[#DFE6DD] bg-[#F6F5EF]/50 p-2.5">
                            <div className="flex items-center justify-between gap-2">
                              <div className="flex min-w-0 items-center gap-2">
                                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-white text-[#285943] border border-[#DFE6DD]">
                                  <Icon className="h-3.5 w-3.5" />
                                </span>
                                <div className="min-w-0">
                                  <p className="truncate text-[11px] font-bold text-[#26332C]">{c.name}</p>
                                  <span
                                    className={`inline-block rounded-full px-1.5 py-0.5 text-[9px] font-bold uppercase ${
                                      connected
                                        ? 'bg-[#285943] text-white'
                                        : 'bg-amber-50 text-amber-800 border border-amber-200'
                                    }`}
                                  >
                                    {connected ? 'Connected' : 'Disconnected'}
                                  </span>
                                </div>
                              </div>
                              <button
                                type="button"
                                onClick={() => setActiveConnector(isOpenInfo ? null : c.id)}
                                className="shrink-0 rounded-lg border border-[#DFE6DD] bg-white px-2 py-1 text-[10px] font-semibold text-[#285943] hover:bg-[#EEF2EB]"
                              >
                                {connected ? 'Manage' : 'Connect'}
                              </button>
                            </div>
                            {isOpenInfo && (
                              <p className="mt-2 rounded-lg bg-white p-2 text-[10px] leading-snug text-[#68766C] border border-[#DFE6DD]">
                                {c.detail}
                              </p>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </section>
                </aside>
              </div>

              {/* Bottom Navigation Buttons: Demo & Website */}
              <div className="db-surface flex flex-col gap-3 rounded-2xl px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
                <p className="text-xs text-[#68766C]">
                  Ready to review your proposed design or preview the starter site?
                </p>
                <div className="flex flex-wrap gap-3">
                  <button
                    type="button"
                    onClick={() => setTab('screen3')}
                    className="db-btn-secondary px-5 py-2.5 text-sm"
                  >
                    <PlayCircle className="h-4 w-4 text-[#285943]" />
                    Demo
                  </button>
                  <button
                    type="button"
                    onClick={handleOpenWebsitePreview}
                    disabled={busy === 'previewSite'}
                    className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#1F3A2E] px-5 py-2.5 text-sm font-semibold text-white shadow-md transition hover:bg-[#285943] disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    {busy === 'previewSite' ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <Globe className="h-4 w-4 text-[#A8BFA8]" />
                    )}
                    Website
                  </button>
                </div>
              </div>
            </div>
          );
        })()}

        {/* ===================== SCREEN 3: Demo & Features + Create Website + Completion Screen ===================== */}
        {tab === 'screen3' && (
          <div className="space-y-6">
            <div>
              <h1 className="text-2xl font-bold text-[#26332C]">Demo &amp; Features</h1>
              <p className="mt-1 text-sm text-[#68766C]">
                Preview your complete website demo and click Create Website to generate downloadable files.
              </p>
            </div>

            {(syncStatus?.brief_outdated || syncStatus?.demo_outdated) && (
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-900">
                <div className="flex items-start gap-2.5">
                  <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
                  <div>
                    <p className="font-bold">Requirements or documentation changed — demo needs refresh</p>
                    <p className="mt-0.5 text-xs text-amber-800">
                      Sync to generate a fresh versioned brief and updated demo preview.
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
                    Use Screen 2&apos;s Recommendations &amp; Documentation to generate your specification before launching the demo.
                  </p>
                  <button onClick={() => setTab('screen2')} className="db-btn-primary mt-4 px-5 py-2 text-sm">
                    Go to Recommendations &amp; Documentation →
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
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      {buildStep}
                    </div>
                  )}
                </>
              )}
            </section>

            {/* Completion Screen (only after successful generation / approval) */}
            {(websiteJustGenerated || project.is_approved) && brief && (
              <section
                className="rounded-3xl border border-[#789B82] p-6 shadow-card sm:p-8"
                style={{
                  background: 'linear-gradient(125deg, #EEF2EB 0%, #FFFFFF 65%, #F6F5EF 100%)',
                }}
              >
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div className="flex items-start gap-4">
                    <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-[#285943] text-white shadow-soft">
                      <CheckCircle2 className="h-6 w-6" />
                    </span>
                    <div>
                      <h2 className="text-2xl font-bold text-[#26332C]">Your Website Is Ready!</h2>
                      <p className="mt-1 text-sm text-[#68766C]">
                        Congratulations! Your website has been successfully generated. You can now preview and download your website.
                      </p>
                      <p className="mt-2 inline-flex items-center gap-1.5 rounded-full border border-[#A8BFA8] bg-white px-3 py-0.5 text-xs font-semibold text-[#285943]">
                        Project: {project.title}
                      </p>
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-2.5">
                    <button
                      type="button"
                      onClick={handleOpenWebsitePreview}
                      className="inline-flex items-center gap-2 rounded-xl bg-[#1F3A2E] px-5 py-2.5 text-sm font-semibold text-white shadow-md transition hover:bg-[#285943]"
                    >
                      <Globe className="h-4 w-4 text-[#A8BFA8]" /> Open Website
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDownloadWebsiteFormat('zip')}
                      disabled={Boolean(busy)}
                      className="db-btn-secondary px-5 py-2.5 text-sm"
                    >
                      <Download className="h-4 w-4" /> Download Website
                    </button>
                  </div>
                </div>

                {/* Multi-format Downloads */}
                <div className="mt-6 border-t border-[#DFE6DD] pt-5">
                  <p className="text-xs font-bold uppercase tracking-wider text-[#285943]">
                    Download Formats
                  </p>
                  <div className="mt-3 flex flex-wrap gap-2.5">
                    {[
                      { fmt: 'zip', label: 'ZIP (Full Project)' },
                      { fmt: 'html', label: 'HTML' },
                      { fmt: 'css', label: 'CSS' },
                      { fmt: 'js', label: 'JavaScript' },
                      { fmt: 'pdf', label: 'PDF' },
                    ].map(({ fmt, label }) => (
                      <button
                        key={fmt}
                        type="button"
                        disabled={Boolean(busy)}
                        onClick={() => handleDownloadWebsiteFormat(fmt)}
                        className="inline-flex items-center gap-1.5 rounded-xl border border-[#A8BFA8] bg-white px-4 py-2 text-xs font-semibold text-[#26332C] transition hover:bg-[#285943] hover:text-white disabled:opacity-50"
                      >
                        {busy === `dl_${fmt}` ? (
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        ) : (
                          <Download className="h-3.5 w-3.5" />
                        )}
                        {label}
                      </button>
                    ))}
                  </div>
                </div>
              </section>
            )}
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
