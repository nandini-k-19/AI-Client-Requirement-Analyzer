/**
 * Conversational AI Simulator for Screen 1 (Requirements Chat)
 * and Screen 2 (Feature Recommendations & Documentation Chat).
 *
 * NOTE FOR FUTURE BACKEND INTEGRATION:
 * All simulated LLM responses are isolated here. Replace the async
 * functions with real API calls (`POST /api/chat/requirements`,
 * `POST /api/chat/features`) returning the same response shapes.
 */

import {
  simulateRequirementsAnalysis,
  createCustomFeature,
  suggestAdditionalFeatures,
  inferFeatureCategory,
} from './analysisSimulator';
import { normalizeQuestionStatus } from './constants';
import {
  findAffectedFeaturesForRequirement,
  detectNewGapsOrConflicts,
  findRequirementConflictsForFeature,
} from './syncAnalyzer';

/**
 * Partitions project clarification questions strictly without inventing answers
 * or treating unanswered questions as confirmed.
 */
export function partitionClarificationQuestions(project) {
  const raw = project?.analysis?.clarificationQuestions || [];
  const normalized = raw.map((q) => ({
    ...q,
    normalizedStatus: normalizeQuestionStatus(q.status),
  }));

  const answered = normalized.filter((q) => q.normalizedStatus === 'Answered');
  const awaitingClient = normalized.filter(
    (q) => q.normalizedStatus === 'Awaiting Client Response'
  );
  const notApplicable = normalized.filter(
    (q) => q.normalizedStatus === 'Not Applicable'
  );
  const unanswered = normalized.filter((q) => q.normalizedStatus === 'Unanswered');

  return {
    all: normalized,
    answered,
    unanswered,
    awaitingClient,
    notApplicable,
    pendingTotal: unanswered.length + awaitingClient.length,
  };
}

const FEATURE_TOPIC_KEYWORDS = [
  { match: /pay|gateway|checkout|fee|bill/i, topic: /pay|upi|card|cod|fee|gateway/i, label: 'payment requirement' },
  { match: /order|cart/i, topic: /order|pickup|delivery/i, label: 'online ordering requirement' },
  { match: /reserv|table/i, topic: /reserv|table|booking/i, label: 'table reservation requirement' },
  { match: /login|account|portal|loyalty|parent/i, topic: /account|login|guest|loyalty|parent|otp/i, label: 'user account requirement' },
  { match: /admin|dashboard|menu_management|inventory/i, topic: /admin|staff|dashboard|manage|cms/i, label: 'admin panel requirement' },
  { match: /track/i, topic: /track|delivery|status|courier/i, label: 'order tracking requirement' },
  { match: /report|prescription|lab/i, topic: /report|prescription|pdf|privacy|hipaa/i, label: 'medical report & privacy requirement' },
  { match: /whatsapp|sms|notif/i, topic: /whatsapp|sms|notif|alert/i, label: 'notification channel requirement' },
];

/**
 * Returns an honest uncertainty label if a feature depends on an unanswered
 * or awaiting-client clarification question.
 */
export function findPendingDependencyNote(feature, pendingQuestions = []) {
  if (!feature || pendingQuestions.length === 0) return null;
  const featStr = `${feature.key || ''} ${feature.name || ''}`;

  for (const rule of FEATURE_TOPIC_KEYWORDS) {
    if (rule.match.test(featStr)) {
      const matchedQ = pendingQuestions.find((q) => rule.topic.test(q.question || ''));
      if (matchedQ) {
        return `${feature.name} is a possible feature, but the ${rule.label} has not yet been confirmed (see Q${matchedQ.number} on Screen 1).`;
      }
    }
  }
  return null;
}

function makeMsgId(prefix = 'msg') {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
}

export function createChatMessage(role, content, extras = {}) {
  return {
    id: makeMsgId(role === 'user' ? 'usr' : 'ai'),
    role,
    content,
    timestamp: new Date().toISOString(),
    ...extras,
  };
}

/**
 * Formats a structured analysis object into a natural, clean conversational AI message.
 */
export function formatAnalysisAsChatMessage(analysis, projectName = 'this project', fileNotes = []) {
  const lines = [
    `I analyzed the client requirements for **${projectName}**. *(Simulated AI Analysis — local heuristic engine)*`,
  ];

  if (fileNotes.length > 0) {
    lines.push('');
    lines.push('**Attached Files:**');
    fileNotes.forEach((n) => lines.push(`- ${n}`));
  }

  lines.push('');
  lines.push('**Clearly Stated Requirements**');
  (analysis.confirmed || []).forEach((item) => lines.push(`- ${item.text}`));

  lines.push('');
  lines.push('**Missing Requirements**');
  (analysis.missing || []).forEach((item) =>
    lines.push(`- ${item.text} *(Priority: ${item.priority})* — ${item.reason}`)
  );

  lines.push('');
  lines.push('**Unclear Requirements**');
  (analysis.unclear || []).forEach((item) =>
    lines.push(`- ${item.text} — ${item.reason}`)
  );

  lines.push('');
  lines.push('**Conflicting Requirements**');
  (analysis.conflicting || []).forEach((item) =>
    lines.push(`- ${item.text} — ${item.reason}`)
  );

  lines.push('');
  lines.push('**Assumptions to Verify**');
  (analysis.assumptions || []).forEach((a) => lines.push(`- ${a.text}`));

  lines.push('');
  lines.push('**Questions That Need Clarification**');
  (analysis.clarificationQuestions || []).forEach((q) =>
    lines.push(`${q.number}. [${q.priority}] ${q.question}`)
  );

  lines.push('');
  lines.push(
    'You can ask follow-up questions here (e.g., *"draft a message for my client"*, *"focus on payment risks"*, or *"summarize key priorities"*), paste client answers as they reply outside DevBrief, or move to **Screen 2** to discuss features and generate documentation.'
  );

  return lines.join('\n');
}

