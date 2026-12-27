import {
  Check,
  ChevronLeft,
  ChevronRight,
  Copy,
  Download,
  Film,
  Pause,
  Play,
  RotateCcw,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { AnimatePresence } from 'motion/react';
import { useEffect, useMemo, useRef, useState } from 'react';
import {
  MODULE_MARKETING_VIDEOS,
  ModuleMarketingVideo,
  ModuleVideoId,
} from '../../data/moduleMarketingVideos';
import { canExportWebmVideo, exportModuleVideoWebm } from './exportModuleVideoWebm';
import { ModuleVideoStage } from './ModuleVideoStage';

interface RolleroHousingModuleVideosProps {
  onTalkToSales?: () => void;
}

function buildModuleScript(video: ModuleMarketingVideo): string {
  const totalSec = video.scenes.reduce((s, sc) => s + sc.durationSec, 0);
  return [
    `${video.moduleName.toUpperCase()} — ${totalSec}-SECOND ANIMATED MARKETING SCRIPT`,
    `Tagline: ${video.tagline}`,
    '====================================================================',
    '',
    ...video.scenes.map(
      (sc) =>
        `SCENE ${sc.index} ${sc.title.toUpperCase()} (${sc.durationSec}s)\n` +
        `Kicker: ${sc.kicker}\n` +
        `On-Screen Caption: ${sc.caption}\n` +
        `Highlights: ${sc.highlightPoints.join(' | ')}\n` +
        `Voiceover: "${sc.voiceover}"\n`
    ),
    'CALL TO ACTION:',
    '"All 6 modules included together — purchase & own your software or run online in the cloud. Talk to sales for your custom quote."',
  ].join('\n');
}

export function RolleroHousingModuleVideos({ onTalkToSales }: RolleroHousingModuleVideosProps) {
  const [activeModuleId, setActiveModuleId] = useState<ModuleVideoId>('DAVI-01');
  const [sceneIndex, setSceneIndex] = useState(0);
  const [playing, setPlaying] = useState(true);
  const [autoAdvanceModules, setAutoAdvanceModules] = useState(true);
  const [progressMs, setProgressMs] = useState(0);
  const [voiceEnabled, setVoiceEnabled] = useState(false);
  const [copiedScript, setCopiedScript] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [exportPct, setExportPct] = useState(0);
  const [exportError, setExportError] = useState<string | null>(null);
  const lastSpokenKeyRef = useRef<string | null>(null);

  const webmSupported = useMemo(() => canExportWebmVideo(), []);
  const activeVideoIndex = MODULE_MARKETING_VIDEOS.findIndex((v) => v.id === activeModuleId);
  const activeVideo = MODULE_MARKETING_VIDEOS[activeVideoIndex] ?? MODULE_MARKETING_VIDEOS[0];
  const activeScene = activeVideo.scenes[sceneIndex] ?? activeVideo.scenes[0];
  const durationMs = activeScene.durationSec * 1000;
  const totalDurationSec = activeVideo.scenes.reduce((sum, s) => sum + s.durationSec, 0);

  // Respect user reduced-motion preference on mount
  useEffect(() => {
    if (
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    ) {
      setPlaying(false);
    }
  }, []);

  // Playback loop across scenes (and optionally across all 6 modules)
  useEffect(() => {
    if (!playing) return;
    const tickMs = 100;
    const id = window.setInterval(() => {
      setProgressMs((prev) => {
        if (prev + tickMs < durationMs) return prev + tickMs;

        if (sceneIndex + 1 < activeVideo.scenes.length) {
          setSceneIndex((s) => s + 1);
        } else if (autoAdvanceModules) {
          const nextMod =
            MODULE_MARKETING_VIDEOS[(activeVideoIndex + 1) % MODULE_MARKETING_VIDEOS.length];
          setActiveModuleId(nextMod.id);
          setSceneIndex(0);
        } else {
          setSceneIndex(0);
        }
        return 0;
      });
    }, tickMs);
    return () => window.clearInterval(id);
  }, [playing, durationMs, sceneIndex, activeVideo.scenes.length, activeVideoIndex, autoAdvanceModules]);

  // Optional Web Speech API voiceover narration
  useEffect(() => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    if (!voiceEnabled || !playing) {
      window.speechSynthesis.cancel();
      lastSpokenKeyRef.current = null;
      return;
    }
    const key = `${activeVideo.id}-${activeScene.id}`;
    if (lastSpokenKeyRef.current === key) return;
    lastSpokenKeyRef.current = key;
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(activeScene.voiceover);
    utterance.rate = 1.0;
    window.speechSynthesis.speak(utterance);
  }, [activeVideo.id, activeScene.id, activeScene.voiceover, playing, voiceEnabled]);

  useEffect(() => {
    return () => {
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  function selectModule(id: ModuleVideoId) {
    setActiveModuleId(id);
    setSceneIndex(0);
    setProgressMs(0);
    setExportError(null);
    lastSpokenKeyRef.current = null;
  }

  function jumpToScene(idx: number) {
    setSceneIndex(idx);
    setProgressMs(0);
    lastSpokenKeyRef.current = null;
  }

  function handlePrevScene() {
    if (sceneIndex > 0) {
      jumpToScene(sceneIndex - 1);
    } else {
      const prevMod =
        MODULE_MARKETING_VIDEOS[
          (activeVideoIndex - 1 + MODULE_MARKETING_VIDEOS.length) % MODULE_MARKETING_VIDEOS.length
        ];
      setActiveModuleId(prevMod.id);
      setSceneIndex(prevMod.scenes.length - 1);
      setProgressMs(0);
      lastSpokenKeyRef.current = null;
    }
  }

  function handleNextScene() {
    if (sceneIndex + 1 < activeVideo.scenes.length) {
      jumpToScene(sceneIndex + 1);
    } else {
      const nextMod =
        MODULE_MARKETING_VIDEOS[(activeVideoIndex + 1) % MODULE_MARKETING_VIDEOS.length];
      setActiveModuleId(nextMod.id);
      setSceneIndex(0);
      setProgressMs(0);
      lastSpokenKeyRef.current = null;
    }
  }

  function handleRestart() {
    setSceneIndex(0);
    setProgressMs(0);
    lastSpokenKeyRef.current = null;
    setPlaying(true);
  }

  async function handleCopyScript() {
    try {
      await navigator.clipboard.writeText(buildModuleScript(activeVideo));
      setCopiedScript(true);
      window.setTimeout(() => setCopiedScript(false), 2400);
    } catch {
      // Clipboard may be blocked in restricted browser contexts
    }
  }

  function handleDownloadScript(allModules = false) {
    const content = allModules
      ? MODULE_MARKETING_VIDEOS.map((v) => buildModuleScript(v)).join('\n\n\n')
      : buildModuleScript(activeVideo);
    const filename = allModules
      ? 'Davi_Portfolio_Ecosystem_All_6_Module_Video_Scripts.txt'
      : `Davi_Portfolio_Ecosystem_${activeVideo.fileSlug}_Script.txt`;
    const blob = new Blob([content], { type: 'text/plain;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
  }

  async function handleExportWebm() {
    if (!webmSupported || exporting) return;
    setExportError(null);
    setExporting(true);
    setExportPct(0);
    try {
      const blob = await exportModuleVideoWebm(activeVideo, (pct) => setExportPct(pct));
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `Davi_Portfolio_Ecosystem_${activeVideo.fileSlug}.webm`;
      a.click();
      URL.revokeObjectURL(url);
    } catch (err) {
      setExportError(err instanceof Error ? err.message : 'Unable to export WebM video.');
    } finally {
      setExporting(false);
      setExportPct(0);
    }
  }

  const pct = Math.min(100, Math.round((progressMs / durationMs) * 100));
  const elapsedBefore = activeVideo.scenes
    .slice(0, sceneIndex)
    .reduce((sum, s) => sum + s.durationSec, 0);
  const currentSec = elapsedBefore + Math.floor(progressMs / 1000);

  return (
    <div className="space-y-5">
      {/* Module Reel Selector Tabs */}
      <div
        className="flex items-center gap-2 overflow-x-auto pb-1"
        role="tablist"
        aria-label="Choose module animated video"
      >
        {MODULE_MARKETING_VIDEOS.map((mod) => {
          const isSelected = mod.id === activeVideo.id;
          return (
            <button
              key={mod.id}
              type="button"
              role="tab"
              aria-selected={isSelected}
              onClick={() => selectModule(mod.id)}
              className={`px-3.5 py-2 text-xs font-medium rounded-md border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                isSelected
                  ? 'bg-slate-900 text-white border-slate-900'
                  : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50 hover:text-slate-900'
              }`}
            >
              <span className="font-mono mr-1.5 opacity-75">{mod.number}</span>
              <span>{mod.shortName}</span>
            </button>
          );
        })}
      </div>

      {/* Main Video Player Card */}
      <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
        {/* 16:9 Animated Studio Stage */}
        <div
          className="relative w-full min-h-[460px] lg:min-h-[500px] bg-slate-950 flex flex-col justify-between overflow-hidden"
          style={{
            backgroundImage: `radial-gradient(circle at 82% 18%, ${activeVideo.accentHex}30, transparent 48%), linear-gradient(180deg, #0b1220 0%, #0f172a 100%)`,
          }}
        >
          {/* Subtle architectural grid texture */}
          <div
            className="pointer-events-none absolute inset-0 opacity-[0.07]"
            style={{
              backgroundImage:
                'linear-gradient(to right, #cbd5e1 1px, transparent 1px), linear-gradient(to bottom, #cbd5e1 1px, transparent 1px)',
              backgroundSize: '48px 48px',
            }}
            aria-hidden="true"
          />

          {/* Top player header strip */}
          <div className="relative z-10 px-6 sm:px-8 pt-5 pb-3 flex items-center justify-between gap-4 border-b border-slate-800/70">
            <div className="flex items-center gap-2.5 text-xs text-slate-200 min-w-0">
              <span className="font-display font-bold text-white whitespace-nowrap">
                Davi Portfolio Ecosystem
              </span>
              <span className="text-slate-500" aria-hidden="true">
                ·
              </span>
              <span className="truncate text-slate-300">
                {activeVideo.number} {activeVideo.shortName}
              </span>
            </div>
            <div className="flex items-center gap-3 text-xs font-mono text-slate-300 tabular-nums shrink-0">
              <span>
                Module {activeVideoIndex + 1} / {MODULE_MARKETING_VIDEOS.length}
              </span>
              <span aria-hidden="true">·</span>
              <span>
                0:{String(currentSec).padStart(2, '0')} / 0:{String(totalDurationSec).padStart(2, '0')}
              </span>
            </div>
          </div>

          {/* Center Animated Scene */}
          <div className="relative z-10 px-6 sm:px-8 py-6 flex-1 flex items-center">
            <AnimatePresence mode="wait">
              <ModuleVideoStage
                key={activeScene.id}
                video={activeVideo}
                scene={activeScene}
                sceneIndex={sceneIndex}
                playing={playing}
              />
            </AnimatePresence>
          </div>

          {/* Bottom narration caption + 4-segment timeline */}
          <div className="relative z-10 px-6 sm:px-8 pb-5 pt-3 border-t border-slate-800/70 bg-slate-950/60 space-y-3">
            <p className="text-xs sm:text-sm text-slate-200 leading-relaxed max-w-4xl">
              “{activeScene.voiceover}”
            </p>
            <div className="grid grid-cols-4 gap-2">
              {activeVideo.scenes.map((sc, idx) => {
                const widthPct = idx < sceneIndex ? 100 : idx === sceneIndex ? pct : 0;
                return (
                  <button
                    key={sc.id}
                    type="button"
                    onClick={() => jumpToScene(idx)}
                    aria-label={`Jump to scene ${sc.index} ${sc.shortLabel}`}
                    className="group text-left space-y-1.5 cursor-pointer"
                  >
                    <div className="h-1.5 bg-white/20 rounded-full overflow-hidden">
                      <div
                        className="h-full transition-all duration-100 ease-linear"
                        style={{
                          width: `${widthPct}%`,
                          backgroundColor:
                            idx === sceneIndex ? activeVideo.accentHex : '#ffffff',
                        }}
                      />
                    </div>
                    <div
                      className={`text-[10px] truncate transition-colors ${
                        idx === sceneIndex
                          ? 'text-white font-medium'
                          : 'text-slate-400 group-hover:text-slate-200'
                      }`}
                    >
                      {sc.index} {sc.shortLabel}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Playback & Export Controls Toolbar */}
        <div className="p-4 sm:p-5 border-t border-slate-200 flex flex-col xl:flex-row xl:items-center justify-between gap-4 bg-white">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setPlaying((p) => !p)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-white bg-slate-900 hover:bg-slate-800 rounded-md whitespace-nowrap shrink-0 cursor-pointer"
            >
              {playing ? (
                <Pause className="w-3.5 h-3.5" aria-hidden="true" />
              ) : (
                <Play className="w-3.5 h-3.5" aria-hidden="true" />
              )}
              <span>{playing ? 'Pause' : 'Play'}</span>
            </button>

            <button
              type="button"
              onClick={handlePrevScene}
              aria-label="Previous scene"
              className="p-2 text-slate-700 hover:text-slate-900 bg-white border border-slate-300 hover:bg-slate-50 rounded-md cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={handleNextScene}
              aria-label="Next scene"
              className="p-2 text-slate-700 hover:text-slate-900 bg-white border border-slate-300 hover:bg-slate-50 rounded-md cursor-pointer"
            >
              <ChevronRight className="w-4 h-4" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={handleRestart}
              aria-label="Restart module video"
              className="p-2 text-slate-700 hover:text-slate-900 bg-white border border-slate-300 hover:bg-slate-50 rounded-md cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" aria-hidden="true" />
            </button>

            <button
              type="button"
              onClick={() => setVoiceEnabled((v) => !v)}
              className={`inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-md border whitespace-nowrap shrink-0 cursor-pointer ${
                voiceEnabled
                  ? 'bg-blue-700 border-blue-700 text-white hover:bg-blue-800'
                  : 'bg-white border-slate-300 text-slate-700 hover:bg-slate-50'
              }`}
            >
              {voiceEnabled ? (
                <Volume2 className="w-3.5 h-3.5" aria-hidden="true" />
              ) : (
                <VolumeX className="w-3.5 h-3.5" aria-hidden="true" />
              )}
              <span>{voiceEnabled ? 'Voice On' : 'Read Aloud'}</span>
            </button>

            <button
              type="button"
              onClick={() => setAutoAdvanceModules((a) => !a)}
              className={`px-3 py-2 text-xs font-medium rounded-md border whitespace-nowrap shrink-0 cursor-pointer ${
                autoAdvanceModules
                  ? 'bg-slate-100 border-slate-300 text-slate-900'
                  : 'bg-white border-slate-300 text-slate-600 hover:bg-slate-50'
              }`}
            >
              {autoAdvanceModules ? 'Full Reel: On' : 'Loop Module'}
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => void handleCopyScript()}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-md whitespace-nowrap shrink-0 cursor-pointer"
            >
              {copiedScript ? (
                <Check className="w-3.5 h-3.5 text-emerald-700" aria-hidden="true" />
              ) : (
                <Copy className="w-3.5 h-3.5" aria-hidden="true" />
              )}
              <span>{copiedScript ? 'Copied' : 'Copy Script'}</span>
            </button>

            <button
              type="button"
              onClick={() => handleDownloadScript(false)}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-md whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Module Script (.txt)</span>
            </button>

            <button
              type="button"
              onClick={() => handleDownloadScript(true)}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-md whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" aria-hidden="true" />
              <span>All 6 Scripts</span>
            </button>

            {webmSupported && (
              <button
                type="button"
                disabled={exporting}
                onClick={() => void handleExportWebm()}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-white bg-blue-700 hover:bg-blue-800 disabled:bg-blue-400 rounded-md whitespace-nowrap shrink-0 cursor-pointer disabled:cursor-wait"
              >
                <Film className="w-3.5 h-3.5" aria-hidden="true" />
                <span>
                  {exporting ? `Exporting ${exportPct}%...` : 'Export Video (.webm)'}
                </span>
              </button>
            )}
          </div>
        </div>

        {exportError && (
          <div className="px-5 py-2.5 bg-red-50 border-t border-red-200 text-xs text-red-700">
            {exportError}
          </div>
        )}

        {/* Outcome strip */}
        <div className="px-5 py-3 bg-slate-50 border-t border-slate-200 flex flex-wrap items-center justify-between gap-2 text-xs">
          <span className="text-slate-600">
            <strong className="text-slate-900">{activeVideo.moduleName}:</strong>{' '}
            {activeVideo.outcomeLine}
          </span>
          {onTalkToSales && (
            <button
              type="button"
              onClick={onTalkToSales}
              className="font-semibold text-blue-700 hover:text-blue-800 whitespace-nowrap shrink-0 cursor-pointer"
            >
              Talk to Sales →
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
