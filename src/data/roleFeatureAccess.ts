import type {
  FeatureCapabilityKey,
  GovernanceModuleId,
  LeadFunnelStage,
  LeadProductInterest,
  RoleAccessPolicy,
  StaffRoleKey,
} from '../types/governance';

export interface ToggleableModuleMeta {
  id: GovernanceModuleId;
  label: string;
  group: 'Daily Operations' | 'Role Workspaces' | 'Products & Tech' | 'Finance & Admin';
  description: string;
  alwaysEnabledForAdmin?: boolean;
}

export interface FeatureCapabilityMeta {
  key: FeatureCapabilityKey;
  label: string;
  group: 'Developer' | 'Sales & Marketing' | 'Project Manager & Finance' | 'Admin';
  description: string;
}

export const TOGGLEABLE_MODULES: ToggleableModuleMeta[] = [
  {
    id: 'overview',
    label: 'My Role Dashboard',
    group: 'Daily Operations',
    description: 'Personalized home screen, checklist, and quick metrics.',
  },
  {
    id: 'developer-hub',
    label: 'Developer Hub',
    group: 'Role Workspaces',
    description: 'Safe API/secrets inventory, codebase links, deploys, and build sandbox.',
  },
  {
    id: 'sales-marketing',
    label: 'Sales & Leads Funnel',
    group: 'Role Workspaces',
    description: 'Tester account launchpad, product-page leads funnel, analytics, and marketing studio.',
  },
  {
    id: 'sales-crm',
    label: 'B2B Sales CRM',
    group: 'Role Workspaces',
    description: 'Pipeline Kanban/table, forecasting, companies, contacts, buying committees, playbooks, and win-loss analytics.',
  },
  {
    id: 'outbound-sales',
    label: 'Outbound & Enrichment',
    group: 'Role Workspaces',
    description: 'Prospecting lists, rule-based enrichment, ICP scoring, multi-step email/call sequences, and push to CRM.',
  },
  {
    id: 'portfolio',
    label: 'Software Products',
    group: 'Daily Operations',
    description: 'Directory of all Rollero projects, stages, and technical details.',
  },
  {
    id: 'client-onboarding',
    label: 'Onboarding & Clients',
    group: 'Daily Operations',
    description: 'Manage staff seats, connected apps, and client portal accounts.',
  },
  {
    id: 'stage-gates',
    label: 'Release Approvals',
    group: 'Products & Tech',
    description: 'Checklist and approval queue for advancing projects to launch.',
  },
  {
    id: 'shared-platforms',
    label: 'Shared Tech & Davi Portfolio Ecosystem',
    group: 'Products & Tech',
    description: 'Monitor OmniFlow alignment and Davi Portfolio Ecosystem modules across projects.',
  },
  {
    id: 'omni-flow',
    label: 'OmniFlow AI Studio',
    group: 'Products & Tech',
    description: 'Migration analyzer, synthetic test clients, and compliance RAG studio.',
  },
  {
    id: 'relay-studio',
    label: 'Relay Studio',
    group: 'Products & Tech',
    description: 'Social media studio and campaign publishing workspace.',
  },
  {
    id: 'rollero-news',
    label: 'Rollero Magazine',
    group: 'Products & Tech',
    description: 'Weekly digital publication, editorial tools, and access controls.',
  },
  {
    id: 'ip-compliance',
    label: 'IP & Security',
    group: 'Products & Tech',
    description: 'IP assignment, domain custody, and security audit checklist.',
  },
  {
    id: 'capital-partners',
    label: 'Budgets & Decisions',
    group: 'Finance & Admin',
    description: 'Monthly budget caps and partner co-signature resolutions.',
  },
  {
    id: 'financials',
    label: 'Bills, Sales & P&L',
    group: 'Finance & Admin',
    description: 'Pay bills, log sales revenue, and export financial statements for all projects.',
  },
  {
    id: 'audit-trail',
    label: 'Activity Log',
    group: 'Finance & Admin',
    description: 'Read-only history of changes, approvals, and exports.',
  },
  {
    id: 'feature-access',
    label: 'Access & Toggles',
    group: 'Finance & Admin',
    description: 'Master ON/OFF switches controlling modules and features for every role.',
    alwaysEnabledForAdmin: true,
  },
  {
    id: 'help',
    label: 'How-To & Help',
    group: 'Finance & Admin',
    description: 'Plain-language guides and walkthroughs.',
  },
];

