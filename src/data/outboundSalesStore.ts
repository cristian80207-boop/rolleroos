import {
  CRM_PRODUCT_ENTITY_MAP,
  CrmProduct,
  loadCrmState,
  saveCrmState,
} from './rolleroCrmData';

export type EnrichmentStatus = 'Raw' | 'Enriched' | 'Verified';
export type EmailVerifyStatus = 'Verified' | 'Unverified' | 'Missing';
export type IcpTier = 'Tier A' | 'Tier B' | 'Tier C';
export type ProspectStatus =
  | 'New'
  | 'In Sequence'
  | 'Replied'
  | 'Meeting Booked'
  | 'Pushed to CRM'
  | 'Disqualified';

export type SequenceChannel = 'Email' | 'Call' | 'LinkedIn';

export interface OutboundSequenceStep {
  id: string;
  dayOffset: number;
  channel: SequenceChannel;
  label: string;
  subject?: string;
  body: string;
}

export interface OutboundSequence {
  id: string;
  name: string;
  targetProduct: CrmProduct;
  description: string;
  steps: OutboundSequenceStep[];
}

export interface OutboundProspect {
  id: string;
  fullName: string;
  title: string;
  company: string;
  domain: string;
  email: string;
  phone: string;
  state: string;
  linkedinUrl: string;
  estimatedUnits: number;
  employeeRange: string;
  programs: string[];
  currentTechStack: string;
  buyingSignal: string;
  targetProduct: CrmProduct;
  enrichmentStatus: EnrichmentStatus;
  emailVerified: EmailVerifyStatus;
  icpTier: IcpTier;
  lastEnrichedAt?: string;
  status: ProspectStatus;
  sequenceId?: string;
  sequenceStepIndex: number;
  lastTouchedAt?: string;
  ownerRep: string;
  crmDealId?: string;
  estimatedDealUsd: number;
  notes: string;
}

export interface OutboundLogEntry {
  id: string;
  prospectId: string;
  prospectName: string;
  company: string;
  action: string;
  channel: SequenceChannel | 'Enrichment' | 'CRM';
  actor: string;
  date: string;
}

export interface OutboundWorkspaceState {
  prospects: OutboundProspect[];
  sequences: OutboundSequence[];
  logs: OutboundLogEntry[];
}

export const OUTBOUND_STORAGE_KEY = 'rollero_outbound_sales_v1';

export const TECH_STACK_BATTLECARDS: {
  stack: string;
  painAngle: string;
  switchingHook: string;
}[] = [
  {
    stack: 'Yardi Voyager',
    painAngle: 'Steep $25k–$200k+ implementations, multi-month migrations, and Virtuoso per-action fees ($1.25 IR · $5 lease audit).',
    switchingHook: 'All 6 modules + autonomous AI bundled with zero per-action AI fees, plus an Own-It perpetual purchase option.',
  },
  {
    stack: 'Yardi Breeze Premier',
    painAngle: 'Subscription-only model with no custom AI agents, limited TRACS depth, and no Indian Housing (ONAP) coverage.',
    switchingHook: 'Keep the simplicity while adding full HUD 4350.3, CHFA, PIH, ONAP, and 41 official e-sign forms.',
  },
  {
    stack: 'RealPage OneSite',
    painAngle: 'Layered module sprawl where compliance, portals, screening, and Lumina AI are billed separately.',
    switchingHook: 'Replace 4–5 disconnected add-on contracts with one unified autonomous suite—buy outright or run online.',
  },
  {
    stack: 'AppFolio Plus / Max',
    painAngle: 'Tier-gated Realm-X AI with limited HUD 50059 / LIHTC / MOR compliance gate controls and zero perpetual licensing.',
    switchingHook: 'Built specifically for regulated affordable housing compliance with a verified Master RAG Library and SHA-256 audit trails.',
  },
  {
    stack: 'ExactEstate',
    painAngle: 'Add-on pricing (~$2/unit extra) for advanced workflows and subscription lock-in.',
    switchingHook: 'Full autonomous workflows across portfolio, compliance, GL, leasing, maintenance, and portals in one package.',
  },
  {
    stack: 'Entrata',
    painAngle: 'Heavy $30k+ setup fees and credit-metered ELI+ AI usage.',
    switchingHook: 'Predictable custom licensing via sales—zero credit metering or per-action AI charges.',
  },
  {
    stack: 'Spreadsheets',
    painAngle: 'Manual compliance labor averages ~$35/unit/mo (~200 units per specialist) and misses 120-day validity or Form 8823 issues.',
    switchingHook: 'AI scales specialist capacity 2x–3x and automates daily bank/HAP reconciliation and Recert dispatches.',
  },
];

export const HOUSING_PROGRAM_OPTIONS = [
  'HUD 4350.3',
  'LIHTC / CHFA',
  'PBRA (Sec. 8)',
  'Public Housing (PIH)',
  'Indian Housing (ONAP)',
  'Conventional',
  'Legal / Compliance',
  'Healthcare / PHI',
];

