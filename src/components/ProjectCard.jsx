import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Trash2, Clock } from 'lucide-react';
import StatusBadge from './StatusBadge';

export default function ProjectCard({ project, onDelete }) {
  const acceptedCount = (project.features || []).filter((f) => f.status === 'accepted').length;
  const updatedStr = new Date(project.updatedAt).toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });

  return (
    <div className="card card-hover flex h-full flex-col justify-between p-5">
      <div>
        <div className="flex items-start justify-between gap-2.5">
          <span className="truncate text-[11px] font-medium text-slate-500 dark:text-slate-400">
            {project.category}
          </span>
          <StatusBadge status={project.status} size="xs" />
        </div>

        <Link
          to={`/projects/${project.id}`}
          className="mt-2 block truncate text-[15px] font-semibold text-[#0F172A] transition-colors hover:text-[#2563EB] dark:text-white dark:hover:text-blue-400"
        >
          {project.name}
        </Link>

        <p className="mt-1.5 line-clamp-2 min-h-[2.5rem] text-xs leading-relaxed text-slate-500 dark:text-slate-400">
          {project.description || project.originalMessage}
        </p>
      </div>

      <div className="mt-5 flex items-center justify-between border-t border-slate-100 pt-3.5 text-xs dark:border-slate-800">
        <div className="flex items-center gap-1.5 text-slate-400 dark:text-slate-500">
          <Clock className="h-3.5 w-3.5" />
          <span>{updatedStr}</span>
          <span className="text-slate-300 dark:text-slate-700">·</span>
          <span>{acceptedCount} features</span>
        </div>

        <div className="flex items-center gap-1">
          {onDelete && (
            <button
              onClick={() => onDelete(project)}
              className="rounded-md p-1.5 text-slate-400 transition-colors hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-950/50 dark:hover:text-red-400"
              title="Delete project"
              aria-label={`Delete ${project.name}`}
            >
              <Trash2 className="h-3.5 w-3.5" />
            </button>
          )}
          <Link
            to={`/projects/${project.id}`}
            className="inline-flex items-center gap-1 rounded-md px-2 py-1 font-semibold text-[#2563EB] transition-colors hover:bg-blue-50 dark:text-blue-400 dark:hover:bg-blue-950/40"
          >
            Open
            <ArrowRight className="h-3 w-3" />
          </Link>
        </div>
      </div>
    </div>
  );
}