export const FEATURE_CAPABILITIES: FeatureCapabilityMeta[] = [
  {
    key: 'canViewSecretsRegistry',
    label: 'Secrets & API Registry',
    group: 'Developer',
    description: 'View required env variable names, rotation status, and Secret Manager links.',
  },
  {
    key: 'canAccessCodeLinks',
    label: 'Codebase & Deploy Controls',
    group: 'Developer',
    description: 'Open GitHub repos, workflow actions, PR queues, and 5-site hosting targets.',
  },
  {
    key: 'canUseDevSandbox',
    label: 'Developer Build Sandbox',
    group: 'Developer',
    description: 'Maintain experiment notes, architecture drafts, and feature backlog per project.',
  },
  {
    key: 'canLaunchTesterSeats',
    label: 'Launch Tester Accounts',
    group: 'Sales & Marketing',
    description: 'One-click preview of Davi Portfolio Ecosystem, OmniFlow, Relay Studio, and Magazine demo seats.',
  },
  {
    key: 'canManageLeadsFunnel',
    label: 'Manage Leads Funnel',
    group: 'Sales & Marketing',
    description: 'View voluntary product-page leads, advance pipeline stages, and log won deals.',
  },
  {
    key: 'canUseSalesCrm',
    label: 'B2B Sales Pipeline CRM',
    group: 'Sales & Marketing',
    description: 'Use Kanban/table pipeline, forecasting, buying committees, playbooks, and win-loss CRM tools.',
  },
  {
    key: 'canUseMarketingStudio',
    label: 'Market Research & Pitch Studio',
    group: 'Sales & Marketing',
    description: 'Access product positioning briefs and ready-to-send outreach materials.',
  },
  {
    key: 'canViewWebsiteAnalytics',
    label: 'Website Traffic & Analytics Links',
    group: 'Sales & Marketing',
    description: 'View live funnel conversion stats plus Search Console and GA4 links.',
  },
  {
    key: 'canPayBillsAndExpenses',
    label: 'Pay Bills & Log Sales/Expenses',
    group: 'Project Manager & Finance',
    description: 'Record bills paid, vendor invoices, and product sales across all projects.',
  },
  {
    key: 'canExportFinancials',
    label: 'Export Financial Records CSV',
    group: 'Project Manager & Finance',
    description: 'Download all-project P&L, budget variance, and transaction ledgers.',
  },
  {
    key: 'canManageFeatureToggles',
    label: 'Control Role Access Toggles',
    group: 'Admin',
    description: 'Switch modules and features ON/OFF for any Rollero Assets role.',
  },
];

const ALL_MODULES = TOGGLEABLE_MODULES.map((m) => m.id);

function makeCaps(enabled: FeatureCapabilityKey[]): Record<FeatureCapabilityKey, boolean> {
  const set = new Set(enabled);
  return {
    canViewSecretsRegistry: set.has('canViewSecretsRegistry'),
    canAccessCodeLinks: set.has('canAccessCodeLinks'),
    canUseDevSandbox: set.has('canUseDevSandbox'),
    canLaunchTesterSeats: set.has('canLaunchTesterSeats'),
    canManageLeadsFunnel: set.has('canManageLeadsFunnel'),
    canUseSalesCrm: set.has('canUseSalesCrm'),
    canUseMarketingStudio: set.has('canUseMarketingStudio'),
    canViewWebsiteAnalytics: set.has('canViewWebsiteAnalytics'),
    canPayBillsAndExpenses: set.has('canPayBillsAndExpenses'),
    canExportFinancials: set.has('canExportFinancials'),
    canManageFeatureToggles: set.has('canManageFeatureToggles'),
  };
}

