import { ArrowRight, Check, CheckCircle2, LogIn, Minus, PhoneCall, Play } from 'lucide-react';
import { FormEvent, useState } from 'react';
import { ingestLeadIntoOutbound } from '../../data/outboundSalesStore';
import { submitPublicMarketingLead } from '../../services/governanceStore';
import { MarketingPageId } from './LandingHeader';
import { MarketingImage } from './MarketingImage';
import { RolleroHousingModuleVideos } from './RolleroHousingModuleVideos';

interface DaviEcosystemPageProps {
  onNavigatePage: (page: MarketingPageId, sectionId?: string) => void;
  onOpenPortal?: () => void;
}

interface DaviClientModule {
  id: string;
  number: string;
  name: string;
  tier: string;
  headline: string;
  clientProblem: string;
  howDaviSolvesIt: string;
  competitorsReplaced: string;
  autonomousOutcome: string;
  capabilities: string[];
}

const DAVI_CLIENT_MODULES: DaviClientModule[] = [
  {
    id: 'DAVI-01',
    number: '01.',
    name: 'Davi Portfolio Manager',
    tier: 'All-Inclusive',
    headline: 'Spot NOI leakage, occupancy dips, and refinancing windows before month-end',
    clientProblem:
      'Most property teams run portfolios off backward-looking spreadsheets assembled weeks after rent closes—missing concession creep, renewal bottlenecks, and expense spikes until quarterly NOI has already dropped.',
    howDaviSolvesIt:
      'Continuously monitors unit-level revenue, lease expirations, and cap-rate sensitivity across every property, surfacing real-time yield alerts and recommended rent or budget adjustments automatically.',
    competitorsReplaced: 'Yardi Investment Accounting, AppFolio Max Analytics, manual Excel roll-ups',
    autonomousOutcome: 'Reclaims 12–18 analyst hrs/mo and flags asset margin leaks in real time',
    capabilities: [
      'Live asset yield, DSCR, and cap-rate sensitivity modeling',
      'Automated anomaly detection across rent collections and operating expenses',
      'Cross-property portfolio benchmarks and renewal risk prioritization',
    ],
  },
  {
    id: 'DAVI-02',
    number: '02.',
    name: 'Davi Compliance & HUD / TRACS',
    tier: 'All-Inclusive',
    headline: 'Automate HUD 4350.3, LIHTC, PBRA, Public Housing & ONAP compliance',
    clientProblem:
      'Affordable housing rules shift constantly across HUD, state HFAs, and local ordinances. Manual file reviews risk Form 8823 findings, MOR failures, HAP suspensions, and $5,000–$25,000 in penalties.',
    howDaviSolvesIt:
      'Pairs a verified Master RAG Library (HUD 4350.3, 4050.5, 4410.1, CHFA Pre-HOTMA/HOTMA, PIH, and ONAP guidance) with a deterministic Compliance Gate and human-in-the-loop sign-off queue with SHA-256 audit trails.',
    competitorsReplaced: 'External compliance retainers, standalone audit tools & manual checklists',
    autonomousOutcome: 'Scales specialist capacity 2x–3x while enforcing zero unverified releases',
    capabilities: [
      'HUD 50059 / 50059-A certification workflows and TRACS MAT10/MAT30 validation',
      '120-day verification validity checks, 140% NAU locks & student rule enforcement',
      '41 official HUD, CHFA, LIHTC, Public Housing & Indian Housing forms with e-sign dispatch',
    ],
  },
  {
    id: 'DAVI-03',
    number: '03.',
    name: 'Davi Financials & Accounting',
    tier: 'All-Inclusive',
    headline: 'Turn a 14-day manual month-end close into continuous daily reconciliation',
    clientProblem:
      'Property controllers and bookkeepers lose 10–14 days every month matching bank feeds to rent rolls, reconciling HAP vouchers, chasing uncategorized vendor invoices, and reformatting owner reports.',
    howDaviSolvesIt:
      'Automatically reconciles bank feeds and HAP vouchers against rent rolls daily, codes vendor expenses by property GL rule, and updates GAAP-ready P&Ls and cash flow forecasts without manual data entry.',
    competitorsReplaced: 'RealPage Accounting, Yardi Voyager GL add-ons, outsourced bookkeeping',
    autonomousOutcome: 'Cuts month-end close effort by 70%+ (~24–40 controller hours saved monthly)',
    capabilities: [
      'Continuous automated bank feed, HAP voucher, and rent-roll reconciliation',
      'Rule-driven vendor invoice coding and budget variance alerts',
      'Instant GAAP property P&Ls, balance sheets, and 12-month cash flow forecasts',
    ],
  },
  {
    id: 'DAVI-04',
    number: '04.',
    name: 'Davi Leasing & Screening',
    tier: 'All-Inclusive',
    headline: 'Fill vacant units faster without agency markups or compliance risk',
    clientProblem:
      'Every vacant apartment costs $50–$90 per day in lost rent while leasing teams manually syndicate listings, coordinate tours, verify income across separate bureaus, and assemble compliant lease packets.',
    howDaviSolvesIt:
      'Autonomously syndicates vacancies, books qualified prospect tours 24/7, enforces TSP/FHA/FCRA screening rules with human sign-off on adverse actions, and drafts jurisdiction-matched leases ready for e-signature.',
    competitorsReplaced: 'Separate leasing CRMs, standalone screening & e-sign vendors',
    autonomousOutcome: 'Cuts average unit turn time by 5–9 days without bundled add-on fees',
    capabilities: [
      '24/7 automated listing syndication and tour coordination',
      'Fair-housing-aligned income, asset, student, and identity screening workflows',
      'Auto-generated move-in, annual Recert, interim Recert & VAWA lease packets',
    ],
  },
  {
    id: 'DAVI-05',
    number: '05.',
    name: 'Davi Maintenance & Asset Operations',
    tier: 'All-Inclusive',
    headline: 'Stop minor work orders from becoming $2,500 after-hours emergency dispatches',
    clientProblem:
      'Unfiltered maintenance queues leave urgent life-safety issues buried under routine requests and miss NSPIRE/REAC readiness items—inflating repair budgets by 20%–35% with avoidable emergency overtime.',
    howDaviSolvesIt:
      'Triages incoming resident tickets by severity, checks active warranties and vendor COI/W-9 compliance first, dispatches vetted contractors under SLA rules, and tracks preventive upkeep.',
    competitorsReplaced: 'Property Meld, Latchel, AppFolio Smart Maintenance add-ons',
    autonomousOutcome: 'Lowers reactive emergency dispatch spend by 20%–35% across units',
    capabilities: [
      'AI triage, severity scoring, and NSPIRE / REAC pre-audit inspection checklists',
      'Automated vendor dispatch, COI/W-9 gating, SLA enforcement, and invoice matching',
      'Preventive HVAC, plumbing, and capital equipment asset registry',
    ],
  },
  {
    id: 'DAVI-06',
    number: '06.',
    name: 'Davi Resident & Owner Portal',
    tier: 'All-Inclusive',
    headline: 'Give residents instant self-service and owners live asset visibility',
    clientProblem:
      'Clunky resident payment portals trigger support calls and paper chases during recertifications, while property owners email asset managers every week asking for current occupancy, delinquency, and compliance status.',
    howDaviSolvesIt:
      'Delivers a unified self-service portal where residents handle payments, maintenance tickets, and electronically sign AI-dispatched Recert and HUD/CHFA forms—while owners view live dashboards.',
    competitorsReplaced: 'Separate resident payment apps, e-sign tools & owner reporting add-ons',
    autonomousOutcome: 'Cuts routine tenant & owner status inquiries by 60%+ each month',
    capabilities: [
      'Self-service resident payments, tickets, and e-signature inbox for Recert & notices',
      'Live read-only owner portal showing occupancy, NOI, and compliance readiness',
      'Unified messaging timeline backed by automated workflow routing',
    ],
  },
];

