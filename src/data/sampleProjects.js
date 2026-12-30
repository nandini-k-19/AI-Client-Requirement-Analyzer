import { SAMPLE_CLIENT_MESSAGES, REQUIREMENT_TEMPLATES } from './sampleRequirements';
import { FEATURE_TEMPLATES } from './sampleFeatures';
import { generateDocumentation } from '../utils/documentationGenerator';

function buildAnalysis(category, questionOverrides = {}) {
  const tpl = REQUIREMENT_TEMPLATES[category];
  return {
    analyzedAt: new Date(Date.now() - 86400000 * 2).toISOString(),
    engineMode: 'Simulated AI Analyzer v1.0 (Local Heuristic Engine)',
    clarityScore: questionOverrides.clarityScore ?? 54,
    summary: `Identified ${tpl.confirmed.length} confirmed, ${tpl.missing.length} missing, ${tpl.unclear.length} unclear, and ${tpl.conflicting.length} conflicting items.`,
    confirmed: tpl.confirmed.map((i, idx) => ({ ...i, id: `c_${category}_${idx}`, status: 'confirmed' })),
    missing: tpl.missing.map((i, idx) => ({
      ...i,
      id: `m_${category}_${idx}`,
      status: questionOverrides.allConfirmed ? 'confirmed' : 'open',
    })),
    unclear: tpl.unclear.map((i, idx) => ({
      ...i,
      id: `u_${category}_${idx}`,
      status: questionOverrides.allConfirmed ? 'confirmed' : 'open',
    })),
    conflicting: tpl.conflicting.map((i, idx) => ({
      ...i,
      id: `x_${category}_${idx}`,
      status: questionOverrides.allConfirmed ? 'confirmed' : 'open',
    })),
    assumptions: tpl.assumptions.map((text, idx) => ({
      id: `a_${category}_${idx}`,
      text,
      verified: Boolean(questionOverrides.allConfirmed),
    })),
    clarificationQuestions: tpl.questions.map((q, idx) => {
      const ov = questionOverrides.items?.[idx] || {};
      return {
        id: `q_${category}_${idx}`,
        number: idx + 1,
        question: q.question,
        reason: q.reason,
        priority: q.priority,
        status: ov.status || 'Draft',
        clientResponse: ov.clientResponse || '',
        updatedAt: new Date(Date.now() - 3600000 * (idx + 2)).toISOString(),
      };
    }),
  };
}

function buildFeatures(category, statusMap = {}) {
  return FEATURE_TEMPLATES[category].map((feat) => ({
    ...feat,
    id: `f_${category}_${feat.key}`,
    status: statusMap[feat.key] || 'pending',
    isCustom: false,
  }));
}

const spiceGardenAnalysis = buildAnalysis('Restaurant Website', {
  allConfirmed: true,
  clarityScore: 91,
  items: {
    0: {
      status: 'Confirmed',
      clientResponse: 'Yes — include Phase 1 pickup and local 5km delivery online ordering.',
    },
    1: {
      status: 'Confirmed',
      clientResponse: 'Support UPI, Credit/Debit Cards via Razorpay, and Cash on Delivery.',
    },
    2: {
      status: 'Confirmed',
      clientResponse: 'Yes, weekend table reservations are a top priority for up to 12 guests.',
    },
    3: {
      status: 'Confirmed',
      clientResponse: 'Allow guest checkout plus optional customer login for saved orders.',
    },
    4: {
      status: 'Confirmed',
      clientResponse: 'Yes, our manager needs a simple dashboard to edit prices and daily specials.',
    },
    5: {
      status: 'Confirmed',
      clientResponse: 'Single Indiranagar branch, open 11 AM–11 PM. Photo shoot finishes Friday.',
    },
  },
});

const spiceGardenFeatures = buildFeatures('Restaurant Website', {
  online_ordering: 'accepted',
  table_reservations: 'accepted',
  customer_login: 'accepted',
  online_payments: 'accepted',
  order_tracking: 'accepted',
  admin_dashboard: 'accepted',
  menu_management: 'accepted',
  customer_feedback: 'accepted',
});

