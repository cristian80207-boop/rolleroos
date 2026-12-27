import { useMemo, useState } from 'react';
import {
  ArrowRight,
  ChevronDown,
  ChevronUp,
  HelpCircle,
  Search,
} from 'lucide-react';
import { GovernanceModuleId } from '../types/governance';
import { MarketingPageId } from '../utils/domainRouting';

interface HelpAndHowToModuleProps {
  onNavigateModule: (module: GovernanceModuleId) => void;
  onOpenPublicSite: (page?: MarketingPageId) => void;
  onOpenStandaloneProduct?: (
    product: 'davi-ecosystem' | 'omni-flow' | 'relay-studio' | 'rollero-news'
  ) => void;
}

interface QuickStartStep {
  step: string;
  title: string;
  detail: string;
  ctaLabel: string;
  targetModule: GovernanceModuleId;
}

interface ModuleGuide {
  id: GovernanceModuleId;
  name: string;
  purpose: string;
  howTo: string[];
  whoUsesIt: string;
}

interface FaqItem {
  question: string;
  answer: string;
  category:
    | 'Access & Logins'
    | 'Roles & Toggles'
    | 'Sales & CRM'
    | 'Developer Tools'
    | 'Client Setup'
    | 'Products'
    | 'Reports & Records';
}

const QUICK_START_STEPS: QuickStartStep[] = [
  {
    step: '01',
    title: 'Check your daily role dashboard',
    detail:
      'Review pending release approvals, monthly budget totals, and any items flagged for partner attention.',
    ctaLabel: 'Open Dashboard',
    targetModule: 'overview',
  },
  {
    step: '02',
    title: 'Verify live product links & repositories',
    detail:
      'Confirm each connected app (Davi Portfolio Ecosystem, OmniFlow, Relay Studio, and Rollero Magazine) points to the right site and codebase.',
    ctaLabel: 'Open Onboarding',
    targetModule: 'client-onboarding',
  },
  {
    step: '03',
    title: 'Approve releases with a checklist',
    detail:
      'Before moving any product to Production, verify IP ownership, security checks, and partner sign-off.',
    ctaLabel: 'Open Approvals',
    targetModule: 'stage-gates',
  },
  {
    step: '04',
    title: 'Onboard clients with separate logins',
    detail:
      'Invite external clients using their work email and preview their exact workspace screen before they log in.',
    ctaLabel: 'Manage Clients',
    targetModule: 'client-onboarding',
  },
];