/**
 * Generates initial welcome prompt for Screen 1 when no chat exists yet.
 */
export function buildInitialRequirementWelcome(project) {
  return createChatMessage(
    'assistant',
    `Hi Developer! I'm your **Requirement Analysis Assistant** for **${project?.name || 'your project'}** (${project?.category || 'Custom Project'}).\n\nPaste or type the client's original email, WhatsApp message, or project notes below — you can also use **voice input** or attach a document. I will break down clearly stated requirements, missing gaps, ambiguities, conflicts, assumptions, and clarification questions.`
  );
}

/**
 * Processes a developer message on Screen 1 and returns an AI message + optional updated analysis.
 */
export async function generateRequirementChatReply(project, userText, attachments = [], existingChat = []) {
  const text = (userText || '').trim();
  const lower = text.toLowerCase();

  // Inspect honest attachment extraction notes
  const textExtractedParts = [];
  const fileNotes = [];
  attachments.forEach((att) => {
    if (att.extractedText) {
      textExtractedParts.push(`\n[Extracted from ${att.name}]\n${att.extractedText}`);
      fileNotes.push(`${att.name} (${att.size}) — text extracted and included in analysis.`);
    } else {
      fileNotes.push(
        `${att.name} (${att.size}) — attached as metadata only (binary content extraction requires a backend parser).`
      );
    }
  });

  const combinedInput = `${text}${textExtractedParts.join('\n')}`.trim();
  const userMessagesCount = existingChat.filter((m) => m.role === 'user').length;

  // --- DYNAMIC REQUIREMENT CRUD (Add / Edit / Remove) ---
  // Never modifies the immutable `project.originalMessage`.
  const isRemoveReq = /^(remove|delete|drop)\s+requirement\b/i.test(text);
  const isEditReq = /^(edit|update|modify|change)\s+requirement\b/i.test(text);
  const isAddReq =
    /^(add|include)\s+requirement\b/i.test(text) ||
    /^also\s+(add|need|include)\b/i.test(text) ||
    /^client\s+(later\s+)?(asked|requested|added|wants)\b/i.test(text);

  if (project.analysis && (isRemoveReq || isEditReq || isAddReq)) {
    await new Promise((resolve) => setTimeout(resolve, 450));
    const nowIso = new Date().toISOString();
    const currAnalysis = project.analysis;
    const currUpdated = [...(project.updatedRequirements || [])];
    const currConfirmed = [...(currAnalysis.confirmed || [])];
    const currMissing = [...(currAnalysis.missing || [])];
    const currConflicting = [...(currAnalysis.conflicting || [])];

    if (isAddReq) {
      const cleaned = text
        .replace(/^(add|include)\s+requirement[:\s-]*/i, '')
        .replace(/^also\s+(add|need|include)[:\s-]*/i, '')
        .replace(/^client\s+(later\s+)?(asked|requested|added|wants)\s*(for|to)?[:\s-]*/i, '')
        .trim();

      const newReq = {
        id: makeMsgId('ureq'),
        text: cleaned,
        source: 'Added dynamically via Screen 1 chat',
        priority: 'High',
        status: 'confirmed',
        addedAt: nowIso,
        updatedAt: nowIso,
      };

      const { newMissing, newConflicts } = detectNewGapsOrConflicts(cleaned, project);
      const affected = findAffectedFeaturesForRequirement(cleaned, 'added', project.features || []);

      newMissing.forEach((m) =>
        currMissing.push({ id: makeMsgId('miss'), text: m, reason: 'Triggered by newly added requirement', priority: 'High', status: 'open' })
      );
      newConflicts.forEach((c) =>
        currConflicting.push({ id: makeMsgId('cnfl'), text: c, reason: 'Triggered by newly added requirement', priority: 'High', status: 'open' })
      );

      const lines = [
        `Added new requirement *(original client message preserved unchanged)*:`,
        `- **${cleaned}**`,
      ];

      if (newMissing.length > 0) {
        lines.push('', '**Newly Identified Missing Details:**', ...newMissing.map((m) => `- ${m}`));
      }
      if (newConflicts.length > 0) {
        lines.push('', '**Potential Conflict Detected:**', ...newConflicts.map((c) => `- ${c}`));
      }
      if (affected.length > 0) {
        lines.push(
          '',
          '**Screen 2 Features Potentially Affected** *(existing decisions were NOT overwritten)*:',
          ...affected.map((a) => `- **${a.featureName}** — ${a.suggestion}`)
        );
      }

      return {
        message: createChatMessage('assistant', lines.join('\n')),
        updatedAnalysis: {
          ...currAnalysis,
          confirmed: [...currConfirmed, newReq],
          missing: currMissing,
          conflicting: currConflicting,
        },
        updatedRequirements: [...currUpdated, newReq],
        syncPatch: {
          demoOutdated: Boolean(project.documentation || project.demoConfig?.revision > 1),
          outdatedReason: `New requirement added on Screen 1: "${cleaned.slice(0, 80)}"`,
          affectedFeatures: affected,
          affectedDocSections: ['projectOverview', 'scopeOfProject', 'functionalRequirements'],
        },
        historyEntry: {
          type: 'req_added',
          action: 'Requirement Added',
          detail: cleaned.slice(0, 140),
        },
      };
    }

    if (isRemoveReq) {
      const targetText = text.replace(/^(remove|delete|drop)\s+requirement[:\s-]*/i, '').trim().toLowerCase();
      const matchFn = (item) =>
        item.text.toLowerCase().includes(targetText) ||
        targetText.split(/\s+/).filter((w) => w.length >= 4).some((w) => item.text.toLowerCase().includes(w));

      const matched = currConfirmed.find(matchFn) || currUpdated.find(matchFn);
      if (!matched) {
        return {
          message: createChatMessage(
            'assistant',
            `I couldn't match a requirement for "${targetText}". Current confirmed/updated requirements:\n\n${currConfirmed
              .map((c) => `- ${c.text}`)
              .join('\n')}`
          ),
          updatedAnalysis: null,
          historyEntry: null,
        };
      }

      const nextConfirmed = currConfirmed.filter((c) => c.id !== matched.id && c.text !== matched.text);
      const nextUpdated = currUpdated.map((r) =>
        r.id === matched.id || r.text === matched.text ? { ...r, status: 'removed', updatedAt: nowIso } : r
      );
      const affected = findAffectedFeaturesForRequirement(matched.text, 'removed', project.features || []);

      return {
        message: createChatMessage(
          'assistant',
          [
            `Removed requirement *(original client message preserved for audit)*:`,
            `- ~~${matched.text}~~`,
            ...(affected.length > 0
              ? [
                  '',
                  '**Screen 2 Features Potentially Affected** *(not automatically deleted)*:',
                  ...affected.map((a) => `- **${a.featureName}** — ${a.suggestion}`),
                ]
              : []),
          ].join('\n')
        ),
        updatedAnalysis: { ...currAnalysis, confirmed: nextConfirmed },
        updatedRequirements: nextUpdated,
        syncPatch: {
          demoOutdated: Boolean(project.documentation || project.demoConfig?.revision > 1),
          outdatedReason: `Requirement removed on Screen 1: "${matched.text.slice(0, 80)}"`,
          affectedFeatures: affected,
          affectedDocSections: ['projectOverview', 'scopeOfProject', 'functionalRequirements'],
        },
        historyEntry: {
          type: 'req_removed',
          action: 'Requirement Removed',
          detail: matched.text.slice(0, 140),
        },
      };
    }

    if (isEditReq) {
      const cleaned = text.replace(/^(edit|update|modify|change)\s+requirement[:\s-]*/i, '').trim();
      const splitMatch = cleaned.match(/^(.+?)\s+\b(?:to|into|with)\b\s+(.+)$/i);
      const findPart = (splitMatch?.[1] || cleaned).toLowerCase();
      const replacement = splitMatch?.[2]?.trim() || cleaned;

      const idx = currConfirmed.findIndex(
        (item) =>
          item.text.toLowerCase().includes(findPart) ||
          findPart.split(/\s+/).filter((w) => w.length >= 4).some((w) => item.text.toLowerCase().includes(w))
      );

      if (idx === -1) {
        return {
          message: createChatMessage(
            'assistant',
            `Please specify which requirement to update, e.g. *"Edit requirement digital menu to include dietary tags"*.`
          ),
          updatedAnalysis: null,
          historyEntry: null,
        };
      }

      const oldText = currConfirmed[idx].text;
      const nextConfirmed = currConfirmed.map((item, i) =>
        i === idx ? { ...item, text: replacement, source: 'Edited via Screen 1 chat', status: 'confirmed' } : item
      );
      const { newMissing, newConflicts } = detectNewGapsOrConflicts(replacement, project);
      const affected = findAffectedFeaturesForRequirement(replacement, 'edited', project.features || []);

      return {
        message: createChatMessage(
          'assistant',
          [
            `Updated requirement *(original client message preserved unchanged)*:`,
            `- **Before:** ${oldText}`,
            `- **After:** ${replacement}`,
            ...(newMissing.length > 0 ? ['', '**New Missing Details:**', ...newMissing.map((m) => `- ${m}`)] : []),
            ...(newConflicts.length > 0 ? ['', '**Potential Conflict:**', ...newConflicts.map((c) => `- ${c}`)] : []),
            ...(affected.length > 0
              ? [
                  '',
                  '**Screen 2 Features Potentially Affected:**',
                  ...affected.map((a) => `- **${a.featureName}** — ${a.suggestion}`),
                ]
              : []),
          ].join('\n')
        ),
        updatedAnalysis: {
          ...currAnalysis,
          confirmed: nextConfirmed,
          missing: [
            ...currMissing,
            ...newMissing.map((m) => ({ id: makeMsgId('miss'), text: m, reason: 'Added after requirement edit', priority: 'High', status: 'open' })),
          ],
          conflicting: [
            ...currConflicting,
            ...newConflicts.map((c) => ({ id: makeMsgId('cnfl'), text: c, reason: 'Added after requirement edit', priority: 'High', status: 'open' })),
          ],
        },
        updatedRequirements: [
          ...currUpdated,
          { id: makeMsgId('ureq'), text: replacement, previousText: oldText, status: 'updated', addedAt: nowIso, updatedAt: nowIso },
        ],
        syncPatch: {
          demoOutdated: Boolean(project.documentation || project.demoConfig?.revision > 1),
          outdatedReason: `Requirement edited on Screen 1: "${replacement.slice(0, 80)}"`,
          affectedFeatures: affected,
          affectedDocSections: ['projectOverview', 'scopeOfProject', 'functionalRequirements'],
        },
        historyEntry: {
          type: 'req_edited',
          action: 'Requirement Edited',
          detail: `"${oldText.slice(0, 55)}" → "${replacement.slice(0, 55)}"`,
        },
      };
    }
  }

  const shouldRunFullAnalysis =
    !project.analysis ||
    userMessagesCount === 0 ||
    text.length >= 90 ||
    textExtractedParts.length > 0 ||
    lower.includes('re-analyze') ||
    lower.includes('reanalyse') ||
    lower.includes('analyze again');

  if (shouldRunFullAnalysis) {
    // Reanalyse using immutable originalMessage + all dynamically updated requirements
    const mergedReqs = [
      project.originalMessage || '',
      ...(project.updatedRequirements || [])
        .filter((r) => r.status !== 'removed')
        .map((r) => r.text),
      combinedInput,
    ]
      .filter(Boolean)
      .join('\n');

    const analysis = await simulateRequirementsAnalysis({
      ...project,
      originalMessage: mergedReqs,
    });
    const replyText = formatAnalysisAsChatMessage(analysis, project.name, fileNotes);
    return {
      message: createChatMessage('assistant', replyText),
      updatedAnalysis: analysis,
      // Only populate originalMessage when the project started empty
      updatedOriginalMessage:
        !project.originalMessage || project.originalMessage.length < 15
          ? combinedInput
          : project.originalMessage,
      syncPatch: project.documentation
        ? {
            demoOutdated: true,
            outdatedReason: 'Requirements were reanalysed on Screen 1.',
            affectedDocSections: ['projectOverview', 'problemStatement', 'scopeOfProject'],
          }
        : null,
      historyEntry: {
        type: 'req_reanalyzed',
        action: project.analysis ? 'Requirements Reanalysed' : 'Requirement Analysis Completed',
        detail: `Analyzed updated requirements (${analysis.missing.length} missing, ${analysis.unclear.length} unclear, ${analysis.conflicting.length} conflicting).`,
      },
    };
  }

  // Contextual follow-up conversation
  await new Promise((resolve) => setTimeout(resolve, 650));

  const analysis = project.analysis;
  let reply = '';

  if (fileNotes.length > 0 && text.length < 20) {
    reply = [
      'I received your attachment:',
      ...fileNotes.map((n) => `- ${n}`),
      '',
      'Since binary PDF/DOCX/image parsing is not connected to a backend yet, please paste the key requirement text from the document if you want me to analyze its contents.',
    ].join('\n');
  } else if (lower.includes('draft') || lower.includes('email') || lower.includes('whatsapp') || lower.includes('client message') || lower.includes('send')) {
    const qs = (analysis.clarificationQuestions || [])
      .map((q) => `${q.number}. ${q.question}`)
      .join('\n');
    reply = [
      `Here is a ready-to-copy message you can share with your client outside DevBrief *(no email is sent automatically)*:`,
      '',
      `Hi, thanks for sharing your idea for **${project.name}**! Before we finalize the scope and build a demo, could you please confirm a few quick details?`,
      '',
      qs,
      '',
      'Once confirmed, we will share the finalized feature list and interactive demo for your review.',
    ].join('\n');
  } else if (lower.includes('conflict')) {
    reply = [
      '**Conflicting Requirements Identified:**',
      ...(analysis.conflicting || []).map((c) => `- ${c.text} — ${c.reason}`),
      '',
      'Tip: Resolving these conflicts before Screen 2 prevents building features that contradict the desired user experience.',
    ].join('\n');
  } else if (lower.includes('missing') || lower.includes('gap')) {
    reply = [
      '**Missing Requirements to Clarify:**',
      ...(analysis.missing || []).map((m) => `- [${m.priority}] ${m.text} — ${m.reason}`),
    ].join('\n');
  } else if (lower.includes('question')) {
    reply = [
      '**Clarification Questions:**',
      ...(analysis.clarificationQuestions || []).map((q) => `${q.number}. [${q.priority}] ${q.question}`),
    ].join('\n');
  } else if (lower.includes('summary') || lower.includes('summarize')) {
    reply = [
      `**Summary for ${project.name}:**`,
      `- Clearly stated: ${analysis.confirmed?.length || 0} item(s)`,
      `- Missing: ${analysis.missing?.length || 0} item(s)`,
      `- Unclear: ${analysis.unclear?.length || 0} item(s)`,
      `- Conflicting: ${analysis.conflicting?.length || 0} item(s)`,
      `- Estimated clarity score: **${analysis.clarityScore}%**`,
      '',
      'When you are ready, click **Screen 2 – Recommendations & Documentation** in the top navigation to discuss features and prepare the final project document.',
    ].join('\n');
  } else if (
    lower.includes('client said') ||
    lower.includes('client confirmed') ||
    lower.includes('confirmed') ||
    lower.includes('answer:') ||
    lower.includes('yes ')
  ) {
    // Record follow-up clarification note into confirmed requirements
    const nextConfirmed = [
      ...(analysis.confirmed || []),
      {
        id: makeMsgId('conf'),
        text: text,
        source: 'Recorded from developer follow-up in Screen 1 chat',
        priority: 'High',
        status: 'confirmed',
      },
    ];
    return {
      message: createChatMessage(
        'assistant',
        `Got it — I've added that clarification to the project's confirmed requirements:\n\n- ${text}\n\nLet me know if there are any other client replies, or switch to **Screen 2** to review recommended features and generate documentation.`
      ),
      updatedAnalysis: {
        ...analysis,
        confirmed: nextConfirmed,
        clarityScore: Math.min(96, (analysis.clarityScore || 65) + 6),
      },
      historyEntry: {
        type: 'analysis',
        action: 'Client Clarification Noted',
        detail: text.slice(0, 140),
      },
    };
  } else {
    reply = [
      `Thanks for the follow-up on **${project.name}**. Based on our current analysis:`,
      `- **${analysis.missing?.length || 0} missing** and **${analysis.unclear?.length || 0} unclear** requirements remain open for confirmation.`,
      `- You can paste the client's response directly here (e.g., *"Client confirmed: support UPI and table reservations"*), ask me to *"draft a client message"*, or *"summarize conflicts"*.`,
      '',
      fileNotes.length > 0 ? fileNotes.map((n) => `- ${n}`).join('\n') : '',
      'When ready, move to **Screen 2 – Recommendations & Documentation** to finalize features and generate the project brief.',
    ]
      .filter(Boolean)
      .join('\n');
  }

  return {
    message: createChatMessage('assistant', reply),
    updatedAnalysis: null,
    historyEntry: null,
  };
}