export const DEFAULT_ROLE_POLICIES: Record<
  StaffRoleKey,
  Pick<RoleAccessPolicy, 'roleKey' | 'enabledModules' | 'capabilities'>
> = {
  'managing-partner': {
    roleKey: 'managing-partner',
    enabledModules: ALL_MODULES,
    capabilities: makeCaps(FEATURE_CAPABILITIES.map((c) => c.key)),
  },
  developer: {
    roleKey: 'developer',
    enabledModules: [
      'overview',
      'developer-hub',
      'portfolio',
      'stage-gates',
      'shared-platforms',
      'omni-flow',
      'relay-studio',
      'rollero-news',
      'ip-compliance',
      'audit-trail',
      'help',
    ],
    capabilities: makeCaps([
      'canViewSecretsRegistry',
      'canAccessCodeLinks',
      'canUseDevSandbox',
      'canLaunchTesterSeats',
    ]),
  },
  sales: {
    roleKey: 'sales',
    enabledModules: [
      'overview',
      'sales-marketing',
      'sales-crm',
      'outbound-sales',
      'portfolio',
      'client-onboarding',
      'shared-platforms',
      'omni-flow',
      'relay-studio',
      'rollero-news',
      'help',
    ],
    capabilities: makeCaps([
      'canLaunchTesterSeats',
      'canManageLeadsFunnel',
      'canUseSalesCrm',
      'canUseMarketingStudio',
      'canViewWebsiteAnalytics',
    ]),
  },
  'project-manager': {
    roleKey: 'project-manager',
    enabledModules: [
      'overview',
      'financials',
      'capital-partners',
      'portfolio',
      'stage-gates',
      'client-onboarding',
      'sales-marketing',
      'sales-crm',
      'outbound-sales',
      'shared-platforms',
      'omni-flow',
      'relay-studio',
      'rollero-news',
      'ip-compliance',
      'audit-trail',
      'help',
    ],
    capabilities: makeCaps([
      'canPayBillsAndExpenses',
      'canExportFinancials',
      'canManageLeadsFunnel',
      'canUseSalesCrm',
      'canViewWebsiteAnalytics',
      'canLaunchTesterSeats',
    ]),
  },
  'onboarding-lead': {
    roleKey: 'onboarding-lead',
    enabledModules: [
      'overview',
      'client-onboarding',
      'sales-marketing',
      'portfolio',
      'shared-platforms',
      'omni-flow',
      'relay-studio',
      'rollero-news',
      'help',
    ],
    capabilities: makeCaps(['canLaunchTesterSeats', 'canManageLeadsFunnel']),
  },
  'engineering-ops': {
    roleKey: 'engineering-ops',
    enabledModules: [
      'overview',
      'developer-hub',
      'shared-platforms',
      'stage-gates',
      'portfolio',
      'omni-flow',
      'relay-studio',
      'ip-compliance',
      'client-onboarding',
      'help',
    ],
    capabilities: makeCaps(['canViewSecretsRegistry', 'canAccessCodeLinks', 'canUseDevSandbox']),
  },
  'finance-compliance': {
    roleKey: 'finance-compliance',
    enabledModules: [
      'overview',
      'financials',
      'capital-partners',
      'ip-compliance',
      'audit-trail',
      'portfolio',
      'help',
    ],
    capabilities: makeCaps(['canPayBillsAndExpenses', 'canExportFinancials']),
  },
};

