import {
  Activity,
  AlertTriangle,
  ArrowUpRight,
  Building2,
  CalendarCheck2,
  CheckCircle2,
  ClipboardCheck,
  FileCheck2,
  FileSignature,
  Landmark,
  Layers,
  Lock,
  Receipt,
  Scale,
  ShieldCheck,
  Sparkles,
  TrendingUp,
  UserCheck,
  Wrench,
} from 'lucide-react';
import { motion } from 'motion/react';
import { ModuleMarketingVideo, ModuleVideoScene } from '../../data/moduleMarketingVideos';

interface ModuleVideoStageProps {
  video: ModuleMarketingVideo;
  scene: ModuleVideoScene;
  sceneIndex: number;
  playing: boolean;
}

function renderModuleIcon(moduleId: ModuleMarketingVideo['id']) {
  const cls = 'w-4 h-4 shrink-0';
  switch (moduleId) {
    case 'DAVI-01':
      return <TrendingUp className={cls} aria-hidden="true" />;
    case 'DAVI-02':
      return <ShieldCheck className={cls} aria-hidden="true" />;
    case 'DAVI-03':
      return <Landmark className={cls} aria-hidden="true" />;
    case 'DAVI-04':
      return <CalendarCheck2 className={cls} aria-hidden="true" />;
    case 'DAVI-05':
      return <Wrench className={cls} aria-hidden="true" />;
    case 'DAVI-06':
      return <FileSignature className={cls} aria-hidden="true" />;
  }
}

/**
 * Animated software-UI preview card customized for each module and scene.
 */