// ============================================================
// SCREEN 2 — CONVERSATIONAL FEATURE RECOMMENDATIONS
// ============================================================

const DEPENDENCY_MAP = {
  online_ordering: 'Menu Catalog, Shopping Cart state, Online Payments (or COD), and Order Status notifications.',
  online_payments: 'SSL/HTTPS domain, Payment Gateway merchant account (Razorpay/Stripe), Webhook verification, and Order table.',
  order_tracking: 'Online Ordering backend status pipeline and real-time polling/WebSocket or SMS/WhatsApp alerts.',
  table_reservations: 'Availability slots database, Party-size rules, Admin capacity view, and Booking confirmation alerts.',
  customer_login: 'Secure password hashing or OTP auth, JWT/session middleware, and User Profile database table.',
  admin_dashboard: 'Role-Based Access Control (RBAC), authenticated Admin route guards, and CRUD API endpoints.',
  shopping_cart: 'Product Catalog variants/pricing, Persistent cart storage, and Tax/shipping calculation logic.',
  payment_gateway: 'Shopping Cart totals, Server-side order verification, and Refund/idempotency handling.',
  appointment_booking: 'Doctor Directory, Shift/Leave calendar slots, and Conflict-free booking transactions.',
  lab_reports: 'Secure Patient Login, Private encrypted file storage, and Audit logging.',
};