export function resolveEffectiveRolePolicy(
  roleKey: StaffRoleKey,
  overrides: RoleAccessPolicy[]
): Pick<RoleAccessPolicy, 'roleKey' | 'enabledModules' | 'capabilities'> {
  const match = overrides.find((p) => p.roleKey === roleKey || p.id === roleKey);
  const fallback = DEFAULT_ROLE_POLICIES[roleKey] ?? DEFAULT_ROLE_POLICIES['managing-partner'];
  if (!match) return fallback;

  const enabledModules = Array.from(new Set(match.enabledModules ?? fallback.enabledModules));
  // Guarantee Managing Partner can never lock themselves out of Access & Toggles or Overview.
  if (roleKey === 'managing-partner') {
    if (!enabledModules.includes('feature-access')) enabledModules.push('feature-access');
    if (!enabledModules.includes('overview')) enabledModules.push('overview');
  }

  return {
    roleKey,
    enabledModules,
    capabilities: {
      ...fallback.capabilities,
      ...(match.capabilities ?? {}),
      ...(roleKey === 'managing-partner' ? { canManageFeatureToggles: true } : {}),
    },
  };
}

export function isModuleEnabledForRole(
  roleKey: StaffRoleKey,
  moduleId: GovernanceModuleId,
  overrides: RoleAccessPolicy[]
): boolean {
  if (roleKey === 'managing-partner' && (moduleId === 'feature-access' || moduleId === 'overview')) {
    return true;
  }
  const policy = resolveEffectiveRolePolicy(roleKey, overrides);
  return policy.enabledModules.includes(moduleId);
}

export function hasCapabilityForRole(
  roleKey: StaffRoleKey,
  capability: FeatureCapabilityKey,
  overrides: RoleAccessPolicy[]
): boolean {
  if (roleKey === 'managing-partner' && capability === 'canManageFeatureToggles') {
    return true;
  }
  const policy = resolveEffectiveRolePolicy(roleKey, overrides);
  return Boolean(policy.capabilities[capability]);
}

export const LEAD_FUNNEL_STAGES: LeadFunnelStage[] = [
  'New Lead',
  'Contacted',
  'Demo Booked',
  'Proposal Sent',
  'Closed Won',
  'Closed Lost',
];

export const LEAD_PRODUCT_OPTIONS: LeadProductInterest[] = [
  'Davi Ecosystem',
  'OmniFlow AI Studio',
  'Relay Studio',
  'Rollero OS',
  'Rollero Magazine',
  'Full Suite / General',
];

export function formatProductInterestLabel(product: string): string {
  return product === 'Davi Ecosystem' || product === 'Rollero Housing'
    ? 'Davi Portfolio Ecosystem'
    : product;
}

export interface SecretRegistryItem {
  name: string;
  scope: 'GitHub Actions' | 'Google Cloud / Server' | 'Vite Public Client' | 'Firebase Hosting';
  products: string;
  purpose: string;
  rotationCadence: string;
  storedIn: string;
  manageUrl: string;
  sensitive: boolean;
}

