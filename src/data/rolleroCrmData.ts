export type CrmDealStage =
  | 'Prospecting'
  | 'Discovery'
  | 'Demo Completed'
  | 'Proposal Sent'
  | 'Negotiation'
  | 'Closed Won'
  | 'Closed Lost';

export type BuyingRole =
  | 'Economic Buyer'
  | 'Champion'
  | 'Technical Evaluator'
  | 'Security / Compliance'
  | 'End User'
  | 'Blocker';

export type CrmProduct =
  | 'Davi Portfolio Ecosystem'
  | 'OmniFlow AI Studio'
  | 'Relay Studio'
  | 'Rollero OS'
  | 'ClarityStem'
  | 'HivePilot';

export type CrmActivityType = 'Call' | 'Email' | 'Demo' | 'Proposal' | 'Note';

export interface CrmCompany {
  id: string;
  name: string;
  industry: string;
  location: string;
  employees: string;
  website: string;
  notes: string;
}

export interface CrmContact {
  id: string;
  companyId: string;
  name: string;
  title: string;
  email: string;
  phone: string;
  buyingRole: BuyingRole;
  sentiment: 'Supportive' | 'Neutral' | 'Cautious' | 'Blocked';
}

export interface CrmDeal {
  id: string;
  title: string;
  companyId: string;
  product: CrmProduct;
  entityId: string;
  stage: CrmDealStage;
  amountUsd: number;
  probability: number; // 0..100
  expectedCloseDate: string; // YYYY-MM-DD
  ownerRep: string;
  createdAt: string; // YYYY-MM-DD
  closedAt?: string;
  closeReason?: string;
  nextStep: string;
  notes: string;
}

export interface CrmActivity {
  id: string;
  dealId?: string;
  companyId: string;
  type: CrmActivityType;
  summary: string;
  actor: string;
  date: string; // YYYY-MM-DD
}

export interface CrmPlaybook {
  id: string;
  product: CrmProduct;
  title: string;
  targetPersona: string;
  avgCycleDays: number;
  discoveryQuestions: string[];
  objectionHandlers: { objection: string; response: string }[];
  checklist: string[];
}

export interface CrmWorkspaceState {
  companies: CrmCompany[];
  contacts: CrmContact[];
  deals: CrmDeal[];
  activities: CrmActivity[];
  completedPlaybookSteps: Record<string, boolean>;
}

export const CRM_STORAGE_KEY = 'rollero_b2b_crm_v1';

export const CRM_STAGES: CrmDealStage[] = [
  'Prospecting',
  'Discovery',
  'Demo Completed',
  'Proposal Sent',
  'Negotiation',
  'Closed Won',
  'Closed Lost',
];

export const CRM_OPEN_STAGES: CrmDealStage[] = [
  'Prospecting',
  'Discovery',
  'Demo Completed',
  'Proposal Sent',
  'Negotiation',
];

export const CRM_PRODUCTS: CrmProduct[] = [
  'Davi Portfolio Ecosystem',
  'OmniFlow AI Studio',
  'Relay Studio',
  'Rollero OS',
  'ClarityStem',
  'HivePilot',
];

export const CRM_PRODUCT_ENTITY_MAP: Record<CrmProduct, string> = {
  'Davi Portfolio Ecosystem': 'ENT-001',
  'ClarityStem': 'ENT-002',
  'HivePilot': 'ENT-003',
  'Relay Studio': 'ENT-003',
  'OmniFlow AI Studio': 'ENT-004',
  'Rollero OS': 'ENT-001',
};

export const STAGE_DEFAULT_PROBABILITY: Record<CrmDealStage, number> = {
  Prospecting: 15,
  Discovery: 30,
  'Demo Completed': 50,
  'Proposal Sent': 70,
  Negotiation: 85,
  'Closed Won': 100,
  'Closed Lost': 0,
};

export const CRM_REPS = ['Pedro G.', 'Belinda N.', 'Frank R.', 'Sales Rep 1'] as const;

