/**
 * Generates the exact 11-section editable project documentation on Screen 2
 * strictly from confirmed requirements and accepted features.
 */

const CATEGORY_META = {
  'Restaurant Website': {
    stack:
      '• Frontend: React.js 18, Vite 6, Tailwind CSS 3, Lucide React\n• Backend: Node.js / Express REST API (future integration)\n• Database: PostgreSQL or MongoDB for menu, orders & reservations\n• Payments: Razorpay / Stripe SDK (if online ordering is accepted)',
    architecture:
      'Client Browser (React SPA) → API Gateway / REST Endpoints → Business Services (Menu, Ordering, Reservations, Auth) → Relational/Document DB + Cloud Asset Storage + Payment Webhooks.',
    database:
      '• users (id, name, phone, email, role, created_at)\n• menu_items (id, name, category, price, available, description)\n• orders (id, user_id, items_json, total_amount, status, created_at)\n• reservations (id, guest_name, date, time_slot, party_size, status)',
    nfr: [
      'Mobile-first load time under 2.5 seconds on 4G connections.',
      'WCAG AA contrast and keyboard-accessible navigation.',
      'HTTPS encryption and tokenized payment checkout (no raw card storage).',
      '99.9% uptime SLA during peak weekend dining hours.',
    ],
  },
  'E-commerce Website': {
    stack:
      '• Frontend: React.js 18, Vite 6, Tailwind CSS 3, Lucide React\n• Backend: Node.js / Express API (future integration)\n• Database: PostgreSQL relational inventory & order store\n• Payments & Shipping: Razorpay/Stripe webhooks + Courier API',
    architecture:
      'React Storefront → REST/GraphQL API → Catalog, Cart, Inventory & Payment Services → ACID PostgreSQL DB + Object Storage for product photos + Async Email/SMS Workers.',
    database:
      '• products (id, sku, name, category, price, stock_qty, metadata)\n• customers (id, email, phone, loyalty_points, created_at)\n• carts (id, session_id, customer_id, items_json, updated_at)\n• orders (id, customer_id, total, payment_status, shipment_status)',
    nfr: [
      'Sub-2 second catalog filter & search response times.',
      'Idempotent checkout and atomic stock decrement to prevent overselling.',
      'Responsive thumb-friendly mobile checkout.',
      'Daily encrypted backups and invoice archiving.',
    ],
  },
  'College Management System': {
    stack:
      '• Frontend: React.js 18, Vite 6, Tailwind CSS 3, Recharts\n• Backend: Node.js / Express or Django REST API\n• Database: PostgreSQL with strict RBAC middleware\n• Exports: jsPDF / server-side marksheet generator',
    architecture:
      'Role-Based React Portal (Student/Faculty/Admin) → Auth & RBAC Middleware → Academic Services (Attendance, Grading, Timetables) → PostgreSQL DB + Audit Log Store.',
    database:
      '• users (id, email, role, department_id, password_hash)\n• students (id, roll_no, branch, semester, guardian_contact)\n• attendance (id, student_id, subject_id, date, present)\n• results (id, student_id, subject_id, internal, external, grade)',
    nfr: [
      'Strict Role-Based Access Control (RBAC) audited on every route.',
      'Salted password hashing (bcrypt/Argon2) and session expiration.',
      'Handles peak exam-result publication traffic smoothly.',
      'Exportable PDF/CSV reports for institutional compliance.',
    ],
  },
  'Hospital Management System': {
    stack:
      '• Frontend: React.js 18, Vite 6, Tailwind CSS 3\n• Backend: Secure Node.js REST API\n• Database: Encrypted PostgreSQL + private document storage\n• Auth: OTP/2FA verification for medical records',
    architecture:
      'Public Clinic Pages & Authenticated Patient/Doctor Portals → TLS + Auth/OTP Gateway → Appointment & Records Services → Encrypted DB + Private S3-compatible Report Storage.',
    database:
      '• patients (id, name, phone, dob, medical_ref)\n• doctors (id, name, specialty, fee, schedule_json)\n• appointments (id, patient_id, doctor_id, slot_time, status)\n• reports (id, patient_id, file_url, uploaded_by, accessed_at)',
    nfr: [
      'Privacy-first encryption in transit (TLS) and at rest.',
      'Immutable audit logs tracking every report access.',
      'Zero double-booking slot concurrency protection.',
      'Prominent 24/7 emergency access across mobile and desktop.',
    ],
  },
  default: {
    stack:
      '• Frontend: React.js 18, Vite 6, Tailwind CSS 3, Lucide React\n• Backend: Node.js / Express REST API (future integration)\n• Database: PostgreSQL / MongoDB depending on data relations\n• Hosting: Static CDN frontend + containerized API service',
    architecture:
      'Responsive React SPA → REST API Layer → Modular Feature Services + Auth Middleware → Persistent Database + Logging & Backup Pipeline.',
    database:
      '• users (id, name, email, role, created_at)\n• projects_or_items (id, owner_id, title, status, payload_json)\n• activity_logs (id, actor_id, action, detail, created_at)',
    nfr: [
      'Fast page loads (< 2.5s) across desktop, tablet, and mobile.',
      'WCAG AA contrast and keyboard-friendly navigation.',
      'Input validation, HTTPS, and role-protected admin endpoints.',
      'Automated daily backups and structured error monitoring.',
    ],
  },
};

