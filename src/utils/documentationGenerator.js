/**
 * Generates the 11-section editable project brief exclusively from
 * confirmed requirements and ACCEPTED features.
 */

const CATEGORY_META = {
  'Restaurant Website': {
    roles: ['Guest / Diner', 'Registered Customer', 'Restaurant Staff / Chef', 'Admin / Manager'],
    pages: ['Home & Hero Showcase', 'Digital Food Menu', 'Dish Details & Specials', 'Contact, Hours & Location'],
    stack: 'React.js + Tailwind CSS frontend, Node.js/Express REST API, PostgreSQL/MongoDB database, Razorpay/Stripe payment SDK (if enabled), Cloud image CDN.',
    nfr: [
      'Mobile-first load time under 2.5 seconds on 4G connections.',
      'WCAG AA contrast and keyboard-accessible navigation.',
      'HTTPS encryption and PCI-compliant payment tokenization (no raw card storage).',
      '99.9% uptime SLA during peak weekend dining hours.',
    ],
  },
  'E-commerce Website': {
    roles: ['Shopper / Guest', 'Registered Buyer', 'Store Manager', 'Fulfillment Staff'],
    pages: ['Storefront Home', 'Product Catalog & Filters', 'Product Detail Page', 'Shopping Cart', 'Order Summary & Policies'],
    stack: 'React.js + Tailwind CSS, Node.js/Express API, PostgreSQL relational inventory DB, Stripe/Razorpay webhooks, transactional email/SMS service.',
    nfr: [
      'Sub-2 second catalog filter & search response times.',
      'Idempotent checkout and atomic stock decrement to prevent overselling.',
      'Responsive checkout flow optimized for mobile thumb-zone navigation.',
      'Automated daily database backups and GST invoice archiving.',
    ],
  },
  'College Management System': {
    roles: ['Student', 'Faculty Member', 'Head of Department (HOD)', 'Parent (Optional)', 'System Administrator'],
    pages: ['Portal Login', 'Role Dashboard', 'Attendance Module', 'Exam Results & Marksheets', 'Notices & Calendar'],
    stack: 'React.js + Tailwind CSS, Node.js/Express or Django REST API, PostgreSQL with strict RBAC middleware, PDF marksheet generator.',
    nfr: [
      'Strict Role-Based Access Control (RBAC) audited on every API route.',
      'Encrypted credentials (bcrypt/Argon2) and session timeout enforcement.',
      'Handles peak traffic during exam result publication without downtime.',
      'Exportable PDF/CSV audit reports for university accreditation.',
    ],
  },
  'Hospital Management System': {
    roles: ['Patient', 'Doctor / Specialist', 'Lab Technician', 'Receptionist', 'Clinic Administrator'],
    pages: ['Clinic Home', 'Doctors & Specialties', 'Appointment Booking', 'Patient Portal', 'Contact & Emergency Info'],
    stack: 'React.js + Tailwind CSS, secure Node.js API, encrypted PostgreSQL + S3-compatible private document storage for prescriptions/lab PDFs.',
    nfr: [
      'Healthcare-grade privacy controls with OTP/2FA for medical records.',
      'End-to-end TLS encryption and encrypted storage at rest.',
      'Immutable audit logs tracking every report view and download.',
      'High-visibility 24/7 emergency access across all screen sizes.',
    ],
  },
  'Business Website': {
    roles: ['Prospective Client', 'Marketing Editor', 'Sales Team', 'Administrator'],
    pages: ['Home', 'About Us', 'Services', 'Case Studies', 'Contact & Inquiry'],
    stack: 'React.js + Vite + Tailwind CSS, headless CMS or structured API, CRM webhook integration, CDN hosting with automated SSL.',
    nfr: [
      'Lighthouse SEO & Performance score target of 90+.',
      'Semantic HTML5 structure with OpenGraph social previews.',
      'Spam-protected lead forms with automated email confirmation.',
      'Responsive breakpoints tested from 360px mobile to 1920px desktop.',
    ],
  },
  'Portfolio Website': {
    roles: ['Visitor / Recruiter', 'Site Owner (Portfolio Author)'],
    pages: ['Home / Intro', 'Selected Case Studies', 'About & Resume', 'Contact'],
    stack: 'React.js + Tailwind CSS, static/Markdown or lightweight CMS content layer, serverless contact endpoint, fast edge CDN.',
    nfr: [
      'Instant page transitions with optimized lazy-loaded media.',
      'Clean typography and accessible color contrast in Light/Dark modes.',
      'Printable/downloadable PDF resume always one click away.',
      'Mobile-friendly navigation for recruiters reviewing links on phones.',
    ],
  },
  'Custom Project': {
    roles: ['Standard User / Requester', 'Reviewer / Approver', 'Team Manager', 'System Admin'],
    pages: ['Authenticated Dashboard', 'Request Intake Form', 'Approval Queue', 'Reports & Exports', 'Admin Settings'],
    stack: 'React.js + Tailwind CSS, modular Node.js/Express API, PostgreSQL database, JWT/SSO authentication, scheduled report workers.',
    nfr: [
      'Granular permission enforcement across API endpoints and UI controls.',
      'Complete audit trail of creation, edits, comments, and approvals.',
      'Mobile-responsive approval actions with clear status badges.',
      'Structured error logging and daily automated backups.',
    ],
  },
};