const spiceGardenBase = {
  id: 'proj_spice_garden',
  name: 'Spice Garden Bistro',
  clientReference: 'Rohan Mehta · Spice Garden Hospitality',
  category: 'Restaurant Website',
  description: 'Modern hospitality site with digital menu, online ordering, weekend table reservations, and live order tracking.',
  originalMessage: SAMPLE_CLIENT_MESSAGES['Restaurant Website'],
  uploadedFile: { name: 'spice-garden-brief.txt', size: '4.2 KB', type: 'text/plain' },
  status: 'Demo Ready',
  demoStatus: 'Ready for Client Review',
  stage: 'documentation',
  createdAt: '2026-12-18T10:15:00.000Z',
  updatedAt: '2026-12-28T16:40:00.000Z',
  analysis: spiceGardenAnalysis,
  features: spiceGardenFeatures,
  demoConfig: {
    brandName: 'Spice Garden Bistro',
    tagline: 'Contemporary Coastal & North Indian Kitchen',
    heroCta: 'Order Fresh Tonight',
    accentColor: '#EA580C',
    contactEmail: 'hello@spicegardenbistro.example',
    contactPhone: '+91 98450 11223',
    location: '100 Feet Road, Indiranagar, Bengaluru',
    revision: 2,
  },
  feedbackLog: [
    {
      id: 'fb_1',
      date: '2026-12-27T11:30:00.000Z',
      author: 'Client (recorded via WhatsApp)',
      sentiment: 'Change Requested',
      note: 'Love the warm terracotta palette. Please highlight weekend chef tasting menu right inside the hero section.',
    },
  ],
  history: [
    { id: 'h1', date: '2026-12-18T10:15:00.000Z', action: 'Project Created', detail: 'Original WhatsApp requirement pasted by developer.' },
    { id: 'h2', date: '2026-12-18T10:18:00.000Z', action: 'AI Analysis Completed', detail: 'Flagged 6 missing, 4 unclear, and 1 conflicting requirement.' },
    { id: 'h3', date: '2026-12-20T14:20:00.000Z', action: 'Requirements Confirmed', detail: 'All 6 clarification questions answered by client outside DevBrief.' },
    { id: 'h4', date: '2026-12-22T09:50:00.000Z', action: 'Features Selected', detail: '8 of 8 recommended features accepted for Phase 1.' },
    { id: 'h5', date: '2026-12-24T17:05:00.000Z', action: 'Documentation & Demo Generated', detail: 'Initial 11-section spec and restaurant demo built.' },
    { id: 'h6', date: '2026-12-28T16:40:00.000Z', action: 'Demo Marked Ready for Client Review', detail: 'Revision v2 prepared after hero update.' },
  ],
};
spiceGardenBase.documentation = generateDocumentation(spiceGardenBase);

const leatherCraftAnalysis = buildAnalysis('E-commerce Website', {
  clarityScore: 52,
  items: {
    0: { status: 'Sent to Client', clientResponse: '' },
    1: { status: 'Sent to Client', clientResponse: '' },
    2: { status: 'Draft', clientResponse: '' },
    3: { status: 'Draft', clientResponse: '' },
    4: { status: 'Draft', clientResponse: '' },
  },
});

const leatherCraftBase = {
  id: 'proj_leather_craft',
  name: 'Atelier Hide Store',
  clientReference: 'Neha Verma · Atelier Hide Goods',
  category: 'E-commerce Website',
  description: 'Direct-to-consumer handmade leather store with minimalist checkout and loyalty points.',
  originalMessage: SAMPLE_CLIENT_MESSAGES['E-commerce Website'],
  uploadedFile: null,
  status: 'Awaiting Client Clarification',
  demoStatus: 'Draft',
  stage: 'requirements',
  createdAt: '2026-12-22T09:00:00.000Z',
  updatedAt: '2026-12-26T12:10:00.000Z',
  analysis: leatherCraftAnalysis,
  features: buildFeatures('E-commerce Website', {
    product_catalog: 'accepted',
    shopping_cart: 'accepted',
    payment_gateway: 'accepted',
    customer_login: 'clarify',
    order_tracking: 'pending',
    wishlist: 'pending',
    inventory_admin: 'pending',
    reviews_ratings: 'pending',
  }),
  demoConfig: {
    brandName: 'Atelier Hide',
    tagline: 'Handcrafted Full-Grain Leather Essentials',
    heroCta: 'Shop New Arrivals',
    accentColor: '#2563EB',
    contactEmail: 'orders@atelierhide.example',
    contactPhone: '+91 98200 44321',
    location: 'Jaipur, Rajasthan',
    revision: 1,
  },
  feedbackLog: [],
  history: [
    { id: 'lh1', date: '2026-12-22T09:00:00.000Z', action: 'Project Created', detail: 'Client email imported for leather goods storefront.' },
    { id: 'lh2', date: '2026-12-22T09:05:00.000Z', action: 'Conflict Detected', detail: 'Guest checkout conflicts with persistent loyalty points dashboard.' },
    { id: 'lh3', date: '2026-12-26T12:10:00.000Z', action: 'Clarification Sent', detail: 'Developer marked 2 critical questions as sent to client externally.' },
  ],
  documentation: null,
};