function todayIso(): string {
  return new Date().toISOString().slice(0, 10);
}

function slugifyDomain(company: string): string {
  const cleaned = company
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, '')
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .join('');
  return cleaned ? `${cleaned}.com` : 'company.com';
}

function guessCorporateEmail(fullName: string, domain: string): string {
  const parts = fullName
    .toLowerCase()
    .replace(/[^a-z\s]/g, '')
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (parts.length === 0) return '';
  if (parts.length === 1) return `${parts[0]}@${domain}`;
  return `${parts[0]}.${parts[parts.length - 1]}@${domain}`;
}

export function estimateEmployeeRange(units: number): string {
  if (units >= 2500) return '100–250 staff';
  if (units >= 1000) return '40–99 staff';
  if (units >= 400) return '15–39 staff';
  if (units >= 150) return '6–14 staff';
  return '1–5 staff';
}

export function computeIcpTier(prospect: Pick<OutboundProspect, 'estimatedUnits' | 'emailVerified' | 'programs' | 'buyingSignal' | 'targetProduct'>): IcpTier {
  let score = 0;
  if (prospect.estimatedUnits >= 500) score += 3;
  else if (prospect.estimatedUnits >= 200) score += 2;
  else if (prospect.estimatedUnits >= 50) score += 1;

  if (prospect.emailVerified === 'Verified') score += 2;
  else if (prospect.emailVerified === 'Unverified') score += 1;

  if (prospect.buyingSignal.trim().length > 6) score += 2;
  if (
    prospect.targetProduct === 'Davi Portfolio Ecosystem' &&
    prospect.programs.some((p) =>
      ['HUD 4350.3', 'LIHTC / CHFA', 'PBRA (Sec. 8)', 'Public Housing (PIH)', 'Indian Housing (ONAP)'].includes(p)
    )
  ) {
    score += 2;
  } else if (prospect.targetProduct === 'OmniFlow AI Studio') {
    score += 1;
  }

  if (score >= 7) return 'Tier A';
  if (score >= 4) return 'Tier B';
  return 'Tier C';
}

export function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email.trim());
}

/**
 * Deterministic rule-based lead enrichment: fills missing domain/email pattern,
 * employee band, ICP tier, tech-stack note, and updates verification state without
 * claiming external paid API lookups.
 */