function AnimatedSoftwareMockup({
  video,
  scene,
  sceneIndex,
  playing,
}: ModuleVideoStageProps) {
  const barDuration = playing ? 2.4 : 0;

  if (video.id === 'DAVI-01') {
    const bars =
      sceneIndex === 0
        ? [68, 74, 79, 86, 92, 97]
        : sceneIndex === 1
          ? [62, 66, 94, 58, 71, 64]
          : sceneIndex === 2
            ? [54, 65, 72, 81, 88, 95]
            : [82, 85, 89, 92, 95, 98];

    return (
      <div className="bg-slate-900/95 border border-slate-700/70 rounded-xl p-5 shadow-2xl space-y-4">
        <div className="flex items-center justify-between gap-2 pb-3 border-b border-slate-800">
          <div className="flex items-center gap-2 text-xs font-medium text-slate-200">
            <Building2 className="w-4 h-4 text-blue-400" aria-hidden="true" />
            <span>Portfolio Pulse · {scene.shortLabel}</span>
          </div>
          <span className="text-[11px] font-mono text-emerald-400 tabular-nums">
            {sceneIndex === 1 ? 'Alert Flagged' : 'Live Sync'}
          </span>
        </div>

        <div className="grid grid-cols-3 gap-2.5">
          {scene.metrics.map((m, idx) => (
            <motion.div
              key={`${scene.id}-${m.label}`}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.12 + idx * 0.12, duration: 0.4 }}
              className="bg-slate-800/80 border border-slate-700/60 rounded-lg p-3"
            >
              <div className="text-[10px] text-slate-400 truncate">{m.label}</div>
              <div className="font-mono text-sm sm:text-base font-bold text-white mt-1 tabular-nums">
                {m.value}
              </div>
              {m.delta && (
                <div className="text-[10px] text-emerald-400 mt-0.5 truncate">{m.delta}</div>
              )}
            </motion.div>
          ))}
        </div>

        <div className="bg-slate-800/60 border border-slate-700/50 rounded-lg p-3.5">
          <div className="flex items-center justify-between text-[11px] text-slate-300 mb-3">
            <span>
              {sceneIndex === 1
                ? 'Expense Variance Detector · Bldg C'
                : 'Net Operating Margin Trend'}
            </span>
            <span className="font-mono tabular-nums text-blue-300">6-Month Window</span>
          </div>
          <div className="h-24 flex items-end gap-2">
            {bars.map((pct, idx) => (
              <div key={idx} className="flex-1 flex flex-col items-center gap-1 h-full justify-end">
                <motion.div
                  initial={{ scaleY: 0 }}
                  animate={{ scaleY: 1 }}
                  transition={{ delay: 0.2 + idx * 0.08, duration: barDuration * 0.35 || 0.3 }}
                  style={{ height: `${pct}%`, transformOrigin: 'bottom' }}
                  className={`w-full rounded-t-sm ${
                    sceneIndex === 1 && idx === 2 ? 'bg-amber-500' : 'bg-blue-500'
                  }`}
                />
                <span className="text-[10px] font-mono text-slate-500">M{idx + 1}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  if (video.id === 'DAVI-02') {
    const checks =
      sceneIndex === 0
        ? [
            { label: 'HUD 4350.3 REV-1 CHG-4', note: '35,481 lines' },
            { label: 'CHFA Pre-HOTMA & HOTMA', note: 'CY 2026: 0.40%' },
            { label: 'HUD PIH & ONAP (NAHASDA)', note: 'Indexed' },
          ]
        : sceneIndex === 1
          ? [
              { label: '120-Day Verification Validity', note: 'Pass' },
              { label: 'Turning-18 HUD-9887 Release', note: 'Pass' },
              { label: '140% NAU & Student Eligibility', note: 'Pass' },
            ]
          : sceneIndex === 2
            ? [
                { label: 'HUD-50059 / 50059-A & TRACS', note: 'Ready' },
                { label: 'CHFA Asset & Pre-HOTMA Forms', note: 'Ready' },
                { label: 'HUD-50058 & ONAP HUD-52737', note: 'Ready' },
              ]
            : [
                { label: 'Specialist Approval Signed', note: 'Logged' },
                { label: 'Deterministic Gate Checks', note: '100% Pass' },
                { label: 'SHA-256 Audit Bundle Sealed', note: 'Locked' },
              ];

    return (
      <div className="bg-slate-900/95 border border-slate-700/70 rounded-xl p-5 shadow-2xl space-y-4">
        <div className="flex items-center justify-between gap-2 pb-3 border-b border-slate-800">
          <div className="flex items-center gap-2 text-xs font-medium text-slate-200">
            <Scale className="w-4 h-4 text-emerald-400" aria-hidden="true" />
            <span>Compliance Gate · {scene.shortLabel}</span>
          </div>
          <span className="text-[11px] font-mono text-emerald-400 tabular-nums">
            {sceneIndex === 3 ? 'SHA-256 Sealed' : 'Verified'}
          </span>
        </div>

        <div className="space-y-2.5">
          {checks.map((row, idx) => (
            <motion.div
              key={`${scene.id}-${row.label}`}
              initial={{ opacity: 0, x: -16 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.16 + idx * 0.22, duration: 0.42 }}
              className="flex items-center justify-between gap-3 bg-slate-800/80 border border-slate-700/60 rounded-lg px-3.5 py-3"
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" aria-hidden="true" />
                <span className="text-xs text-slate-100 truncate">{row.label}</span>
              </div>
              <span className="text-[11px] font-mono text-emerald-300 whitespace-nowrap tabular-nums">
                {row.note}
              </span>
            </motion.div>
          ))}
        </div>

        <div className="grid grid-cols-3 gap-2.5 pt-1">
          {scene.metrics.map((m, idx) => (
            <motion.div
              key={`${scene.id}-m-${m.label}`}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.4 + idx * 0.1, duration: 0.35 }}
              className="bg-slate-800/60 border border-slate-700/50 rounded-lg p-2.5 text-center"
            >
              <div className="font-mono text-sm font-bold text-white tabular-nums">{m.value}</div>
              <div className="text-[10px] text-slate-400 mt-0.5 truncate">{m.label}</div>
            </motion.div>
          ))}
        </div>
      </div>
    );
  }

  if (video.id === 'DAVI-03') {
    const ledgerRows =
      sceneIndex === 1
        ? [
            { acct: 'Operating Bank · #4081', gl: 'Matched', state: 'Exact' },
            { acct: 'HUD HAP Voucher Batch', gl: 'Matched', state: 'Exact' },
            { acct: 'Unit 112B Adjustment', gl: 'Flagged', state: 'Review' },
          ]
        : sceneIndex === 2
          ? [
              { acct: 'Apex Plumbing Inv #981', gl: 'GL 5210', state: 'Auto-coded' },
              { acct: 'Metro Waste Services', gl: 'GL 5440', state: 'Auto-coded' },
              { acct: 'Duplicate Inv #981-B', gl: 'Blocked', state: 'Prevented' },
            ]
          : [
              { acct: 'Operating Revenue (MTD)', gl: 'GL 4010', state: 'Synced' },
              { acct: 'Subsidy / HAP Receivable', gl: 'GL 1120', state: 'Daily' },
              { acct: 'Security Deposit Trust', gl: 'GL 2190', state: 'Balanced' },
            ];

    return (
      <div className="bg-slate-900/95 border border-slate-700/70 rounded-xl p-5 shadow-2xl space-y-4">
        <div className="flex items-center justify-between gap-2 pb-3 border-b border-slate-800">
          <div className="flex items-center gap-2 text-xs font-medium text-slate-200">
            <Receipt className="w-4 h-4 text-sky-400" aria-hidden="true" />
            <span>GL Ledger Engine · {scene.shortLabel}</span>
          </div>
          <span className="text-[11px] font-mono text-sky-400 tabular-nums">GAAP Ready</span>
        </div>

        <div className="space-y-2">
          {ledgerRows.map((row, idx) => (
            <motion.div
              key={`${scene.id}-${row.acct}`}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.14 + idx * 0.2, duration: 0.4 }}
              className="grid grid-cols-12 items-center gap-2 bg-slate-800/80 border border-slate-700/60 rounded-lg px-3 py-2.5 text-xs"
            >
              <span className="col-span-6 text-slate-100 truncate">{row.acct}</span>
              <span className="col-span-3 font-mono text-[11px] text-sky-300 tabular-nums">
                {row.gl}
              </span>
              <span
                className={`col-span-3 text-right font-medium text-[11px] ${
                  row.state === 'Review' || row.state === 'Prevented'
                    ? 'text-amber-300'
                    : 'text-emerald-400'
                }`}
              >
                {row.state}
              </span>
            </motion.div>
          ))}
        </div>

        <div className="bg-slate-800/60 border border-slate-700/50 rounded-lg p-3">
          <div className="flex items-center justify-between text-[11px] text-slate-300 mb-2">
            <span>Month-End Reconciliation Progress</span>
            <span className="font-mono text-emerald-400 tabular-nums">98.4% Auto</span>
          </div>
          <div className="h-2 bg-slate-700 rounded-full overflow-hidden">
            <motion.div
              initial={{ width: '18%' }}
              animate={{ width: '98%' }}
              transition={{ duration: playing ? 2.2 : 0.4, ease: 'easeOut' }}
              className="h-full bg-sky-500"
            />
          </div>
        </div>
      </div>
    );
  }

  if (video.id === 'DAVI-04') {
    const pipeline =
      sceneIndex === 0
        ? ['Unit 204B Notice', 'Waitlist Matched', 'Syndicated Live']
        : sceneIndex === 1
          ? ['11:42 PM Lead', 'AMI Pre-Screened', 'Tour Booked 2 PM']
          : sceneIndex === 2
            ? ['TSP Rules Check', 'Student / Asset', 'Human Review OK']
            : ['HUD Model Lease', 'VAWA Notice', 'Sent for E-Sign'];

    return (
      <div className="bg-slate-900/95 border border-slate-700/70 rounded-xl p-5 shadow-2xl space-y-4">
        <div className="flex items-center justify-between gap-2 pb-3 border-b border-slate-800">
          <div className="flex items-center gap-2 text-xs font-medium text-slate-200">
            <UserCheck className="w-4 h-4 text-violet-400" aria-hidden="true" />
            <span>Leasing Pipeline · {scene.shortLabel}</span>
          </div>
          <span className="text-[11px] font-mono text-violet-300">24/7 Active</span>
        </div>

        <div className="space-y-3">
          {pipeline.map((step, idx) => (
            <motion.div
              key={`${scene.id}-${step}`}
              initial={{ opacity: 0, x: 16 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.16 + idx * 0.25, duration: 0.4 }}
              className="flex items-center justify-between bg-slate-800/80 border border-slate-700/60 rounded-lg px-4 py-3"
            >
              <div className="flex items-center gap-3">
                <span className="w-6 h-6 rounded-full bg-violet-600/30 border border-violet-500/50 flex items-center justify-center text-[11px] font-mono text-violet-200 tabular-nums">
                  {idx + 1}
                </span>
                <span className="text-xs font-medium text-slate-100">{step}</span>
              </div>
              <CheckCircle2 className="w-4 h-4 text-emerald-400" aria-hidden="true" />
            </motion.div>
          ))}
        </div>

        <div className="grid grid-cols-3 gap-2.5">
          {scene.metrics.map((m) => (
            <div
              key={`${scene.id}-${m.label}`}
              className="bg-slate-800/60 border border-slate-700/50 rounded-lg p-2.5 text-center"
            >
              <div className="font-mono text-sm font-bold text-white tabular-nums">{m.value}</div>
              <div className="text-[10px] text-slate-400 mt-0.5 truncate">{m.label}</div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (video.id === 'DAVI-05') {
    const tickets =
      sceneIndex === 0
        ? [
            { title: 'Water Line Leak · Unit 308', tag: 'P1 Urgent', urgent: true },
            { title: 'HVAC Thermostat · Unit 104', tag: 'P2 Same Day', urgent: false },
            { title: 'Cabinet Hinge · Unit 209', tag: 'Warranty OK', urgent: false },
          ]
        : sceneIndex === 1
          ? [
              { title: 'COI Certificate Verified', tag: 'Active', urgent: false },
              { title: 'W-9 & License On File', tag: 'Approved', urgent: false },
              { title: 'Expired Vendor Blocked', tag: 'Stopped', urgent: true },
            ]
          : sceneIndex === 2
            ? [
                { title: 'Smoke / CO Life-Safety', tag: '24-hr Pass', urgent: false },
                { title: 'Exterior Walkway Lighting', tag: 'Photo Saved', urgent: false },
                { title: 'Hallway GFCI Check', tag: 'Scheduled', urgent: false },
              ]
            : [
                { title: 'Work Order #4419 Closed', tag: 'Photo Proof', urgent: false },
                { title: 'Vendor Invoice Matched', tag: 'PO Verified', urgent: false },
                { title: 'Boiler PM Calendar', tag: 'Next: Q2', urgent: false },
              ];

    return (
      <div className="bg-slate-900/95 border border-slate-700/70 rounded-xl p-5 shadow-2xl space-y-4">
        <div className="flex items-center justify-between gap-2 pb-3 border-b border-slate-800">
          <div className="flex items-center gap-2 text-xs font-medium text-slate-200">
            <ClipboardCheck className="w-4 h-4 text-amber-400" aria-hidden="true" />
            <span>Maintenance Command · {scene.shortLabel}</span>
          </div>
          <span className="text-[11px] font-mono text-amber-300">SLA Active</span>
        </div>

        <div className="space-y-2.5">
          {tickets.map((t, idx) => (
            <motion.div
              key={`${scene.id}-${t.title}`}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.14 + idx * 0.2, duration: 0.4 }}
              className="flex items-center justify-between gap-3 bg-slate-800/80 border border-slate-700/60 rounded-lg px-3.5 py-3"
            >
              <div className="flex items-center gap-2.5 min-w-0">
                {t.urgent ? (
                  <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0" aria-hidden="true" />
                ) : (
                  <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" aria-hidden="true" />
                )}
                <span className="text-xs text-slate-100 truncate">{t.title}</span>
              </div>
              <span
                className={`text-[11px] font-mono whitespace-nowrap ${
                  t.urgent ? 'text-amber-300' : 'text-emerald-300'
                }`}
              >
                {t.tag}
              </span>
            </motion.div>
          ))}
        </div>

        <div className="grid grid-cols-3 gap-2.5">
          {scene.metrics.map((m) => (
            <div
              key={`${scene.id}-${m.label}`}
              className="bg-slate-800/60 border border-slate-700/50 rounded-lg p-2.5 text-center"
            >
              <div className="font-mono text-sm font-bold text-white tabular-nums">{m.value}</div>
              <div className="text-[10px] text-slate-400 mt-0.5 truncate">{m.label}</div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  // DAVI-06: Resident & Owner Portal with live animated e-signature stroke
  return (
    <div className="bg-slate-900/95 border border-slate-700/70 rounded-xl p-5 shadow-2xl space-y-4">
      <div className="flex items-center justify-between gap-2 pb-3 border-b border-slate-800">
        <div className="flex items-center gap-2 text-xs font-medium text-slate-200">
          <FileCheck2 className="w-4 h-4 text-teal-400" aria-hidden="true" />
          <span>
            {sceneIndex === 3 ? 'Owner Live Dashboard' : 'Resident E-Sign Portal'}
          </span>
        </div>
        <span className="text-[11px] font-mono text-teal-300">{scene.shortLabel}</span>
      </div>

      {sceneIndex === 1 ? (
        <div className="bg-slate-800/80 border border-slate-700/60 rounded-lg p-4 space-y-3">
          <div className="flex items-center justify-between text-xs text-slate-200">
            <span>Annual Recert · HUD-9887 Consent</span>
            <span className="text-emerald-400 font-mono text-[11px]">Ready to Sign</span>
          </div>
          <div className="bg-white rounded-md px-4 py-3 text-slate-900">
            <div className="text-[10px] text-slate-500">Resident Electronic Signature</div>
            <svg
              viewBox="0 0 280 54"
              className="w-full h-11 mt-1"
              aria-label="Animated electronic signature"
            >
              <motion.path
                d="M14 40 C 32 10, 48 44, 62 24 C 72 10, 76 38, 92 32 C 110 26, 126 14, 138 36 C 148 48, 162 22, 182 32 C 202 42, 224 20, 260 28"
                fill="none"
                stroke="#0f766e"
                strokeWidth="3"
                strokeLinecap="round"
                initial={{ pathLength: 0 }}
                animate={{ pathLength: 1 }}
                transition={{ duration: playing ? 1.8 : 0.2, ease: 'easeInOut' }}
              />
            </svg>
            <div className="border-t border-slate-300 pt-1 flex items-center justify-between text-[10px] text-slate-500">
              <span>Signed electronically · Unit 204B</span>
              <span className="font-mono">Timestamped</span>
            </div>
          </div>
          <div className="flex items-center gap-2 text-[11px] text-emerald-300">
            <Lock className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Auto-routed straight into Compliance Gate file</span>
          </div>
        </div>
      ) : (
        <div className="space-y-2.5">
          {scene.highlightPoints.map((pt, idx) => (
            <motion.div
              key={`${scene.id}-${pt}`}
              initial={{ opacity: 0, x: -12 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.15 + idx * 0.22, duration: 0.4 }}
              className="flex items-center justify-between gap-3 bg-slate-800/80 border border-slate-700/60 rounded-lg px-3.5 py-3"
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <Activity className="w-4 h-4 text-teal-400 shrink-0" aria-hidden="true" />
                <span className="text-xs text-slate-100 truncate">{pt}</span>
              </div>
              <ArrowUpRight className="w-3.5 h-3.5 text-teal-300 shrink-0" aria-hidden="true" />
            </motion.div>
          ))}
        </div>
      )}

      <div className="grid grid-cols-3 gap-2.5">
        {scene.metrics.map((m) => (
          <div
            key={`${scene.id}-${m.label}`}
            className="bg-slate-800/60 border border-slate-700/50 rounded-lg p-2.5 text-center"
          >
            <div className="font-mono text-sm font-bold text-white tabular-nums">{m.value}</div>
            <div className="text-[10px] text-slate-400 mt-0.5 truncate">{m.label}</div>
          </div>
        ))}
      </div>
    </div>
  );
}

export function ModuleVideoStage({ video, scene, sceneIndex, playing }: ModuleVideoStageProps) {
  return (
    <motion.div
      key={scene.id}
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -10 }}
      transition={{ duration: 0.38, ease: [0.16, 1, 0.3, 1] }}
      className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-center w-full"
    >
      {/* Left narrative column */}
      <div className="lg:col-span-6 space-y-4">
        <div
          className={`inline-flex items-center gap-2 text-xs font-medium ${video.accentTailwindText}`}
        >
          {renderModuleIcon(video.id)}
          <span>{scene.kicker}</span>
        </div>

        <h3 className="font-display text-2xl sm:text-3xl lg:text-[2.1rem] font-bold tracking-tight text-white leading-[1.12] text-balance">
          {scene.title}
        </h3>

        <p className="text-sm sm:text-base text-slate-300 leading-relaxed max-w-[56ch]">
          {scene.caption}
        </p>

        <ul className="space-y-2 pt-1">
          {scene.highlightPoints.map((pt, idx) => (
            <motion.li
              key={`${scene.id}-hl-${pt}`}
              initial={{ opacity: 0, x: -10 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.2 + idx * 0.14, duration: 0.32 }}
              className="flex items-center gap-2.5 text-xs sm:text-sm text-slate-100"
            >
              <CheckCircle2
                className={`w-4 h-4 shrink-0 ${video.accentTailwindText}`}
                aria-hidden="true"
              />
              <span>{pt}</span>
            </motion.li>
          ))}
        </ul>

        <div className="pt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-slate-400">
          <span className="inline-flex items-center gap-1.5">
            <Layers className="w-3.5 h-3.5" aria-hidden="true" />
            <span>All 6 modules included</span>
          </span>
          <span aria-hidden="true">·</span>
          <span className="inline-flex items-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Own license or cloud · Talk to sales</span>
          </span>
        </div>
      </div>

      {/* Right animated software-UI mockup column */}
      <div className="lg:col-span-6">
        <AnimatedSoftwareMockup
          video={video}
          scene={scene}
          sceneIndex={sceneIndex}
          playing={playing}
        />
      </div>
    </motion.div>
  );
}