/** Safe inventory of environment variable names and rotation links — never stores secret values. */
export const SECRETS_AND_API_REGISTRY: SecretRegistryItem[] = [
  {
    name: 'GEMINI_API_KEY',
    scope: 'GitHub Actions',
    products: 'Rollero Magazine Agent · OmniFlow · Support',
    purpose: 'Powers weekly magazine drafting, /essay PR comments, and server-side AI workflows.',
    rotationCadence: '90 days',
    storedIn: 'GitHub Repo Secrets (Rollero-Assets-LLc/Rollero-OS)',
    manageUrl: 'https://github.com/Rollero-Assets-LLc/Rollero-OS/settings/secrets/actions',
    sensitive: true,
  },
  {
    name: 'FIREBASE_SERVICE_ACCOUNT_ROLLEROOS',
    scope: 'GitHub Actions',
    products: 'All 5 Firebase Hosting Sites',
    purpose: 'Deploys production bundles to rolleroos hosting targets via deploy-rolleroos.yml.',
    rotationCadence: '180 days (or Workload Identity)',
    storedIn: 'GitHub Repo Secrets (Rollero-Assets-LLc/Rollero-OS)',
    manageUrl: 'https://github.com/Rollero-Assets-LLc/Rollero-OS/settings/secrets/actions',
    sensitive: true,
  },
  {
    name: 'RESEND_API_KEY',
    scope: 'GitHub Actions',
    products: 'Rollero Magazine Weekly Agent',
    purpose: 'Optional email notification sending Monday draft PR alerts to editorial leads.',
    rotationCadence: '180 days',
    storedIn: 'GitHub Repo Secrets (optional)',
    manageUrl: 'https://github.com/Rollero-Assets-LLc/Rollero-OS/settings/secrets/actions',
    sensitive: true,
  },
  {
    name: 'VITE_FIREBASE_API_KEY / PROJECT_ID',
    scope: 'Vite Public Client',
    products: 'Rollero OS · Davi Portfolio Ecosystem · OmniFlow · Relay Studio',
    purpose: 'Public Firebase client config loaded from firebase-applet-config.json (protected by Firestore Rules).',
    rotationCadence: 'Restrict domains in GCP Console',
    storedIn: 'firebase-applet-config.json',
    manageUrl: 'https://console.firebase.google.com/project/rolleroos/settings/general',
    sensitive: false,
  },
  {
    name: 'GOOGLE_SEARCH_CONSOLE_VERIFICATION',
    scope: 'Firebase Hosting',
    products: 'rolleromagazine.rolleroassets.com · www.rolleroassets.com',
    purpose: 'DNS TXT verification in IONOS + static HTML verification token under /public.',
    rotationCadence: 'Permanent (do not remove)',
    storedIn: 'IONOS DNS + /public/googleffd5bbafa2466b0e.html',
    manageUrl: 'https://search.google.com/search-console',
    sensitive: false,
  },
  {
    name: 'GITHUB_TOKEN (Workflow Permissions)',
    scope: 'GitHub Actions',
    products: 'Weekly Magazine PR & /essay Auto-Deploy',
    purpose: 'Lets automated workflows open Draft PRs and trigger deploy-rolleroos.yml after /essay publish.',
    rotationCadence: 'Auto-rotated per workflow run',
    storedIn: 'GitHub Org & Repo Actions Settings',
    manageUrl: 'https://github.com/Rollero-Assets-LLc/Rollero-OS/settings/actions',
    sensitive: true,
  },
];

export interface MarketResearchBrief {
  product: LeadProductInterest;
  idealCustomer: string;
  corePainPoint: string;
  positioningAngle: string;
  competitors: string[];
  pricingNote: string;
  pitchEmailTemplate: string;
  socialPostTemplate: string;
}

