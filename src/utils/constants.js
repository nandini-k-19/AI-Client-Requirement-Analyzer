export const PROJECT_CATEGORIES = [
  'Restaurant Website',
  'E-commerce Website',
  'College Management System',
  'Business Website',
  'Portfolio Website',
  'Hospital Management System',
  'Custom Project',
];

export const PROJECT_STATUSES = [
  'New Project',
  'Under Analysis',
  'Awaiting Client Clarification',
  'Requirements Confirmed',
  'Feature Selection Completed',
  'Documentation Ready',
  'Demo Ready',
  'Changes Requested',
  'Client Approved',
  'Ready for Development',
];

export const DEMO_STATUSES = [
  'Draft',
  'Ready for Client Review',
  'Changes Requested',
  'Revised Demo',
  'Client Approved',
  'Ready for Development',
];

export const DEMO_REVIEW_STATUSES = [
  'Pending Review',
  'Demo Approved',
  'Changes Required',
];

export const CLARIFICATION_QUESTION_STATUSES = [
  'Answered',
  'Unanswered',
  'Awaiting Client Response',
  'Not Applicable',
];

export const QUESTION_STATUS_STYLES = {
  Answered: 'bg-emerald-50 text-emerald-700 ring-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-300 dark:ring-emerald-800',
  Unanswered: 'bg-amber-50 text-amber-700 ring-amber-200 dark:bg-amber-950/60 dark:text-amber-300 dark:ring-amber-800',
  'Awaiting Client Response': 'bg-blue-50 text-blue-700 ring-blue-200 dark:bg-blue-950/60 dark:text-blue-300 dark:ring-blue-800',
  'Not Applicable': 'bg-slate-100 text-slate-600 ring-slate-200 dark:bg-slate-800 dark:text-slate-400 dark:ring-slate-700',
};

export function normalizeQuestionStatus(status = '') {
  if (status === 'Answered' || status === 'Confirmed') return 'Answered';
  if (status === 'Awaiting Client Response' || status === 'Sent to Client') {
    return 'Awaiting Client Response';
  }
  if (status === 'Not Applicable') return 'Not Applicable';
  return 'Unanswered';
}

export const FEATURE_CATEGORIES = [
  'Core Experience',
  'Ordering & Commerce',
  'User Accounts',
  'Booking & Scheduling',
  'Admin & Operations',
  'Analytics & Reports',
  'Communication',
  'Security & Compliance',
  'UI / Content',
  'Integrations',
  'Custom',
];

export const STATUS_STYLES = {
  'New Project': 'bg-slate-100 text-slate-700 ring-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:ring-slate-700',
  'Under Analysis': 'bg-blue-50 text-blue-700 ring-blue-200 dark:bg-blue-950/60 dark:text-blue-300 dark:ring-blue-800',
  'Awaiting Client Clarification': 'bg-amber-50 text-amber-700 ring-amber-200 dark:bg-amber-950/60 dark:text-amber-300 dark:ring-amber-800',
  'Requirements Confirmed': 'bg-cyan-50 text-cyan-700 ring-cyan-200 dark:bg-cyan-950/60 dark:text-cyan-300 dark:ring-cyan-800',
  'Feature Selection Completed': 'bg-purple-50 text-purple-700 ring-purple-200 dark:bg-purple-950/60 dark:text-purple-300 dark:ring-purple-800',
  'Documentation Ready': 'bg-indigo-50 text-indigo-700 ring-indigo-200 dark:bg-indigo-950/60 dark:text-indigo-300 dark:ring-indigo-800',
  'Demo Ready': 'bg-sky-50 text-sky-700 ring-sky-200 dark:bg-sky-950/60 dark:text-sky-300 dark:ring-sky-800',
  'Changes Requested': 'bg-orange-50 text-orange-700 ring-orange-200 dark:bg-orange-950/60 dark:text-orange-300 dark:ring-orange-800',
  'Client Approved': 'bg-green-50 text-green-700 ring-green-200 dark:bg-green-950/60 dark:text-green-300 dark:ring-green-800',
  'Ready for Development': 'bg-emerald-100 text-emerald-800 ring-emerald-300 dark:bg-emerald-950/80 dark:text-emerald-300 dark:ring-emerald-700',
  // Demo statuses
  'Draft': 'bg-slate-100 text-slate-700 ring-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:ring-slate-700',
  'Ready for Client Review': 'bg-sky-50 text-sky-700 ring-sky-200 dark:bg-sky-950/60 dark:text-sky-300 dark:ring-sky-800',
  'Revised Demo': 'bg-purple-50 text-purple-700 ring-purple-200 dark:bg-purple-950/60 dark:text-purple-300 dark:ring-purple-800',
  // Final Developer Demo Review statuses
  'Pending Review': 'bg-amber-50 text-amber-700 ring-amber-200 dark:bg-amber-950/60 dark:text-amber-300 dark:ring-amber-800',
  'Demo Approved': 'bg-green-50 text-green-700 ring-green-200 dark:bg-green-950/60 dark:text-green-300 dark:ring-green-800',
  'Changes Required': 'bg-orange-50 text-orange-700 ring-orange-200 dark:bg-orange-950/60 dark:text-orange-300 dark:ring-orange-800',
};