const campusErpAnalysis = buildAnalysis('College Management System', {
  allConfirmed: true,
  clarityScore: 88,
  items: {
    0: { status: 'Confirmed', clientResponse: 'Semester begins March 1. Attendance + Results are mandatory Day 1.' },
    1: { status: 'Confirmed', clientResponse: 'Use automated SMS/email digests for parents in Phase 1.' },
    2: { status: 'Confirmed', clientResponse: '40% internal + 60% external, standard 10-point SGPA scale.' },
    3: { status: 'Confirmed', clientResponse: 'Fee payment deferred to Phase 2.' },
    4: { status: 'Confirmed', clientResponse: 'CSV exports available from registrar office.' },
  },
});

const campusErpFeatures = buildFeatures('College Management System', {
  student_profiles: 'accepted',
  attendance_tracker: 'accepted',
  exam_results: 'accepted',
  parent_portal: 'rejected',
  fee_management: 'rejected',
  timetable: 'accepted',
  notice_board: 'accepted',
});

const campusErpBase = {
  id: 'proj_campus_core',
  name: 'CampusCore Portal',
  clientReference: 'Dr. S. Nair · Horizon Engg. College',
  category: 'College Management System',
  description: 'Academic portal unifying student profiles, attendance roll-call, timetables, and exam grading.',
  originalMessage: SAMPLE_CLIENT_MESSAGES['College Management System'],
  uploadedFile: { name: 'horizon-erp-notes.docx', size: '38 KB', type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' },
  status: 'Client Approved',
  demoStatus: 'Client Approved',
  stage: 'approved',
  createdAt: '2026-12-10T14:20:00.000Z',
  updatedAt: '2026-12-27T18:05:00.000Z',
  analysis: campusErpAnalysis,
  features: campusErpFeatures,
  demoConfig: {
    brandName: 'CampusCore ERP',
    tagline: 'Unified Academic Operations for Horizon College',
    heroCta: 'Open Faculty View',
    accentColor: '#7C3AED',
    contactEmail: 'it-office@horizoncollege.example',
    contactPhone: '+91 80 4123 9980',
    location: 'Pune, Maharashtra',
    revision: 3,
  },
  feedbackLog: [
    {
      id: 'cfb_1',
      date: '2026-12-27T18:00:00.000Z',
      author: 'Client (recorded via Email)',
      sentiment: 'Approved',
      note: 'Dean approved the Phase 1 demo scope. Good to proceed with engineering sprint planning.',
    },
  ],
  history: [
    { id: 'ch1', date: '2026-12-10T14:20:00.000Z', action: 'Project Created', detail: 'Uploaded faculty requirement notes.' },
    { id: 'ch2', date: '2026-12-14T11:10:00.000Z', action: 'Requirements Confirmed', detail: 'All 5 questions answered and verified.' },
    { id: 'ch3', date: '2026-12-16T15:30:00.000Z', action: 'Feature Selection Completed', detail: '5 accepted, 2 deferred to Phase 2.' },
    { id: 'ch4', date: '2026-12-27T18:05:00.000Z', action: 'Client Approved', detail: 'Recorded final sign-off from Dean email.' },
  ],
};
campusErpBase.documentation = generateDocumentation(campusErpBase);

const medCareAnalysis = buildAnalysis('Hospital Management System', {
  clarityScore: 49,
  items: {
    0: { status: 'Unresolved', clientResponse: '' },
    1: { status: 'Draft', clientResponse: '' },
    2: { status: 'Draft', clientResponse: '' },
    3: { status: 'Draft', clientResponse: '' },
  },
});

const medCareBase = {
  id: 'proj_medcare',
  name: 'MedCare Clinic Hub',
  clientReference: 'Dr. Kavita Rao · MedCare Diagnostics',
  category: 'Hospital Management System',
  description: 'Multi-specialty clinic appointment platform with doctor directory and private report access.',
  originalMessage: SAMPLE_CLIENT_MESSAGES['Hospital Management System'],
  uploadedFile: null,
  status: 'Under Analysis',
  demoStatus: 'Draft',
  stage: 'requirements',
  createdAt: '2026-12-27T08:40:00.000Z',
  updatedAt: '2026-12-28T10:25:00.000Z',
  analysis: medCareAnalysis,
  features: buildFeatures('Hospital Management System'),
  demoConfig: {
    brandName: 'MedCare Clinic Hub',
    tagline: 'Trusted Multi-Specialty Care & Digital Reports',
    heroCta: 'Book Appointment',
    accentColor: '#06B6D4',
    contactEmail: 'care@medcareclinic.example',
    contactPhone: '+91 98111 55670',
    location: 'Hyderabad, Telangana',
    revision: 1,
  },
  feedbackLog: [],
  history: [
    { id: 'mh1', date: '2026-12-27T08:40:00.000Z', action: 'Project Created', detail: 'Initial brief submitted from discovery call notes.' },
    { id: 'mh2', date: '2026-12-28T10:25:00.000Z', action: 'AI Analysis Completed', detail: 'Critical privacy verification question marked unresolved.' },
  ],
  documentation: null,
};

const nexusLogixAnalysis = buildAnalysis('Business Website', {
  allConfirmed: true,
  clarityScore: 90,
  items: {
    0: { status: 'Confirmed', clientResponse: 'Yes, marketing team needs a simple CMS dashboard.' },
    1: { status: 'Confirmed', clientResponse: 'Route leads to sales email + HubSpot webhook.' },
    2: { status: 'Confirmed', clientResponse: 'Brand kit and 4 case studies already approved.' },
    3: { status: 'Confirmed', clientResponse: 'English only for Phase 1.' },
  },
});

const nexusLogixFeatures = buildFeatures('Business Website', {
  services_showcase: 'accepted',
  case_studies: 'accepted',
  lead_form: 'accepted',
  cms_blog: 'accepted',
  call_scheduler: 'accepted',
  testimonials: 'accepted',
});

const nexusLogixBase = {
  id: 'proj_nexus_logix',
  name: 'NexusLogix Corporate',
  clientReference: 'Arjun Malhotra · NexusLogix B2B',
  category: 'Business Website',
  description: 'High-trust B2B logistics consulting site showcasing outcomes and inbound lead capture.',
  originalMessage: SAMPLE_CLIENT_MESSAGES['Business Website'],
  uploadedFile: null,
  status: 'Ready for Development',
  demoStatus: 'Ready for Development',
  stage: 'approved',
  createdAt: '2026-12-05T11:00:00.000Z',
  updatedAt: '2026-12-25T15:20:00.000Z',
  analysis: nexusLogixAnalysis,
  features: nexusLogixFeatures,
  demoConfig: {
    brandName: 'NexusLogix',
    tagline: 'Enterprise Supply Chain Strategy That Scales',
    heroCta: 'Schedule Discovery Call',
    accentColor: '#2563EB',
    contactEmail: 'growth@nexuslogix.example',
    contactPhone: '+91 22 4099 2100',
    location: 'Mumbai, Maharashtra',
    revision: 2,
  },
  feedbackLog: [
    {
      id: 'nfb_1',
      date: '2026-12-24T13:15:00.000Z',
      author: 'Client (recorded via Call)',
      sentiment: 'Approved',
      note: 'Final sign-off granted. Kickoff scheduled for Monday.',
    },
  ],
  history: [
    { id: 'nh1', date: '2026-12-05T11:00:00.000Z', action: 'Project Created', detail: 'Imported B2B discovery brief.' },
    { id: 'nh2', date: '2026-12-12T10:00:00.000Z', action: 'Requirements Confirmed', detail: 'All questions resolved.' },
    { id: 'nh3', date: '2026-12-20T16:40:00.000Z', action: 'Demo Approved', detail: 'Client approved interactive prototype.' },
    { id: 'nh4', date: '2026-12-25T15:20:00.000Z', action: 'Ready for Development', detail: 'Spec PDF exported to engineering repo.' },
  ],
};
nexusLogixBase.documentation = generateDocumentation(nexusLogixBase);

export const SAMPLE_PROJECTS = [
  spiceGardenBase,
  leatherCraftBase,
  campusErpBase,
  medCareBase,
  nexusLogixBase,
];