export const DOCUMENTATION_SECTIONS = [
  { key: 'projectOverview', label: '1. Project Overview', rows: 4 },
  { key: 'problemStatement', label: '2. Problem Statement', rows: 3 },
  { key: 'projectObjectives', label: '3. Project Objectives', rows: 4 },
  { key: 'scopeOfProject', label: '4. Scope of the Project', rows: 5 },
  { key: 'functionalRequirements', label: '5. Functional Requirements', rows: 6 },
  { key: 'nonFunctionalRequirements', label: '6. Non-Functional Requirements', rows: 4 },
  { key: 'recommendedFeatures', label: '7. Recommended Features', rows: 5 },
  { key: 'technologyStack', label: '8. Technology Stack', rows: 4 },
  { key: 'systemArchitecture', label: '9. System Architecture', rows: 4 },
  { key: 'databaseRequirements', label: '10. Database Requirements', rows: 5 },
  { key: 'developmentAndTestingPlan', label: '11. Development and Testing Plan', rows: 5 },
];

export function generateDocumentation(project, options = {}) {
  const { isAutoDraft = false } = options;
  const acceptedFeatures = (project.features || []).filter((f) => f.status === 'accepted');
  const pendingFeatures = (project.features || []).filter((f) => f.status === 'pending' || f.status === 'clarify');
  const rejectedFeatures = (project.features || []).filter((f) => f.status === 'rejected');
  const confirmedReqs = (project.analysis?.confirmed || []).map((r) => r.text);
  const unverifiedAssumptions = (project.analysis?.assumptions || [])
    .filter((a) => !a.verified)
    .map((a) => a.text);

  const rawQuestions = project.analysis?.clarificationQuestions || [];
  const unresolvedQuestions = rawQuestions.filter((q) => {
    const s = q.status || '';
    return s !== 'Answered' && s !== 'Confirmed' && s !== 'Not Applicable';
  });

  const meta = CATEGORY_META[project.category] || CATEGORY_META.default;

  const featureBullets =
    acceptedFeatures.length > 0
      ? acceptedFeatures.map((f, i) => `${i + 1}. ${f.name} [${f.priority}] — ${f.description}`).join('\n')
      : pendingFeatures.length > 0
      ? [
          'No features have been finalized as accepted yet. Possible recommendations awaiting confirmation:',
          ...pendingFeatures.slice(0, 6).map((f) => `• [Unconfirmed] ${f.name} — ${f.description}`),
        ].join('\n')
      : 'No features selected yet. Return to Screen 2 to discuss features with AI.';

  const functionalLines = [
    ...acceptedFeatures.map((f, i) => `${i + 1}. System shall support ${f.name}: ${f.description}`),
    ...(acceptedFeatures.length === 0
      ? ['[Pending Confirmation] Functional requirements will be finalized once features are selected in Screen 2.']
      : []),
  ];

  const unresolvedBlock =
    unresolvedQuestions.length > 0
      ? [
          '',
          `UNRESOLVED CLARIFICATION QUESTIONS (${unresolvedQuestions.length} — DO NOT ASSUME CONFIRMED):`,
          ...unresolvedQuestions.map(
            (q) => `? Q${q.number} [${q.status || 'Unanswered'}${q.unknown ? ' · Unknown' : ''}]: ${q.question}`
          ),
        ]
      : [];

  const assumptionsBlock =
    unverifiedAssumptions.length > 0
      ? [
          '',
          'UNVERIFIED ASSUMPTIONS (Require Verification):',
          ...unverifiedAssumptions.map((a) => `• ${a}`),
        ]
      : [];

  const outOfScope =
    rejectedFeatures.length > 0
      ? rejectedFeatures.map((f) => `• Excluded: ${f.name}`).join('\n')
      : '• Items not explicitly accepted in Screen 2 remain out of Phase 1 scope.';

  const draftNotice =
    isAutoDraft || unresolvedQuestions.length > 0
      ? `[PRELIMINARY DRAFT${unresolvedQuestions.length > 0 ? ` — ${unresolvedQuestions.length} unresolved clarification question(s) remain` : ''}. Missing details are flagged below, not assumed.]\n\n`
      : '';

  return {
    lastGeneratedAt: new Date().toISOString(),
    isDraft: Boolean(isAutoDraft || unresolvedQuestions.length > 0 || acceptedFeatures.length === 0),
    projectTitle: `${project.name} — Project Documentation${isAutoDraft ? ' (Initial Draft)' : ''}`,
    projectOverview: `${draftNotice}${project.name} is a ${project.category.toLowerCase()} developed for ${project.clientReference || 'the client'}. ${project.description || 'Designed to deliver a clean, responsive experience based on currently available requirements.'}${confirmedReqs.length ? `\n\nKey confirmed expectations:\n${confirmedReqs.slice(0, 4).map((r) => `• ${r}`).join('\n')}` : ''}`,
    problemStatement: `The initial client input ("${(project.originalMessage || 'Not yet provided').slice(0, 220)}${(project.originalMessage || '').length > 220 ? '…' : ''}") lacked complete scope, feature boundaries, and technical specifications.${unresolvedQuestions.length > 0 ? ` ${unresolvedQuestions.length} clarification question(s) remain open and must be verified before production sign-off.` : ' DevBrief organized the requirements before engineering begins.'}`,
    projectObjectives: [
      `• Deliver a responsive, maintainable ${project.category.toLowerCase()} aligned with available goals.`,
      `• Implement confirmed features (${acceptedFeatures.length} currently accepted) without inventing missing requirements.`,
      '• Track unresolved questions and assumptions explicitly until confirmed by the client.',
      '• Validate user flows using an interactive demo before finalizing production code.',
    ].join('\n'),
    scopeOfProject: [
      `IN SCOPE (${acceptedFeatures.length} accepted feature${acceptedFeatures.length === 1 ? '' : 's'}):`,
      ...(acceptedFeatures.length > 0
        ? acceptedFeatures.map((f) => `✓ ${f.name} (${f.category || 'Core'})`)
        : ['• Pending feature confirmation on Screen 2.']),
      ...unresolvedBlock,
      ...assumptionsBlock,
      '',
      'OUT OF SCOPE (Phase 1):',
      outOfScope,
      '• Automated live production deployment, DNS changes, and third-party merchant KYC remain manual developer milestones.',
    ].join('\n'),
    functionalRequirements: functionalLines.join('\n'),
    nonFunctionalRequirements: meta.nfr.map((item) => `• ${item}`).join('\n'),
    recommendedFeatures: featureBullets,
    technologyStack: meta.stack,
    systemArchitecture: meta.architecture,
    databaseRequirements: meta.database,
    developmentAndTestingPlan: [
      '1. Clarify Pending Items: Resolve remaining unanswered questions and verify assumptions when available.',
      '2. Setup & Scaffolding: Initialize Vite + React + Tailwind starter project and shared layout.',
      '3. Feature Implementation: Build confirmed UI modules and interactive state/API integrations.',
      '4. Unit & Integration Testing: Validate forms, navigation, responsive layouts, and error states.',
      '5. UAT & Demo Verification: Review demo walkthrough and confirm final sign-off before deployment.',
    ].join('\n'),
  };
}

