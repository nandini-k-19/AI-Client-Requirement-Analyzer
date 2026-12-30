import React, { useEffect, useMemo, useState } from 'react';
import {
  Play,
  Pause,
  RotateCw,
  ThumbsUp,
  RotateCcw,
  Globe,
  Monitor,
  Tablet,
  Smartphone,
  RefreshCw,
  Loader2,
  CheckCircle2,
  Info,
} from 'lucide-react';
import InteractiveDemoPreview from './InteractiveDemoPreview';

/**
 * Three distinct interactive demo preview players driven directly from the approved
 * project brief & documentation (Homepage, Features/UX, Complete Responsive Website).
 *
 * Honesty note: Displays a clear fallback notice when external AI video generation
 * (VIDEO_API_KEY) is not configured — never fakes MP4 video files.
 */
function SingleDemoCard({
  number,
  title,
  description,
  scenes,
  onRegenerate,
  regenerating,
  responsivePreview = false,
  demo,
}) {
  const [playing, setPlaying] = useState(false);
  const [sceneIdx, setSceneIdx] = useState(0);
  const [progress, setProgress] = useState(0);
  const [viewport, setViewport] = useState('desktop');

  useEffect(() => {
    if (!playing) return undefined;
    const timer = setInterval(() => {
      setProgress((p) => {
        if (p >= 100) {
          setSceneIdx((idx) => (idx + 1) % scenes.length);
          return 0;
        }
        return p + 5;
      });
    }, 180);
    return () => clearInterval(timer);
  }, [playing, scenes.length]);

  const current = scenes[sceneIdx] || scenes[0];
  const widthClass =
    !responsivePreview || viewport === 'desktop'
      ? 'w-full'
      : viewport === 'tablet'
      ? 'mx-auto max-w-xl'
      : 'mx-auto max-w-xs';

  return (
    <div className="db-surface flex flex-col overflow-hidden rounded-2xl">
      <div className="flex flex-wrap items-start justify-between gap-2 border-b border-[#DFE6DD] bg-[#EEF2EB]/70 px-4 py-3">
        <div>
          <span className="text-[10px] font-bold uppercase tracking-wider text-[#789B82]">
            Demo Preview {number}
          </span>
          <h3 className="text-sm font-bold text-[#26332C]">{title}</h3>
          <p className="mt-0.5 text-[11px] text-[#68766C]">{description}</p>
        </div>
        <button
          type="button"
          onClick={onRegenerate}
          disabled={regenerating}
          className="inline-flex items-center gap-1 rounded-lg border border-[#DFE6DD] bg-white px-2.5 py-1 text-[10px] font-semibold text-[#285943] hover:bg-[#EEF2EB] disabled:opacity-50"
        >
          {regenerating ? (
            <Loader2 className="h-3 w-3 animate-spin" />
          ) : (
            <RefreshCw className="h-3 w-3" />
          )}
          Regenerate
        </button>
      </div>

      {responsivePreview && (
        <div className="flex items-center justify-center gap-1 border-b border-[#DFE6DD] bg-[#F6F5EF] py-2 text-[11px]">
          {[
            { id: 'desktop', label: 'Desktop', icon: Monitor },
            { id: 'tablet', label: 'Tablet', icon: Tablet },
            { id: 'mobile', label: 'Mobile', icon: Smartphone },
          ].map((vp) => {
            const Icon = vp.icon;
            return (
              <button
                key={vp.id}
                type="button"
                onClick={() => setViewport(vp.id)}
                className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 font-semibold transition ${
                  viewport === vp.id
                    ? 'bg-[#285943] text-white'
                    : 'text-[#68766C] hover:bg-[#EEF2EB]'
                }`}
              >
                <Icon className="h-3 w-3" /> {vp.label}
              </button>
            );
          })}
        </div>
      )}

      {/* Viewport */}
      <div className="flex-1 bg-[#1B2620] p-4">
        <div className={`transition-all duration-300 ${widthClass}`}>
          {responsivePreview && demo && sceneIdx === scenes.length - 1 ? (
            <div className="max-h-72 overflow-y-auto rounded-xl bg-white p-1">
              <InteractiveDemoPreview demo={demo} />
            </div>
          ) : (
            <div
              className="flex min-h-[190px] flex-col items-center justify-center rounded-xl px-5 py-7 text-center text-white"
              style={{
                background:
                  number === 1
                    ? 'linear-gradient(135deg, #1F4634 0%, #285943 50%, #789B82 100%)'
                    : number === 2
                    ? 'linear-gradient(135deg, #26332C 0%, #3E725A 60%, #789B82 100%)'
                    : 'linear-gradient(135deg, #285943 0%, #5B8168 55%, #A8BFA8 100%)',
              }}
            >
              <span className="rounded-full bg-white/15 px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider">
                {current.eyebrow}
              </span>
              <h4 className="mt-2.5 text-lg font-extrabold">{current.title}</h4>
              <p className="mt-1.5 max-w-md text-xs leading-relaxed text-[#EEF2EB]/90">
                {current.body}
              </p>
              {current.chips?.length > 0 && (
                <div className="mt-4 flex flex-wrap justify-center gap-1.5">
                  {current.chips.map((c) => (
                    <span
                      key={c}
                      className="rounded-full border border-white/25 bg-white/10 px-2.5 py-0.5 text-[10px] font-medium"
                    >
                      {c}
                    </span>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Controls */}
      <div className="space-y-2 border-t border-white/10 bg-[#17211B] px-4 py-2.5 text-white">
        <div className="h-1 w-full overflow-hidden rounded-full bg-white/15">
          <div
            className="h-full rounded-full bg-[#A8BFA8] transition-all duration-150"
            style={{ width: `${Math.min(100, ((sceneIdx + progress / 100) / scenes.length) * 100)}%` }}
          />
        </div>
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              aria-label={`Play preview ${number}`}
              onClick={() => setPlaying((p) => !p)}
              className="inline-flex items-center gap-1 rounded-lg bg-[#789B82] px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-[#8BAF94]"
            >
              {playing ? <Pause className="h-3 w-3" /> : <Play className="h-3 w-3" />}
              {playing ? 'Pause' : 'Play'}
            </button>
            <button
              type="button"
              aria-label={`Replay preview ${number}`}
              onClick={() => {
                setSceneIdx(0);
                setProgress(0);
                setPlaying(true);
              }}
              className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] text-[#EEF2EB] hover:bg-white/10"
            >
              <RotateCw className="h-3 w-3" /> Replay
            </button>
          </div>
          <span className="text-[10px] text-[#A8BFA8]">
            {sceneIdx + 1} / {scenes.length}
          </span>
        </div>
      </div>
    </div>
  );
}

export default function DemoWalkthroughPlayer({
  demo,
  brief,
  busy,
  isApproved,
  videoConfigured = false,
  onRegenerate,
  onApproveAndCreate,
  onRequestChanges,
}) {
  const demo1Scenes = useMemo(
    () => [
      {
        eyebrow: 'Header & Navigation',
        title: demo?.title || brief?.title || 'Homepage Preview',
        body: 'Sticky navigation bar, DevBrief branding, and clear call-to-action.',
        chips: (demo?.nav_items || brief?.website_pages || ['Home', 'Features', 'About']).slice(0, 5),
      },
      {
        eyebrow: 'Hero & Palette',
        title: 'Visual Identity & Hero Section',
        body: demo?.tagline || brief?.overview || 'Semi-green palette with clean modern typography.',
        chips: ['#285943 Forest', '#789B82 Sage', '#F6F5EF Ivory'],
      },
    ],
    [demo, brief]
  );

  const demo2Scenes = useMemo(
    () => [
      {
        eyebrow: 'Core Functionality',
        title: 'Primary Website Features',
        body: (brief?.functional_requirements || []).slice(0, 3).join(' · ') || 'Interactive user workflows built from approved specifications.',
        chips: (demo?.accepted_features || brief?.functional_requirements || ['Forms', 'Search', 'Dashboard']).slice(0, 4),
      },
      {
        eyebrow: 'User Flow',
        title: 'Key Workflows & Roles',
        body: (brief?.objectives || []).slice(0, 2).join(' · ') || 'Clear navigation between forms, content, and actions.',
        chips: (brief?.user_roles || ['Developer', 'User']).slice(0, 4),
      },
    ],
    [demo, brief]
  );

  const demo3Scenes = useMemo(
    () => [
      {
        eyebrow: 'Site Structure',
        title: 'Complete Multi-Page Architecture',
        body: 'Responsive layout across desktop, tablet, and mobile viewports.',
        chips: (brief?.website_pages || ['Home', 'Menu', 'Booking', 'Contact']).slice(0, 6),
      },
      {
        eyebrow: 'Interactive View',
        title: 'Live Sandboxed Preview',
        body: 'Test navigation and interactive sections directly inside the preview frame.',
        chips: (brief?.technical_requirements || ['React', 'FastAPI', 'MySQL']).slice(0, 4),
      },
    ],
    [brief]
  );

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-lg font-bold text-[#26332C]">
            Three Demo Previews {demo ? `(Spec v${demo.brief_version})` : ''}
          </h2>
          <p className="text-xs text-[#68766C]">
            Review homepage branding, core features/UX, and full responsive layout before creating your website.
          </p>
        </div>
        {!videoConfigured && (
          <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-300 bg-amber-50 px-3 py-1 text-[11px] font-medium text-amber-900">
            <Info className="h-3.5 w-3.5 text-amber-600" />
            Interactive Preview Fallback (set VIDEO_API_KEY for external MP4 video generation)
          </span>
        )}
      </div>

      <div className="grid gap-5 lg:grid-cols-3">
        <SingleDemoCard
          number={1}
          title="Homepage & Landing Page"
          description="Header, navigation, hero layout, color palette & branding."
          scenes={demo1Scenes}
          onRegenerate={onRegenerate}
          regenerating={busy === 'syncUpdate'}
        />
        <SingleDemoCard
          number={2}
          title="Features & User Experience"
          description="Key features, forms, navigation flows & expected behavior."
          scenes={demo2Scenes}
          onRegenerate={onRegenerate}
          regenerating={busy === 'syncUpdate'}
        />
        <SingleDemoCard
          number={3}
          title="Complete Responsive Website"
          description="Desktop, tablet & mobile preview across all pages."
          scenes={demo3Scenes}
          onRegenerate={onRegenerate}
          regenerating={busy === 'syncUpdate'}
          responsivePreview
          demo={demo}
        />
      </div>

      {/* Primary Action Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#DFE6DD] bg-[#EEF2EB]/75 p-4">
        <div className="text-xs text-[#26332C]">
          {isApproved ? (
            <span className="inline-flex items-center gap-1.5 font-semibold text-[#285943]">
              <CheckCircle2 className="h-4 w-4" />
              Demo approved — website generated and ready to preview or download.
            </span>
          ) : (
            <span>Satisfied with all three previews? Approve to build your website, or request changes via AI Chat.</span>
          )}
        </div>
        <div className="flex flex-wrap gap-2.5">
          <button type="button" onClick={onRequestChanges} className="db-btn-secondary px-4 py-2 text-xs">
            <RotateCcw className="h-3.5 w-3.5" /> Request Changes
          </button>
          <button
            type="button"
            disabled={busy === 'createSite'}
            onClick={onApproveAndCreate}
            className="db-btn-primary px-5 py-2 text-xs shadow-glow"
          >
            {busy === 'createSite' ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : isApproved ? (
              <Globe className="h-3.5 w-3.5" />
            ) : (
              <ThumbsUp className="h-3.5 w-3.5" />
            )}
            {isApproved ? 'Open & Download Website' : 'Like Demo & Create Website'}
          </button>
        </div>
      </div>
    </div>
  );
}