export function enrichProspectRecord(prospect: OutboundProspect): OutboundProspect {
  const cleanDomain =
    prospect.domain.trim().toLowerCase().replace(/^https?:\/\//, '').replace(/\/.*$/, '') ||
    (prospect.email.includes('@') ? prospect.email.split('@')[1].toLowerCase() : slugifyDomain(prospect.company));

  const inferredEmail =
    prospect.email.trim().toLowerCase() || guessCorporateEmail(prospect.fullName, cleanDomain);
  const validEmail = isValidEmail(inferredEmail);
  const isPersonal =
    validEmail && /(gmail|yahoo|hotmail|outlook|aol)\.com$/i.test(inferredEmail);

  const employeeRange =
    prospect.employeeRange.trim() || estimateEmployeeRange(prospect.estimatedUnits || 200);
  const emailVerified: EmailVerifyStatus = !validEmail
    ? 'Missing'
    : isPersonal
      ? 'Unverified'
      : prospect.email.trim().length > 0
        ? 'Verified'
        : 'Unverified';

  const enrichmentStatus: EnrichmentStatus =
    emailVerified === 'Verified' && prospect.currentTechStack.trim() && prospect.estimatedUnits > 0
      ? 'Verified'
      : 'Enriched';

  const battlecard = TECH_STACK_BATTLECARDS.find((b) =>
    prospect.currentTechStack.toLowerCase().includes(b.stack.toLowerCase().split(' ')[0])
  );
  const autoNote =
    !prospect.notes.trim() && battlecard
      ? `Rule-enriched switch angle (${battlecard.stack}): ${battlecard.switchingHook}`
      : prospect.notes;

  const updated: OutboundProspect = {
    ...prospect,
    domain: cleanDomain,
    email: inferredEmail,
    employeeRange,
    emailVerified,
    enrichmentStatus,
    lastEnrichedAt: todayIso(),
    notes: autoNote,
  };
  updated.icpTier = computeIcpTier(updated);
  return updated;
}

export function renderSequenceTemplate(
  template: string,
  prospect: OutboundProspect,
  senderName = 'ROLLERO Sales Team'
): string {
  const firstName = prospect.fullName.trim().split(/\s+/)[0] || 'there';
  const programsText = prospect.programs.length > 0 ? prospect.programs.join(', ') : 'multifamily operations';
  const battlecard = TECH_STACK_BATTLECARDS.find((b) =>
    prospect.currentTechStack.toLowerCase().includes(b.stack.toLowerCase().split(' ')[0])
  );
  const switchAngle =
    battlecard?.switchingHook ??
    'All 6 modules + autonomous AI bundled together—purchase outright or run online.';

  return template
    .replaceAll('{{FirstName}}', firstName)
    .replaceAll('{{FullName}}', prospect.fullName || 'there')
    .replaceAll('{{Company}}', prospect.company || 'your organization')
    .replaceAll('{{Units}}', prospect.estimatedUnits ? prospect.estimatedUnits.toLocaleString('en-US') : 'your')
    .replaceAll('{{TechStack}}', prospect.currentTechStack || 'legacy software')
    .replaceAll('{{Programs}}', programsText)
    .replaceAll('{{BuyingSignal}}', prospect.buyingSignal || 'upcoming compliance cycle')
    .replaceAll('{{SwitchAngle}}', switchAngle)
    .replaceAll('{{State}}', prospect.state || 'your market')
    .replaceAll('{{Sender}}', senderName);
}

export function createInitialOutboundState(): OutboundWorkspaceState {
  const sequences: OutboundSequence[] = [
    {
      id: 'seq-davi-affordable',
      name: 'Davi Affordable Housing · 5-Step Outbound',
      targetProduct: 'Davi Portfolio Ecosystem',
      description: 'Targets LIHTC, PBRA, and HUD 4350.3 operators tired of add-on sprawl and per-action AI fees.',
      steps: [
        {
          id: 'st-1',
          dayOffset: 1,
          channel: 'Email',
          label: 'Opening — Own-It vs. Add-On Sprawl',
          subject: 'Replacing {{TechStack}} add-ons for {{Company}}',
          body:
            'Hi {{FirstName}},\n\nNoticed {{Company}} manages roughly {{Units}} units ({{Programs}}) and caught that {{BuyingSignal}}.\n\nMost teams on {{TechStack}} pay separately for compliance, e-signatures, portals, and per-action AI charges forever. We built Davi Portfolio Ecosystem with all 6 modules, 41 official HUD/CHFA/PIH/ONAP forms, and autonomous AI bundled together—and you can either purchase the software outright (updates included) or run our online cloud edition.\n\nOpen to a quick 12-minute walkthrough with sales?\n\nBest,\n{{Sender}}\nROLLERO Assets · customerservice@rolleroassets.com',
        },
        {
          id: 'st-2',
          dayOffset: 3,
          channel: 'LinkedIn',
          label: 'LinkedIn Connect — Peer Angle',
          body:
            'Hi {{FirstName}} — saw your team’s work at {{Company}} across {{Programs}}. We help teams move off {{TechStack}} add-on fees into an all-inclusive autonomous housing suite (own-it license or cloud). Happy to connect and share our 6 animated module walkthrough clips!',
        },
        {
          id: 'st-3',
          dayOffset: 6,
          channel: 'Call',
          label: 'Discovery Call — 10-Yr TCO',
          body:
            'OPENER: "Hi {{FirstName}}, calling from ROLLERO Assets about {{BuyingSignal}} across {{Company}}’s {{Units}} units."\n\nHOOK: "{{SwitchAngle}}"\n\nKEY QUESTION: "Over a 10-year horizon, how much are separate compliance/AI add-ons and manual specialist labor costing per unit right now?"\n\nCTA: Book a custom quote review with sales (zero prices quoted blind).',
        },
        {
          id: 'st-4',
          dayOffset: 10,
          channel: 'Email',
          label: 'Follow-Up — Animated Module Demos',
          subject: 'Quick 24s demo clips for {{Company}}',
          body:
            'Hi {{FirstName}},\n\nFollowing up quickly—we put together short 24-second animated walkthroughs showing each module in Davi Portfolio Ecosystem (Portfolio Manager, HUD/TRACS Compliance Gate, Daily GL, Leasing, Maintenance, and Tenant E-Sign Portal).\n\nWant me to send the link and walk through a custom quote comparing Buy & Own vs. Online Cloud for {{Units}} units?\n\nBest,\n{{Sender}}',
        },
        {
          id: 'st-5',
          dayOffset: 14,
          channel: 'Email',
          label: 'Closing Loop — Talk to Sales',
          subject: 'Should I close the file for {{Company}}?',
          body:
            'Hi {{FirstName}},\n\nI know compliance calendars get packed. If consolidating {{TechStack}} into an all-inclusive autonomous suite is a priority this quarter or next, reply with a good time and our sales team will build a tailored quote for {{Company}}.\n\nBest,\n{{Sender}}',
        },
      ],
    },
    {
      id: 'seq-davi-pha-onap',
      name: 'Public Housing & Tribal (ONAP) · 4-Step',
      targetProduct: 'Davi Portfolio Ecosystem',
      description: 'Built for PHAs, Housing Authorities, and Tribal/IHBG programs running HUD-50058 and HUD-52737.',
      steps: [
        {
          id: 'st-p1',
          dayOffset: 1,
          channel: 'Email',
          label: 'Opening — PIH & ONAP Native Forms',
          subject: 'HUD-50058 / ONAP workflows without add-on fees',
          body:
            'Hi {{FirstName}},\n\nFew platforms natively support {{Programs}} alongside daily financials, maintenance, and tenant e-sign portals. Davi Portfolio Ecosystem includes our verified Master RAG Library (HUD 4350.3, PIH, ONAP/NAHASDA) and 41 official forms inside one suite you can purchase outright or run online.\n\nWould you like our sales team to walk {{Company}} through a live demo?\n\nBest,\n{{Sender}}',
        },
        {
          id: 'st-p2',
          dayOffset: 4,
          channel: 'Call',
          label: 'Call — Compliance Audit Readiness',
          body:
            'OPENER: "Hi {{FirstName}}, reaching out to Housing Authorities in {{State}} regarding {{BuyingSignal}}."\n\nFOCUS: Deterministic 120-day validity checks, SHA-256 audit bundles, and AI-dispatched Recert packets.\n\nCTA: Schedule a 15-minute review with sales.',
        },
        {
          id: 'st-p3',
          dayOffset: 8,
          channel: 'LinkedIn',
          label: 'LinkedIn Touch — Own-It Option',
          body:
            'Hi {{FirstName}}, shared a note by email on owning your housing software outright instead of compounding SaaS subscriptions. Always happy to compare notes on {{Programs}} compliance automation.',
        },
        {
          id: 'st-p4',
          dayOffset: 12,
          channel: 'Email',
          label: 'Follow-Up — Custom Quote Offer',
          subject: 'Custom licensing note for {{Company}}',
          body:
            'Hi {{FirstName}},\n\nQuick nudge—our team is happy to share a side-by-side comparison of perpetual licensing versus our hosted cloud edition for {{Units}} units. Just reply and we’ll set up time.\n\nBest,\n{{Sender}}',
        },
      ],
    },
    {
      id: 'seq-omniflow-legacy',
      name: 'OmniFlow AI Studio — Legacy Migration',
      targetProduct: 'OmniFlow AI Studio',
      description: 'Targets law firms, clinics, and legacy ops teams trapped in 15–25 year old archives.',
      steps: [
        {
          id: 'st-o1',
          dayOffset: 1,
          channel: 'Email',
          label: 'Opening — Mirror Your Existing GUI',
          subject: 'Modernizing {{Company}}’s legacy records safely',
          body:
            'Hi {{FirstName}},\n\nSaw {{BuyingSignal}} at {{Company}}. OmniFlow AI Studio analyzes legacy CSV/SQL exports, mirrors your team’s familiar table workflow, and layers HIPAA/ABA compliance guardrails before any record leaves the system.\n\nInterested in seeing a live walkthrough with our sales team?\n\nBest,\n{{Sender}}',
        },
        {
          id: 'st-o2',
          dayOffset: 4,
          channel: 'Call',
          label: 'Call — Risk & Privilege Gates',
          body:
            'OPENER: "Hi {{FirstName}}, calling about how {{Company}} handles legacy archive reviews without risking privacy leaks."\n\nCTA: Show live mirrored workspace using our synthetic Law or Hospital sandbox.',
        },
        {
          id: 'st-o3',
          dayOffset: 9,
          channel: 'Email',
          label: 'Follow-Up — Sandbox Preview',
          subject: 'Live sandbox link for {{Company}}',
          body:
            'Hi {{FirstName}},\n\nWe can spin up a read-only preview sandbox modeled on {{Company}}’s workflow so your team can test compliance guardrails firsthand. Reply if you’d like our sales team to coordinate.\n\nBest,\n{{Sender}}',
        },
      ],
    },
  ];

  const rawProspects: OutboundProspect[] = [
    {
      id: 'ob-101',
      fullName: 'Sandra Morales',
      title: 'VP of Compliance & Operations',
      company: 'Mesa Verde Affordable Partners',
      domain: 'mesaverdeap.com',
      email: 'sandra.morales@mesaverdeap.com',
      phone: '(303) 555-0184',
      state: 'CO',
      linkedinUrl: 'https://linkedin.com/in/example-smorales',
      estimatedUnits: 1450,
      employeeRange: '40–99 staff',
      programs: ['LIHTC / CHFA', 'PBRA (Sec. 8)'],
      currentTechStack: 'Yardi Voyager',
      buyingSignal: 'MOR audit scheduled Q1 & adding 220 LIHTC units',
      targetProduct: 'Davi Portfolio Ecosystem',
      enrichmentStatus: 'Verified',
      emailVerified: 'Verified',
      icpTier: 'Tier A',
      lastEnrichedAt: '2026-12-20',
      status: 'In Sequence',
      sequenceId: 'seq-davi-affordable',
      sequenceStepIndex: 0,
      ownerRep: 'Belinda N.',
      estimatedDealUsd: 48000,
      notes: 'Evaluating alternatives to Virtuoso per-action fees ahead of annual renewal.',
    },
    {
      id: 'ob-102',
      fullName: 'Derek Halvorsen',
      title: 'Executive Director',
      company: 'High Plains Housing Authority',
      domain: 'highplainsha.org',
      email: 'd.halvorsen@highplainsha.org',
      phone: '(307) 555-0142',
      state: 'WY',
      linkedinUrl: 'https://linkedin.com/in/example-dhalvorsen',
      estimatedUnits: 680,
      employeeRange: '15–39 staff',
      programs: ['Public Housing (PIH)', 'HUD 4350.3'],
      currentTechStack: 'RealPage OneSite',
      buyingSignal: 'Issued RFP for HOTMA & HUD-50058 software replacement',
      targetProduct: 'Davi Portfolio Ecosystem',
      enrichmentStatus: 'Verified',
      emailVerified: 'Verified',
      icpTier: 'Tier A',
      lastEnrichedAt: '2026-12-22',
      status: 'In Sequence',
      sequenceId: 'seq-davi-pha-onap',
      sequenceStepIndex: 1,
      lastTouchedAt: '2026-12-23',
      ownerRep: 'Pedro G.',
      estimatedDealUsd: 32000,
      notes: 'Strong fit for Own-It perpetual licensing under capital grant budget.',
    },
    {
      id: 'ob-103',
      fullName: 'Lydia Begay',
      title: 'Director of Housing Programs',
      company: 'Four Corners Tribal Housing Corp',
      domain: 'fourcornersthc.org',
      email: '',
      phone: '(505) 555-0196',
      state: 'NM',
      linkedinUrl: '',
      estimatedUnits: 420,
      employeeRange: '',
      programs: ['Indian Housing (ONAP)', 'LIHTC / CHFA'],
      currentTechStack: 'Spreadsheets',
      buyingSignal: 'Hiring compliance specialist for IHBG & HUD-52737 filings',
      targetProduct: 'Davi Portfolio Ecosystem',
      enrichmentStatus: 'Raw',
      emailVerified: 'Missing',
      icpTier: 'Tier B',
      status: 'New',
      sequenceStepIndex: 0,
      ownerRep: 'Belinda N.',
      estimatedDealUsd: 24000,
      notes: '',
    },
    {
      id: 'ob-104',
      fullName: 'Marcus Delgado',
      title: 'Director of Asset Management',
      company: 'Summit Peak Residential',
      domain: 'summitpeakres.com',
      email: 'mdelgado@summitpeakres.com',
      phone: '(801) 555-0118',
      state: 'UT',
      linkedinUrl: 'https://linkedin.com/in/example-mdelgado',
      estimatedUnits: 920,
      employeeRange: '15–39 staff',
      programs: ['LIHTC / CHFA', 'Conventional'],
      currentTechStack: 'AppFolio Plus / Max',
      buyingSignal: 'Expanding from 6 to 9 affordable properties in 2027',
      targetProduct: 'Davi Portfolio Ecosystem',
      enrichmentStatus: 'Enriched',
      emailVerified: 'Verified',
      icpTier: 'Tier A',
      lastEnrichedAt: '2026-12-24',
      status: 'Replied',
      sequenceId: 'seq-davi-affordable',
      sequenceStepIndex: 2,
      lastTouchedAt: '2026-12-25',
      ownerRep: 'Belinda N.',
      estimatedDealUsd: 38000,
      notes: 'Asked for animated walkthrough video links and perpetual quote range.',
    },
    {
      id: 'ob-105',
      fullName: 'Hannah Okafor',
      title: 'Controller',
      company: 'Prairie Creek Multifamily Group',
      domain: '',
      email: '',
      phone: '(402) 555-0163',
      state: 'NE',
      linkedinUrl: '',
      estimatedUnits: 310,
      employeeRange: '',
      programs: ['HUD 4350.3', 'PBRA (Sec. 8)'],
      currentTechStack: 'ExactEstate',
      buyingSignal: 'Posting LinkedIn complaint on add-on workflow fees',
      targetProduct: 'Davi Portfolio Ecosystem',
      enrichmentStatus: 'Raw',
      emailVerified: 'Missing',
      icpTier: 'Tier B',
      status: 'New',
      sequenceStepIndex: 0,
      ownerRep: 'Pedro G.',
      estimatedDealUsd: 19500,
      notes: '',
    },
    {
      id: 'ob-106',
      fullName: 'Rachel Kim',
      title: 'Managing Partner',
      company: 'Clearview Legal Counsel LLP',
      domain: 'clearviewcounsel.com',
      email: 'rachel.kim@clearviewcounsel.com',
      phone: '(303) 555-0129',
      state: 'CO',
      linkedinUrl: 'https://linkedin.com/in/example-rkim',
      estimatedUnits: 0,
      employeeRange: '15–39 staff',
      programs: ['Legal / Compliance'],
      currentTechStack: 'Spreadsheets',
      buyingSignal: '18-year legacy matter archive migration project',
      targetProduct: 'OmniFlow AI Studio',
      enrichmentStatus: 'Verified',
      emailVerified: 'Verified',
      icpTier: 'Tier B',
      lastEnrichedAt: '2026-12-21',
      status: 'In Sequence',
      sequenceId: 'seq-omniflow-legacy',
      sequenceStepIndex: 0,
      ownerRep: 'Belinda N.',
      estimatedDealUsd: 26000,
      notes: 'Good candidate for OmniFlow mirrored law table sandbox.',
    },
  ];

  return {
    prospects: rawProspects,
    sequences,
    logs: [
      {
        id: 'ol-1',
        prospectId: 'ob-101',
        prospectName: 'Sandra Morales',
        company: 'Mesa Verde Affordable Partners',
        action: 'Verified enrichment & enrolled in Davi Affordable Housing sequence',
        channel: 'Enrichment',
        actor: 'Belinda N.',
        date: '2026-12-20',
      },
      {
        id: 'ol-2',
        prospectId: 'ob-104',
        prospectName: 'Marcus Delgado',
        company: 'Summit Peak Residential',
        action: 'Replied asking for module video walkthroughs & custom quote',
        channel: 'Email',
        actor: 'Belinda N.',
        date: '2026-12-25',
      },
    ],
  };
}

export function loadOutboundState(): OutboundWorkspaceState {
  try {
    const raw = localStorage.getItem(OUTBOUND_STORAGE_KEY);
    if (!raw) return createInitialOutboundState();
    const parsed = JSON.parse(raw) as OutboundWorkspaceState;
    if (!parsed || !Array.isArray(parsed.prospects) || !Array.isArray(parsed.sequences)) {
      return createInitialOutboundState();
    }
    return parsed;
  } catch {
    return createInitialOutboundState();
  }
}

export function saveOutboundState(state: OutboundWorkspaceState): void {
  try {
    localStorage.setItem(OUTBOUND_STORAGE_KEY, JSON.stringify(state));
  } catch {
    // ignore storage quota errors
  }
}

function splitCsvLine(line: string): string[] {
  const result: string[] = [];
  let cur = '';
  let inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        cur += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === ',' && !inQuotes) {
      result.push(cur.trim());
      cur = '';
    } else {
      cur += ch;
    }
  }
  result.push(cur.trim());
  return result;
}