export const CRM_PLAYBOOKS: CrmPlaybook[] = [
  {
    id: 'pb-davi',
    product: 'Davi Portfolio Ecosystem',
    title: 'Multifamily & HUD Property Ecosystem Playbook',
    targetPersona: 'Portfolio Owners & Regional Property Managers (50–2,500 units)',
    avgCycleDays: 28,
    discoveryQuestions: [
      'How many separate tools do your owners, managers, leasing staff, and maintenance techs currently log into?',
      'How long does it take to turn a unit and reconcile owner statements each month?',
      'Do you manage HUD/LIHTC or municipal compliance checklists across multiple cities?',
    ],
    objectionHandlers: [
      {
        objection: 'We already use AppFolio or Buildium.',
        response:
          'Offer a 15-minute live side-by-side demo using our 20-year Harborview portfolio so they see role-specific owner/tech/tenant views synced live.',
      },
      {
        objection: 'Migration sounds painful.',
        response:
          'Pair Davi Portfolio Ecosystem with OmniFlow AI Studio to mirror their existing CSV/ledger export before switching teams over.',
      },
    ],
    checklist: [
      'Confirm unit count and property count',
      'Demo Harborview Owner + Property Manager views',
      'Demo Resident Portal & Maintenance Supervisor flow',
      'Review compliance/municipal requirements with Security buyer',
      'Deliver pilot proposal and schedule onboarding walkthrough',
    ],
  },
  {
    id: 'pb-omniflow',
    product: 'OmniFlow AI Studio',
    title: 'Regulated Legacy Automation (Law & Healthcare) Playbook',
    targetPersona: 'Managing Partners, CIOs, Hospital Revenue-Cycle & Compliance Directors',
    avgCycleDays: 42,
    discoveryQuestions: [
      'How many years of legacy CSV, SQL, or scanned paper archives are currently unsearchable?',
      'What are your biggest compliance blockers (HIPAA PHI masking, ABA privilege, or conflict checks)?',
      'Which manual approvals slow down prior authorizations, appeals, or court deadlines?',
    ],
    objectionHandlers: [
      {
        objection: 'We cannot let AI send client or patient data out unmasked.',
        response:
          'Run the live stress-test prompt in OmniFlow Studio showing automatic HIPAA/ABA redaction and Human Review gates.',
      },
      {
        objection: 'Our staff resists learning brand-new software.',
        response:
          'Highlight the Mirrored GUI: OmniFlow wraps their familiar table workflow instead of forcing a rip-and-replace.',
      },
    ],
    checklist: [
      'Identify legacy export format (CSV, JSON, SQL, scanned archive)',
      'Run Alder & Vance Law (15-yr) or Front Range Hospital (20-yr) demo',
      'Test a blocked compliance prompt live with Legal/Security lead',
      'Document required RAG policy packs & human-in-the-loop sign-offs',
      'Confirm pilot scope and security review sign-off',
    ],
  },
  {
    id: 'pb-relay',
    product: 'Relay Studio',
    title: 'Brand Voice & Weekly Social Publishing Playbook',
    targetPersona: 'Founders, Marketing Leads & Multi-Location Local Brands',
    avgCycleDays: 14,
    discoveryQuestions: [
      'How many hours per week does your team spend drafting and approving social posts?',
      'Who approves voice, tone, and final scheduling before posts go live?',
    ],
    objectionHandlers: [
      {
        objection: 'AI posts usually sound generic and robotic.',
        response:
          'Show Rollero Magazine’s weekly editorial voice and draft a live sample post in their own tone during the call.',
      },
    ],
    checklist: [
      'Collect 2 sample posts reflecting their brand voice',
      'Demo weekly drafting inside Relay Studio',
      'Align on approval cadence and publishing channels',
      'Close beta pilot seat',
    ],
  },
  {
    id: 'pb-rollero-os',
    product: 'Rollero OS',
    title: 'Executive Governance & Multi-Product OS Playbook',
    targetPersona: 'Operators & Founders managing multiple software assets or teams',
    avgCycleDays: 35,
    discoveryQuestions: [
      'How do you currently grant/revoke tool access across developers, sales reps, and project managers?',
      'Where do bills, product sales, and client onboarding records live today?',
    ],
    objectionHandlers: [
      {
        objection: 'We don’t want every employee seeing financials or secrets.',
        response:
          'Show Access & Toggles: flip individual sidebar tools and capabilities ON/OFF per role in real time.',
      },
    ],
    checklist: [
      'Map team roles (Developer, Sales, PM, Partner)',
      'Demo live Access & Toggles switches',
      'Walk through cross-project Bills, Sales & P&L reporting',
      'Share custom workspace rollout timeline',
    ],
  },
];