export function generateDocumentation(project) {
  const acceptedFeatures = (project.features || []).filter((f) => f.status === 'accepted');
  const rejectedFeatures = (project.features || []).filter((f) => f.status === 'rejected');
  const confirmedReqs = (project.analysis?.confirmed || []).map((r) => r.text);
  const answeredQuestions = (project.analysis?.clarificationQuestions || []).filter(
    (q) => q.clientResponse && q.clientResponse.trim().length > 0
  );

  const meta = CATEGORY_META[project.category] || CATEGORY_META['Custom Project'];

  // Derive pages dynamically from accepted features
  const dynamicPages = [...meta.pages];
  acceptedFeatures.forEach((f) => {
    if (f.key?.includes('order') && !dynamicPages.includes('Online Ordering & Cart')) {
      dynamicPages.push('Online Ordering & Cart');
    }
    if (f.key?.includes('reserv') && !dynamicPages.includes('Table Reservations')) {
      dynamicPages.push('Table Reservations');
    }
    if (f.key?.includes('login') && !dynamicPages.includes('Customer Login & Account')) {
      dynamicPages.push('Customer Login & Account');
    }
    if (f.key?.includes('track') && !dynamicPages.includes('Live Order Tracking')) {
      dynamicPages.push('Live Order Tracking');
    }
    if (f.key?.includes('admin') || f.key?.includes('inventory') || f.key?.includes('menu_management')) {
      if (!dynamicPages.includes('Admin Management Dashboard')) {
        dynamicPages.push('Admin Management Dashboard');
      }
    }
    if (f.key?.includes('feedback') || f.key?.includes('reviews')) {
      if (!dynamicPages.includes('Reviews & Customer Feedback')) {
        dynamicPages.push('Reviews & Customer Feedback');
      }
    }
    if (f.key?.includes('report') && !dynamicPages.includes('Reports & Analytics')) {
      dynamicPages.push('Reports & Analytics');
    }
    if (f.key?.includes('fee') && !dynamicPages.includes('Fee Payments & Receipts')) {
      dynamicPages.push('Fee Payments & Receipts');
    }
    if (f.key?.includes('cms') && !dynamicPages.includes('Insights Blog & CMS')) {
      dynamicPages.push('Insights Blog & CMS');
    }
  });

  const functionalLines =
    acceptedFeatures.length > 0
      ? acceptedFeatures.map((f, i) => `${i + 1}. ${f.name} — ${f.description}`)
      : ['No features have been accepted yet. Return to Screen 2 to approve core features before finalizing this brief.'];

  if (answeredQuestions.length > 0) {
    functionalLines.push('');
    functionalLines.push('Client-Clarified Decisions:');
    answeredQuestions.forEach((q) => {
      functionalLines.push(`• Q${q.number}: ${q.clientResponse}`);
    });
  }

  const outOfScopeLines =
    rejectedFeatures.length > 0
      ? rejectedFeatures.map((f) => `• Excluded: ${f.name} (Rejected during Screen 2 feature review)`)
      : ['• Items not explicitly accepted in Screen 2 remain out of Phase 1 scope.'];

  const overviewExtra = confirmedReqs.length
    ? `Confirmed requirements emphasize: ${confirmedReqs.slice(0, 3).join(' ')}`
    : '';

  return {
    lastGeneratedAt: new Date().toISOString(),
    projectTitle: `${project.name} — Technical Project Brief`,
    projectOverview: `${project.name} is a ${project.category.toLowerCase()} prepared for ${project.clientReference || 'the client'}. ${project.description || 'Designed to deliver a clean, responsive, and reliable user experience aligned with verified client expectations.'} ${overviewExtra}`.trim(),
    problemStatement: `The client initially submitted brief, partially ambiguous requirements: "${(project.originalMessage || '').slice(0, 260)}${(project.originalMessage || '').length > 260 ? '…' : ''}". Without structured clarification and feature confirmation, development would risk misaligned deliverables, missed edge cases, and costly rework.`,
    projectObjectives: [
      `Deliver a modern, responsive ${project.category.toLowerCase()} matching approved brand goals.`,
      `Eliminate requirement ambiguity by implementing only the ${acceptedFeatures.length} developer-confirmed features.`,
      'Establish a clear, testable acceptance baseline before production engineering begins.',
      'Enable rapid client sign-off using the interactive DevBrief demo prototype.',
    ].join('\n'),
    functionalRequirements: functionalLines.join('\n'),
    nonFunctionalRequirements: meta.nfr.map((item) => `• ${item}`).join('\n'),
    userRoles: meta.roles.map((r) => `• ${r}`).join('\n'),
    websitePages: dynamicPages.map((p, i) => `${i + 1}. ${p}`).join('\n'),
    uiUxRequirements: [
      '• Clean SaaS-grade visual hierarchy with balanced spacing and consistent rounded cards.',
      `• Primary brand accent color: ${project.demoConfig?.accentColor || '#2563EB'} with neutral slate surfaces.`,
      '• Mobile-first responsive grid tested across desktop, tablet, and phone viewports.',
      '• Accessible form labels, clear validation states, and smooth micro-interactions.',
    ].join('\n'),
    technicalRequirements: meta.stack,
    projectScope: [
      `IN SCOPE (${acceptedFeatures.length} Accepted Feature${acceptedFeatures.length === 1 ? '' : 's'}):`,
      ...acceptedFeatures.map((f) => `✓ ${f.name} [${f.priority}]`),
      '',
      'OUT OF SCOPE (Phase 1 Exclusions):',
      ...outOfScopeLines,
      '• Production deployment, domain DNS changes, and live payment merchant KYC remain separate kickoff milestones.',
    ].join('\n'),
  };
}