export function parseProspectsCsv(
  csvText: string,
  ownerRep = 'Belinda N.',
  targetProduct: CrmProduct = 'Davi Portfolio Ecosystem'
): OutboundProspect[] {
  const lines = csvText
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);
  if (lines.length === 0) return [];

  const firstCells = splitCsvLine(lines[0]).map((c) => c.toLowerCase());
  const hasHeader = firstCells.some((c) =>
    ['name', 'full name', 'fullname', 'company', 'email'].includes(c)
  );
  const startIdx = hasHeader ? 1 : 0;

  const findCol = (aliases: string[], fallbackIdx: number) => {
    if (!hasHeader) return fallbackIdx;
    const idx = firstCells.findIndex((h) => aliases.some((a) => h.includes(a)));
    return idx >= 0 ? idx : -1;
  };

  const nameCol = findCol(['full name', 'fullname', 'name'], 0);
  const titleCol = findCol(['title', 'role'], 1);
  const companyCol = findCol(['company', 'org', 'account'], 2);
  const domainCol = findCol(['domain', 'website', 'url'], 3);
  const emailCol = findCol(['email'], 4);
  const unitsCol = findCol(['unit', 'doors'], 5);
  const stackCol = findCol(['tech', 'stack', 'software', 'vendor'], 6);
  const stateCol = findCol(['state', 'region'], 7);
  const signalCol = findCol(['signal', 'note', 'trigger'], 8);

  const out: OutboundProspect[] = [];
  for (let i = startIdx; i < lines.length; i++) {
    const cells = splitCsvLine(lines[i]);
    const get = (idx: number) => (idx >= 0 ? (cells[idx] ?? '').trim() : '');
    const company = get(companyCol);
    const fullName = get(nameCol);
    if (!company && !fullName) continue;

    const unitsNum = Number.parseInt(get(unitsCol).replace(/[^0-9]/g, ''), 10) || 0;
    const email = get(emailCol);
    const raw: OutboundProspect = {
      id: `ob-csv-${Date.now()}-${i}`,
      fullName: fullName || 'Operations Contact',
      title: get(titleCol) || 'Executive Director',
      company: company || 'Unnamed Organization',
      domain: get(domainCol),
      email,
      phone: '',
      state: get(stateCol).toUpperCase().slice(0, 2),
      linkedinUrl: '',
      estimatedUnits: unitsNum,
      employeeRange: '',
      programs: targetProduct === 'Davi Portfolio Ecosystem' ? ['HUD 4350.3'] : ['Legal / Compliance'],
      currentTechStack: get(stackCol) || 'Spreadsheets',
      buyingSignal: get(signalCol) || 'Imported via outbound list',
      targetProduct,
      enrichmentStatus: 'Raw',
      emailVerified: isValidEmail(email) ? 'Verified' : 'Missing',
      icpTier: 'Tier B',
      status: 'New',
      sequenceStepIndex: 0,
      ownerRep,
      estimatedDealUsd: unitsNum > 0 ? Math.max(12000, unitsNum * 32) : 18000,
      notes: '',
    };
    raw.icpTier = computeIcpTier(raw);
    out.push(raw);
  }
  return out;
}