const MODULE_GUIDES: ModuleGuide[] = [
  {
    id: 'overview',
    name: 'My Role Dashboard',
    purpose:
      'Your home screen inside Rollero OS. Shows the numbers and tasks that matter most to your selected role.',
    howTo: [
      'Use the Role View selector in the bottom-left sidebar to switch between Managing Partner, Developer, Sales & Marketing, Project Manager, Onboarding Lead, Engineering Ops, or Finance views.',
      'Click any project row or attention item to open its full detail drawer on the right.',
      'Click the quick action buttons to jump straight to Developer Hub, Sales Funnel, B2B CRM, or Bills & P&L.',
    ],
    whoUsesIt: 'All staff members',
  },
  {
    id: 'developer-hub',
    name: 'Developer Hub',
    purpose:
      'Central workspace for Developers to inspect all projects, manage API/environment-variable inventory safely, jump to GitHub/Firebase deploys, and jot build plans.',
    howTo: [
      'Open the Secrets & API Inventory tab to verify required variable names, rotation schedules, and direct Secret Manager links (actual secret values never live in the browser).',
      'Copy the ready-to-use .env.example template when setting up a local PC build.',
      'Use Codebase & Hosting Links to jump directly to GitHub Actions (deploy-rolleroos.yml) and all routes on www.rolleroassets.com.',
      'Track feature ideas, experiments, and PR-ready notes per project inside the Build Sandbox.',
    ],
    whoUsesIt: 'Developers & Engineering Ops',
  },
  {
    id: 'sales-marketing',
    name: 'Sales & Leads Funnel',
    purpose:
      'Collect voluntary opt-in leads from every public product page, launch live tester/demo accounts in one click, check traffic analytics links, and copy outreach pitches.',
    howTo: [
      'Every public product page shows a voluntary opt-in form that sends submissions straight into the Leads Funnel with consent recorded.',
      'Filter leads by stage (New Lead → Contacted → Demo Booked → Proposal Sent → Closed Won/Lost), update deal value and notes, or click Log Sale to push won deals into Bills, Sales & P&L.',
      'Open the Tester Accounts tab to launch Davi Portfolio Ecosystem, OmniFlow (15-yr Law & 20-yr Hospital), Relay Studio, or Magazine previews during live demos.',
      'Use Market Research & Pitch Studio to copy tailored email templates, competitor notes, and social posts for each product.',
    ],
    whoUsesIt: 'Sales & Marketing, Project Managers & Admins',
  },
  {
    id: 'sales-crm',
    name: 'B2B Sales CRM',
    purpose:
      'Full B2B sales pipeline workspace tailored to ROLLERO products—with Overview, Kanban/Table Deals, Weighted Forecasting, Companies, Contacts, Buying Committees, Activities, Leaderboard, Win-Loss, and Playbooks.',
    howTo: [
      'Press Ctrl+K (or Cmd+K) anywhere in the CRM to open the Command Palette and jump to any deal, company, contact, or view instantly.',
      'Switch between Kanban and Table views on Deals Pipeline, click any card or row to open the Record Inspector Drawer, and log follow-ups on the Activity Timeline.',
      'Use Close Deal to mark a deal Won or Lost with a reason—won deals can be recorded into Bills, Sales & P&L in one click.',
      'Note: CRM records save locally in your browser (starter entries are clearly labeled synthetic demo data). Admin can switch this tool ON/OFF anytime under Access & Toggles.',
    ],
    whoUsesIt: 'Sales & Marketing, Project Managers & Admins',
  },
  {
    id: 'feature-access',
    name: 'Access & Toggles',
    purpose:
      'Admin control panel letting you flip every left-hand menu item and individual capability ON or OFF for each role in seconds.',
    howTo: [
      'Select any role tab at the top (Developer, Sales & Marketing, Project Manager, etc.).',
      'Click any ON/OFF switch to instantly show or hide a left-hand menu section or fine-grained feature (such as Secrets Registry, B2B Sales CRM, or Pay Bills).',
      'Click Preview This Role to test exactly what that team member sees, or Reset Defaults to restore recommended permissions.',
    ],
    whoUsesIt: 'Managing Partner / Admin only',
  },
  {
    id: 'client-onboarding',
    name: 'Onboarding & Clients',
    purpose:
      'Manage internal staff seats, live software connections, and external client portals from one place.',
    howTo: [
      'Add a client work email, pick their product (Davi Portfolio Ecosystem, OmniFlow, Relay Studio, or Rollero Magazine), and assign their role.',
      'Choose which modules that client is allowed to see and enter their unit allocation if applicable.',
      'Click Preview Client Portal to inspect their exact screen before inviting them to sign in.',
    ],
    whoUsesIt: 'Onboarding Leads & Managing Partners',
  },
  {
    id: 'portfolio',
    name: 'Software Products',
    purpose:
      'A single directory of every software product the company builds, operates, or licenses.',
    howTo: [
      'Filter products by stage (Seed, Alpha, Beta, Production, Maintenance) to see what is live vs. in progress.',
      'Click any row to update target platforms, staging links, monthly budget, blockers, or milestone dates.',
      'Use Export CSV in the top bar anytime to download a clean spreadsheet of the directory.',
    ],
    whoUsesIt: 'Owners & Product Teams',
  },
  {
    id: 'stage-gates',
    name: 'Release Approvals',
    purpose:
      'Prevents unfinished products from going live before required checks and owner approvals are complete.',
    howTo: [
      'Submit a stage move request with a short reason explaining what is ready.',
      'Confirm every required checklist item (IP assignment, security review, build verified) before approving.',
      'Approve or send back with remediation notes—every decision is stamped in the Activity Log.',
    ],
    whoUsesIt: 'Managing Partners & Engineering Ops',
  },
  {
    id: 'shared-platforms',
    name: 'Shared Tech & Davi Portfolio Ecosystem',
    purpose:
      'Track the six Davi Portfolio Ecosystem modules and verify which products share core infrastructure.',
    howTo: [
      'Toggle each product’s OmniFlow alignment status once verified.',
      'Update Davi Portfolio Ecosystem module scope, stage, compliance check, and lead owner as features ship.',
      'To open Davi Portfolio Ecosystem as its own software (outside the Rollero OS sidebar), use the Launch Standalone Software button below.',
    ],
    whoUsesIt: 'Engineering Ops & Onboarding Leads',
  },
  {
    id: 'omni-flow',
    name: 'OmniFlow AI Studio',
    purpose:
      'Analyze existing client software data, build a mirrored interface, and inject AI agents grounded in compliance RAG files.',
    howTo: [
      'Upload any client CSV or JSON export (or pick an industry sample) and review inferred fields and sensitive PII flags.',
      'Use the Mirrored GUI tab to compare Legacy vs. AI-Automated views and run RAG-grounded agent briefs on any row.',
      'Upload SOP or legal policies inside RAG & Compliance Vault, then export the JSON blueprint or masked CSV.',
    ],
    whoUsesIt: 'Automation Admins & Operators',
  },
  {
    id: 'relay-studio',
    name: 'Relay Studio',
    purpose:
      'Plan, draft, and schedule social media marketing campaigns—including the Rollero OS launch kit.',
    howTo: [
      'Open Autopilot Agent to generate a campaign batch based on your weekly goal and cadence.',
      'Check Evergreen Queues to pause or resume recurring campaign topics like Rollero OS Launch.',
      'Edit drafts inside Post Studio & Calendar, then approve posts to mark them Published.',
    ],
    whoUsesIt: 'Marketing & Brand Leads',
  },
  {
    id: 'rollero-news',
    name: 'Rollero Magazine',
    purpose:
      'Oversee the publication site, editorial access permissions, and contributor or reader accounts.',
    howTo: [
      'Check connection status and provisioned reader counts from the top banner.',
      'Use Onboarding & Clients to grant Contributor or Subscriber access to specific emails.',
      'Launch the public magazine view to read live quarterly features and archives.',
    ],
    whoUsesIt: 'Editorial & Onboarding Leads',
  },
  {
    id: 'ip-compliance',
    name: 'IP & Security',
    purpose:
      'Keep clear proof of who owns every codebase, domain name, and software license.',
    howTo: [
      'Toggle IP assignment, domain custody, and open-source license checks for each entity.',
      'Open the Charter modal anytime to review company governance requirements.',
      'Preview public product landing pages directly to verify branding and links.',
    ],
    whoUsesIt: 'Partners & Compliance Leads',
  },
  {
    id: 'capital-partners',
    name: 'Budgets & Decisions',
    purpose:
      'Set monthly spending caps per product and record dual-partner sign-offs on major decisions.',
    howTo: [
      'Adjust any product’s monthly budget cap and save directly to the live register.',
      'Propose a formal resolution with dollar impact and summary notes.',
      'Collect both managing partner signatures to ratify decisions into permanent records.',
    ],
    whoUsesIt: 'Managing Partners',
  },
  {
    id: 'financials',
    name: 'Bills, Sales & P&L',
    purpose:
      'Pay bills, record vendor invoices and closed product sales across ALL projects (including Dev/Beta builds), and export clean financial records.',
    howTo: [
      'Toggle between All Projects and Launched Only at the top bar—Project Managers default to All Projects so bills on in-development tools are always tracked.',
      'Click Pay Bill / Log Sale, choose Expense or Sale, pick the project, month (YYYY-MM), amount, and description, then post.',
      'Switch between Income Statement (P&L) and Budget Variance views and click Export Statement CSV for your bookkeeper or CPA.',
    ],
    whoUsesIt: 'Project Managers, Finance & Managing Partners',
  },
  {
    id: 'audit-trail',
    name: 'Activity Log',
    purpose:
      'Chronological history of every approval, budget edit, compliance toggle, and client change.',
    howTo: [
      'Scan recent events to confirm who changed a record and when.',
      'Click Export CSV to share a clean diligence packet with partners or accountants.',
    ],
    whoUsesIt: 'All Partners & Auditors',
  },
];

