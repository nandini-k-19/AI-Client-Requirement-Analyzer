/**
 * Predefined contextual requirements templates by project category.
 * Used by the simulated AI analyzer (`src/utils/analysisSimulator.js`).
 * Can be replaced cleanly with a real LLM API response later.
 */

export const SAMPLE_CLIENT_MESSAGES = {
  'Restaurant Website':
    'I need a modern website for my restaurant. We want it to look classy and attract more weekend diners. Customers should be able to see our dishes and maybe order online too, though we want a simple experience without too much clutter. Also make sure it loads fast on phones.',
  'E-commerce Website':
    'Hi, I run a handmade leather goods store and want an online shop. Customers should browse products, add items to cart, and pay easily. I want an extremely minimal checkout with no sign-up, but also a loyalty points dashboard for every buyer so they can track past orders and earn rewards.',
  'College Management System':
    'We need a web portal for our engineering college to manage students, faculty, and daily operations. It should handle attendance and exam results. Parents might need visibility too, and we want it done before the next semester starts.',
  'Business Website':
    'Our B2B logistics consulting firm needs a corporate website to showcase our services, client case studies, and help generate inbound leads. It should feel trustworthy, modern, and allow our marketing team to publish updates.',
  'Portfolio Website':
    'I am a UI/UX designer looking for a clean portfolio website to display my recent case studies, resume, and design experiments. Potential recruiters should be able to reach out easily.',
  'Hospital Management System':
    'We are a multi-specialty clinic needing a website where patients can view doctors and book appointments online. We also want digital prescriptions and lab report access with proper privacy.',
  'Custom Project':
    'We need a custom web platform for our internal operations team to submit requests, track approvals, and generate weekly performance summaries. Role permissions are important, and we want mobile support.',
};