/**
 * Normalizes older saved documentation objects (from earlier DevBrief version)
 * to the updated 11-section keys without losing any edited user text.
 */
export function normalizeDocumentation(project, existingDoc) {
  if (!existingDoc) return null;
  const fresh = generateDocumentation(project);
  return {
    ...fresh,
    ...existingDoc,
    scopeOfProject: existingDoc.scopeOfProject || existingDoc.projectScope || fresh.scopeOfProject,
    recommendedFeatures: existingDoc.recommendedFeatures || fresh.recommendedFeatures,
    technologyStack: existingDoc.technologyStack || existingDoc.technicalRequirements || fresh.technologyStack,
    systemArchitecture: existingDoc.systemArchitecture || fresh.systemArchitecture,
    databaseRequirements: existingDoc.databaseRequirements || fresh.databaseRequirements,
    developmentAndTestingPlan:
      existingDoc.developmentAndTestingPlan || fresh.developmentAndTestingPlan,
  };
}

/**
 * Refreshes feature-driven sections while preserving developer edits in other sections.
 */
export function refreshDocumentationWithFeatures(project, existingDoc) {
  const freshlyGenerated = generateDocumentation(project);
  if (!existingDoc) return freshlyGenerated;
  const normalized = normalizeDocumentation(project, existingDoc);

  return {
    ...normalized,
    lastGeneratedAt: new Date().toISOString(),
    scopeOfProject: freshlyGenerated.scopeOfProject,
    functionalRequirements: freshlyGenerated.functionalRequirements,
    recommendedFeatures: freshlyGenerated.recommendedFeatures,
  };
}

export function formatDocumentationAsText(doc, project) {
  if (!doc) return '';
  const header = [
    '========================================',
    'DEVBRIEF — PROJECT DOCUMENTATION',
    `Project: ${project?.name || doc.projectTitle || 'Untitled'}`,
    `Client Reference: ${project?.clientReference || 'N/A'}`,
    `Category: ${project?.category || 'N/A'}`,
    `Generated: ${new Date(doc.lastGeneratedAt || Date.now()).toLocaleString()}`,
    '========================================',
    '',
  ];

  const body = DOCUMENTATION_SECTIONS.flatMap((section) => [
    section.label.toUpperCase(),
    '-'.repeat(section.label.length),
    doc[section.key] || 'Not specified.',
    '',
  ]);

  return [...header, ...body, 'Prepared with DevBrief (Developer-Only Workspace).'].join('\n');
}