const FAQ_ITEMS: FaqItem[] = [
  {
    category: 'Access & Logins',
    question: 'Why does clicking Portal Sign In on Davi Portfolio Ecosystem open Davi Portfolio Ecosystem instead of Rollero OS?',
    answer:
      'Each product landing page (Davi Portfolio Ecosystem, OmniFlow, Relay Studio, and Rollero Magazine) now launches directly into that product’s own standalone software workspace—without dumping you into the Rollero OS admin sidebar. Staff can always click "Switch to Rollero OS" in the thin top bar whenever they want to return to portfolio governance.',
  },
  {
    category: 'Access & Logins',
    question: 'Can clients ever see internal budgets, partner notes, or other companies’ data?',
    answer:
      'No. Clients sign in at Level 2 and only see the single product workspace, modules, and organization assigned to their work email during onboarding.',
  },
  {
    category: 'Client Setup',
    question: 'How do I give a new client access to Davi Portfolio Ecosystem, OmniFlow, Relay Studio, or Rollero Magazine?',
    answer:
      'Go to Onboarding & Clients, enter the client’s work email, choose their product and role, select enabled modules, and save. When the client visits that product’s Portal Sign In screen and selects "Create Password (First-Time Activation)", they verify their email and land right in their assigned software.',
  },
  {
    category: 'Products',
    question: 'Where are the Rollero OS marketing posts and walkthrough script?',
    answer:
      'Open Relay Studio inside the dashboard (or as a standalone app) to view the ready-to-schedule "Rollero OS Launch" evergreen queue and 4 pre-loaded promo posts. You can also play, copy, or download the 24-second walkthrough script on the public Rollero OS page.',
  },
  {
    category: 'Reports & Records',
    question: 'How do I export a backup spreadsheet for accounting or partner meetings?',
    answer:
      'Click "Export CSV" in the top bar for the full Portfolio Register, use Financials & P&L for profit statements, or open Activity Log to export the timestamped change history.',
  },
  {
    category: 'Roles & Toggles',
    question: 'How do I switch a feature like B2B Sales CRM or Secrets Registry ON or OFF for one role?',
    answer:
      'Open Access & Toggles in the left-hand menu (under Billing, Finance & Admin). Pick the role tab, flip any individual module or feature switch ON/OFF, and it saves immediately to Firestore and updates that role’s menu right away.',
  },
  {
    category: 'Sales & CRM',
    question: 'Where do voluntary leads submitted on the website product pages go?',
    answer:
      'Every product page (Home, Davi Portfolio Ecosystem, OmniFlow, Relay Studio, Rollero OS, and Rollero Magazine) includes an optional, consent-required form. Submissions go straight into Firestore (/marketingLeads) and appear inside Sales & Leads Funnel for authorized staff only.',
  },
  {
    category: 'Sales & CRM',
    question: 'What is the difference between Sales & Leads Funnel and B2B Sales CRM?',
    answer:
      'Sales & Leads Funnel captures real inbound website opt-ins, tester accounts, analytics links, and outreach templates. B2B Sales CRM is a full local-storage pipeline workspace with Kanban/Table deals, weighted revenue forecasting, buying committees, playbooks, leaderboard, and win-loss tracking.',
  },
  {
    category: 'Developer Tools',
    question: 'Why does the Developer Hub not display raw API keys on screen?',
    answer:
      'For security, raw secret values are never stored in frontend code or Firestore. Developer Hub lists every required environment variable name, rotation cadence, copyable .env.example template, and direct links to GitHub Secrets and Firebase Console.',
  },
  {
    category: 'Reports & Records',
    question: 'How does the Project Manager pay bills and pull financial records across unlaunched projects?',
    answer:
      'Open Bills, Sales & P&L and make sure "All Projects" is selected in the top toggle (default for Project Manager). You can log bills/expenses or closed product sales for any project—including Seed, Alpha, and Beta—and click Export Statement CSV anytime.',
  },
  {
    category: 'Reports & Records',
    question: 'Where do I update corporate phone and email details on Contact Us?',
    answer:
      'The Contact Us page is live with corporate contact details and a working inquiry form. You can review or update customer-service messages from the Help & Support chat drawer anytime.',
  },
];

