import React from 'react';
import { Link } from 'react-router-dom';
import { Check } from 'lucide-react';

export default function ProgressStepper({ projectId, activeStep = 1, project }) {
  const hasAnalysis = Boolean(project?.analysis);
  const acceptedFeatures = (project?.features || []).filter((f) => f.status === 'accepted').length;
  const hasDocs = Boolean(project?.documentation);

  const steps = [
    {
      num: 1,
      title: 'Requirements Analysis',
      meta: hasAnalysis ? 'Analyzed' : 'Pending',
      to: `/projects/${projectId}/requirements`,
      done: activeStep > 1 || (hasAnalysis && project?.status !== 'Under Analysis'),
    },
    {
      num: 2,
      title: 'Feature Recommendations',
      meta: `${acceptedFeatures} accepted`,
      to: `/projects/${projectId}/features`,
      done: activeStep > 2 || (acceptedFeatures > 0 && hasDocs),
    },
    {
      num: 3,
      title: 'Documentation & Demo',
      meta: project?.demoReviewStatus || project?.demoStatus || 'Draft',
      to: `/projects/${projectId}/documentation`,
      done:
        project?.demoReviewStatus === 'Demo Approved' ||
        project?.status === 'Client Approved' ||
        project?.status === 'Ready for Development',
    },
  ];

  return (
    <nav aria-label="Workflow progress" className="card px-3 py-2.5">
      <ol className="grid grid-cols-1 gap-2 sm:grid-cols-3">
        {steps.map((step) => {
          const isActive = step.num === activeStep;
          return (
            <li key={step.num}>
              <Link
                to={step.to}
                className={`flex items-center gap-3 rounded-lg px-3 py-2 transition-colors ${
                  isActive
                    ? 'bg-blue-50 text-[#0F172A] dark:bg-blue-950/40 dark:text-white'
                    : 'text-slate-600 hover:bg-slate-50 dark:text-slate-400 dark:hover:bg-slate-800/60'
                }`}
              >
                <span
                  className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[11px] font-bold ${
                    isActive
                      ? 'bg-[#2563EB] text-white'
                      : step.done
                      ? 'bg-emerald-600 text-white'
                      : 'border border-slate-300 bg-white text-slate-500 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-400'
                  }`}
                >
                  {step.done && !isActive ? <Check className="h-3.5 w-3.5" /> : step.num}
                </span>
                <div className="min-w-0">
                  <div
                    className={`truncate text-xs font-semibold ${
                      isActive ? 'text-[#2563EB] dark:text-blue-400' : ''
                    }`}
                  >
                    {step.title}
                  </div>
                  <div className="truncate text-[11px] text-slate-400 dark:text-slate-500">
                    {step.meta}
                  </div>
                </div>
              </Link>
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