export const REQUIREMENT_TEMPLATES = {
  'Restaurant Website': {
    confirmed: [
      {
        text: 'Modern, responsive restaurant website optimized for mobile devices.',
        source: 'Explicitly requested in client message',
        priority: 'High',
      },
      {
        text: 'Digital food menu display showcasing signature dishes.',
        source: 'Explicitly requested ("see our dishes")',
        priority: 'High',
      },
      {
        text: 'Clean, uncluttered visual aesthetic aligned with brand appeal.',
        source: 'Explicitly requested ("classy", "simple experience")',
        priority: 'Medium',
      },
    ],
    missing: [
      {
        text: 'Online food ordering workflow (cart, delivery/pickup toggle, fees).',
        reason: 'Affects backend order state, checkout UX, and kitchen operations.',
        priority: 'Critical',
      },
      {
        text: 'Table reservation system (date/time slots, guest count, SMS/email alerts).',
        reason: 'Core hospitality feature often expected alongside menu pages.',
        priority: 'High',
      },
      {
        text: 'Online payment gateway integration (UPI, cards, wallets, cash on delivery).',
        reason: 'Required before accepting online orders or reservation deposits.',
        priority: 'Critical',
      },
      {
        text: 'Customer login and account history for repeat orders.',
        reason: 'Determines authentication, saved addresses, and data privacy scope.',
        priority: 'Medium',
      },
      {
        text: 'Admin dashboard for staff to manage menu items, pricing, and orders.',
        reason: 'Without an admin UI, every menu update requires developer intervention.',
        priority: 'High',
      },
      {
        text: 'Real-time order tracking status (Preparing → Out for Delivery → Delivered).',
        reason: 'Shapes post-checkout UI and notification infrastructure.',
        priority: 'Medium',
      },
    ],
    unclear: [
      {
        text: 'Should customers be able to order food online directly or only browse the menu?',
        reason: 'Message says "maybe order online too" — major scope ambiguity.',
        priority: 'Critical',
      },
      {
        text: 'Should customers be able to reserve tables online with instant confirmation?',
        reason: 'Not mentioned whether walk-in only or booking calendar is required.',
        priority: 'High',
      },
      {
        text: 'Which payment methods should be supported for orders or deposits?',
        reason: 'Gateway choice impacts merchant setup, compliance, and transaction fees.',
        priority: 'Critical',
      },
      {
        text: 'Should customers have individual accounts or guest-only checkout?',
        reason: 'Directly conflicts with keeping the flow ultra-simple if mandatory.',
        priority: 'Medium',
      },
    ],
    conflicting: [
      {
        text: 'Client requests "a simple experience without too much clutter" while tentatively asking for online ordering.',
        reason: 'Full ordering + payments + tracking adds significant UI complexity unless phased into MVP vs v2.',
        priority: 'High',
      },
    ],
    assumptions: [
      'Restaurant operates from a single branch/location (confirm if multi-branch).',
      'Menu content, dish photography, pricing, and opening hours will be supplied by the client.',
      'Initial release targets web browsers only (no native iOS/Android app).',
      'Local tax (GST) and delivery radius rules will be defined before payment integration.',
    ],
    questions: [
      {
        question: 'Should Phase 1 include full online food ordering (pickup and/or delivery), or start as a digital menu + reservation website?',
        reason: 'Message says "maybe order online" which could double development scope and backend complexity.',
        priority: 'Critical',
      },
      {
        question: 'If online ordering is included, which payment methods must be supported (UPI, Credit/Debit cards, Cash on Delivery)?',
        reason: 'Payment gateway onboarding requires explicit confirmation of methods and merchant account ownership.',
        priority: 'Critical',
      },
      {
        question: 'Do you require an online table reservation system with date, time-slot, and party-size selection?',
        reason: 'Determines whether a booking database and table-capacity logic are needed.',
        priority: 'High',
      },
      {
        question: 'Do customers need individual login accounts (saved addresses, order history), or is guest checkout preferred?',
        reason: 'Avoids over-engineering authentication if fast guest ordering fits your audience better.',
        priority: 'Medium',
      },
      {
        question: 'Will restaurant staff need an admin panel to update menu prices, availability, and daily specials?',
        reason: 'Ensures the client can manage day-to-day updates without contacting the developer.',
        priority: 'High',
      },
      {
        question: 'Please confirm restaurant locations, delivery zones, operating hours, and whether professional food photos are ready.',
        reason: 'Prevents launch delays caused by missing real content and operational rules.',
        priority: 'Medium',
      },
    ],
  },

  'E-commerce Website': {
    confirmed: [
      {
        text: 'Online storefront enabling product browsing and category discovery.',
        source: 'Explicitly requested in client message',
        priority: 'High',
      },
      {
        text: 'Shopping cart functionality allowing customers to collect items before purchase.',
        source: 'Explicitly requested ("add items to cart")',
        priority: 'High',
      },
      {
        text: 'Online checkout and payment experience.',
        source: 'Explicitly requested ("pay easily")',
        priority: 'Critical',
      },
    ],
    missing: [
      {
        text: 'Shipping rate calculation, pincode serviceability, and courier integration.',
        reason: 'Required to calculate accurate checkout totals and dispatch orders.',
        priority: 'Critical',
      },
      {
        text: 'Inventory / SKU stock tracking with low-stock alerts and variant management.',
        reason: 'Prevents overselling handmade or limited-stock products.',
        priority: 'High',
      },
      {
        text: 'Return, refund, and order cancellation workflow.',
        reason: 'Essential for consumer trust and payment gateway compliance.',
        priority: 'High',
      },
      {
        text: 'Product search, filters (price, color, material), and sorting.',
        reason: 'Core usability feature once catalog exceeds ~15 items.',
        priority: 'Medium',
      },
      {
        text: 'Tax invoicing (GST) and automated order confirmation emails/SMS.',
        reason: 'Legal and operational necessity for online commerce.',
        priority: 'High',
      },
    ],
    unclear: [
      {
        text: 'Approximately how many products and variants (sizes/colors) will launch on Day 1?',
        reason: 'Determines catalog pagination, search engine, and bulk CSV import needs.',
        priority: 'Medium',
      },
      {
        text: 'Which payment gateways should be integrated (Razorpay, Stripe, COD)?',
        reason: 'Each gateway differs in fees, international cards, and webhook handling.',
        priority: 'Critical',
      },
      {
        text: 'How should loyalty points be earned, redeemed, and expired?',
        reason: 'Rule logic must be explicit before designing database schema.',
        priority: 'High',
      },
    ],
    conflicting: [
      {
        text: 'Client wants "extremely minimal checkout with no sign-up" AND "a loyalty points dashboard for every buyer".',
        reason: 'Loyalty tracking requires persistent user identity (account/OTP), which directly conflicts with pure guest checkout.',
        priority: 'Critical',
      },
    ],
    assumptions: [
      'Products ship domestically only unless international currency/tax is confirmed.',
      'Single vendor storefront (not a multi-seller marketplace).',
      'Client provides product photography, descriptions, dimensions, and pricing.',
    ],
    questions: [
      {
        question: 'How should we resolve guest checkout vs. loyalty accounts: allow guest checkout and prompt optional OTP sign-up after purchase to claim points?',
        reason: 'Resolves the direct conflict between no-sign-up checkout and persistent loyalty dashboards.',
        priority: 'Critical',
      },
      {
        question: 'Which payment providers must be supported (UPI, Razorpay/Stripe cards, Cash on Delivery)?',
        reason: 'Needed to design checkout steps, refunds, and merchant verification.',
        priority: 'Critical',
      },
      {
        question: 'Will shipping rates be flat-rate, weight-based, or integrated with a courier API (e.g. Shiprocket)?',
        reason: 'Directly determines checkout calculations and fulfillment automation.',
        priority: 'High',
      },
      {
        question: 'Do products have variants (size, leather finish, color, custom engraving)?',
        reason: 'Affects product schema, inventory counters, and product detail page UI.',
        priority: 'High',
      },
      {
        question: 'What is your return/exchange window and should customers request returns directly inside the site?',
        reason: 'Shapes post-purchase workflows and support load.',
        priority: 'Medium',
      },
    ],
  },

  'College Management System': {
    confirmed: [
      {
        text: 'Centralized web portal covering students, faculty, and administrative operations.',
        source: 'Explicitly requested in client message',
        priority: 'High',
      },
      {
        text: 'Student attendance tracking module.',
        source: 'Explicitly requested ("handle attendance")',
        priority: 'Critical',
      },
      {
        text: 'Exam results and academic grading records.',
        source: 'Explicitly requested ("exam results")',
        priority: 'Critical',
      },
    ],
    missing: [
      {
        text: 'Role-Based Access Control (RBAC) matrix for Admin, HOD, Faculty, Student, and Parent.',
        reason: 'Critical security boundary preventing unauthorized grade or record edits.',
        priority: 'Critical',
      },
      {
        text: 'Fee management, scholarship tracking, and online fee receipt generation.',
        reason: 'Usually mandatory for college ERP deployments.',
        priority: 'High',
      },
      {
        text: 'Department, semester, batch, and subject mapping structure.',
        reason: 'Foundational data model for attendance and results.',
        priority: 'Critical',
      },
      {
        text: 'Timetable scheduling and classroom/lab allocation.',
        reason: 'Pairs closely with daily faculty attendance workflows.',
        priority: 'Medium',
      },
      {
        text: 'Audit logging and backup/export (PDF/Excel) for university compliance.',
        reason: 'Required for academic record integrity and accreditation reviews.',
        priority: 'High',
      },
    ],
    unclear: [
      {
        text: 'What exact target launch date corresponds to "before the next semester starts"?',
        reason: 'Needed to determine whether full ERP or focused MVP fits the timeline.',
        priority: 'Critical',
      },
      {
        text: 'Should parents receive a dedicated read-only login or only automated SMS/email alerts?',
        reason: 'Message says "parents might need visibility" — scope is undecided.',
        priority: 'High',
      },
      {
        text: 'Are existing student records available in Excel/CSV or a legacy database for migration?',
        reason: 'Data migration can represent 20–30% of deployment effort.',
        priority: 'High',
      },
    ],
    conflicting: [
      {
        text: 'Broad multi-role college operations scope vs. tight "before next semester" deadline.',
        reason: 'Attendance + Results + Fees + Parent portal cannot all be safely hardened without phasing.',
        priority: 'High',
      },
    ],
    assumptions: [
      'Academic grading follows standard semester/SGPA/CGPA calculations unless specified.',
      'Web-first portal accessible on desktop and mobile browsers.',
      'Single campus deployment with standard institutional email authentication.',
    ],
    questions: [
      {
        question: 'What is the exact semester start date, and which modules are mandatory for Day 1 launch?',
        reason: 'Protects delivery quality by separating MVP modules from Phase 2 enhancements.',
        priority: 'Critical',
      },
      {
        question: 'Should we include a dedicated Parent Portal login, or send periodic attendance/result summaries via email/SMS?',
        reason: 'Reduces auth complexity if notification digests meet parent needs.',
        priority: 'High',
      },
      {
        question: 'How should grading and GPA calculations work (university-specific weightage, internal/external split)?',
        reason: 'Ensures exam result computation is mathematically accurate.',
        priority: 'Critical',
      },
      {
        question: 'Do you require online fee collection and automated receipt generation inside this portal?',
        reason: 'Introduces payment gateway compliance and accounting workflows.',
        priority: 'High',
      },
      {
        question: 'In what format are existing student and faculty records stored for initial import?',
        reason: 'Helps plan CSV bulk import tools and migration validation.',
        priority: 'Medium',
      },
    ],
  },

  'Hospital Management System': {
    confirmed: [
      {
        text: 'Patient-facing web portal showcasing doctors and specialties.',
        source: 'Explicitly requested in client message',
        priority: 'High',
      },
      {
        text: 'Online doctor appointment booking workflow.',
        source: 'Explicitly requested ("book appointments online")',
        priority: 'Critical',
      },
      {
        text: 'Digital prescriptions and lab report access with data privacy controls.',
        source: 'Explicitly requested in client message',
        priority: 'Critical',
      },
    ],
    missing: [
      {
        text: 'Doctor availability schedule management (shifts, leaves, slot duration).',
        reason: 'Prevents double-bookings and enables accurate real-time slots.',
        priority: 'Critical',
      },
      {
        text: 'Secure authentication (OTP/2FA) and role separation for Patient, Doctor, Lab Tech, Admin.',
        reason: 'Essential for medical record privacy and legal compliance.',
        priority: 'Critical',
      },
      {
        text: 'Billing, consultation fee payment, and insurance claim metadata.',
        reason: 'Needed if appointments require prepaid confirmation or invoices.',
        priority: 'High',
      },
      {
        text: 'Emergency contact prominence and walk-in queue management.',
        reason: 'Standard operational need for multi-specialty clinics.',
        priority: 'Medium',
      },
    ],
    unclear: [
      {
        text: 'Are consultation fees paid online during booking or at the clinic reception?',
        reason: 'Changes booking status lifecycle and payment integration requirements.',
        priority: 'High',
      },
      {
        text: 'Will lab reports be uploaded as PDFs by technicians or generated from structured test fields?',
        reason: 'Determines storage strategy vs. structured lab entry forms.',
        priority: 'High',
      },
      {
        text: 'What regulatory privacy standard applies (e.g., HIPAA / DISHA / local healthcare guidelines)?',
        reason: 'Drives encryption, audit trail, and retention policies.',
        priority: 'Critical',
      },
    ],
    conflicting: [
      {
        text: 'Frictionless public appointment booking vs. strict privacy controls for medical records.',
        reason: 'Booking can remain public-first while prescriptions/reports must live behind verified patient authentication.',
        priority: 'High',
      },
    ],
    assumptions: [
      'No real-time telemedicine video calling is required unless requested.',
      'Clinic operates on scheduled appointment slots rather than inpatient bed management.',
      'Data is encrypted in transit (HTTPS) and stored with strict role-based access.',
    ],
    questions: [
      {
        question: 'Must patients verify their identity via OTP/password before accessing prescriptions and lab reports?',
        reason: 'Protects sensitive health records from unauthorized exposure.',
        priority: 'Critical',
      },
      {
        question: 'Should patients pay consultation fees online during booking or settle at reception?',
        reason: 'Determines whether payment gateway and refund logic are needed.',
        priority: 'High',
      },
      {
        question: 'Will doctors enter digital prescriptions via structured forms or upload signed PDFs?',
        reason: 'Defines the doctor workspace UI and PDF generation scope.',
        priority: 'High',
      },
      {
        question: 'Do you require integration with any existing lab/diagnostic software?',
        reason: 'Third-party EHR/LIS integrations heavily impact timeline and cost.',
        priority: 'Medium',
      },
    ],
  },

  'Business Website': {
    confirmed: [
      {
        text: 'Professional corporate website presenting services and firm credibility.',
        source: 'Explicitly requested in client message',
        priority: 'High',
      },
      {
        text: 'Case studies section showcasing client outcomes.',
        source: 'Explicitly requested ("client case studies")',
        priority: 'High',
      },
      {
        text: 'Lead generation funnel / inquiry forms for inbound prospects.',
        source: 'Explicitly requested ("generate inbound leads")',
        priority: 'High',
      },
    ],
    missing: [
      {
        text: 'CMS / admin publishing workflow for blog posts, news, and case studies.',
        reason: 'Required so marketing team can publish without developer deploys.',
        priority: 'High',
      },
      {
        text: 'SEO metadata, schema markup, and analytics/conversion tracking.',
        reason: 'Essential for inbound lead acquisition and search ranking.',
        priority: 'Medium',
      },
      {
        text: 'CRM integration (HubSpot, Zoho, Salesforce, or webhook alerts) for leads.',
        reason: 'Prevents inquiry emails from falling through the cracks.',
        priority: 'Medium',
      },
      {
        text: 'Legal compliance pages (Privacy Policy, Terms, Cookie consent).',
        reason: 'Standard requirement for B2B websites collecting contact info.',
        priority: 'Low',
      },
    ],
    unclear: [
      {
        text: 'How frequently will the marketing team publish updates, and who approves them?',
        reason: 'Helps choose between simple JSON/Markdown CMS vs full headless CMS.',
        priority: 'Medium',
      },
      {
        text: 'Should leads book discovery calls directly on the site (e.g., Calendly embed)?',
        reason: 'Clarifies CTA design on hero and contact pages.',
        priority: 'Medium',
      },
    ],
    conflicting: [
      {
        text: 'No direct contradictions detected — monitor scope between simple static site vs. dynamic CMS.',
        reason: 'Flagged for confirmation during kickoff.',
        priority: 'Low',
      },
    ],
    assumptions: [
      'English is the primary site language (confirm if multi-language needed).',
      'Client supplies brand guidelines, logo assets, and approved case study copy.',
      'Site focuses on marketing/leads rather than customer portal login.',
    ],
    questions: [
      {
        question: 'Does your marketing team need a dashboard to edit pages, blog posts, and case studies directly?',
        reason: 'Determines whether a CMS backend or admin editor is required.',
        priority: 'High',
      },
      {
        question: 'Where should submitted lead forms be routed (email, Slack, HubSpot/Zoho CRM)?',
        reason: 'Ensures leads enter your sales pipeline automatically.',
        priority: 'High',
      },
      {
        question: 'Are brand guidelines, logos, team photos, and copy already prepared?',
        reason: 'Copywriting and asset delays are the #1 bottleneck for corporate sites.',
        priority: 'Medium',
      },
      {
        question: 'Do you require multi-language support for international markets?',
        reason: 'Adds localization routing and translation maintenance.',
        priority: 'Low',
      },
    ],
  },

  'Portfolio Website': {
    confirmed: [
      {
        text: 'Clean personal portfolio website showcasing curated case studies.',
        source: 'Explicitly requested in client message',
        priority: 'High',
      },
      {
        text: 'Downloadable resume / CV access for recruiters.',
        source: 'Explicitly requested ("resume")',
        priority: 'Medium',
      },
      {
        text: 'Direct contact workflow for hiring managers and freelance leads.',
        source: 'Explicitly requested ("reach out easily")',
        priority: 'High',
      },
    ],
    missing: [
      {
        text: 'Custom domain, social preview (OpenGraph) cards, and SEO metadata.',
        reason: 'Improves presentation when shared on LinkedIn or recruiter portals.',
        priority: 'Medium',
      },
      {
        text: 'Interactive case study template (problem, process, outcomes, gallery).',
        reason: 'Turns static screenshots into compelling hiring narratives.',
        priority: 'High',
      },
      {
        text: 'Light/Dark theme preference and motion accessibility options.',
        reason: 'Enhances visual polish for design-savvy reviewers.',
        priority: 'Low',
      },
      {
        text: 'Spam protection (honeypot/rate-limit) on the contact form.',
        reason: 'Prevents automated bot submissions to personal email.',
        priority: 'Low',
      },
    ],
    unclear: [
      {
        text: 'Should you be able to add new projects/articles via a dashboard or Markdown files?',
        reason: 'Determines static-site vs. lightweight CMS setup.',
        priority: 'Medium',
      },
      {
        text: 'Are any case studies NDA-protected requiring a passcode unlock?',
        reason: 'Common requirement for product/UX designers.',
        priority: 'Medium',
      },
    ],
    conflicting: [
      {
        text: 'Keep interactions minimal and fast while still standing out visually for creative recruiters.',
        reason: 'Requires disciplined micro-animations without hurting Lighthouse performance.',
        priority: 'Low',
      },
    ],
    assumptions: [
      'Portfolio highlights 4–8 curated case studies at launch.',
      'Recruiter inquiries go to the client email via form handler.',
      'Client supplies high-resolution mockups and updated PDF resume.',
    ],
    questions: [
      {
        question: 'Do any of your case studies require password protection due to client NDAs?',
        reason: 'Adds gated route handling if private work must be shown to recruiters.',
        priority: 'Medium',
      },
      {
        question: 'Do you prefer updating projects via an admin editor or editing simple content files?',
        reason: 'Avoids building an unnecessary database if updates are quarterly.',
        priority: 'Medium',
      },
      {
        question: 'Would you like a blog / design notes section included alongside case studies?',
        reason: 'Clarifies navigation structure and content modeling.',
        priority: 'Low',
      },
    ],
  },

  'Custom Project': {
    confirmed: [
      {
        text: 'Custom web application supporting internal request submission and approval workflows.',
        source: 'Derived from client message',
        priority: 'High',
      },
      {
        text: 'Role-based permissions for team members and approvers.',
        source: 'Explicitly requested ("role permissions are important")',
        priority: 'Critical',
      },
      {
        text: 'Responsive mobile support for on-the-go access.',
        source: 'Explicitly requested ("mobile support")',
        priority: 'High',
      },
    ],
    missing: [
      {
        text: 'Exact list of user roles and granular permission matrix (Create/Read/Approve/Admin).',
        reason: 'Prevents security flaws and rework during API development.',
        priority: 'Critical',
      },
      {
        text: 'Approval state machine (multi-level approvals, rejection comments, SLA escalations).',
        reason: 'Core business logic driving status transitions and notifications.',
        priority: 'Critical',
      },
      {
        text: 'Weekly report export format (PDF, CSV, automated email digest).',
        reason: 'Shapes charting library and scheduled job architecture.',
        priority: 'Medium',
      },
      {
        text: 'Authentication method (email/password vs. Google Workspace/Microsoft SSO).',
        reason: 'Impacts onboarding speed and enterprise IT compliance.',
        priority: 'High',
      },
    ],
    unclear: [
      {
        text: 'How many concurrent users and monthly requests should the system scale for?',
        reason: 'Guides database indexing, caching, and hosting budget.',
        priority: 'Medium',
      },
      {
        text: 'Does this tool need to integrate with Slack, Jira, Google Sheets, or email servers?',
        reason: 'External API integrations affect scope and authentication secrets.',
        priority: 'High',
      },
    ],
    conflicting: [
      {
        text: 'Rich custom workflow rules must stay intuitive on small mobile screens.',
        reason: 'Complex approval matrices need streamlined mobile card actions.',
        priority: 'Medium',
      },
    ],
    assumptions: [
      'Internal web application only (no public marketing storefront required).',
      'English UI with standard browser notification support.',
      'Audit timestamps recorded automatically for all approval actions.',
    ],
    questions: [
      {
        question: 'Please list every user role (e.g., Requester, Manager, Finance, Super Admin) and what each can edit or approve.',
        reason: 'Defines the exact authorization model before writing backend logic.',
        priority: 'Critical',
      },
      {
        question: 'Is approval single-step or multi-level with conditional routing based on category/amount?',
        reason: 'Drives workflow engine design and UI state handling.',
        priority: 'Critical',
      },
      {
        question: 'Should users log in with Google/Microsoft SSO or dedicated email/password accounts?',
        reason: 'Impacts authentication implementation and internal security policies.',
        priority: 'High',
      },
      {
        question: 'Which format should weekly performance summaries use (dashboard view, PDF export, CSV, or scheduled email)?',
        reason: 'Confirms reporting requirements and export tooling.',
        priority: 'Medium',
      },
    ],
  },
};