/**
 * Pushes an enriched outbound prospect straight into the live B2B Sales CRM store
 * (company deduplication + contact + deal + activity log).
 */
export function pushProspectToCrm(
  prospect: OutboundProspect,
  actorName: string
): { dealId: string; companyId: string; companyCreated: boolean } {
  const crm = loadCrmState();
  const normalizedName = prospect.company.trim().toLowerCase();
  let company = crm.companies.find((c) => c.name.trim().toLowerCase() === normalizedName);
  let companyCreated = false;

  if (!company) {
    companyCreated = true;
    company = {
      id: `cmp-ob-${Date.now()}`,
      name: prospect.company,
      industry:
        prospect.targetProduct === 'Davi Portfolio Ecosystem'
          ? 'Affordable / Multifamily Housing'
          : 'Professional Services',
      location: prospect.state || 'US',
      employees: prospect.employeeRange || estimateEmployeeRange(prospect.estimatedUnits),
      website: prospect.domain ? `https://${prospect.domain}` : '',
      notes: `Enriched from Outbound Sales (${prospect.currentTechStack || 'unknown stack'}). ${prospect.buyingSignal}`.trim(),
    };
    crm.companies.unshift(company);
  }

  const normalizedEmail = prospect.email.trim().toLowerCase();
  const existingContact = normalizedEmail
    ? crm.contacts.find((c) => c.email.trim().toLowerCase() === normalizedEmail)
    : undefined;
  if (!existingContact) {
    crm.contacts.unshift({
      id: `cnt-ob-${Date.now()}`,
      companyId: company.id,
      name: prospect.fullName,
      title: prospect.title || 'Decision Maker',
      email: prospect.email,
      phone: prospect.phone,
      buyingRole: 'Economic Buyer',
      sentiment: prospect.status === 'Replied' || prospect.status === 'Meeting Booked' ? 'Supportive' : 'Neutral',
    });
  }

  const dealId = `dl-ob-${Date.now()}`;
  crm.deals.unshift({
    id: dealId,
    title: `${prospect.company} — ${prospect.targetProduct}`,
    companyId: company.id,
    product: prospect.targetProduct,
    entityId: CRM_PRODUCT_ENTITY_MAP[prospect.targetProduct] ?? 'ENT-001',
    stage: prospect.status === 'Meeting Booked' ? 'Demo Completed' : 'Discovery',
    amountUsd: prospect.estimatedDealUsd || 24000,
    probability: prospect.status === 'Meeting Booked' ? 45 : 25,
    expectedCloseDate: new Date(Date.now() + 45 * 86400000).toISOString().slice(0, 10),
    ownerRep: prospect.ownerRep || actorName,
    createdAt: todayIso(),
    nextStep: 'Confirm custom quote discovery call with sales',
    notes: `Pushed from Outbound Sales (${prospect.icpTier}, ${prospect.enrichmentStatus}). Current stack: ${prospect.currentTechStack}. Signal: ${prospect.buyingSignal}`,
  });

  crm.activities.unshift({
    id: `act-ob-${Date.now()}`,
    dealId,
    companyId: company.id,
    type: 'Note',
    summary: `Pushed ${prospect.fullName} (${prospect.title}) from Outbound Sales & Lead Enrichment (${prospect.icpTier}).`,
    actor: actorName,
    date: todayIso(),
  });

  saveCrmState(crm);
  return { dealId, companyId: company.id, companyCreated };
}

