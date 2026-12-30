import React, { useMemo } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Plus,
  ArrowRight,
  FolderKanban,
  SearchCheck,
  MessageSquareWarning,
  CheckCircle2,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import ProjectCard from '../components/ProjectCard';
import DashboardCard from '../components/DashboardCard';

export default function Dashboard() {
  const { projects, profile } = useApp();
  const navigate = useNavigate();

  const firstName = profile?.name?.split(' ')[0] || 'Developer';

  const stats = useMemo(() => {
    const total = projects.length;
    const underAnalysis = projects.filter(
      (p) => p.status === 'New Project' || p.status === 'Under Analysis'
    ).length;
    const pendingClarifications = projects.filter(
      (p) => p.status === 'Awaiting Client Clarification'
    ).length;
    const demosReadyOrApproved = projects.filter((p) =>
      ['Demo Ready', 'Client Approved', 'Ready for Development'].includes(p.status)
    ).length;

    return { total, underAnalysis, pendingClarifications, demosReadyOrApproved };
  }, [projects]);

  const recentProjects = useMemo(
    () =>
      [...projects]
        .sort((a, b) => new Date(b.updatedAt) - new Date(a.updatedAt))
        .slice(0, 3),
    [projects]
  );

  return (
    <div className="space-y-10 animate-fade-in">
      {/* Centered Welcome & Primary New Project Card */}
      <section className="mx-auto max-w-2xl pt-4 text-center sm:pt-8">
        <h1 className="text-3xl font-bold tracking-tight text-[#0F172A] dark:text-white sm:text-4xl">
          Welcome back, {firstName}
        </h1>
        <p className="mx-auto mt-3 max-w-lg text-sm leading-relaxed text-slate-500 dark:text-slate-400 sm:text-[15px]">
          DevBrief helps software developers turn unclear client messages into structured requirements, confirmed features, technical briefs, and interactive demo previews.
        </p>

        {/* Primary Focal Point: Large Centered New Project Card */}
        <Link
          to="/projects/new"
          className="group mx-auto mt-8 flex max-w-lg flex-col items-center rounded-2xl border-2 border-dashed border-slate-300 bg-white px-8 py-10 text-center shadow-[0_2px_10px_rgba(15,23,42,0.04)] transition-all duration-200 hover:border-[#2563EB] hover:bg-blue-50/30 hover:shadow-[0_8px_24px_-8px_rgba(37,99,235,0.22)] focus:outline-none focus:ring-2 focus:ring-blue-500/30 dark:border-slate-700 dark:bg-slate-900 dark:hover:border-blue-500 dark:hover:bg-blue-950/20"
        >
          <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-[#2563EB] text-white shadow-sm transition-transform duration-200 group-hover:scale-105 group-hover:bg-[#1D4ED8]">
            <Plus className="h-7 w-7 stroke-[2.2]" />
          </span>

          <span className="mt-4 text-lg font-bold tracking-tight text-[#0F172A] dark:text-white">
            New Project
          </span>
          <span className="mt-1.5 max-w-sm text-xs leading-relaxed text-slate-500 dark:text-slate-400">
            Paste a client email, WhatsApp message, or document to start the three-screen analysis workflow.
          </span>

          <span className="mt-5 inline-flex items-center gap-1.5 rounded-lg bg-[#2563EB] px-4 py-2 text-xs font-semibold text-white transition-colors group-hover:bg-[#1D4ED8]">
            Create Project
            <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
          </span>
        </Link>
      </section>

      {/* Recent Projects Section */}
      <section className="space-y-4">
        <div className="flex items-end justify-between gap-4 border-b border-slate-200/80 pb-3 dark:border-slate-800">
          <div>
            <h2 className="text-base font-semibold text-[#0F172A] dark:text-white">
              Recent Projects
            </h2>
            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
              Pick up where you left off across requirements, features, or demos.
            </p>
          </div>
          <Link
            to="/projects"
            className="inline-flex shrink-0 items-center gap-1 text-xs font-semibold text-[#2563EB] transition-colors hover:text-[#1D4ED8] dark:text-blue-400"
          >
            View All Projects
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        {recentProjects.length === 0 ? (
          <div className="card p-10 text-center">
            <p className="text-sm font-medium text-slate-700 dark:text-slate-300">
              No projects yet.
            </p>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              Click New Project above to analyze your first client requirement.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
            {recentProjects.map((project) => (
              <ProjectCard key={project.id} project={project} />
            ))}
          </div>
        )}
      </section>

      {/* Subtle Workspace Summary Strip */}
      <section className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <DashboardCard
          title="Total Projects"
          value={stats.total}
          icon={FolderKanban}
          onClick={() => navigate('/projects')}
        />
        <DashboardCard
          title="Under Analysis"
          value={stats.underAnalysis}
          icon={SearchCheck}
          onClick={() => navigate('/projects')}
        />
        <DashboardCard
          title="Pending Clarifications"
          value={stats.pendingClarifications}
          icon={MessageSquareWarning}
          onClick={() => navigate('/projects')}
        />
        <DashboardCard
          title="Demos Ready / Approved"
          value={stats.demosReadyOrApproved}
          icon={CheckCircle2}
          onClick={() => navigate('/projects')}
        />
      </section>
    </div>
  );
}