export function createInitialCrmState(): CrmWorkspaceState {
  return {
    companies: [
      {
        id: 'cmp-alder',
        name: 'Alder & Vance LLP',
        industry: 'Legal Services',
        location: 'Denver, CO',
        employees: '45',
        website: 'aldervance.example',
        notes: '15-year litigation & corporate firm; matches OmniFlow synthetic QA database.',
      },
      {
        id: 'cmp-frcmc',
        name: 'Front Range Community Medical',
        industry: 'Healthcare',
        location: 'Aurora, CO',
        employees: '420',
        website: 'frontrangemed.example',
        notes: '20-year regional hospital archive with mixed ICD-9 & ICD-10 claims.',
      },
      {
        id: 'cmp-harbor',
        name: 'Harborview Residential Group',
        industry: 'Property Management',
        location: 'Portland, OR',
        employees: '68',
        website: 'harborview.example',
        notes: 'Multifamily operator piloting Davi Portfolio Ecosystem across 4 properties.',
      },
      {
        id: 'cmp-peak',
        name: 'Peak Logistics LLC',
        industry: 'Logistics & Supply Chain',
        location: 'Denver, CO',
        employees: '140',
        website: 'peaklogistics.example',
        notes: 'Interested in OmniFlow workflow automation & Relay Studio social presence.',
      },
      {
        id: 'cmp-redrock',
        name: 'RedRock Construction',
        industry: 'Commercial Construction',
        location: 'Boulder, CO',
        employees: '95',
        website: 'redrockbuild.example',
        notes: 'Evaluating Rollero OS governance for field ops and billing teams.',
      },
      {
        id: 'cmp-boulder',
        name: 'Boulder Craft Brewing',
        industry: 'Hospitality & Retail',
        location: 'Boulder, CO',
        employees: '55',
        website: 'bouldercraft.example',
        notes: 'Inbound beta interest for Relay Studio weekly campaign publishing.',
      },
    ],
    contacts: [
      {
        id: 'cnt-1',
        companyId: 'cmp-alder',
        name: 'Margaret Alder',
        title: 'Managing Partner',
        email: 'm.alder@aldervance.example',
        phone: '(303) 555-0141',
        buyingRole: 'Economic Buyer',
        sentiment: 'Supportive',
      },
      {
        id: 'cnt-2',
        companyId: 'cmp-alder',
        name: 'Devon Vance',
        title: 'Litigation Lead & Ethics Chair',
        email: 'd.vance@aldervance.example',
        phone: '(303) 555-0142',
        buyingRole: 'Security / Compliance',
        sentiment: 'Cautious',
      },
      {
        id: 'cnt-3',
        companyId: 'cmp-alder',
        name: 'Sofia Morales',
        title: 'Senior Paralegal Lead',
        email: 's.morales@aldervance.example',
        phone: '(303) 555-0143',
        buyingRole: 'Champion',
        sentiment: 'Supportive',
      },
      {
        id: 'cnt-4',
        companyId: 'cmp-frcmc',
        name: 'Dr. Priya Nair',
        title: 'VP of Revenue Cycle',
        email: 'p.nair@frontrangemed.example',
        phone: '(303) 555-0190',
        buyingRole: 'Economic Buyer',
        sentiment: 'Supportive',
      },
      {
        id: 'cnt-5',
        companyId: 'cmp-frcmc',
        name: 'Marcus Chen',
        title: 'HIPAA Privacy Officer',
        email: 'm.chen@frontrangemed.example',
        phone: '(303) 555-0191',
        buyingRole: 'Security / Compliance',
        sentiment: 'Neutral',
      },
      {
        id: 'cnt-6',
        companyId: 'cmp-frcmc',
        name: 'Elena Gomez',
        title: 'Director of Health IT',
        email: 'e.gomez@frontrangemed.example',
        phone: '(303) 555-0192',
        buyingRole: 'Technical Evaluator',
        sentiment: 'Supportive',
      },
      {
        id: 'cnt-7',
        companyId: 'cmp-harbor',
        name: 'Jordan Hayes',
        title: 'Regional Portfolio Director',
        email: 'j.hayes@harborview.example',
        phone: '(503) 555-0124',
        buyingRole: 'Champion',
        sentiment: 'Supportive',
      },
      {
        id: 'cnt-8',
        companyId: 'cmp-peak',
        name: 'Victor Alvarez',
        title: 'COO',
        email: 'v.alvarez@peaklogistics.example',
        phone: '(303) 555-0166',
        buyingRole: 'Economic Buyer',
        sentiment: 'Neutral',
      },
      {
        id: 'cnt-9',
        companyId: 'cmp-redrock',
        name: 'Claire Bennett',
        title: 'Operations Controller',
        email: 'c.bennett@redrockbuild.example',
        phone: '(303) 555-0177',
        buyingRole: 'Technical Evaluator',
        sentiment: 'Cautious',
      },
      {
        id: 'cnt-10',
        companyId: 'cmp-boulder',
        name: 'Owen Park',
        title: 'Marketing Manager',
        email: 'o.park@bouldercraft.example',
        phone: '(303) 555-0188',
        buyingRole: 'Champion',
        sentiment: 'Supportive',
      },
    ],
    deals: [
      {
        id: 'dl-101',
        title: 'Alder & Vance — OmniFlow Legacy Matter Pilot',
        companyId: 'cmp-alder',
        product: 'OmniFlow AI Studio',
        entityId: 'ENT-004',
        stage: 'Proposal Sent',
        amountUsd: 24000,
        probability: 70,
        expectedCloseDate: '2027-01-18',
        ownerRep: 'Pedro G.',
        createdAt: '2026-11-20',
        nextStep: 'Review ABA 1.6 privilege masking report with Devon Vance',
        notes: 'Demoed using synthetic 15-year law firm archive.',
      },
      {
        id: 'dl-102',
        title: 'Front Range Hospital — Prior Auth & ICD-9 Archive',
        companyId: 'cmp-frcmc',
        product: 'OmniFlow AI Studio',
        entityId: 'ENT-004',
        stage: 'Negotiation',
        amountUsd: 54000,
        probability: 85,
        expectedCloseDate: '2027-01-10',
        ownerRep: 'Pedro G.',
        createdAt: '2026-10-28',
        nextStep: 'Finalize BAA language and 90-day pilot milestone terms',
        notes: 'Strong executive sponsor; HIPAA review nearly complete.',
      },
      {
        id: 'dl-103',
        title: 'Harborview — Davi Portfolio Ecosystem Full Portfolio Rollout',
        companyId: 'cmp-harbor',
        product: 'Davi Portfolio Ecosystem',
        entityId: 'ENT-001',
        stage: 'Closed Won',
        amountUsd: 36000,
        probability: 100,
        expectedCloseDate: '2026-12-12',
        closedAt: '2026-12-12',
        closeReason: 'Role-specific portals solved owner + maintenance disconnect',
        ownerRep: 'Belinda N.',
        createdAt: '2026-11-01',
        nextStep: 'Complete resident portal onboarding',
        notes: 'Reference pilot customer.',
      },
      {
        id: 'dl-104',
        title: 'Peak Logistics — Relay Studio Team Seat Pack',
        companyId: 'cmp-peak',
        product: 'Relay Studio',
        entityId: 'ENT-003',
        stage: 'Demo Completed',
        amountUsd: 8400,
        probability: 50,
        expectedCloseDate: '2027-01-29',
        ownerRep: 'Sales Rep 1',
        createdAt: '2026-12-03',
        nextStep: 'Send 3-seat annual pricing draft',
        notes: 'Liked brand voice controls.',
      },
      {
        id: 'dl-105',
        title: 'RedRock — Rollero OS Ops Governance',
        companyId: 'cmp-redrock',
        product: 'Rollero OS',
        entityId: 'ENT-001',
        stage: 'Discovery',
        amountUsd: 18000,
        probability: 30,
        expectedCloseDate: '2027-02-14',
        ownerRep: 'Belinda N.',
        createdAt: '2026-12-09',
        nextStep: 'Map PM, Developer, and Billing role permissions',
        notes: 'Wants strict feature toggles per department.',
      },
      {
        id: 'dl-106',
        title: 'Boulder Craft — Relay Studio Annual Beta',
        companyId: 'cmp-boulder',
        product: 'Relay Studio',
        entityId: 'ENT-003',
        stage: 'Closed Won',
        amountUsd: 4800,
        probability: 100,
        expectedCloseDate: '2026-12-19',
        closedAt: '2026-12-19',
        closeReason: 'Fast weekly drafting and local Denver team support',
        ownerRep: 'Sales Rep 1',
        createdAt: '2026-11-28',
        nextStep: 'Activate brand tone profile',
        notes: 'Quick 3-week sales cycle.',
      },
      {
        id: 'dl-107',
        title: 'Peak Logistics — Legacy Dispatch Automation',
        companyId: 'cmp-peak',
        product: 'OmniFlow AI Studio',
        entityId: 'ENT-004',
        stage: 'Prospecting',
        amountUsd: 32000,
        probability: 15,
        expectedCloseDate: '2027-03-01',
        ownerRep: 'Frank R.',
        createdAt: '2026-12-18',
        nextStep: 'Schedule discovery with fleet operations lead',
        notes: 'Potential cross-sell from Relay Studio demo.',
      },
      {
        id: 'dl-108',
        title: 'RedRock — Davi Portfolio Ecosystem Sub-Contractor Portal (Alt)',
        companyId: 'cmp-redrock',
        product: 'Davi Portfolio Ecosystem',
        entityId: 'ENT-001',
        stage: 'Closed Lost',
        amountUsd: 15000,
        probability: 0,
        expectedCloseDate: '2026-12-05',
        closedAt: '2026-12-05',
        closeReason: 'Stayed on existing construction ERP until Q3 renewal',
        ownerRep: 'Sales Rep 1',
        createdAt: '2026-10-15',
        nextStep: 'Re-engage in Q3 2027',
        notes: 'Good relationship; revisit later.',
      },
    ],
    activities: [
      {
        id: 'act-1',
        dealId: 'dl-102',
        companyId: 'cmp-frcmc',
        type: 'Proposal',
        summary: 'Sent redlined 90-day pilot SOW with HIPAA masking annex.',
        actor: 'Pedro G.',
        date: '2026-12-22',
      },
      {
        id: 'act-2',
        dealId: 'dl-101',
        companyId: 'cmp-alder',
        type: 'Demo',
        summary: 'Walked Margaret and Sofia through conflict-of-interest overlap detection.',
        actor: 'Pedro G.',
        date: '2026-12-20',
      },
      {
        id: 'act-3',
        dealId: 'dl-106',
        companyId: 'cmp-boulder',
        type: 'Email',
        summary: 'Confirmed annual beta agreement and kicked off onboarding.',
        actor: 'Sales Rep 1',
        date: '2026-12-19',
      },
      {
        id: 'act-4',
        dealId: 'dl-104',
        companyId: 'cmp-peak',
        type: 'Demo',
        summary: 'Demonstrated weekly social drafting & approval flow inside Relay Studio.',
        actor: 'Sales Rep 1',
        date: '2026-12-15',
      },
      {
        id: 'act-5',
        dealId: 'dl-105',
        companyId: 'cmp-redrock',
        type: 'Call',
        summary: 'Discussed feature toggle requirements for billing vs dev teams.',
        actor: 'Belinda N.',
        date: '2026-12-12',
      },
      {
        id: 'act-6',
        dealId: 'dl-103',
        companyId: 'cmp-harbor',
        type: 'Note',
        summary: 'Signed pilot rollout across 4 Harborview residential properties.',
        actor: 'Belinda N.',
        date: '2026-12-12',
      },
    ],
    completedPlaybookSteps: {},
  };
}

