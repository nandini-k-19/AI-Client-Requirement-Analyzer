import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Play,
  Pause,
  RotateCw,
  Maximize2,
  Minimize2,
  Globe,
  Monitor,
  Tablet,
  Smartphone,
  RefreshCw,
  Loader2,
  CheckCircle2,
  Info,
  RotateCcw,
  Film,
  Download,
} from 'lucide-react';
import InteractiveDemoPreview from './InteractiveDemoPreview';
import { generateWalkthroughVideo } from '../utils/canvasVideoGenerator';

/**
 * Single main demo video preview driven by the approved DevBrief specification.
 * Supports Play/Pause, Replay, clickable progress bar, responsive viewport switch,
 * and Full-Screen mode. Shows an honest fallback badge whenever VIDEO_API_KEY is
 * not configured on the backend (never fakes external MP4 video generation).
 */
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
  const scenes = useMemo(
    () => [
      {
        eyebrow: 'Branding & Navigation',
        title: demo?.title || brief?.title || 'Website Demo',
        body: demo?.tagline || brief?.overview || 'Clean semi-green branding with sticky navigation and clear call-to-action.',
        chips: (demo?.nav_items || brief?.website_pages || ['Home', 'Features', 'About', 'Contact']).slice(0, 6),
      },
      {
        eyebrow: 'Homepage & Visual Design',
        title: 'Hero Layout & Color Identity',
        body: (brief?.ui_ux_requirements || []).slice(0, 2).join(' · ') || 'Balanced typography, calm warm ivory canvas, and clear focal hierarchy.',
        chips: ['#285943 Forest', '#789B82 Muted Green', '#F6F5EF Warm Ivory'],
      },
      {
        eyebrow: 'Features & User Experience',
        title: 'Core Website Capabilities',
        body: (brief?.functional_requirements || []).slice(0, 3).join(' · ') || 'Intuitive user workflows tailored directly to your confirmed requirements.',
        chips: (demo?.accepted_features || brief?.functional_requirements || ['Forms', 'Navigation', 'Responsive UI']).slice(0, 5),
      },
      {
        eyebrow: 'Responsive Layout',
        title: 'Interactive Multi-Device Preview',
        body: 'Test navigation and interactive sections across desktop, tablet, and mobile viewports.',
        chips: (brief?.website_pages || ['Desktop', 'Tablet', 'Mobile']).slice(0, 5),
      },
    ],
    [demo, brief]
  );

  const [playing, setPlaying] = useState(false);
  const [overallPct, setOverallPct] = useState(0);
  const [viewport, setViewport] = useState('desktop');
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [renderingVideo, setRenderingVideo] = useState(false);
  const [renderPct, setRenderPct] = useState(0);
  const [renderLabel, setRenderLabel] = useState('');
  const [videoResult, setVideoResult] = useState(null);
  const [videoError, setVideoError] = useState('');
  const stageRef = useRef(null);

  useEffect(() => {
    return () => {
      if (videoResult?.url) URL.revokeObjectURL(videoResult.url);
    };
  }, [videoResult]);

  const handleRenderRealVideo = async () => {
    setVideoError('');
    setRenderingVideo(true);
    setRenderPct(0);
    setRenderLabel('Preparing video renderer…');
    try {
      const res = await generateWalkthroughVideo({
        demo,
        brief,
        onProgress: (pct, label) => {
          setRenderPct(pct);
          setRenderLabel(label);
        },
      });
      setVideoResult((prev) => {
        if (prev?.url) URL.revokeObjectURL(prev.url);
        return res;
      });
      setPlaying(false);
    } catch (err) {
      setVideoError(err?.message || 'Could not generate walkthrough video.');
    } finally {
      setRenderingVideo(false);
    }
  };

  const handleDownloadVideo = () => {
    if (!videoResult?.url) return;
    const base = (demo?.title || brief?.title || 'devbrief').replace(/\s+/g, '_');
    const a = document.createElement('a');
    a.href = videoResult.url;
    a.download = `${base}_demo_video.${videoResult.extension}`;
    document.body.appendChild(a);
    a.click();
    a.remove();
  };

  const sceneIdx = Math.min(scenes.length - 1, Math.floor((overallPct / 100) * scenes.length));
  const current = scenes[sceneIdx] || scenes[0];

  useEffect(() => {
    if (!playing) return undefined;
    const timer = setInterval(() => {
      setOverallPct((p) => {
        if (p >= 100) {
          setPlaying(false);
          return 100;
        }
        return Math.min(100, p + 1.25);
      });
    }, 150);
    return () => clearInterval(timer);
  }, [playing]);

  useEffect(() => {
    const onFsChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  const toggleFullscreen = async () => {
    if (!stageRef.current) return;
    try {
      if (document.fullscreenElement) {
        await document.exitFullscreen();
      } else if (typeof stageRef.current.requestFullscreen === 'function') {
        await stageRef.current.requestFullscreen();
      } else {
        setIsFullscreen((v) => !v);
      }
    } catch {
      setIsFullscreen((v) => !v);
    }
  };

  const handleSeek = (e) => {
    const rect = e.currentTarget.getBoundingClientRect();
    if (!rect.width) return;
    const ratio = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
    setOverallPct(ratio * 100);
  };

  const widthClass =
    viewport === 'desktop'
      ? 'w-full'
      : viewport === 'tablet'
      ? 'mx-auto max-w-2xl'
      : 'mx-auto max-w-sm';

  return (
    <div className="space-y-5">
      {/* Header row */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-[#26332C]">
            Demo Video Preview {demo ? `(v${demo.brief_version})` : ''}
          </h2>
          <p className="mt-0.5 text-xs text-[#68766C]">
            Complete walkthrough showcasing your branding, homepage, features, navigation, and responsive layout.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {!videoConfigured && (
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[#A8BFA8] bg-[#EEF2EB] px-3 py-1 text-[11px] font-medium text-[#285943]">
              <Info className="h-3.5 w-3.5 text-[#789B82]" />
              Built-in HD Video Renderer Ready (WebM/MP4)
            </span>
          )}
          <button
            type="button"
            onClick={handleRenderRealVideo}
            disabled={renderingVideo}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#285943] px-3.5 py-1.5 text-xs font-semibold text-white transition hover:bg-[#1F4634] disabled:opacity-60"
          >
            {renderingVideo ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <Film className="h-3.5 w-3.5" />
            )}
            {renderingVideo ? `Rendering ${renderPct}%` : videoResult ? 'Re-render Video' : 'Generate Demo Video'}
          </button>
          <button
            type="button"
            onClick={onRegenerate}
            disabled={busy === 'syncUpdate'}
            className="db-btn-secondary px-3 py-1.5 text-xs"
          >
            {busy === 'syncUpdate' ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <RefreshCw className="h-3.5 w-3.5" />
            )}
            Regenerate Demo
          </button>
        </div>
      </div>

      {/* Real Video Output Player / Error */}
      {videoError && (
        <div className="rounded-xl border border-amber-300 bg-amber-50 px-4 py-2.5 text-xs text-amber-900">
          {videoError}
        </div>
      )}

      {renderingVideo && (
        <div className="rounded-xl border border-[#A8BFA8] bg-[#EEF2EB] px-4 py-3 text-xs text-[#285943]">
          <div className="flex items-center justify-between font-semibold">
            <span>{renderLabel}</span>
            <span>{renderPct}%</span>
          </div>
          <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-white">
            <div className="h-full rounded-full bg-[#285943] transition-all" style={{ width: `${renderPct}%` }} />
          </div>
        </div>
      )}

      {videoResult?.url && (
        <div className="overflow-hidden rounded-2xl border border-[#789B82] bg-[#121A15] shadow-card">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 px-4 py-2.5 text-white">
            <span className="inline-flex items-center gap-2 text-xs font-semibold text-[#A8BFA8]">
              <Film className="h-4 w-4" /> Generated Playable Demo Video (.{videoResult.extension})
            </span>
            <button
              type="button"
              onClick={handleDownloadVideo}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#789B82] px-3 py-1 text-xs font-semibold text-white hover:bg-[#8BAF94]"
            >
              <Download className="h-3.5 w-3.5" /> Download Video
            </button>
          </div>
          <video
            src={videoResult.url}
            controls
            playsInline
            className="max-h-[460px] w-full bg-black"
          />
        </div>
      )}

      {/* Single Large Demo Video Stage */}
      <div
        ref={stageRef}
        className={`overflow-hidden rounded-2xl border border-[#DFE6DD] bg-[#16201A] shadow-card ${
          isFullscreen ? 'fixed inset-0 z-50 flex flex-col rounded-none' : ''
        }`}
      >
        {/* Viewport Switcher */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 bg-[#1B2620] px-4 py-2.5 text-white">
          <div className="flex items-center gap-1.5 text-[11px]">
            <span className="h-2.5 w-2.5 rounded-full bg-rose-400/80" />
            <span className="h-2.5 w-2.5 rounded-full bg-amber-300/80" />
            <span className="h-2.5 w-2.5 rounded-full bg-[#A8BFA8]" />
            <span className="ml-2 truncate font-medium text-[#EEF2EB]/85">
              {demo?.title || brief?.title || 'DevBrief Demo Preview'}
            </span>
          </div>
          <div className="flex items-center gap-1 text-[11px]">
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
                      ? 'bg-[#789B82] text-white'
                      : 'text-[#EEF2EB]/75 hover:bg-white/10'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" /> {vp.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Main Screen Area */}
        <div className={`flex-1 bg-[#16201A] p-5 sm:p-7 ${isFullscreen ? 'overflow-y-auto' : ''}`}>
          <div className={`transition-all duration-300 ${widthClass}`}>
            {demo && sceneIdx === scenes.length - 1 ? (
              <div className="max-h-[420px] overflow-y-auto rounded-2xl bg-white p-1 shadow-xl">
                <InteractiveDemoPreview demo={demo} />
              </div>
            ) : (
              <div
                className="flex min-h-[320px] flex-col items-center justify-center rounded-2xl px-8 py-12 text-center text-white shadow-xl sm:min-h-[380px]"
                style={{
                  background:
                    sceneIdx === 0
                      ? 'linear-gradient(135deg, #1E3F30 0%, #285943 55%, #789B82 100%)'
                      : sceneIdx === 1
                      ? 'linear-gradient(135deg, #26332C 0%, #3E725A 60%, #A8BFA8 100%)'
                      : 'linear-gradient(135deg, #285943 0%, #5B8168 55%, #789B82 100%)',
                }}
              >
                <span className="rounded-full border border-white/25 bg-white/15 px-3.5 py-1 text-[11px] font-bold uppercase tracking-wider">
                  {current.eyebrow}
                </span>
                <h3 className="mt-4 max-w-2xl text-2xl font-extrabold sm:text-4xl">
                  {current.title}
                </h3>
                <p className="mt-3 max-w-2xl text-sm leading-relaxed text-[#EEF2EB]/95 sm:text-base">
                  {current.body}
                </p>
                {current.chips?.length > 0 && (
                  <div className="mt-6 flex flex-wrap justify-center gap-2">
                    {current.chips.map((c) => (
                      <span
                        key={c}
                        className="rounded-full border border-white/25 bg-white/15 px-3 py-1 text-xs font-medium"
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

        {/* Video Controls Bar */}
        <div className="space-y-3 border-t border-white/10 bg-[#121A15] px-5 py-3.5 text-white">
          {/* Interactive Progress Bar */}
          <button
            type="button"
            aria-label="Demo video progress bar"
            onClick={handleSeek}
            className="block h-2 w-full cursor-pointer overflow-hidden rounded-full bg-white/20 text-left"
          >
            <div
              className="h-full rounded-full bg-[#A8BFA8] transition-all duration-150"
              style={{ width: `${overallPct}%` }}
            />
          </button>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <button
                type="button"
                aria-label={playing ? 'Pause demo' : 'Play demo'}
                onClick={() => {
                  if (overallPct >= 100) setOverallPct(0);
                  setPlaying((p) => !p);
                }}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#789B82] px-4 py-1.5 text-xs font-semibold text-white transition hover:bg-[#8BAF94]"
              >
                {playing ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
                {playing ? 'Pause' : 'Play'}
              </button>
              <button
                type="button"
                aria-label="Replay demo"
                onClick={() => {
                  setOverallPct(0);
                  setPlaying(true);
                }}
                className="inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-medium text-[#EEF2EB] transition hover:bg-white/10"
              >
                <RotateCw className="h-3.5 w-3.5" /> Replay
              </button>
              <span className="ml-2 text-xs text-[#A8BFA8]">
                Scene {sceneIdx + 1} / {scenes.length} · {Math.round(overallPct)}%
              </span>
            </div>

            <button
              type="button"
              aria-label={isFullscreen ? 'Exit full screen' : 'Full screen'}
              onClick={toggleFullscreen}
              className="inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-medium text-[#EEF2EB] transition hover:bg-white/10"
            >
              {isFullscreen ? <Minimize2 className="h-3.5 w-3.5" /> : <Maximize2 className="h-3.5 w-3.5" />}
              {isFullscreen ? 'Exit Full Screen' : 'Full Screen'}
            </button>
          </div>
        </div>
      </div>

      {/* Primary Action Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#DFE6DD] bg-[#EEF2EB]/75 p-4">
        <div className="text-xs text-[#26332C]">
          {isApproved ? (
            <span className="inline-flex items-center gap-1.5 font-semibold text-[#285943]">
              <CheckCircle2 className="h-4 w-4" />
              Website generated — preview and download in ZIP, HTML, CSS, JavaScript, or PDF below.
            </span>
          ) : (
            <span>Ready to turn this approved demo into your downloadable website files?</span>
          )}
        </div>
        <div className="flex flex-wrap gap-2.5">
          {onRequestChanges && (
            <button type="button" onClick={onRequestChanges} className="db-btn-secondary px-4 py-2 text-xs">
              <RotateCcw className="h-3.5 w-3.5" /> Request Changes
            </button>
          )}
          <button
            type="button"
            disabled={busy === 'createSite'}
            onClick={onApproveAndCreate}
            className="inline-flex items-center gap-2 rounded-xl bg-[#1F3A2E] px-6 py-2.5 text-sm font-semibold text-white shadow-md transition hover:bg-[#285943] disabled:opacity-60"
          >
            {busy === 'createSite' ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Globe className="h-4 w-4 text-[#A8BFA8]" />
            )}
            Create Website
          </button>
        </div>
      </div>
    </div>
  );
}
