/**
 * Simulated AI Requirements Analyzer, Clarification Question Generator,
 * and Feature Recommender.
 *
 * NOTE FOR FUTURE BACKEND INTEGRATION:
 * All AI-like logic is intentionally isolated in this module.
 * To connect a real LLM API later (e.g., Gemini, OpenAI, Anthropic),
 * replace the bodies of `simulateRequirementsAnalysis` and
 * `simulateFeatureRecommendations` with `fetch('/api/analyze', ...)` calls
 * returning the exact same JSON schema.
 */

import { REQUIREMENT_TEMPLATES } from '../data/sampleRequirements';
import { FEATURE_TEMPLATES } from '../data/sampleFeatures';

function makeId(prefix = 'id') {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
}

/**
 * Extracts simple keyword-based hints from the client message so the
 * simulated analysis visibly reacts to whatever the developer actually pastes.
 */
function detectContextualHints(message = '', category = '') {
  const lower = message.toLowerCase();
  const extraConfirmed = [];
  const extraMissing = [];
  const extraQuestions = [];

  if (lower.includes('whatsapp') || lower.includes('sms')) {
    extraConfirmed.push({
      text: 'Client mentioned WhatsApp/SMS communication Touchpoints.',
      source: 'Keyword detected in original message',
      priority: 'Medium',
    });
    extraQuestions.push({
      question: 'Should automated WhatsApp/SMS notifications be sent via an API (e.g., Twilio/Meta Business), or manual click-to-chat links?',
      reason: 'Official messaging APIs require approval, templates, and per-message billing.',
      priority: 'Medium',
    });
  }

  if (lower.includes('mobile') || lower.includes('phone') || lower.includes('responsive')) {
    if (!extraConfirmed.some((c) => c.text.toLowerCase().includes('mobile'))) {
      extraConfirmed.push({
        text: 'Strong mobile responsiveness prioritized for phone visitors.',
        source: 'Explicitly mentioned in client message',
        priority: 'High',
      });
    }
  }

  if (lower.includes('urgent') || lower.includes('asap') || lower.includes('next week') || lower.includes('fast')) {
    extraQuestions.push({
      question: 'What is the hard launch deadline, and which features can safely move to Phase 2?',
      reason: 'Urgent timeline detected — prevents scope creep before delivery.',
      priority: 'Critical',
    });
  }

  if (lower.includes('budget') || lower.includes('cheap') || lower.includes('cost')) {
    extraMissing.push({
      text: 'Approved project budget band and ongoing hosting/API maintenance owner.',
      reason: 'Budget mention requires clarity on third-party SaaS vs. custom builds.',
      priority: 'High',
    });
  }

  if (lower.includes('multilingual') || lower.includes('hindi') || lower.includes('languages')) {
    extraMissing.push({
      text: 'Multi-language content translation workflow and RTL/font requirements.',
      reason: 'Client referenced multiple languages without listing exact locales.',
      priority: 'High',
    });
  }

  if (lower.includes('seo') || lower.includes('google')) {
    extraConfirmed.push({
      text: 'Search engine discoverability / SEO optimization is expected.',
      source: 'Keyword detected in original message',
      priority: 'Medium',
    });
  }

  if (!lower.includes('admin') && !lower.includes('dashboard') && category === 'Custom Project') {
    extraMissing.push({
      text: 'System administrator dashboard for user onboarding and role management.',
      reason: 'Role permissions were requested without specifying an admin UI.',
      priority: 'High',
    });
  }

  return { extraConfirmed, extraMissing, extraQuestions };
}

/**
 * Simulated async AI analysis call (~1.8s delay for UX animation).
 */