function findFeatureMatch(features, queryText) {
  const lower = queryText.toLowerCase();
  // Exact/substring match by name or significant words
  let best = null;
  let bestScore = 0;

  features.forEach((f) => {
    const fname = f.name.toLowerCase();
    if (lower.includes(fname)) {
      const score = fname.length + 20;
      if (score > bestScore) {
        best = f;
        bestScore = score;
      }
      return;
    }
    const words = fname
      .split(/[^a-z0-9]+/)
      .filter((w) => w.length >= 4 && !['with', 'from', 'user', 'page', 'mode', 'data', 'management'].includes(w));
    const matches = words.filter((w) => lower.includes(w));
    if (matches.length > 0) {
      const score = matches.join('').length;
      if (score > bestScore) {
        best = f;
        bestScore = score;
      }
    }
  });

  return best;
}

function titleCase(str) {
  return str
    .trim()
    .split(/\s+/)
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(' ');
}

export function buildInitialFeatureWelcome(project) {
  const features = project?.features || [];
  const accepted = features.filter((f) => f.status === 'accepted');
  const recommended = accepted.length > 0 ? accepted : features;
  const qStats = partitionClarificationQuestions(project);
  const pendingQs = [...qStats.unanswered, ...qStats.awaitingClient];

  const lines = [
    `Based on the available information for **${project?.name || 'your project'}** (${project?.category || 'Custom Project'}), here are the feature recommendations.`,
  ];

  // Explicitly report clarification context (never treating unanswered items as confirmed)
  if (qStats.all.length > 0) {
    lines.push('');
    lines.push('**Requirement Context Received from Screen 1:**');
    lines.push(`- Original requirements: "${(project.originalMessage || 'Not provided').slice(0, 140)}${(project.originalMessage || '').length > 140 ? '…' : ''}"`);
    lines.push(`- Answered clarifications: **${qStats.answered.length}**`);
    if (pendingQs.length > 0) {
      lines.push(
        `- Unanswered / pending clarifications: **${qStats.unanswered.length} unanswered**${
          qStats.awaitingClient.length > 0
            ? `, **${qStats.awaitingClient.length} awaiting client response**`
            : ''
        } *(not treated as confirmed)*`
      );
    }
  }

  lines.push('');
  lines.push('**Feature Recommendations:**');
  recommended.forEach((f, idx) => {
    const depNote = findPendingDependencyNote(f, pendingQs);
    if (depNote) {
      lines.push(
        `${idx + 1}. **${f.name}** *(Pending Clarification)* — ${f.description} *Note: ${depNote}*`
      );
    } else {
      lines.push(`${idx + 1}. **${f.name}** *(${f.priority})* — ${f.description}`);
    }
  });

  if (pendingQs.length > 0) {
    lines.push('');
    lines.push(
      `> **Important:** ${pendingQs.length} clarification question(s) are still unanswered or awaiting client response. Recommendations marked *Pending Clarification* are possibilities only and may change once you answer those questions on **Screen 1**.`
    );
  }

  lines.push('');
  lines.push('Tell me naturally how you want to adjust this list:');
  lines.push('- *"Add online ordering"* or *"Add WhatsApp order confirmation"*');
  lines.push('- *"Remove customer login"*');
  lines.push('- *"Modify table reservations so customers can select their preferred time slot"*');
  lines.push('- *"Suggest additional security features"*');
  lines.push('- *"What depends on unanswered questions?"*');
  lines.push('');
  lines.push('When ready, click **Generate Project Documentation** above.');

  return createChatMessage('assistant', lines.join('\n'));
}