export function mapInterestToCrmProduct(interest: string): CrmProduct {
  const lower = interest.toLowerCase();
  if (lower.includes('davi') || lower.includes('housing')) return 'Davi Portfolio Ecosystem';
  if (lower.includes('omni')) return 'OmniFlow AI Studio';
  if (lower.includes('relay') || lower.includes('hive')) return 'Relay Studio';
  if (lower.includes('os')) return 'Rollero OS';
  return 'Davi Portfolio Ecosystem';
}

export function parseUnitsHint(text: string): number {
  const lower = text.toLowerCase();
  if (lower.includes('2,500+') || lower.includes('2500+')) return 3000;
  if (lower.includes('751')) return 1200;
  if (lower.includes('101')) return 350;
  if (lower.includes('under 100')) return 75;
  const match = lower.match(/(\d{2,5})\s*(?:unit|door)/);
  if (match) return Number.parseInt(match[1], 10) || 0;
  return 0;
}

export interface InboundLeadInput {
  fullName: string;
  email: string;
  company?: string;
  phone?: string;
  productInterest: string;
  sourcePage: string;
  message?: string;
  buyingSignal?: string;
  estimatedUnits?: number;
  estimatedDealUsd?: number;
  actorName?: string;
}

/**
 * Ingests any lead submitted from public page tunnels (ProductLeadCaptureCard,
 * DaviEcosystemPage Talk to Sales, HomeLandingPage, ContactUsPage) or Sales &
 * Leads Funnel into Outbound Sales & Lead Enrichment, deduplicating by email and
 * running rule-based enrichment + ICP scoring automatically.
 */
