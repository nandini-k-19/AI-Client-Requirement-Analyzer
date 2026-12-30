/**
 * Pure cross-screen synchronization & impact analyzer.
 * Detects affected features, requirement/feature conflicts, and
 * newly introduced gaps WITHOUT silently overwriting developer choices
 * or mutating the immutable original client message.
 */

const STOP_WORDS = new Set([
  'with', 'from', 'that', 'this', 'have', 'should', 'would', 'could', 'need',
  'needs', 'want', 'wants', 'like', 'make', 'page', 'site', 'website', 'user',
  'users', 'client', 'project', 'feature', 'features', 'requirement', 'requirements',
  'system', 'support', 'allow', 'using', 'into', 'also', 'more', 'only', 'very',
  'must', 'will', 'about', 'there', 'their', 'they', 'when', 'where', 'what',
  'which', 'been', 'being', 'such', 'some', 'many', 'much', 'then', 'than',
]);

function extractKeywords(text = '') {
  return Array.from(
    new Set(
      text
        .toLowerCase()
        .split(/[^a-z0-9]+/)
        .filter((w) => w.length >= 4 && !STOP_WORDS.has(w))
    )
  );
}

/**
 * Given a requirement edit/add/remove in Screen 1, identifies existing Screen 2
 * features that may be impacted and suggests an action (Add / Modify / Remove).
 */
export function findAffectedFeaturesForRequirement(reqText = '', actionType = 'added', features = []) {
  const keywords = extractKeywords(reqText);
  const lower = reqText.toLowerCase();
  const affected = [];

  features.forEach((feat) => {
    const haystack = `${feat.name} ${feat.description} ${feat.key || ''} ${feat.category || ''}`.toLowerCase();
    const matched = keywords.filter((kw) => haystack.includes(kw));

    // Topic aliases for richer match accuracy
    const topicHit =
      (/pay|upi|card|razorpay|stripe|cod|checkout/.test(lower) && /pay|checkout|order|fee/.test(haystack)) ||
      (/login|account|auth|otp|sign/.test(lower) && /login|account|portal|role/.test(haystack)) ||
      (/book|reserv|slot|time/.test(lower) && /reserv|appoint|book|timetable/.test(haystack)) ||
      (/order|cart|delivery|pickup/.test(lower) && /order|cart|track/.test(haystack)) ||
      (/admin|dashboard|staff|manage/.test(lower) && /admin|dashboard|manage|inventory|roster/.test(haystack)) ||
      (/whatsapp|sms|notif|alert|email/.test(lower) && /notif|feedback|review|notice|lead|whatsapp/.test(haystack)) ||
      (/report|pdf|export|invoice|analytics/.test(lower) && /report|analytics|result|audit/.test(haystack));

    if (matched.length > 0 || topicHit) {
      let suggestion = 'Modify feature description on Screen 2 to reflect this change.';
      if (actionType === 'removed') {
        suggestion = `Consider removing "${feat.name}" on Screen 2 if it is no longer required.`;
      } else if (actionType === 'added' && feat.status !== 'accepted') {
        suggestion = `Consider adding/accepting "${feat.name}" on Screen 2.`;
      } else if (lower.includes('no ') || lower.includes('without ') || lower.includes('disable ') || lower.includes("don't")) {
        suggestion = `Review removing "${feat.name}" on Screen 2 — requirement may exclude it.`;
      }

      affected.push({
        featureId: feat.id,
        featureName: feat.name,
        currentStatus: feat.status,
        suggestion,
      });
    }
  });

  return affected;
}

/**
 * Checks whether a newly added or edited requirement introduces new missing
 * details or contradictions against existing requirements/assumptions.
 */
export function detectNewGapsOrConflicts(reqText = '', project = {}) {
  const lower = reqText.toLowerCase();
  const existingText = [
    project.originalMessage || '',
    ...(project.updatedRequirements || []).map((r) => r.text),
    ...(project.analysis?.confirmed || []).map((c) => c.text),
  ]
    .join(' ')
    .toLowerCase();

  const newMissing = [];
  const newConflicts = [];

  if (/pay|payment|upi|stripe|razorpay|multi-currency/.test(lower)) {
    newMissing.push('Confirm supported payment gateways, refund rules, and tax/currency handling.');
  }
  if (/whatsapp|sms/.test(lower)) {
    newMissing.push('Confirm automated WhatsApp/SMS API provider vs. manual click-to-chat links.');
  }
  if (/multilingual|hindi|tamil|spanish|language|translation/.test(lower)) {
    newMissing.push('List exact target languages and who supplies translated copy.');
  }
  if (/mobile app|android|ios|native/.test(lower)) {
    newConflicts.push('Native mobile app request may conflict with the initial web-only assumption — confirm Phase 1 platform.');
  }
  if (/no login|guest only|no account|without login/.test(lower) && /loyalty|history|dashboard|saved address|personal|profile/.test(existingText)) {
    newConflicts.push('Guest-only / no-login requirement conflicts with persistent accounts, loyalty points, or saved history.');
  }
  if (/simple|minimal|unclutter/.test(existingText) && /erp|multi-level|marketplace|analytics|inventory/.test(lower)) {
    newConflicts.push('Complex module added while existing requirement emphasizes a minimal/simple interface — consider phasing.');
  }

  return { newMissing, newConflicts };
}

/**
 * When a feature is added, removed, or modified in Screen 2, checks whether
 * that action conflicts with explicit Screen 1 requirements (without editing originalMessage).
 */
export function findRequirementConflictsForFeature(feature, actionType = 'added', project = {}) {
  if (!feature) return [];
  const featNameLower = (feature.name || '').toLowerCase();
  const confirmedTexts = [
    ...(project.analysis?.confirmed || []).map((c) => ({ text: c.text, source: 'Screen 1 requirement' })),
    ...(project.updatedRequirements || [])
      .filter((r) => r.status !== 'removed')
      .map((r) => ({ text: r.text, source: 'Updated requirement' })),
  ];

  const conflicts = [];

  confirmedTexts.forEach((req) => {
    const r = req.text.toLowerCase();
    // Removing a feature that was explicitly requested
    if (actionType === 'removed') {
      const words = extractKeywords(feature.name);
      if (words.some((w) => r.includes(w))) {
        conflicts.push(
          `Removing "${feature.name}" may conflict with ${req.source}: "${req.text}"`
        );
      }
    }
    // Adding login/accounts when client said guest-only / no login
    if (
      actionType === 'added' &&
      /login|account|signup|sign-up/.test(featNameLower) &&
      /no login|guest only|no sign-up|without account/.test(r)
    ) {
      conflicts.push(
        `Adding "${feature.name}" may conflict with ${req.source}: "${req.text}"`
      );
    }
    // Adding online ordering/payments when client explicitly asked for view-only/menu-only
    if (
      actionType === 'added' &&
      /order|payment|checkout/.test(featNameLower) &&
      /menu only|view only|no online order|no payment/.test(r)
    ) {
      conflicts.push(
        `Adding "${feature.name}" may conflict with ${req.source}: "${req.text}"`
      );
    }
  });

  return Array.from(new Set(conflicts));
}
