import React, { useState, useMemo } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Search,
  Plus,
  LayoutGrid,
  List,
  Trash2,
  ArrowRight,
  FolderOpen,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { PROJECT_CATEGORIES, PROJECT_STATUSES } from '../utils/constants';
import StatusBadge from '../components/StatusBadge';
import ProjectCard from '../components/ProjectCard';
import ConfirmModal from '../components/ConfirmModal';

export default function MyProjects() {
  const { projects, deleteProject, setActiveProjectId } = useApp();
  const navigate = useNavigate();

  const [viewMode, setViewMode] = useState('grid'); // grid | table
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('All');
  const [statusFilter, setStatusFilter] = useState('All');
  const [sortBy, setSortBy] = useState('updated_desc');
  const [pendingDelete, setPendingDelete] = useState(null);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return projects
      .filter((p) => {
        if (categoryFilter !== 'All' && p.category !== categoryFilter) return false;
        if (statusFilter !== 'All' && p.status !== statusFilter) return false;
        if (
          q &&
          !`${p.name} ${p.clientReference} ${p.category} ${p.description} ${p.originalMessage}`
            .toLowerCase()
            .includes(q)
        ) {
          return false;
        }
        return true;
      })
      .sort((a, b) => {
        switch (sortBy) {
          case 'created_desc':
            return new Date(b.createdAt) - new Date(a.createdAt);
          case 'created_asc':
            return new Date(a.createdAt) - new Date(b.createdAt);
          case 'name_asc':
            return a.name.localeCompare(b.name);
          default:
            return new Date(b.updatedAt) - new Date(a.updatedAt);
        }
      });
  }, [projects, search, categoryFilter, statusFilter, sortBy]);

  const confirmDelete = () => {
    if (pendingDelete) {
      deleteProject(pendingDelete.id);
      setPendingDelete(null);
    }
  };

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Page Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#0F172A] dark:text-white">
            My Projects
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Browse, filter, and manage all client requirement briefs.
          </p>
        </div>
        <Link to="/projects/new" className="btn-primary">
          <Plus className="h-4 w-4" />
          New Project
        </Link>
      </div>

      {/* Filters Toolbar */}
      <div className="card p-3.5">
        <div className="grid grid-cols-1 gap-2.5 md:grid-cols-12 md:items-center">
          <div className="relative md:col-span-4">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search projects..."
              className="input-field pl-9"
            />
          </div>

          <div className="md:col-span-3">
            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="input-field"
              aria-label="Filter by category"
            >
              <option value="All">All Categories</option>
              {PROJECT_CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-2">
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="input-field"
              aria-label="Filter by status"
            >
              <option value="All">All Statuses</option>
              {PROJECT_STATUSES.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-center gap-2 md:col-span-3">
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              className="input-field flex-1"
              aria-label="Sort projects"
            >
              <option value="updated_desc">Last Updated</option>
              <option value="created_desc">Newest First</option>
              <option value="created_asc">Oldest First</option>
              <option value="name_asc">Name (A–Z)</option>
            </select>

            <div className="inline-flex shrink-0 rounded-lg border border-slate-200 bg-slate-50 p-0.5 dark:border-slate-700 dark:bg-slate-800">
              <button
                onClick={() => setViewMode('grid')}
                title="Grid view"
                aria-label="Grid view"
                className={`rounded-md p-1.5 transition-colors ${
                  viewMode === 'grid'
                    ? 'bg-white text-[#0F172A] shadow-xs dark:bg-slate-700 dark:text-white'
                    : 'text-slate-400 hover:text-slate-600'
                }`}
              >
                <LayoutGrid className="h-4 w-4" />
              </button>
              <button
                onClick={() => setViewMode('table')}
                title="Table view"
                aria-label="Table view"
                className={`rounded-md p-1.5 transition-colors ${
                  viewMode === 'table'
                    ? 'bg-white text-[#0F172A] shadow-xs dark:bg-slate-700 dark:text-white'
                    : 'text-slate-400 hover:text-slate-600'
                }`}
              >
                <List className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Results count */}
      <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
        <span>
          Showing <strong className="text-[#0F172A] dark:text-white">{filtered.length}</strong> of {projects.length} projects
        </span>
        {(search || categoryFilter !== 'All' || statusFilter !== 'All') && (
          <button
            onClick={() => {
              setSearch('');
              setCategoryFilter('All');
              setStatusFilter('All');
            }}
            className="font-semibold text-[#2563EB] hover:underline dark:text-blue-400"
          >
            Reset filters
          </button>
        )}
      </div>

      {/* Content */}
      {filtered.length === 0 ? (
        <div className="card flex flex-col items-center justify-center p-12 text-center">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-slate-100 text-slate-400 dark:bg-slate-800">
            <FolderOpen className="h-5 w-5" />
          </div>
          <h3 className="mt-4 text-sm font-semibold text-[#0F172A] dark:text-white">
            No matching projects
          </h3>
          <p className="mt-1 max-w-xs text-xs text-slate-500 dark:text-slate-400">
            Adjust your filters or start a new requirement analysis project.
          </p>
          <Link to="/projects/new" className="btn-primary mt-4 text-xs">
            <Plus className="h-3.5 w-3.5" /> New Project
          </Link>
        </div>
      ) : viewMode === 'grid' ? (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {filtered.map((project) => (
            <ProjectCard
              key={project.id}
              project={project}
              onDelete={(p) => setPendingDelete(p)}
            />
          ))}
        </div>
      ) : (
        <div className="card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200/80 bg-slate-50/70 text-[11px] font-semibold uppercase tracking-wide text-slate-500 dark:border-slate-800 dark:bg-slate-800/40 dark:text-slate-400">
                <tr>
                  <th className="px-5 py-3">Project</th>
                  <th className="px-4 py-3">Category</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Last Updated</th>
                  <th className="px-5 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {filtered.map((p) => (
                  <tr
                    key={p.id}
                    className="transition-colors hover:bg-slate-50/70 dark:hover:bg-slate-800/35"
                  >
                    <td className="px-5 py-3.5">
                      <button
                        onClick={() => {
                          setActiveProjectId(p.id);
                          navigate(`/projects/${p.id}`);
                        }}
                        className="text-left text-sm font-semibold text-[#0F172A] hover:text-[#2563EB] dark:text-white dark:hover:text-blue-400"
                      >
                        {p.name}
                      </button>
                      <p className="mt-0.5 line-clamp-1 max-w-md text-xs text-slate-500 dark:text-slate-400">
                        {p.description || p.clientReference}
                      </p>
                    </td>
                    <td className="px-4 py-3.5 text-xs text-slate-600 dark:text-slate-300">
                      {p.category}
                    </td>
                    <td className="px-4 py-3.5">
                      <StatusBadge status={p.status} size="xs" />
                    </td>
                    <td className="px-4 py-3.5 text-xs text-slate-500 dark:text-slate-400">
                      {new Date(p.updatedAt).toLocaleDateString('en-IN', {
                        day: 'numeric',
                        month: 'short',
                        year: 'numeric',
                      })}
                    </td>
                    <td className="px-5 py-3.5">
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          onClick={() => {
                            setActiveProjectId(p.id);
                            navigate(`/projects/${p.id}`);
                          }}
                          className="inline-flex items-center gap-1 rounded-md px-2.5 py-1.5 text-xs font-semibold text-[#2563EB] hover:bg-blue-50 dark:text-blue-400 dark:hover:bg-blue-950/40"
                        >
                          Open <ArrowRight className="h-3 w-3" />
                        </button>
                        <button
                          onClick={() => setPendingDelete(p)}
                          className="rounded-md p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-950/50 dark:hover:text-red-400"
                          title="Delete project"
                          aria-label={`Delete ${p.name}`}
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <ConfirmModal
        open={Boolean(pendingDelete)}
        title="Delete Project"
        message={
          pendingDelete ? (
            <>
              Are you sure you want to permanently delete <strong>{pendingDelete.name}</strong>? All requirements analysis, features, documentation, and demo feedback will be removed.
            </>
          ) : (
            ''
          )
        }
        confirmLabel="Delete Project"
        onConfirm={confirmDelete}
        onCancel={() => setPendingDelete(null)}
      />
    </div>
  );
}