/**
 * Natural-language feature manager for Screen 2.
 * Supports: add, remove, modify/update, suggest, security ideas,
 * explain/why, dependencies, and list/summary.
 */
export async function generateFeatureChatReply(project, userText) {
  await new Promise((resolve) => setTimeout(resolve, 600));

  const text = (userText || '').trim();
  const lower = text.toLowerCase();
  const features = [...(project.features || [])];
  const qStats = partitionClarificationQuestions(project);
  const pendingQs = [...qStats.unanswered, ...qStats.awaitingClient];

  // 0. ASK ABOUT UNANSWERED / PENDING CLARIFICATION DEPENDENCIES
  if (lower.includes('unanswered') || lower.includes('missing info') || lower.includes('awaiting') || lower.includes('may change')) {
    if (pendingQs.length === 0) {
      return {
        message: createChatMessage(
          'assistant',
          'All clarification questions from **Screen 1** are currently answered or marked Not Applicable. None of your recommendations are flagged as dependent on missing answers.'
        ),
        updatedFeatures: null,
        historyEntry: null,
      };
    }

    const impacted = features
      .map((f) => ({ feature: f, note: findPendingDependencyNote(f, pendingQs) }))
      .filter((x) => x.note);

    return {
      message: createChatMessage(
        'assistant',
        [
          `There are **${pendingQs.length} unresolved clarification question(s)** (${qStats.unanswered.length} unanswered, ${qStats.awaitingClient.length} awaiting client response). I am **not** assuming answers for any of them:`,
          '',
          ...pendingQs.map(
            (q) => `- **Q${q.number}** *[${q.normalizedStatus}${q.unknown ? ' · Unknown' : ''}]*: ${q.question}`
          ),
          '',
          impacted.length > 0
            ? '**Features that may change after clarification:**\n' +
              impacted.map((x) => `- ${x.note}`).join('\n')
            : 'No current feature explicitly matched a pending question, though requirements may still shift once answered.',
          '',
          'You can return to **Screen 1 – Requirements** anytime to record answers as they arrive.',
        ].join('\n')
      ),
      updatedFeatures: null,
      historyEntry: null,
    };
  }

  // 1. SUGGEST SECURITY FEATURES
  if (lower.includes('security') && (lower.includes('suggest') || lower.includes('recommend') || lower.includes('add') || lower.includes('more') || lower.includes('need'))) {
    const securityIdeas = [
      {
        name: 'Two-Factor Authentication (2FA / OTP)',
        category: 'Security & Compliance',
        priority: 'High',
        description: 'Require optional OTP or authenticator verification for admin and sensitive user accounts.',
        whyRecommended: 'Protects administrative panels and personal data against stolen passwords.',
      },
      {
        name: 'Rate Limiting & Bot Protection',
        category: 'Security & Compliance',
        priority: 'High',
        description: 'Throttle suspicious API bursts and add honeypot/CAPTCHA-ready validation on public forms.',
        whyRecommended: 'Prevents spam submissions, brute-force logins, and unexpected server spikes.',
      },
      {
        name: 'Audit Logs & Role Access Matrix',
        category: 'Security & Compliance',
        priority: 'High',
        description: 'Record timestamped admin actions, edits, and strict role-based API authorization checks.',
        whyRecommended: 'Improves traceability and stops unauthorized privilege escalation.',
      },
    ];

    if (lower.includes('add')) {
      const existingNames = new Set(features.map((f) => f.name.toLowerCase()));
      const newlyAdded = securityIdeas
        .filter((s) => !existingNames.has(s.name.toLowerCase()))
        .map((s) =>
          createCustomFeature({
            name: s.name,
            description: s.description,
            category: s.category,
            whyRecommended: s.whyRecommended,
            priority: s.priority,
            status: 'accepted',
            isCustom: false,
          })
        );

      return {
        message: createChatMessage(
          'assistant',
          newlyAdded.length > 0
            ? `I added **${newlyAdded.length} security feature(s)** to your project:\n\n${newlyAdded
                .map((f) => `- **${f.name}** — ${f.description}`)
                .join('\n')}`
            : 'Those recommended security features are already included in your project list.'
        ),
        updatedFeatures: newlyAdded.length > 0 ? [...features, ...newlyAdded] : null,
        historyEntry:
          newlyAdded.length > 0
            ? {
                type: 'feature_added',
                action: 'Security Features Added',
                detail: `Added ${newlyAdded.map((f) => f.name).join(', ')} via Screen 2 chat.`,
              }
            : null,
      };
    }

    return {
      message: createChatMessage(
        'assistant',
        [
          'Here are additional **security recommendations** tailored to this project:',
          '',
          ...securityIdeas.map((s, i) => `${i + 1}. **${s.name}** — ${s.description}`),
          '',
          'Say *"Add security features"* or add any single one by name (e.g., *"Add rate limiting"*).',
        ].join('\n')
      ),
      updatedFeatures: null,
      historyEntry: null,
    };
  }

  // 2. SUGGEST MORE / ADDITIONAL FEATURES
  if (lower.includes('suggest') || lower.includes('more feature') || lower.includes('what else') || lower.includes('recommend more')) {
    const suggestions = await suggestAdditionalFeatures(project);
    if (suggestions.length === 0) {
      return {
        message: createChatMessage(
          'assistant',
          `You already cover all preset AI suggestions for **${project.category}**. Feel free to name any custom feature you'd like to add (for example: *"Add gift voucher checkout"*).`
        ),
        updatedFeatures: null,
        historyEntry: null,
      };
    }
    return {
      message: createChatMessage(
        'assistant',
        [
          `Here are additional AI-suggested features for **${project.name}**:`,
          '',
          ...suggestions.map((s, i) => `${i + 1}. **${s.name}** *(${s.category} · ${s.priority})* — ${s.description}`),
          '',
          `Say *"Add [feature name]"* to include any of these in your accepted feature list.`,
        ].join('\n')
      ),
      updatedFeatures: null,
      historyEntry: null,
    };
  }

  // 3. DEPENDENCIES
  if (lower.includes('depend')) {
    const target = findFeatureMatch(features, text);
    if (target) {
      const deps =
        DEPENDENCY_MAP[target.key] ||
        'Core authentication/session context, backend API validation, database persistence, and responsive UI components.';
      return {
        message: createChatMessage(
          'assistant',
          `**Dependencies for ${target.name}:**\n\n- ${deps}\n\nLet me know if you want to add or modify any related module.`
        ),
        updatedFeatures: null,
        historyEntry: null,
      };
    }
    return {
      message: createChatMessage(
        'assistant',
        'Which feature would you like dependency details for? For example: *"What are the dependencies for online ordering?"*'
      ),
      updatedFeatures: null,
      historyEntry: null,
    };
  }

  // 4. EXPLAIN / WHY / IMPLEMENTATION SUGGESTIONS
  if (lower.includes('implement') || lower.includes('how to build') || lower.includes('architecture for')) {
    const target = findFeatureMatch(features, text);
    const title = target ? target.name : 'this feature';
    return {
      message: createChatMessage(
        'assistant',
        [
          `**Implementation Suggestion for ${title}:**`,
          `1. **Frontend UI:** Build a modular React component with clean Tailwind states (loading, empty, validation, success).`,
          `2. **State / API Layer:** Isolate async calls behind a service module (` + '`src/services/`' + `) so mock data swaps cleanly to a backend API.`,
          `3. **Database & Validation:** Validate payloads server-side, store timestamps, and enforce role-based checks where applicable.`,
          `4. **Testing:** Verify mobile responsiveness, invalid inputs, and error recovery before shipping.`,
          target ? `\n*Dependencies:* ${DEPENDENCY_MAP[target.key] || 'Shared auth/session context and backend persistence.'}` : '',
        ]
          .filter(Boolean)
          .join('\n')
      ),
      updatedFeatures: null,
      historyEntry: null,
    };
  }

  if (lower.startsWith('why') || lower.includes('explain')) {
    const target = findFeatureMatch(features, text);
    if (target) {
      return {
        message: createChatMessage(
          'assistant',
          `**${target.name}** *(${target.priority})*\n\n- **What it does:** ${target.description}\n- **Why recommended:** ${target.whyRecommended}`
        ),
        updatedFeatures: null,
        historyEntry: null,
      };
    }
  }

  // 5. REMOVE / DELETE / DROP FEATURE
  if (/^(remove|delete|drop|exclude|skip|disable)\b/i.test(text) || lower.includes('remove ') || lower.includes('delete ') || lower.includes('drop ')) {
    const target = findFeatureMatch(features, text);
    if (target) {
      const updated = features.map((f) =>
        f.id === target.id ? { ...f, status: 'rejected' } : f
      );
      const conflicts = findRequirementConflictsForFeature(target, 'removed', project);
      return {
        message: createChatMessage(
          'assistant',
          [
            `**${target.name}** has been removed from your accepted project features.`,
            ...(conflicts.length > 0
              ? [
                  '',
                  '**Warning — Possible Conflict with Screen 1:**',
                  ...conflicts.map((c) => `- ${c}`),
                  '*The original client message was NOT modified.*',
                ]
              : []),
            '',
            `Say *"Add ${target.name}"* anytime if you want to bring it back.`,
          ].join('\n')
        ),
        updatedFeatures: updated,
        conflicts,
        historyEntry: {
          type: 'feature_removed',
          action: 'Feature Removed (Chat)',
          detail: `Removed "${target.name}" via Screen 2 conversation.`,
        },
      };
    }
    return {
      message: createChatMessage(
        'assistant',
        `I couldn't find a matching feature to remove. Current accepted features: ${features
          .filter((f) => f.status === 'accepted')
          .map((f) => f.name)
          .join(', ') || 'None yet'}.`
      ),
      updatedFeatures: null,
      historyEntry: null,
    };
  }

  // 6. MODIFY / UPDATE / CHANGE FEATURE
  if (/^(modify|update|change|edit|extend|enhance)\b/i.test(text) || lower.includes(' so that ') || lower.includes(' so customers ')) {
    const target = findFeatureMatch(features, text);
    if (target) {
      const detailMatch = text.match(/\b(?:so that|so|to include|to allow|with|to)\s+(.+)/i);
      const addedDetail = detailMatch?.[1]?.trim();
      const nextDescription = addedDetail
        ? `${target.description.replace(/\.$/, '')}. Updated requirement: ${addedDetail.replace(/\.$/, '')}.`
        : `${target.description} (${text})`;

      const updated = features.map((f) =>
        f.id === target.id ? { ...f, description: nextDescription, status: 'accepted' } : f
      );

      return {
        message: createChatMessage(
          'assistant',
          `The **${target.name}** feature has been updated:\n\n> ${nextDescription}\n\nClick **Generate Project Documentation** (or **Update Documentation**) when you're ready to reflect this change in the final brief.`
        ),
        updatedFeatures: updated,
        historyEntry: {
          type: 'feature_edited',
          action: 'Feature Modified (Chat)',
          detail: `Updated "${target.name}" — ${addedDetail || text.slice(0, 100)}.`,
        },
      };
    }
  }

  // 7. ADD / INCLUDE FEATURE
  if (/^(add|include|enable|restore|keep|bring back|we need)\b/i.test(text) || lower.startsWith('please add ')) {
    const existing = findFeatureMatch(features, text);
    if (existing) {
      if (existing.status === 'accepted') {
        return {
          message: createChatMessage(
            'assistant',
            `**${existing.name}** is already included in your accepted features.`
          ),
          updatedFeatures: null,
          historyEntry: null,
        };
      }
      const updated = features.map((f) =>
        f.id === existing.id ? { ...f, status: 'accepted' } : f
      );
      const depNote = findPendingDependencyNote(existing, pendingQs);
      return {
        message: createChatMessage(
          'assistant',
          `**${existing.name}** has been added to your project features.${
            depNote ? `\n\n> *Pending Clarification:* ${depNote}` : ''
          }`
        ),
        updatedFeatures: updated,
        historyEntry: {
          type: 'feature_added',
          action: 'Feature Accepted (Chat)',
          detail: `Re-added "${existing.name}" to accepted scope via Screen 2 chat.`,
        },
      };
    }

    // Create a brand new custom feature from natural language
    const cleaned = text
      .replace(/^(please\s+)?(add|include|enable|we need)\s+(a|an|the)?\s*/i, '')
      .replace(/\.$/, '')
      .trim();

    const parts = cleaned.split(/\s+(?:with|for|so that|that|to)\s+/i);
    const featName = titleCase(parts[0] || cleaned).slice(0, 48);
    const featDesc =
      parts.length > 1
        ? `${featName} — supporting ${parts.slice(1).join(' ')}.`
        : `${featName} integrated cleanly into the ${project.category.toLowerCase()} experience.`;

    const newFeat = createCustomFeature({
      name: featName,
      description: featDesc,
      category: inferFeatureCategory('', featName),
      whyRecommended: 'Requested directly by the developer in Screen 2 conversation.',
      priority: 'Medium',
      status: 'accepted',
      isCustom: true,
    });

    const conflicts = findRequirementConflictsForFeature(newFeat, 'added', project);
    return {
      message: createChatMessage(
        'assistant',
        [
          `**${newFeat.name}** has been added to your project features *(${newFeat.category})*.`,
          '',
          `- **Description:** ${newFeat.description}`,
          ...(conflicts.length > 0
            ? [
                '',
                '**Warning — Possible Conflict with Screen 1:**',
                ...conflicts.map((c) => `- ${c}`),
                '*The original client message was NOT modified.*',
              ]
            : []),
        ].join('\n')
      ),
      updatedFeatures: [newFeat, ...features],
      conflicts,
      historyEntry: {
        type: 'feature_added',
        action: 'Custom Feature Added (Chat)',
        detail: `Added "${newFeat.name}" [${newFeat.category}] via Screen 2 chat.`,
      },
    };
  }

  // 8. LIST / SHOW FEATURES
  if (lower.includes('show') || lower.includes('list') || lower.includes('current') || lower.includes('accepted') || lower.includes('summary')) {
    const accepted = features.filter((f) => f.status === 'accepted');
    const rejected = features.filter((f) => f.status === 'rejected');
    return {
      message: createChatMessage(
        'assistant',
        [
          `**Current Accepted Features (${accepted.length})**`,
          ...(accepted.length > 0
            ? accepted.map((f, i) => `${i + 1}. **${f.name}** *(${f.category || 'Core'})* — ${f.description}`)
            : ['None accepted yet. Tell me what to add!']),
          rejected.length > 0
            ? `\n**Removed / Excluded (${rejected.length}):** ${rejected.map((f) => f.name).join(', ')}`
            : '',
        ]
          .filter(Boolean)
          .join('\n')
      ),
      updatedFeatures: null,
      historyEntry: null,
    };
  }

  // Default helpful conversational response
  return {
    message: createChatMessage(
      'assistant',
      `I can update your feature list for **${project.name}** directly through chat. Try saying:\n\n- *"Add online ordering"* or *"Add dark mode"*\n- *"Remove customer login"*\n- *"Modify table booking so customers can choose their preferred time"*\n- *"Suggest additional security features"*\n- *"Show current features"*`
    ),
    updatedFeatures: null,
    historyEntry: null,
  };
}