export const MARKET_RESEARCH_BRIEFS: MarketResearchBrief[] = [
  {
    product: 'Davi Ecosystem',
    idealCustomer: 'Independent landlords, HUD/LIHTC operators, and regional multifamily firms (50–2,500 units).',
    corePainPoint: 'Disconnected leasing, maintenance tickets, owner statements, and municipal compliance spreadsheets.',
    positioningAngle: 'Role-specific portals for owners, property managers, leasing agents, maintenance supervisors, and residents—all synced live.',
    competitors: ['AppFolio', 'Buildium', 'Yardi Breeze'],
    pricingNote: 'Testing phase — quote custom pilot pricing after scoping unit count.',
    pitchEmailTemplate:
      'Subject: Live walkthrough of Davi Portfolio Ecosystem for {{Company}}\n\nHi {{Name}},\n\nI’m reaching out from ROLLERO Assets in Denver. We built Davi Portfolio Ecosystem so owners, property managers, leasing agents, maintenance teams, and residents work out of one connected workspace instead of five spreadsheets.\n\nHappy to walk you through a live 15-minute demo using our 20-year Harborview test portfolio—no prep required.\n\nBest,\n{{Sender}}\nROLLERO Assets · customerservice@rolleroassets.com · (720) 900-4751',
    socialPostTemplate:
      'Property teams shouldn’t juggle four tools just to turn a unit, approve a lease, and answer a tenant.\n\nDavi Portfolio Ecosystem gives owners, managers, leasing, maintenance, and residents their own clean view—powered by the same live record.\n\nRequest a free walkthrough at www.rolleroassets.com/davi-ecosystem',
  },
  {
    product: 'OmniFlow AI Studio',
    idealCustomer: '10–25+ year law firms, regional hospitals/clinics, and legacy back-office teams with CSV/SQL/paper archives.',
    corePainPoint: 'Decades of messy legacy records trapped in outdated systems where generic AI tools risk privacy or compliance leaks.',
    positioningAngle: 'Mirrors the team’s familiar table workflow while layering PII masking, HIPAA/ABA compliance RAG gates, and human approval checkpoints.',
    competitors: ['Generic RPA tools', 'Custom consulting builds', 'Unchecked LLM chat wrappers'],
    pricingNote: 'Pilot onboarding available — use Alder & Vance Law (15-yr) or Front Range Hospital (20-yr) demos.',
    pitchEmailTemplate:
      'Subject: Automating legacy {{Industry}} workflows without risking compliance\n\nHi {{Name}},\n\nMost teams sitting on 15–20 years of legacy records want AI automation—but can’t afford unmasked exports or skipped approvals.\n\nOmniFlow AI Studio mirrors your existing workflow and wraps it with HIPAA/ABA guardrails, automatic masking, and full audit trails.\n\nCan I show you a quick demo on our synthetic 15-year law firm or 20-year hospital dataset this week?\n\nBest,\n{{Sender}}\nROLLERO Assets · (720) 900-4751',
    socialPostTemplate:
      'Before letting AI touch 20 years of patient or legal records, ask one question: who checks the compliance rules?\n\nOmniFlow AI Studio wraps legacy data in HIPAA & ABA guardrails, automatic masking, and human sign-off.\n\nSee how it works: www.rolleroassets.com/omni-flow',
  },
  {
    product: 'Relay Studio',
    idealCustomer: 'Founders, local multi-location businesses, and small marketing teams publishing weekly content.',
    corePainPoint: 'Inconsistent posting cadence, messy brand voice, and juggling five social schedulers.',
    positioningAngle: 'Fast campaign drafting, consistent brand voice, and simple scheduling backed by ROLLERO Assets.',
    competitors: ['Buffer', 'Hootsuite', 'Later'],
    pricingNote: 'Active beta — collect early-access leads via the Relay Studio page.',
    pitchEmailTemplate:
      'Subject: Cut weekly social drafting time in half for {{Company}}\n\nHi {{Name}},\n\nRelay Studio turns one weekly update into clean, on-brand social posts ready for review in minutes. Would love to give {{Company}} early access and show you a quick preview.\n\nBest,\n{{Sender}}\nROLLERO Assets',
    socialPostTemplate:
      'One product update. A whole week of clean, on-brand posts—without sounding like a generic bot.\n\nTry Relay Studio preview at www.rolleroassets.com/relay-studio',
  },
  {
    product: 'Rollero Magazine',
    idealCustomer: 'Founders, tech leaders, Denver operators, and curious builders tracking weekly AI & chip shifts.',
    corePainPoint: 'Noisy hype-filled tech news with no grounded perspective or practical takeaway.',
    positioningAngle: 'Free weekly Denver-based AI publication covering frontier models, chips, energy, policy, and Front Range weather—sharp wit, zero doom.',
    competitors: ['Morning Brew Tech', 'The Information', 'Stratechery'],
    pricingNote: '100% free weekly publication — great top-of-funnel brand magnet for all paid products.',
    pitchEmailTemplate:
      'Subject: Our free weekly AI read out of Denver\n\nHi {{Name}},\n\nIf you’re tired of breathless Palo Alto hype, we publish Rollero Magazine every week for free—19 sharp stories on AI, chips, energy, and policy written from Denver.\n\nRead this week’s edition: https://rolleromagazine.rolleroassets.com\n\nBest,\n{{Sender}}',
    socialPostTemplate:
      'Fresh weekly AI news without the panic or the jargon—straight out of Denver.\n\nRead Rollero Magazine free at rolleromagazine.rolleroassets.com',
  },
];