export const STATUS_DOT_COLORS = {
  'New Project': 'bg-slate-400',
  'Under Analysis': 'bg-[#2563EB]',
  'Awaiting Client Clarification': 'bg-amber-500',
  'Requirements Confirmed': 'bg-[#06B6D4]',
  'Feature Selection Completed': 'bg-[#7C3AED]',
  'Documentation Ready': 'bg-indigo-500',
  'Demo Ready': 'bg-sky-500',
  'Changes Requested': 'bg-orange-500',
  'Client Approved': 'bg-[#16A34A]',
  'Ready for Development': 'bg-emerald-600',
  'Draft': 'bg-slate-400',
  'Ready for Client Review': 'bg-sky-500',
  'Revised Demo': 'bg-[#7C3AED]',
  'Pending Review': 'bg-amber-500',
  'Demo Approved': 'bg-[#16A34A]',
  'Changes Required': 'bg-orange-500',
};

export const PRIORITY_STYLES = {
  Critical: 'bg-red-50 text-red-700 ring-red-200 dark:bg-red-950/60 dark:text-red-300 dark:ring-red-800',
  High: 'bg-orange-50 text-orange-700 ring-orange-200 dark:bg-orange-950/60 dark:text-orange-300 dark:ring-orange-800',
  Medium: 'bg-blue-50 text-blue-700 ring-blue-200 dark:bg-blue-950/60 dark:text-blue-300 dark:ring-blue-800',
  Low: 'bg-slate-100 text-slate-600 ring-slate-200 dark:bg-slate-800 dark:text-slate-400 dark:ring-slate-700',
};

export const STAGE_LABELS = {
  intake: 'Project Intake',
  requirements: 'Screen 1 · Requirements Analysis',
  features: 'Screen 2 · Feature Selection',
  documentation: 'Screen 3 · Docs & Demo',
  approved: 'Ready for Development',
};

export const DEMO_ACCENT_PRESETS = [
  { name: 'Royal Blue', hex: '#2563EB' },
  { name: 'Cyan Pulse', hex: '#06B6D4' },
  { name: 'Emerald', hex: '#16A34A' },
  { name: 'Violet', hex: '#7C3AED' },
  { name: 'Warm Terracotta', hex: '#EA580C' },
  { name: 'Rose Crimson', hex: '#E11D48' },
  { name: 'Amber Gold', hex: '#D97706' },
  { name: 'Slate Dark', hex: '#0F172A' },
];

export const CATEGORY_SHORT_LABELS = {
  'Restaurant Website': 'Restaurant',
  'E-commerce Website': 'E-commerce',
  'College Management System': 'College MS',
  'Business Website': 'Business',
  'Portfolio Website': 'Portfolio',
  'Hospital Management System': 'Hospital MS',
  'Custom Project': 'Custom',
};

export const DEFAULT_DEVELOPER_PROFILE = {
  name: 'Aarav Kulkarni',
  email: 'developer@devbrief.io',
  role: 'Senior Full-Stack Developer',
  organization: 'DevBrief Engineering Studio',
  bio: 'Specializing in turning ambiguous client briefs into crisp technical specs and rapid interactive prototypes.',
};

export const DEFAULT_NOTIFICATIONS = {
  criticalGapAlerts: true,
  clarificationReminders: true,
  demoReviewAlerts: true,
  autoSaveDrafts: true,
  compactTables: false,
};