export function HelpAndHowToModule({
  onNavigateModule,
  onOpenPublicSite,
  onOpenStandaloneProduct,
}: HelpAndHowToModuleProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [openFaq, setOpenFaq] = useState<string>(FAQ_ITEMS[0].question);

  const normalizedQuery = searchQuery.trim().toLowerCase();

  const filteredGuides = useMemo(() => {
    if (!normalizedQuery) return MODULE_GUIDES;
    return MODULE_GUIDES.filter(
      (g) =>
        g.name.toLowerCase().includes(normalizedQuery) ||
        g.purpose.toLowerCase().includes(normalizedQuery) ||
        g.whoUsesIt.toLowerCase().includes(normalizedQuery) ||
        g.howTo.some((step) => step.toLowerCase().includes(normalizedQuery))
    );
  }, [normalizedQuery]);

  const filteredFaqs = useMemo(() => {
    if (!normalizedQuery) return FAQ_ITEMS;
    return FAQ_ITEMS.filter(
      (f) =>
        f.question.toLowerCase().includes(normalizedQuery) ||
        f.answer.toLowerCase().includes(normalizedQuery) ||
        f.category.toLowerCase().includes(normalizedQuery)
    );
  }, [normalizedQuery]);

  return (
    <div className="space-y-8">
      {/* Intro & Search */}
      <section className="bg-white border border-slate-200 rounded-lg p-6 sm:p-8 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
        <div className="max-w-2xl">
          <div className="inline-flex items-center gap-1.5 text-xs font-medium text-blue-700">
            <HelpCircle className="w-3.5 h-3.5" aria-hidden="true" />
            <span>How-To &amp; Help Center</span>
          </div>
          <h2 className="font-display text-2xl font-bold text-slate-900 mt-1.5 text-balance">
            Plain-English guides for running Rollero OS and launching every product
          </h2>
          <p className="text-sm text-slate-600 mt-2 leading-relaxed">
            Search below to learn how any dashboard screen works, how to invite clients, or how to
            jump straight into a standalone software workspace.
          </p>
        </div>

        <div className="w-full lg:w-[320px] shrink-0">
          <label htmlFor="help-search-input" className="sr-only">
            Search help guides and frequently asked questions
          </label>
          <div className="relative">
            <Search
              className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2"
              aria-hidden="true"
            />
            <input
              id="help-search-input"
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search guides, Davi Portfolio Ecosystem, CSV, login..."
              className="w-full pl-9 pr-3 py-2.5 text-sm bg-slate-50 border border-slate-300 rounded-md text-slate-900 placeholder:text-slate-400 focus:outline-2 focus:outline-blue-700"
            />
          </div>
        </div>
      </section>

      {/* Quick Start Checklist */}
      {!normalizedQuery && (
        <section className="space-y-4">
          <h3 className="font-display text-base font-semibold text-slate-900">
            First 4 steps for new team members
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
            {QUICK_START_STEPS.map((item) => (
              <div
                key={item.step}
                className="bg-white border border-slate-200 rounded-lg p-5 flex flex-col justify-between gap-4"
              >
                <div>
                  <div className="font-mono text-xs font-semibold text-blue-700 tabular-nums">
                    Step {item.step}
                  </div>
                  <div className="font-display text-sm font-semibold text-slate-900 mt-1.5">
                    {item.title}
                  </div>
                  <p className="text-xs text-slate-600 leading-relaxed mt-1.5">{item.detail}</p>
                </div>
                <button
                  type="button"
                  onClick={() => onNavigateModule(item.targetModule)}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-700 hover:text-blue-800 cursor-pointer"
                >
                  <span>{item.ctaLabel}</span>
                  <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Standalone Product Launch Shortcuts */}
      {onOpenStandaloneProduct && !normalizedQuery && (
        <section className="bg-white border border-slate-200 rounded-lg p-6">
          <div className="pb-4 border-b border-slate-200">
            <h3 className="font-display text-base font-semibold text-slate-900">
              Open a standalone product app (outside the Rollero OS sidebar)
            </h3>
            <p className="text-xs text-slate-600 mt-1">
              Launch any software product directly in its own dedicated workspace view—the same way
              its landing page button does.
            </p>
          </div>
          <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {[
              { id: 'davi-ecosystem' as const, label: 'Davi Portfolio Ecosystem', sub: 'Property ops software' },
              { id: 'omni-flow' as const, label: 'OmniFlow AI Studio', sub: 'Mirrored GUI & RAG agents' },
              { id: 'relay-studio' as const, label: 'Relay Studio', sub: 'Marketing & promo queue' },
              { id: 'rollero-news' as const, label: 'Rollero Magazine', sub: 'Editorial & reader app' },
            ].map((prod) => (
              <button
                key={prod.id}
                type="button"
                onClick={() => onOpenStandaloneProduct(prod.id)}
                className="text-left p-4 border border-slate-200 hover:border-blue-300 hover:bg-blue-50/30 rounded-md transition-colors cursor-pointer"
              >
                <div className="flex items-center justify-between gap-2 text-sm font-semibold text-slate-900">
                  <span>{prod.label}</span>
                  <ArrowRight className="w-3.5 h-3.5 text-blue-700 shrink-0" aria-hidden="true" />
                </div>
                <div className="text-xs text-slate-500 mt-1">{prod.sub}</div>
              </button>
            ))}
          </div>
        </section>
      )}

      {/* Module-by-Module Guides */}
      <section className="space-y-4">
        <div className="flex items-center justify-between gap-2">
          <h3 className="font-display text-base font-semibold text-slate-900">
            How every section of Rollero OS works ({filteredGuides.length})
          </h3>
        </div>
        {filteredGuides.length === 0 ? (
          <div className="bg-white border border-slate-200 rounded-lg p-6 text-sm text-slate-600">
            No module guides match “{searchQuery}”. Try searching for “client”, “approval”,
            “budget”, or “Davi Portfolio Ecosystem”.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {filteredGuides.map((guide) => (
              <article
                key={guide.id}
                className="bg-white border border-slate-200 rounded-lg p-5 flex flex-col justify-between gap-4"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <h4 className="font-display text-sm font-semibold text-slate-900">
                      {guide.name}
                    </h4>
                    <span className="text-[11px] font-medium text-slate-500 shrink-0">
                      {guide.whoUsesIt}
                    </span>
                  </div>
                  <p className="text-xs text-slate-600 mt-1.5 leading-relaxed">{guide.purpose}</p>
                  <ol className="mt-3 space-y-1.5 list-decimal list-inside text-xs text-slate-700 leading-relaxed">
                    {guide.howTo.map((step) => (
                      <li key={step}>{step}</li>
                    ))}
                  </ol>
                </div>
                <button
                  type="button"
                  onClick={() => onNavigateModule(guide.id)}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-700 hover:text-blue-800 w-fit cursor-pointer"
                >
                  <span>Go to {guide.name}</span>
                  <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              </article>
            ))}
          </div>
        )}
      </section>

      {/* Common Questions (FAQ) */}
      <section className="bg-white border border-slate-200 rounded-lg overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200">
          <h3 className="font-display text-base font-semibold text-slate-900">
            Frequently asked questions ({filteredFaqs.length})
          </h3>
        </div>
        {filteredFaqs.length === 0 ? (
          <div className="p-6 text-sm text-slate-600">
            No FAQ entries match “{searchQuery}”.
          </div>
        ) : (
          <div className="divide-y divide-slate-200">
            {filteredFaqs.map((faq) => {
              const isOpen = openFaq === faq.question;
              return (
                <div key={faq.question}>
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    onClick={() => setOpenFaq(isOpen ? '' : faq.question)}
                    className="w-full px-6 py-4 flex items-center justify-between gap-4 text-left hover:bg-slate-50 cursor-pointer"
                  >
                    <div>
                      <div className="text-[11px] font-medium text-blue-700">{faq.category}</div>
                      <div className="text-sm font-medium text-slate-900 mt-0.5">{faq.question}</div>
                    </div>
                    {isOpen ? (
                      <ChevronUp className="w-4 h-4 text-slate-500 shrink-0" aria-hidden="true" />
                    ) : (
                      <ChevronDown className="w-4 h-4 text-slate-500 shrink-0" aria-hidden="true" />
                    )}
                  </button>
                  {isOpen && (
                    <div className="px-6 pb-4 text-xs text-slate-600 leading-relaxed max-w-[78ch]">
                      {faq.answer}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Optional Phone & SMS Support Roadmap */}
      <section className="bg-white border border-slate-200 rounded-lg p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-slate-200">
          <div>
            <h3 className="font-display text-base font-semibold text-slate-900">
              Customer Support Messaging &amp; Optional Phone / SMS Setup
            </h3>
            <p className="text-xs text-slate-600 mt-1">
              Right now, the floating <strong>Support</strong> button is live across the website,
              Rollero OS, and Davi Portfolio Ecosystem portals at zero cost while testing continues and pricing is still
              being finalized.
            </p>
          </div>
          <span className="text-xs font-medium text-blue-700 whitespace-nowrap">
            In-App Live · SMS Optional
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs text-slate-600 leading-relaxed">
          <div className="p-4 border border-slate-200 rounded-md space-y-1">
            <div className="font-semibold text-slate-900">Now: Free In-App Support</div>
            <p>
              Instant answers for common questions. Harborview tenant and manager notes route live
              to Firestore; public visitor notes save with a reference ID.
            </p>
          </div>
          <div className="p-4 border border-slate-200 rounded-md space-y-1">
            <div className="font-semibold text-slate-900">Testing SMS: Textbee.dev</div>
            <p>
              Free tier up to 300 SMS/month using an Android phone and SIM you already own. Useful
              for internal testing before paying carrier fees.
            </p>
          </div>
          <div className="p-4 border border-slate-200 rounded-md space-y-1">
            <div className="font-semibold text-slate-900">Production Line (Later)</div>
            <p>
              Connect SignalWire (~$0.50/mo) or Telnyx (~$1.00/mo) plus US A2P 10DLC registration
              (~$15/mo campaign) once pricing and sales launch.
            </p>
          </div>
        </div>
      </section>

      {/* Need More Help */}
      <section className="bg-slate-900 text-white rounded-lg p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h3 className="font-display text-lg font-semibold">Still stuck or need onboarding help?</h3>
          <p className="text-xs text-slate-300 mt-1">
            Visit the Contact Us page to leave a question or early-access note, or watch the
            24-second Rollero OS walkthrough on the public product page.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={() => onOpenPublicSite('rollero-os')}
            className="px-4 py-2 text-xs font-medium text-white border border-slate-600 hover:bg-slate-800 rounded-md whitespace-nowrap cursor-pointer"
          >
            Watch Walkthrough
          </button>
          <button
            type="button"
            onClick={() => onOpenPublicSite('contact')}
            className="px-4 py-2 text-xs font-medium text-slate-900 bg-white hover:bg-slate-100 rounded-md whitespace-nowrap cursor-pointer"
          >
            Contact Support
          </button>
        </div>
      </section>
    </div>
  );
}