interface CompetitorMarketRow {
  vendor: string;
  basePrice: string;
  aiPricing: string;
  setupFee: string;
  ownershipModel: string;
  isRollero?: boolean;
}

const COMPETITOR_MARKET_DATA: CompetitorMarketRow[] = [
  {
    vendor: 'Yardi Breeze Premier (Affordable)',
    basePrice: '$3.00 / unit / mo ($400/mo min)',
    aiPricing: 'Basic features only; no custom AI agents / ONAP',
    setupFee: '$0',
    ownershipModel: 'Subscription only (never own)',
  },
  {
    vendor: 'Yardi Voyager Affordable (+ Virtuoso)',
    basePrice: '~$1.50 – $3.00+ / unit / mo ($30k–$75k+/yr min)',
    aiPricing: 'Per-action fees ($1.25 IR · $5.00 lease audit) + modules',
    setupFee: '$25,000 – $200,000+ (4–12 mo)',
    ownershipModel: 'Subscription only (never own)',
  },
  {
    vendor: 'RealPage OneSite Affordable (+ Lumina AI)',
    basePrice: '~$1.00 – $5.00+ / unit / mo per module',
    aiPricing: 'Separate paid modules & add-on sprawl',
    setupFee: 'Custom (high)',
    ownershipModel: 'Subscription only (never own)',
  },
  {
    vendor: 'ExactEstate (Affordable)',
    basePrice: '$3.00 – $5.00 / unit / mo ($300/mo <150 units)',
    aiPricing: '~$2.00 / unit add-ons for advanced workflows',
    setupFee: 'Low / custom',
    ownershipModel: 'Subscription only (never own)',
  },
  {
    vendor: 'AppFolio Plus / Max (Realm-X)',
    basePrice: '$3.20 – $5.00+ / unit / mo (50-unit min)',
    aiPricing: 'Tier-gated AI + transaction & API fees',
    setupFee: 'Standard onboarding fee',
    ownershipModel: 'Subscription only (never own)',
  },
  {
    vendor: 'Entrata (ELI+)',
    basePrice: '~$4.00 – $8.00+ / unit / mo (layered)',
    aiPricing: 'Paid ELI+ suite + usage credits',
    setupFee: '$30,000+',
    ownershipModel: 'Subscription only (never own)',
  },
  {
    vendor: 'EliseAI (AI front-office add-on only)',
    basePrice: '$3.00 – $6.00 / unit / mo (~$25k/yr min)',
    aiPricing: 'AI add-on only — no core PMS, TRACS, or maintenance',
    setupFee: 'Custom',
    ownershipModel: 'Subscription only (never own)',
  },
  {
    vendor: 'MRI Affordable / Bostonpost',
    basePrice: 'Custom enterprise quote',
    aiPricing: 'Separate compliance, portal & accounting modules',
    setupFee: 'Custom (high migration)',
    ownershipModel: 'Subscription only (never own)',
  },
  {
    vendor: 'Typical Legacy PMS + AI Combined',
    basePrice: '$9.00 – $16.00+ / unit / mo combined',
    aiPricing: 'Stacked module + per-action AI charges',
    setupFee: '$25,000 – $200,000+',
    ownershipModel: 'Rent forever',
  },
  {
    vendor: 'Davi Portfolio Ecosystem (All-Inclusive Autonomous AI)',
    basePrice: 'Talk to Sales — Custom Quote',
    aiPricing: 'Included across all 6 modules (zero per-action fees)',
    setupFee: 'Talk to Sales',
    ownershipModel: 'Buy & Own License OR Online Cloud',
    isRollero: true,
  },
];

