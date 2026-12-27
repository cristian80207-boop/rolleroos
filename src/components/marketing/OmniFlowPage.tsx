import { useState } from 'react';
import {
  ArrowRight,
  Database,
  Layers,
  LogIn,
  Play,
  ShieldCheck,
  Sparkles,
  Workflow,
} from 'lucide-react';
import { OmniFlowStudioWorkspace } from '../products/OmniFlowStudioWorkspace';
import { MarketingPageId } from './LandingHeader';
import { MarketingImage } from './MarketingImage';

interface OmniFlowPageProps {
  onNavigatePage: (page: MarketingPageId, sectionId?: string) => void;
  onOpenPortal?: () => void;
}

const ARCHITECTURE_STEPS = [
  {
    step: '01',
    icon: Database,
    title: 'Analyze & Migrate Existing Data',
    detail:
      'Ingests exports from a client’s existing system (CSV, JSON, or database dumps), detects field types and sensitive PII columns automatically, and checks migration readiness.',
  },
  {
    step: '02',
    icon: Layers,
    title: 'Mirror the Familiar Interface',
    detail:
      'Generates a matching workspace modeled on the client’s own columns, statuses, and filters so staff keep working in a familiar layout without retraining from scratch.',
  },
  {
    step: '03',
    icon: Workflow,
    title: 'Inject AI Agents & RAG Files',
    detail:
      'Attaches autonomous workflows grounded in the organization’s own SOPs, policies, and historical records (RAG files) directly inside the mirrored screens.',
  },
  {
    step: '04',
    icon: ShieldCheck,
    title: 'Enforce Industry Compliance RAG',
    detail:
      'Wraps every AI action in industry-specific legal and security rules — HIPAA/HITECH (Healthcare), ABA Privilege (Legal), FERPA (Education), Fair Housing (Property), and SOC 2.',
  },
];

const INDUSTRY_COVERAGE = [
  {
    sector: 'Healthcare & Clinics',
    rules: 'HIPAA · HITECH · CMS Prior Auth',
    summary: 'Prior authorization packets, missing-doc triage, denial appeals, and automatic PHI masking.',
  },
  {
    sector: 'Legal Practices',
    rules: 'ABA Rule 1.6 & 1.7 · Litigation Hold',
    summary: 'Deadline escalation, privilege redaction gates, and conflict screening before file access.',
  },
  {
    sector: 'Education & Campuses',
    rules: 'FERPA · Title IV · Accreditation',
    summary: 'Financial-aid verification checklists, registrar hold routing, and protected student record masking.',
  },
  {
    sector: 'Property Management',
    rules: 'Fair Housing · Habitability · Deposit Laws',
    summary: 'Emergency 24h maintenance routing, renewal prep, itemized deposit checklists, and neutral messaging.',
  },
];