export async function simulateRequirementsAnalysis(project) {
  const { category = 'Custom Project', originalMessage = '', description = '' } = project;
  const combinedText = `${originalMessage}\n${description}`.trim();

  // Simulate realistic latency when an AI backend processes text
  await new Promise((resolve) => setTimeout(resolve, 1450));

  const template = REQUIREMENT_TEMPLATES[category] || REQUIREMENT_TEMPLATES['Custom Project'];
  const hints = detectContextualHints(combinedText, category);

  const mapItem = (item, prefix, defaultStatus = 'needs-review') => ({
    id: makeId(prefix),
    text: item.text,
    reason: item.reason || '',
    source: item.source || '',
    priority: item.priority || 'Medium',
    status: prefix === 'conf' ? 'confirmed' : defaultStatus,
  });

  const confirmed = [
    ...template.confirmed.map((i) => mapItem(i, 'conf', 'confirmed')),
    ...hints.extraConfirmed.map((i) => mapItem(i, 'conf', 'confirmed')),
  ];

  const missing = [
    ...template.missing.map((i) => mapItem(i, 'miss', 'open')),
    ...hints.extraMissing.map((i) => mapItem(i, 'miss', 'open')),
  ];

  const unclear = template.unclear.map((i) => mapItem(i, 'uncl', 'open'));
  const conflicting = template.conflicting.map((i) => mapItem(i, 'cnfl', 'open'));

  const assumptions = template.assumptions.map((text) => ({
    id: makeId('asmp'),
    text,
    verified: false,
  }));

  const rawQuestions = [...template.questions, ...hints.extraQuestions];
  const clarificationQuestions = rawQuestions.map((q, index) => ({
    id: makeId('q'),
    number: index + 1,
    question: q.question,
    reason: q.reason,
    priority: q.priority || 'Medium',
    status: 'Unanswered', // Answered | Unanswered | Awaiting Client Response | Not Applicable
    unknown: false,
    clientResponse: '',
    updatedAt: new Date().toISOString(),
  }));

  const clarityScore = Math.max(
    28,
    Math.min(
      82,
      Math.round(
        50 +
          confirmed.length * 5 -
          missing.length * 3 -
          unclear.length * 4 -
          conflicting.length * 7
      )
    )
  );

  return {
    analyzedAt: new Date().toISOString(),
    engineMode: 'Simulated AI Analyzer v1.0 (Local Heuristic Engine)',
    clarityScore,
    summary: `Identified ${confirmed.length} confirmed, ${missing.length} missing, ${unclear.length} unclear, and ${conflicting.length} conflicting items from the client message. Generated ${clarificationQuestions.length} targeted clarification questions for developer review.`,
    confirmed,
    missing,
    unclear,
    conflicting,
    assumptions,
    clarificationQuestions,
  };
}

function inferFeatureCategory(key = '', name = '') {
  const s = `${key} ${name}`.toLowerCase();
  if (s.includes('order') || s.includes('cart') || s.includes('pay') || s.includes('fee') || s.includes('bill') || s.includes('wishlist') || s.includes('catalog')) return 'Ordering & Commerce';
  if (s.includes('reserv') || s.includes('appoint') || s.includes('timetable') || s.includes('schedul')) return 'Booking & Scheduling';
  if (s.includes('login') || s.includes('portal') || s.includes('student') || s.includes('role') || s.includes('nda')) return 'User Accounts';
  if (s.includes('admin') || s.includes('inventory') || s.includes('menu_management') || s.includes('roster') || s.includes('attendance') || s.includes('approval')) return 'Admin & Operations';
  if (s.includes('report') || s.includes('result') || s.includes('audit') || s.includes('analytics')) return 'Analytics & Reports';
  if (s.includes('feedback') || s.includes('review') || s.includes('notice') || s.includes('notif') || s.includes('lead') || s.includes('contact') || s.includes('emergency') || s.includes('whatsapp')) return 'Communication';
  if (s.includes('cms') || s.includes('case') || s.includes('resume') || s.includes('service') || s.includes('testimonial') || s.includes('skill') || s.includes('writing')) return 'UI / Content';
  return 'Core Experience';
}

export { inferFeatureCategory };

/**
 * Builds recommended feature cards tailored to project category.
 */
export function generateFeatureRecommendations(category = 'Custom Project', existingFeatures = []) {
  if (existingFeatures && existingFeatures.length > 0) {
    return existingFeatures.map((feat) => ({
      ...feat,
      category: feat.category || inferFeatureCategory(feat.key, feat.name),
    }));
  }
  const template = FEATURE_TEMPLATES[category] || FEATURE_TEMPLATES['Custom Project'];
  return template.map((feat) => ({
    id: makeId('feat'),
    key: feat.key,
    name: feat.name,
    category: feat.category || inferFeatureCategory(feat.key, feat.name),
    description: feat.description,
    whyRecommended: feat.whyRecommended,
    priority: feat.priority,
    status: 'pending', // pending | accepted | rejected | clarify
    isCustom: false,
  }));
}