type MatrixValue = 'full' | 'addon' | 'none' | string;

interface CompetitorFeatureRow {
  capability: string;
  davi: MatrixValue;
  yardi: MatrixValue;
  appfolio: MatrixValue;
  realpage: MatrixValue;
}

const PORTFOLIO_SIZE_OPTIONS = [
  'Under 100 units',
  '101 – 750 units',
  '751 – 2,500 units',
  '2,500+ units (Enterprise / PHA / Tribal)',
];

const BUYING_OPTION_CHOICES = [
  'Purchase Software (Own-It License)',
  'Online / Cloud Version',
  'Compare Both Options',
];

export function DaviEcosystemPage({ onNavigatePage, onOpenPortal }: DaviEcosystemPageProps) {
  const [selectedId, setSelectedId] = useState<string>('DAVI-01');
  const [portfolioSize, setPortfolioSize] = useState<string>(PORTFOLIO_SIZE_OPTIONS[1]);
  const [buyingOption, setBuyingOption] = useState<string>(BUYING_OPTION_CHOICES[2]);
  const [contactName, setContactName] = useState('');
  const [contactEmail, setContactEmail] = useState('');
  const [submitted, setSubmitted] = useState(false);

  const activeModule =
    DAVI_CLIENT_MODULES.find((m) => m.id === selectedId) ?? DAVI_CLIENT_MODULES[0];

  const competitorMatrix: CompetitorFeatureRow[] = [
    {
      capability: 'AI Yield, DSCR & Cap-Rate Modeling',
      davi: 'full',
      yardi: 'addon',
      appfolio: 'none',
      realpage: 'addon',
    },
    {
      capability: 'HUD 4350.3, LIHTC, PBRA, Public & Indian Housing Compliance Gate',
      davi: 'full',
      yardi: 'addon',
      appfolio: 'none',
      realpage: 'addon',
    },
    {
      capability: 'Daily Bank, HAP Voucher & Rent-Roll Reconciliation',
      davi: 'full',
      yardi: 'full',
      appfolio: 'addon',
      realpage: 'full',
    },
    {
      capability: '24/7 AI Leasing, Screening & E-Sign Forms Library (41 Forms)',
      davi: 'full',
      yardi: 'addon',
      appfolio: 'addon',
      realpage: 'addon',
    },
    {
      capability: 'Predictive Maintenance Triage, NSPIRE & SLA Vendor Dispatch',
      davi: 'full',
      yardi: 'addon',
      appfolio: 'addon',
      realpage: 'addon',
    },
    {
      capability: 'Unified Resident E-Sign Portal & Live Owner Visibility',
      davi: 'full',
      yardi: 'addon',
      appfolio: 'full',
      realpage: 'addon',
    },
    {
      capability: 'Autonomous Cross-Workflow AI (No Per-Action Fees)',
      davi: 'full',
      yardi: 'none',
      appfolio: 'none',
      realpage: 'none',
    },
    {
      capability: 'Software Purchase / Perpetual Ownership Option',
      davi: 'Available',
      yardi: 'none',
      appfolio: 'none',
      realpage: 'none',
    },
  ];

  function renderMatrixCell(value: MatrixValue, highlight = false) {
    if (value === 'full') {
      return (
        <span
          className={`inline-flex items-center gap-1.5 font-medium ${
            highlight ? 'text-blue-700' : 'text-slate-800'
          }`}
        >
          <Check className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>Included AI</span>
        </span>
      );
    }
    if (value === 'addon') {
      return <span className="text-slate-500">Paid Add-On / 3rd Party</span>;
    }
    if (value === 'none') {
      return (
        <span className="inline-flex items-center gap-1 text-slate-400">
          <Minus className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          <span>Not Included</span>
        </span>
      );
    }
    return (
      <span className={highlight ? 'font-semibold text-blue-700' : 'text-slate-700'}>{value}</span>
    );
  }

  function handleBookingSubmit(e: FormEvent) {
    e.preventDefault();
    if (!contactName.trim() || !contactEmail.includes('@')) return;
    const summaryNote = `Option: ${buyingOption} · Portfolio: ${portfolioSize}`;
    ingestLeadIntoOutbound({
      fullName: contactName.trim(),
      email: contactEmail.trim().toLowerCase(),
      productInterest: 'Davi Ecosystem',
      sourcePage: 'davi-ecosystem',
      buyingSignal: `Talk to Sales request (${buyingOption}, ${portfolioSize})`,
      message: summaryNote,
    });
    void submitPublicMarketingLead({
      fullName: contactName.trim(),
      email: contactEmail.trim().toLowerCase(),
      company: '',
      productInterest: 'Davi Ecosystem',
      sourcePage: 'davi-ecosystem',
      message: summaryNote,
      consentGiven: true,
    }).catch(() => {
      // Keep UI confirmation intact if visitor session is offline/restricted
    });
    setSubmitted(true);
  }

  return (
    <div className="space-y-20 pb-20">
      {/* 1. Hero */}
      <section className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8 pt-10 lg:pt-14">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-stretch">
          <div className="lg:col-span-6 flex flex-col justify-between py-2">
            <div>
              <div className="text-xs font-medium text-blue-700">
                Davi Portfolio Ecosystem · Autonomous All-Inclusive Property Operations
              </div>
              <h1
                className="font-display font-bold tracking-tight text-slate-900 mt-3 text-balance"
                style={{ fontSize: 'clamp(2.15rem, 3.8vw, 3.3rem)', lineHeight: 1.08 }}
              >
                Own your autonomous housing software—no add-on sprawl.
              </h1>
              <p className="text-base text-slate-600 leading-relaxed mt-5 max-w-[58ch]">
                Legacy platforms charge separately for property management, HUD/LIHTC compliance,
                e-signatures, portals, and AI agents—locking you into rising subscriptions forever.
                Davi Portfolio Ecosystem ships every module together as a fully autonomous AI suite you can{' '}
                <strong>purchase outright</strong> (updates included, optional paid upgrades) or run{' '}
                <strong>online in the cloud</strong>.
              </p>
            </div>

            <div className="mt-8 flex flex-wrap items-center gap-3">
              <a
                href="#talk-to-sales"
                className="inline-flex items-center gap-2 px-5 py-3 text-sm font-medium text-white bg-blue-700 hover:bg-blue-800 rounded-md transition-colors whitespace-nowrap shrink-0"
              >
                <PhoneCall className="w-4 h-4" aria-hidden="true" />
                <span>Talk to Sales</span>
              </a>
              <a
                href="#competitor-market-data"
                className="inline-flex items-center gap-2 px-4 py-3 text-sm font-medium text-slate-900 bg-white border border-slate-300 hover:bg-slate-50 rounded-md transition-colors whitespace-nowrap shrink-0"
              >
                <span>Compare Competitors</span>
                <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
              </a>
              <a
                href="#module-videos"
                className="inline-flex items-center gap-1.5 px-3 py-3 text-sm font-medium text-slate-700 hover:text-blue-700 whitespace-nowrap shrink-0"
              >
                <Play className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Watch Videos</span>
              </a>
              {onOpenPortal && (
                <button
                  type="button"
                  onClick={onOpenPortal}
                  className="inline-flex items-center gap-1.5 px-3 py-3 text-sm font-medium text-slate-700 hover:text-blue-700 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <LogIn className="w-4 h-4" aria-hidden="true" />
                  <span>Portal Sign In</span>
                </button>
              )}
            </div>
          </div>

          <div className="lg:col-span-6">
            <div className="h-full min-h-[300px] lg:min-h-[400px] rounded-lg overflow-hidden border border-slate-200 bg-slate-900">
              <MarketingImage
                src="/src/assets/images/davi_ecosystem_showcase_1796156559158.jpg"
                alt="Modern multi-family residential property managed autonomously with Davi Portfolio Ecosystem"
                fallbackTitle="Davi Portfolio Ecosystem"
                fallbackSubtitle="Autonomous Operations for Property Teams"
                className="w-full h-full object-cover"
              />
            </div>
          </div>
        </div>

        {/* 4-column Market Value Proof Strip */}
        <div className="mt-10 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 bg-white border border-slate-200 rounded-lg divide-y sm:divide-y-0 sm:divide-x divide-slate-200">
          <div className="p-5">
            <div className="font-mono text-2xl font-semibold text-slate-900 tabular-nums">
              $9 – $16+
            </div>
            <div className="text-xs font-medium text-slate-900 mt-1">
              Typical Legacy PMS + AI Stack
            </div>
            <div className="text-xs text-slate-500 mt-0.5">
              Per unit/mo before steep ERP setup fees
            </div>
          </div>
          <div className="p-5">
            <div className="font-mono text-2xl font-semibold text-slate-900 tabular-nums">
              ~$35 / unit
            </div>
            <div className="text-xs font-medium text-slate-900 mt-1">
              Manual Compliance Labor
            </div>
            <div className="text-xs text-slate-500 mt-0.5">
              One specialist typically handles ~200 units manually
            </div>
          </div>
          <div className="p-5">
            <div className="font-mono text-2xl font-semibold text-slate-900 tabular-nums">
              2x – 3x
            </div>
            <div className="text-xs font-medium text-slate-900 mt-1">
              Team Capacity With AI
            </div>
            <div className="text-xs text-slate-500 mt-0.5">
              Drops compliance labor closer to $12–$18 / unit / mo
            </div>
          </div>
          <div className="p-5">
            <div className="font-mono text-2xl font-semibold text-blue-700 tabular-nums">
              All 6 + AI
            </div>
            <div className="text-xs font-medium text-slate-900 mt-1">
              One Complete Package
            </div>
            <div className="text-xs text-slate-500 mt-0.5">
              Purchase outright or run online — talk to sales
            </div>
          </div>
        </div>
      </section>

      {/* 2. What We Are Offering — Two Buying Options (No Prices Shown) */}
      <section className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-5 border-b border-slate-200">
          <div>
            <div className="text-xs font-medium text-blue-700">How We Sell Davi Portfolio Ecosystem</div>
            <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 mt-1.5 text-balance">
              Buy the software outright or run it online—zero forced add-ons
            </h2>
          </div>
          <span className="text-xs text-slate-500 whitespace-nowrap">
            Custom quotes available via sales
          </span>
        </div>

        <div className="mt-8 grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Option 1: Own-It Purchase */}
          <div className="bg-slate-900 text-white border border-slate-800 rounded-lg p-6 sm:p-8 flex flex-col justify-between">
            <div>
              <div className="text-xs font-semibold uppercase tracking-wider text-blue-400">
                Option 1 · Perpetual Software Purchase
              </div>
              <h3 className="font-display text-2xl font-bold mt-2">
                Purchase &amp; Own Your Software
              </h3>
              <p className="text-sm text-slate-300 leading-relaxed mt-2">
                A rare option in affordable housing: acquire your current major version outright
                instead of renting a legacy stack forever.
              </p>

              <ul className="mt-6 space-y-3 text-sm text-slate-200">
                {[
                  'Full all-inclusive suite: all 6 modules, autonomous AI workflows & 41 official forms',
                  'Point updates, security patches, and bug fixes included',
                  'Major version upgrades available optionally when you choose to upgrade',
                  'Optional annual regulatory feed & priority support plan for updated HUD/CHFA tables',
                  'Zero per-action AI fees charged by Davi Portfolio Ecosystem',
                ].map((item) => (
                  <li key={item} className="flex items-start gap-2.5">
                    <CheckCircle2
                      className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5"
                      aria-hidden="true"
                    />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="mt-8 pt-5 border-t border-slate-800 flex flex-wrap items-center justify-between gap-3">
              <span className="text-xs text-slate-400">Pricing tailored to portfolio size</span>
              <a
                href="#talk-to-sales"
                onClick={() => setBuyingOption(BUYING_OPTION_CHOICES[0])}
                className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold text-slate-900 bg-white hover:bg-slate-100 rounded-md transition-colors"
              >
                <span>Talk to Sales</span>
                <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
              </a>
            </div>
          </div>

          {/* Option 2: Online / Cloud Version */}
          <div className="bg-white border border-slate-200 rounded-lg p-6 sm:p-8 flex flex-col justify-between">
            <div>
              <div className="text-xs font-semibold uppercase tracking-wider text-blue-700">
                Option 2 · Hosted Cloud Edition
              </div>
              <h3 className="font-display text-2xl font-bold text-slate-900 mt-2">
                Online / Cloud Version
              </h3>
              <p className="text-sm text-slate-600 leading-relaxed mt-2">
                Launch fast with no large upfront software purchase. Every module, update, and major
                release rolls out automatically.
              </p>

              <ul className="mt-6 space-y-3 text-sm text-slate-700">
                {[
                  'Full all-inclusive suite: all 6 modules, autonomous AI workflows & 41 official forms',
                  'Continuous point updates AND major version upgrades included automatically',
                  'Managed cloud hosting, backups, and Tenant E-Signature Portal ready on day one',
                  'Always-current HUD, CHFA, LIHTC, PBRA, Public Housing & ONAP guidance',
                  'Competitive volume tiers — zero separate module add-ons or per-action AI fees',
                ].map((item) => (
                  <li key={item} className="flex items-start gap-2.5">
                    <CheckCircle2
                      className="w-4 h-4 text-blue-700 shrink-0 mt-0.5"
                      aria-hidden="true"
                    />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="mt-8 pt-5 border-t border-slate-200 flex flex-wrap items-center justify-between gap-3">
              <span className="text-xs text-slate-500">Custom quotes based on door count</span>
              <a
                href="#talk-to-sales"
                onClick={() => setBuyingOption(BUYING_OPTION_CHOICES[1])}
                className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-md transition-colors"
              >
                <span>Talk to Sales</span>
                <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
              </a>
            </div>
          </div>
        </div>
      </section>

      {/* 3. Competitor Market Research Data */}
      <section
        id="competitor-market-data"
        className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8 space-y-8"
      >
        <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
          <div className="px-6 py-5 border-b border-slate-200 flex flex-col sm:flex-row sm:items-end justify-between gap-3">
            <div>
              <div className="text-xs font-medium text-blue-700">
                U.S. Market Research · Competitor Pricing &amp; Ownership Models
              </div>
              <h2 className="font-display text-xl sm:text-2xl font-bold text-slate-900 mt-1">
                What competitors actually charge (before &amp; after AI add-ons)
              </h2>
              <p className="text-xs text-slate-600 mt-1 max-w-2xl">
                Most affordable and multifamily vendors quote low base rates, then stack separate
                charges for AI agents, compliance, portals, APIs, and six-figure implementations.
              </p>
            </div>
            <span className="text-[11px] text-slate-500 whitespace-nowrap">
              2025–2026 published &amp; industry benchmarks
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-[11px] font-semibold uppercase tracking-wider text-slate-600">
                  <th className="py-3.5 px-4">Platform / Vendor</th>
                  <th className="py-3.5 px-4">Estimated Base Price</th>
                  <th className="py-3.5 px-4">AI &amp; Module Add-Ons</th>
                  <th className="py-3.5 px-4">Implementation / Setup</th>
                  <th className="py-3.5 px-4">Ownership</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 text-xs">
                {COMPETITOR_MARKET_DATA.map((row) => (
                  <tr
                    key={row.vendor}
                    className={
                      row.isRollero
                        ? 'bg-blue-50/70 font-semibold text-slate-900'
                        : 'hover:bg-slate-50/60'
                    }
                  >
                    <td
                      className={`py-3.5 px-4 whitespace-nowrap ${
                        row.isRollero ? 'text-blue-800 font-bold' : 'font-medium text-slate-900'
                      }`}
                    >
                      {row.vendor}
                    </td>
                    <td
                      className={`py-3.5 px-4 font-mono tabular-nums ${
                        row.isRollero ? 'text-blue-800 font-semibold' : 'text-slate-700'
                      }`}
                    >
                      {row.basePrice}
                    </td>
                    <td className="py-3.5 px-4 text-slate-700">{row.aiPricing}</td>
                    <td
                      className={`py-3.5 px-4 whitespace-nowrap ${
                        row.isRollero ? 'text-blue-800 font-semibold' : 'text-slate-700'
                      }`}
                    >
                      {row.setupFee}
                    </td>
                    <td
                      className={`py-3.5 px-4 whitespace-nowrap ${
                        row.isRollero ? 'text-emerald-700 font-semibold' : 'text-slate-500'
                      }`}
                    >
                      {row.ownershipModel}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="px-6 py-3 bg-slate-50 border-t border-slate-200 text-[11px] text-slate-500">
            Competitor figures represent publicly published tiers and widely cited industry
            estimates across affordable and multifamily software vendors. Individual vendor quotes
            vary by portfolio size, contract term, and selected modules.
          </div>
        </div>

        {/* Direct Capability Comparison Matrix */}
        <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <h3 className="font-display text-base font-semibold text-slate-900">
                Capability Comparison: Davi Portfolio Ecosystem vs. Legacy Incumbents
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Every core workflow ships native inside Davi Portfolio Ecosystem instead of separate paid
                add-ons.
              </p>
            </div>
            <a
              href="#talk-to-sales"
              className="text-xs font-semibold text-blue-700 hover:text-blue-800 whitespace-nowrap"
            >
              Request Custom Quote →
            </a>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-700">
                  <th className="py-3.5 px-4">Capability</th>
                  <th className="py-3.5 px-4 text-blue-700 bg-blue-50/50 whitespace-nowrap">
                    Davi Portfolio Ecosystem
                  </th>
                  <th className="py-3.5 px-4 whitespace-nowrap">Yardi Voyager</th>
                  <th className="py-3.5 px-4 whitespace-nowrap">AppFolio Max</th>
                  <th className="py-3.5 px-4 whitespace-nowrap">RealPage</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 text-xs">
                {competitorMatrix.map((row) => (
                  <tr key={row.capability} className="hover:bg-slate-50/60">
                    <td className="py-3.5 px-4 font-medium text-slate-900">{row.capability}</td>
                    <td className="py-3.5 px-4 bg-blue-50/25 whitespace-nowrap">
                      {renderMatrixCell(row.davi, true)}
                    </td>
                    <td className="py-3.5 px-4 whitespace-nowrap">{renderMatrixCell(row.yardi)}</td>
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      {renderMatrixCell(row.appfolio)}
                    </td>
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      {renderMatrixCell(row.realpage)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {/* 4. Animated Marketing Videos — All 6 Modules */}
      <section id="module-videos" className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-5 border-b border-slate-200 mb-8">
          <div>
            <div className="text-xs font-medium text-blue-700">
              Animated Software Walkthroughs · All 6 Modules
            </div>
            <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 mt-1.5 text-balance">
              Watch how every module runs autonomously
            </h2>
            <p className="text-sm text-slate-600 mt-1.5 max-w-2xl">
              Play all six animated product videos directly below, switch narration on, copy or
              download scripts, or export shareable WebM clips for your team.
            </p>
          </div>
          <span className="text-xs text-slate-500 whitespace-nowrap">
            6 videos · 24s each (Full Reel)
          </span>
        </div>

        <RolleroHousingModuleVideos
          onTalkToSales={() => {
            document.getElementById('talk-to-sales')?.scrollIntoView({ behavior: 'smooth' });
          }}
        />
      </section>

      {/* 5. All 6 Modules Included Inspector */}
      <section className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-5 border-b border-slate-200">
          <div>
            <div className="text-xs font-medium text-slate-500">
              One All-Inclusive Autonomous Suite
            </div>
            <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 mt-1.5 text-balance">
              Six modules included together to eliminate manual work and vendor bloat
            </h2>
          </div>
          <span className="text-xs text-slate-500 whitespace-nowrap">
            Select a module to inspect details
          </span>
        </div>

        <div className="mt-8 bg-white border border-slate-200 rounded-lg overflow-hidden grid grid-cols-1 lg:grid-cols-12">
          <div className="lg:col-span-5 border-b lg:border-b-0 lg:border-r border-slate-200 divide-y divide-slate-200">
            {DAVI_CLIENT_MODULES.map((mod) => {
              const isSelected = mod.id === activeModule.id;
              return (
                <button
                  key={mod.id}
                  type="button"
                  onClick={() => setSelectedId(mod.id)}
                  className={`w-full text-left px-6 py-4 transition-colors duration-150 cursor-pointer ${
                    isSelected ? 'bg-slate-900 text-white' : 'bg-white hover:bg-slate-50'
                  }`}
                >
                  <div
                    className={`flex items-center justify-between gap-2 text-[11px] font-medium ${
                      isSelected ? 'text-slate-300' : 'text-slate-500'
                    }`}
                  >
                    <span>{mod.number}</span>
                    <span className={isSelected ? 'text-emerald-400' : 'text-emerald-700'}>
                      Included
                    </span>
                  </div>
                  <div
                    className={`font-display text-sm font-semibold mt-0.5 ${
                      isSelected ? 'text-white' : 'text-slate-900'
                    }`}
                  >
                    {mod.name}
                  </div>
                </button>
              );
            })}
          </div>

          <div className="lg:col-span-7 p-6 sm:p-10 flex flex-col justify-between">
            <div>
              <div className="text-xs font-medium text-blue-700">
                {activeModule.number} {activeModule.tier}
              </div>
              <h3 className="font-display text-2xl font-bold text-slate-900 mt-2 text-balance">
                {activeModule.name}
              </h3>
              <p className="text-sm font-medium text-slate-800 mt-1.5">{activeModule.headline}</p>

              <div className="mt-6 space-y-5">
                <div className="pb-4 border-b border-slate-200">
                  <div className="text-xs font-semibold text-slate-900">
                    The Problem You Deal With Today
                  </div>
                  <p className="text-sm text-slate-600 leading-relaxed mt-1.5">
                    {activeModule.clientProblem}
                  </p>
                </div>

                <div className="pb-4 border-b border-slate-200">
                  <div className="text-xs font-semibold text-blue-700">
                    How Davi Portfolio Ecosystem Solves It Autonomously
                  </div>
                  <p className="text-sm text-slate-700 leading-relaxed mt-1.5">
                    {activeModule.howDaviSolvesIt}
                  </p>
                  <ul className="mt-3 space-y-2">
                    {activeModule.capabilities.map((cap) => (
                      <li key={cap} className="flex items-start gap-2.5 text-xs text-slate-700">
                        <Check
                          className="w-4 h-4 text-blue-700 shrink-0 mt-0.5"
                          aria-hidden="true"
                        />
                        <span>{cap}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="text-xs">
                  <div className="font-semibold text-slate-900">Tools &amp; Fees Replaced</div>
                  <div className="text-slate-600 mt-1 leading-relaxed">
                    {activeModule.competitorsReplaced}
                  </div>
                </div>
              </div>
            </div>

            <div className="mt-6 pt-4 border-t border-slate-200 flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="text-emerald-700 font-medium">
                Impact: {activeModule.autonomousOutcome}
              </span>
              <a
                href="#talk-to-sales"
                className="font-semibold text-blue-700 hover:text-blue-800 whitespace-nowrap"
              >
                Talk to Sales →
              </a>
            </div>
          </div>
        </div>
      </section>

      {/* 5. Talk to Sales (No Pricing Displayed) */}
      <section id="talk-to-sales" className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8">
        <div className="bg-white border border-slate-200 rounded-lg p-6 sm:p-10 grid grid-cols-1 lg:grid-cols-12 gap-8">
          <div className="lg:col-span-7">
            <div className="text-xs font-medium text-blue-700">All-Inclusive Housing Suite</div>
            <h2 className="font-display text-2xl font-bold text-slate-900 mt-1.5">
              Every module is included — talk to sales for your custom quote
            </h2>
            <p className="text-sm text-slate-600 mt-2">
              Portfolio management, leasing &amp; screening, maintenance triage, HUD 50059 &amp;
              TRACS, compliance queue, resident e-sign portal, 41 official forms, and the verified
              Master RAG Library ship together in one platform. Choose to purchase the software
              outright or deploy our online cloud version.
            </p>

            <div className="mt-6 divide-y divide-slate-200 border-t border-b border-slate-200">
              {DAVI_CLIENT_MODULES.map((mod) => (
                <div key={mod.id} className="py-3.5 flex items-center justify-between gap-4">
                  <div>
                    <div className="text-sm font-medium text-slate-900">{mod.name}</div>
                    <div className="text-xs text-slate-500 mt-0.5">{mod.headline}</div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600" aria-hidden="true" />
                    <span className="text-xs font-semibold text-emerald-700 whitespace-nowrap">
                      Included
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="lg:col-span-5 bg-slate-50 border border-slate-200 rounded-md p-6 flex flex-col justify-between">
            <div>
              <div className="text-xs font-medium text-blue-700">Custom Licensing &amp; Demo</div>
              <h3 className="font-display text-xl font-bold text-slate-900 mt-1">
                Talk to Sales
              </h3>
              <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                Tell us your portfolio size and whether you want to buy the software outright or run
                it online. Our team will walk through a custom quote and migration plan.
              </p>

              {submitted ? (
                <div className="mt-6 p-4 bg-white border border-slate-200 rounded-md">
                  <div className="flex items-center gap-2 text-emerald-700 text-xs font-semibold">
                    <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                    <span>Sales Request Received</span>
                  </div>
                  <p className="text-xs text-slate-600 mt-2 leading-relaxed">
                    Thank you, {contactName}. Our sales team has logged your inquiry for{' '}
                    <strong>{buyingOption}</strong> ({portfolioSize}) and will reach out to{' '}
                    {contactEmail} with a tailored quote.
                  </p>
                  <button
                    type="button"
                    onClick={() => setSubmitted(false)}
                    className="mt-3 text-xs font-semibold text-blue-700 hover:text-blue-800 cursor-pointer"
                  >
                    Update Inquiry Details
                  </button>
                </div>
              ) : (
                <form onSubmit={handleBookingSubmit} className="mt-6 space-y-3">
                  <div>
                    <label
                      htmlFor="davi-buying-option"
                      className="block text-xs font-medium text-slate-700 mb-1"
                    >
                      Preferred Option
                    </label>
                    <select
                      id="davi-buying-option"
                      value={buyingOption}
                      onChange={(e) => setBuyingOption(e.target.value)}
                      className="w-full px-3 py-2 text-xs bg-white border border-slate-300 rounded-md"
                    >
                      {BUYING_OPTION_CHOICES.map((opt) => (
                        <option key={opt} value={opt}>
                          {opt}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label
                      htmlFor="davi-scale-select"
                      className="block text-xs font-medium text-slate-700 mb-1"
                    >
                      Portfolio Size
                    </label>
                    <select
                      id="davi-scale-select"
                      value={portfolioSize}
                      onChange={(e) => setPortfolioSize(e.target.value)}
                      className="w-full px-3 py-2 text-xs bg-white border border-slate-300 rounded-md"
                    >
                      {PORTFOLIO_SIZE_OPTIONS.map((opt) => (
                        <option key={opt} value={opt}>
                          {opt}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label
                      htmlFor="davi-client-name"
                      className="block text-xs font-medium text-slate-700 mb-1"
                    >
                      Your Name
                    </label>
                    <input
                      id="davi-client-name"
                      type="text"
                      required
                      value={contactName}
                      onChange={(e) => setContactName(e.target.value)}
                      placeholder="Morgan Ellis"
                      className="w-full px-3 py-2 text-xs bg-white border border-slate-300 rounded-md"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="davi-email"
                      className="block text-xs font-medium text-slate-700 mb-1"
                    >
                      Work Email
                    </label>
                    <input
                      id="davi-email"
                      type="email"
                      required
                      value={contactEmail}
                      onChange={(e) => setContactEmail(e.target.value)}
                      placeholder="operations@propertygroup.com"
                      className="w-full px-3 py-2 text-xs bg-white border border-slate-300 rounded-md"
                    />
                  </div>

                  <button
                    type="submit"
                    className="w-full py-2.5 text-xs font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-md transition-colors cursor-pointer"
                  >
                    Talk to Sales for Custom Quote
                  </button>
                </form>
              )}
            </div>

            <div className="mt-6 pt-4 border-t border-slate-200 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
              {onOpenPortal && (
                <button
                  type="button"
                  onClick={onOpenPortal}
                  className="inline-flex items-center gap-1.5 font-semibold text-blue-700 hover:text-blue-800 whitespace-nowrap cursor-pointer"
                >
                  <LogIn className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Portal Sign In</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => onNavigatePage('rollero-os')}
                className="font-medium text-slate-700 hover:text-blue-700 whitespace-nowrap cursor-pointer"
              >
                Explore Rollero OS
              </button>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