export function OmniFlowPage({ onNavigatePage, onOpenPortal }: OmniFlowPageProps) {
  const [showLiveStudio, setShowLiveStudio] = useState(true);

  return (
    <div className="space-y-14 pb-20">
      {/* Hero */}
      <section className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8 pt-10 lg:pt-14">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-stretch">
          <div className="lg:col-span-6 flex flex-col justify-between py-2">
            <div>
              <div className="text-xs font-medium text-blue-700 flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>ENT-004 · OmniFlow AI Studio · Preview &amp; Testing</span>
              </div>
              <h1
                className="font-display font-bold tracking-tight text-slate-900 mt-3 text-balance"
                style={{ fontSize: 'clamp(2.1rem, 3.6vw, 3.15rem)', lineHeight: 1.08 }}
              >
                Drop-in AI automation for the software your team already uses.
              </h1>
              <p className="text-base text-slate-600 leading-relaxed mt-5 max-w-[58ch]">
                Instead of hiring an AI engineering team to rebuild legacy software, OmniFlow
                analyzes your existing data and workflows, recreates a familiar interface, and
                injects AI agents grounded in your own RAG files and industry compliance rules.
              </p>
            </div>

            <div className="mt-8 flex flex-wrap items-center gap-3">
              <a
                href="#omniflow-live-studio"
                onClick={() => setShowLiveStudio(true)}
                className="inline-flex items-center gap-2 px-5 py-3 text-sm font-medium text-white bg-blue-700 hover:bg-blue-800 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Play className="w-4 h-4" aria-hidden="true" />
                <span>Try Live OmniFlow Studio</span>
              </a>
              {onOpenPortal && (
                <button
                  type="button"
                  onClick={onOpenPortal}
                  className="inline-flex items-center gap-2 px-4 py-3 text-sm font-medium text-slate-900 bg-white border border-slate-300 hover:bg-slate-50 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <LogIn className="w-4 h-4" aria-hidden="true" />
                  <span>Portal Sign In</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => onNavigatePage('contact')}
                className="inline-flex items-center gap-1.5 px-3 py-3 text-sm font-medium text-slate-600 hover:text-slate-900 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <span>Share Feedback</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
          </div>

          <div className="lg:col-span-6">
            <div className="h-full min-h-[260px] lg:min-h-[360px] rounded-lg overflow-hidden border border-slate-200 bg-slate-900">
              <MarketingImage
                src="/src/assets/images/omniflow_orchestration_1796156559731.jpg"
                alt="OmniFlow AI Studio architecture mapping legacy software into mirrored AI workspaces"
                fallbackTitle="OmniFlow AI Studio"
                fallbackSubtitle="Legacy Data Migration · Mirrored GUI · Compliance RAG"
                className="w-full h-full object-cover"
              />
            </div>
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8">
        <div className="bg-white border border-slate-200 rounded-lg p-6 sm:p-8 space-y-6">
          <div className="pb-4 border-b border-slate-200">
            <div className="text-xs font-medium text-blue-700">How OmniFlow Works</div>
            <h2 className="font-display text-xl sm:text-2xl font-bold text-slate-900 mt-1">
              From legacy export to compliant AI-automated workspace in four steps
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
            {ARCHITECTURE_STEPS.map((item) => {
              const Icon = item.icon;
              return (
                <div key={item.step} className="p-4 border border-slate-200 rounded-md space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-xs font-semibold text-blue-700">{item.step}</span>
                    <Icon className="w-4 h-4 text-slate-500" aria-hidden="true" />
                  </div>
                  <h3 className="text-sm font-semibold text-slate-900">{item.title}</h3>
                  <p className="text-xs text-slate-600 leading-relaxed">{item.detail}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Live Interactive Software */}
      <section
        id="omniflow-live-studio"
        className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 space-y-4 scroll-mt-20"
      >
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
          <div>
            <div className="text-xs font-medium text-blue-700">Interactive Preview Software</div>
            <h2 className="font-display text-xl sm:text-2xl font-bold text-slate-900 mt-1">
              Run OmniFlow AI Studio in your browser
            </h2>
            <p className="text-xs text-slate-600 mt-1 max-w-[68ch]">
              Upload any client CSV or JSON file, switch between industry compliance packs, toggle
              Legacy vs. AI-Automated views, upload your own policy RAG files, and export the
              blueprint. Pricing is not finalized yet — this preview is open for testing and feedback.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setShowLiveStudio((v) => !v)}
            className="px-3.5 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-md cursor-pointer self-start sm:self-auto whitespace-nowrap"
          >
            {showLiveStudio ? 'Hide Studio' : 'Open Studio'}
          </button>
        </div>

        {showLiveStudio && (
          <OmniFlowStudioWorkspace
            accessLevel="public-preview"
            userEmail="preview@local-browser"
            roleLabel="Open Preview · Testing"
            connectionStatus="Browser Local"
            canApproveCompliance={true}
          />
        )}
      </section>

      {/* Industry Compliance RAG Packs */}
      <section className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8">
        <div className="bg-white border border-slate-200 rounded-lg p-6 sm:p-8">
          <div className="pb-4 border-b border-slate-200">
            <div className="text-xs font-medium text-emerald-700">Built-In Compliance RAG Packs</div>
            <h2 className="font-display text-xl font-bold text-slate-900 mt-1">
              Legal &amp; security guardrails tailored per industry
            </h2>
          </div>

          <div className="mt-5 grid grid-cols-1 md:grid-cols-2 gap-4">
            {INDUSTRY_COVERAGE.map((cov) => (
              <div key={cov.sector} className="p-4 border border-slate-200 rounded-md space-y-1.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="text-sm font-semibold text-slate-900">{cov.sector}</div>
                  <span className="font-mono text-[11px] font-medium text-blue-700">{cov.rules}</span>
                </div>
                <p className="text-xs text-slate-600 leading-relaxed">{cov.summary}</p>
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