export function createCustomFeature({ name, description, category, whyRecommended, priority, status = 'accepted', isCustom = true }) {
  return {
    id: makeId('cfeat'),
    key: `custom_${name.toLowerCase().replace(/[^a-z0-9]+/g, '_')}`,
    name: name.trim(),
    category: category || 'Custom',
    description: description.trim(),
    whyRecommended: whyRecommended?.trim() || 'Added manually by the developer based on project review.',
    priority: priority || 'Medium',
    status,
    isCustom,
  };
}

const AI_EXTRA_SUGGESTION_POOL = {
  'Restaurant Website': [
    { name: 'Gift Cards & Promo Coupons', category: 'Ordering & Commerce', priority: 'Medium', description: 'Digital discount codes and weekend dining gift vouchers applied directly during checkout.', whyRecommended: 'Boosts average order value and repeat weekend visits.' },
    { name: 'Dietary & Allergen Filters', category: 'UI / Content', priority: 'High', description: 'One-tap menu tags for Vegan, Gluten-Free, Jain, and Spicy dishes with allergen details.', whyRecommended: 'Improves diner confidence and reduces order mix-ups.' },
    { name: 'WhatsApp Order Confirmation', category: 'Communication', priority: 'Medium', description: 'Click-to-chat or automated WhatsApp confirmation links for pickup and table bookings.', whyRecommended: 'Matches how local hospitality customers prefer receiving updates.' },
    { name: 'Multi-Branch Location Switcher', category: 'Admin & Operations', priority: 'Low', description: 'Allow diners to select nearest outlet with branch-specific menus and timings.', whyRecommended: 'Future-proofs the site if the restaurant expands beyond one location.' },
  ],
  'E-commerce Website': [
    { name: 'Back-in-Stock Alerts', category: 'Communication', priority: 'Medium', description: 'Email/SMS signup on sold-out handmade products so buyers are notified on restock.', whyRecommended: 'Recovers lost revenue on limited-batch artisan products.' },
    { name: 'Bundle & Gift Wrapping Options', category: 'Ordering & Commerce', priority: 'Medium', description: 'Add custom gift notes and discounted product pairings right inside the cart drawer.', whyRecommended: 'Strong lift in average cart value for leather goods gifting.' },
    { name: 'Pincode Delivery Estimator', category: 'Integrations', priority: 'High', description: 'Check delivery serviceability and expected arrival window on product detail pages.', whyRecommended: 'Prevents checkout abandonment caused by unclear delivery dates.' },
  ],
  'College Management System': [
    { name: 'Assignment & Lab Submission', category: 'Core Experience', priority: 'Medium', description: 'Students upload coursework PDFs and faculty grade them inline with timestamps.', whyRecommended: 'Completes the academic workflow beyond attendance and final exams.' },
    { name: 'Bulk CSV Student Import', category: 'Admin & Operations', priority: 'High', description: 'Registrar tool to validate and onboard hundreds of semester enrollments in seconds.', whyRecommended: 'Saves substantial manual data entry during semester rollover.' },
    { name: 'Automated Low-Attendance Alerts', category: 'Communication', priority: 'High', description: 'Flag students dropping below 75% and notify faculty/parents automatically.', whyRecommended: 'Directly helps colleges enforce university eligibility rules.' },
  ],
  'Hospital Management System': [
    { name: 'Follow-Up Visit Reminders', category: 'Communication', priority: 'High', description: 'Scheduled SMS/email nudges before upcoming doctor slots or repeat checkups.', whyRecommended: 'Cuts missed appointments and improves patient continuity of care.' },
    { name: 'Insurance Document Upload', category: 'User Accounts', priority: 'Medium', description: 'Secure upload for patient policy cards during online appointment pre-check-in.', whyRecommended: 'Speeds up reception verification for insured clinic visitors.' },
    { name: 'Access Audit Trail', category: 'Security & Compliance', priority: 'Critical', description: 'Immutable record logging who viewed, downloaded, or edited every lab report.', whyRecommended: 'Essential compliance safeguard for sensitive medical records.' },
  ],
  'Business Website': [
    { name: 'Interactive ROI Calculator', category: 'UI / Content', priority: 'Medium', description: 'Self-service cost-savings estimator that captures qualified B2B prospect leads.', whyRecommended: 'Converts high-intent enterprise visitors far better than static forms.' },
    { name: 'Resource & Whitepaper Gate', category: 'Communication', priority: 'Medium', description: 'Offer downloadable logistics guides in exchange for verified business emails.', whyRecommended: 'Supports ongoing inbound marketing campaigns.' },
  ],
  'Portfolio Website': [
    { name: 'Interactive Before/After Slider', category: 'UI / Content', priority: 'Medium', description: 'Drag handle comparing legacy UI vs redesigned screen directly inside case studies.', whyRecommended: 'Instantly demonstrates design impact to busy hiring managers.' },
    { name: 'One-Click Email Copy & Availability Badge', category: 'Communication', priority: 'Low', description: 'Live status indicator showing open-for-roles/freelance availability with quick contact copy.', whyRecommended: 'Reduces friction for recruiters sending interview invites.' },
  ],
  'Custom Project': [
    { name: 'Saved Filters & Custom Views', category: 'Core Experience', priority: 'Medium', description: 'Let internal managers pin frequently used approval queues and team filters.', whyRecommended: 'Speeds up daily triage when request volume grows.' },
    { name: 'CSV / Excel Bulk Export', category: 'Analytics & Reports', priority: 'High', description: 'Export filtered approval logs and weekly KPI tables for leadership decks.', whyRecommended: 'Eliminates manual screenshot reporting each week.' },
    { name: 'Slack / Teams Webhook Alerts', category: 'Integrations', priority: 'Medium', description: 'Push instant notifications to team channels when high-priority items need sign-off.', whyRecommended: 'Cuts approval turnaround time across distributed teams.' },
  ],
};