export function loadCrmState(): CrmWorkspaceState {
  try {
    const raw = localStorage.getItem(CRM_STORAGE_KEY);
    if (!raw) return createInitialCrmState();
    const parsed = JSON.parse(raw) as CrmWorkspaceState;
    if (!parsed || !Array.isArray(parsed.deals) || !Array.isArray(parsed.companies)) {
      return createInitialCrmState();
    }
    return parsed;
  } catch {
    return createInitialCrmState();
  }
}

export function saveCrmState(state: CrmWorkspaceState): void {
  try {
    localStorage.setItem(CRM_STORAGE_KEY, JSON.stringify(state));
  } catch {
    // ignore storage quota errors
  }
}

export function computeWeightedForecast(deals: CrmDeal[]) {
  const open = deals.filter((d) => d.stage !== 'Closed Won' && d.stage !== 'Closed Lost');
  const won = deals.filter((d) => d.stage === 'Closed Won');
  const lost = deals.filter((d) => d.stage === 'Closed Lost');

  const openPipelineUsd = open.reduce((sum, d) => sum + d.amountUsd, 0);
  const weightedPipelineUsd = Math.round(
    open.reduce((sum, d) => sum + d.amountUsd * (d.probability / 100), 0)
  );
  const closedWonUsd = won.reduce((sum, d) => sum + d.amountUsd, 0);
  const winRatePct =
    won.length + lost.length > 0 ? Math.round((won.length / (won.length + lost.length)) * 100) : 0;

  return {
    openCount: open.length,
    wonCount: won.length,
    lostCount: lost.length,
    openPipelineUsd,
    weightedPipelineUsd,
    closedWonUsd,
    winRatePct,
  };
}