export function ingestLeadIntoOutbound(input: InboundLeadInput): {
  prospect: OutboundProspect;
  created: boolean;
} {
  const state = loadOutboundState();
  const cleanEmail = input.email.trim().toLowerCase();
  const actorName = input.actorName?.trim() || 'Lead Tunnel Auto-Sync';
  const targetProduct = mapInterestToCrmProduct(input.productInterest);
  const inferredUnits =
    input.estimatedUnits && input.estimatedUnits > 0
      ? input.estimatedUnits
      : parseUnitsHint(`${input.buyingSignal ?? ''} ${input.message ?? ''}`);
  const signalText = (
    input.buyingSignal?.trim() ||
    `Inbound form via /${input.sourcePage}${input.message ? ` — ${input.message.trim().slice(0, 90)}` : ''}`
  ).slice(0, 160);

  const existingIdx = cleanEmail
    ? state.prospects.findIndex((p) => p.email.trim().toLowerCase() === cleanEmail)
    : -1;

  if (existingIdx >= 0) {
    const existing = state.prospects[existingIdx];
    const merged = enrichProspectRecord({
      ...existing,
      fullName: existing.fullName || input.fullName.trim(),
      company:
        existing.company && existing.company !== 'Unnamed Organization'
          ? existing.company
          : input.company?.trim() || existing.company,
      phone: existing.phone || input.phone?.trim() || '',
      estimatedUnits: existing.estimatedUnits || inferredUnits,
      buyingSignal: signalText || existing.buyingSignal,
      notes: input.message?.trim()
        ? `${existing.notes ? `${existing.notes}\n` : ''}Inbound /${input.sourcePage}: ${input.message.trim()}`
        : existing.notes,
      lastTouchedAt: todayIso(),
    });
    state.prospects[existingIdx] = merged;
    state.logs.unshift({
      id: `ol-in-${Date.now()}`,
      prospectId: merged.id,
      prospectName: merged.fullName,
      company: merged.company,
      action: `Updated & re-enriched from /${input.sourcePage} lead tunnel`,
      channel: 'Enrichment',
      actor: actorName,
      date: todayIso(),
    });
    state.logs = state.logs.slice(0, 60);
    saveOutboundState(state);
    return { prospect: merged, created: false };
  }

  const companyName =
    input.company?.trim() ||
    (cleanEmail.includes('@') && !/(gmail|yahoo|hotmail|outlook|aol)\.com$/i.test(cleanEmail)
      ? cleanEmail.split('@')[1].split('.')[0].replace(/[-_]/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase())
      : `${input.fullName.trim()} Organization`);

  const draft: OutboundProspect = {
    id: `ob-in-${Date.now()}-${Math.floor(Math.random() * 999)}`,
    fullName: input.fullName.trim(),
    title: 'Inbound Inquiry Contact',
    company: companyName,
    domain: '',
    email: cleanEmail,
    phone: input.phone?.trim() || '',
    state: '',
    linkedinUrl: '',
    estimatedUnits: inferredUnits,
    employeeRange: '',
    programs:
      targetProduct === 'Davi Portfolio Ecosystem'
        ? ['HUD 4350.3']
        : targetProduct === 'OmniFlow AI Studio'
          ? ['Legal / Compliance']
          : ['Conventional'],
    currentTechStack: 'Spreadsheets',
    buyingSignal: signalText,
    targetProduct,
    enrichmentStatus: 'Raw',
    emailVerified: isValidEmail(cleanEmail) ? 'Verified' : 'Missing',
    icpTier: 'Tier B',
    status: 'New',
    sequenceStepIndex: 0,
    ownerRep: 'Belinda N.',
    estimatedDealUsd:
      input.estimatedDealUsd && input.estimatedDealUsd > 0
        ? input.estimatedDealUsd
        : inferredUnits > 0
          ? Math.max(12000, inferredUnits * 32)
          : 20000,
    notes: input.message?.trim() ? `Inbound /${input.sourcePage}: ${input.message.trim()}` : '',
  };

  const enriched = enrichProspectRecord(draft);
  state.prospects.unshift(enriched);
  state.logs.unshift({
    id: `ol-in-${Date.now()}`,
    prospectId: enriched.id,
    prospectName: enriched.fullName,
    company: enriched.company,
    action: `Captured & auto-enriched from /${input.sourcePage} lead tunnel (${enriched.icpTier})`,
    channel: 'Enrichment',
    actor: actorName,
    date: todayIso(),
  });
  state.logs = state.logs.slice(0, 60);
  saveOutboundState(state);
  return { prospect: enriched, created: true };
}

export function ingestManyLeadsIntoOutbound(
  leads: InboundLeadInput[],
  actorName = 'Funnel Sync'
): { added: number; updated: number } {
  let added = 0;
  let updated = 0;
  for (const lead of leads) {
    const res = ingestLeadIntoOutbound({ ...lead, actorName });
    if (res.created) added++;
    else updated++;
  }
  return { added, updated };
}