/**
 * Simulated AI contextual feature suggester for Screen 2 modification workflow.
 * Uses existing project category, feature list, and developer demo feedback.
 */
export async function suggestAdditionalFeatures(project) {
  await new Promise((resolve) => setTimeout(resolve, 750));

  const category = project?.category || 'Custom Project';
  const existingNames = new Set((project?.features || []).map((f) => f.name.toLowerCase().trim()));
  const pool = AI_EXTRA_SUGGESTION_POOL[category] || AI_EXTRA_SUGGESTION_POOL['Custom Project'];
  const suggestions = pool.filter((item) => !existingNames.has(item.name.toLowerCase().trim()));

  // React to latest developer feedback if present
  const feedback = (project?.demoFeedbackDraft || '').trim();
  const contextual = [];
  if (feedback) {
    const lower = feedback.toLowerCase();
    if ((lower.includes('whatsapp') || lower.includes('sms') || lower.includes('notify')) && !existingNames.has('whatsapp notifications')) {
      contextual.push({
        name: 'WhatsApp Notifications',
        category: 'Communication',
        priority: 'High',
        description: 'Instant status updates and reminders triggered via WhatsApp link or Business API.',
        whyRecommended: `Suggested based on your Screen 3 review note: "${feedback.slice(0, 72)}${feedback.length > 72 ? '…' : ''}"`,
      });
    }
    if ((lower.includes('search') || lower.includes('filter')) && !existingNames.has('smart search & quick filters')) {
      contextual.push({
        name: 'Smart Search & Quick Filters',
        category: 'Core Experience',
        priority: 'High',
        description: 'Instant client-side search bar with chip-based category and attribute filters.',
        whyRecommended: `Directly addresses your Screen 3 review feedback.`,
      });
    }
    if ((lower.includes('dark') || lower.includes('theme') || lower.includes('access')) && !existingNames.has('accessibility & dark theme')) {
      contextual.push({
        name: 'Accessibility & Dark Theme',
        category: 'UI / Content',
        priority: 'Medium',
        description: 'WCAG AA contrast controls, keyboard navigation, and optional dark appearance toggle.',
        whyRecommended: `Directly addresses your Screen 3 review feedback.`,
      });
    }
    if ((lower.includes('export') || lower.includes('pdf') || lower.includes('report') || lower.includes('invoice')) && !existingNames.has('pdf export & receipts')) {
      contextual.push({
        name: 'PDF Export & Receipts',
        category: 'Analytics & Reports',
        priority: 'High',
        description: 'Generate downloadable branded PDF summaries, receipts, or printable views.',
        whyRecommended: `Directly addresses your Screen 3 review feedback.`,
      });
    }
  }

  return [...contextual, ...suggestions].filter(
    (item, idx, arr) =>
      !existingNames.has(item.name.toLowerCase().trim()) &&
      arr.findIndex((x) => x.name.toLowerCase() === item.name.toLowerCase()) === idx
  );
}