export const DOCUMENTATION_SECTIONS = [
  { key: 'projectTitle', label: '1. Project Title', rows: 2 },
  { key: 'projectOverview', label: '2. Project Overview', rows: 4 },
  { key: 'problemStatement', label: '3. Problem Statement', rows: 4 },
  { key: 'projectObjectives', label: '4. Project Objectives', rows: 4 },
  { key: 'functionalRequirements', label: '5. Functional Requirements', rows: 7 },
  { key: 'nonFunctionalRequirements', label: '6. Non-functional Requirements', rows: 4 },
  { key: 'userRoles', label: '7. User Roles', rows: 3 },
  { key: 'websitePages', label: '8. Website Pages', rows: 4 },
  { key: 'uiUxRequirements', label: '9. UI/UX Requirements', rows: 4 },
  { key: 'technicalRequirements', label: '10. Technical Requirements', rows: 3 },
  { key: 'projectScope', label: '11. Project Scope', rows: 6 },
];

/**
 * Refreshes documentation after Screen 2 feature edits while preserving
 * manual developer edits in narrative/technical sections wherever possible.
 * Only feature-driven sections (Functional Requirements, Website Pages,
 * Project Scope) are regenerated from the latest accepted/rejected feature list.
 */
export function refreshDocumentationWithFeatures(project, existingDoc) {
  const freshlyGenerated = generateDocumentation(project);
  if (!existingDoc) return freshlyGenerated;

  return {
    ...existingDoc,
    lastGeneratedAt: new Date().toISOString(),
    projectTitle: existingDoc.projectTitle || freshlyGenerated.projectTitle,
    projectOverview: existingDoc.projectOverview || freshlyGenerated.projectOverview,
    problemStatement: existingDoc.problemStatement || freshlyGenerated.problemStatement,
    projectObjectives: existingDoc.projectObjectives || freshlyGenerated.projectObjectives,
    nonFunctionalRequirements:
      existingDoc.nonFunctionalRequirements || freshlyGenerated.nonFunctionalRequirements,
    userRoles: existingDoc.userRoles || freshlyGenerated.userRoles,
    uiUxRequirements: existingDoc.uiUxRequirements || freshlyGenerated.uiUxRequirements,
    technicalRequirements:
      existingDoc.technicalRequirements || freshlyGenerated.technicalRequirements,
    // Always sync feature-driven sections with latest accepted/rejected/removed features
    functionalRequirements: freshlyGenerated.functionalRequirements,
    websitePages: freshlyGenerated.websitePages,
    projectScope: freshlyGenerated.projectScope,
  };
}

export function formatDocumentationAsText(doc, project) {
  if (!doc) return '';
  const header = [
    '========================================',
    'DEVBRIEF — PROJECT SPECIFICATION BRIEF',
    `Project: ${project?.name || doc.projectTitle}`,
    `Client Reference: ${project?.clientReference || 'N/A'}`,
    `Category: ${project?.category || 'N/A'}`,
    `Status: ${project?.status || 'Documentation Ready'}`,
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

  return [...header, ...body, 'Prepared internally with DevBrief (Developer-Only Workspace).'].join('\n');
}
