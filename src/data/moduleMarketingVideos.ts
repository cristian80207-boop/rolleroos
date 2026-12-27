export type ModuleVideoId =
  | 'DAVI-01'
  | 'DAVI-02'
  | 'DAVI-03'
  | 'DAVI-04'
  | 'DAVI-05'
  | 'DAVI-06';

export interface VideoSceneMetric {
  label: string;
  value: string;
  delta?: string;
}

export interface ModuleVideoScene {
  id: string;
  index: string;
  shortLabel: string;
  kicker: string;
  title: string;
  caption: string;
  voiceover: string;
  durationSec: number;
  highlightPoints: string[];
  metrics: VideoSceneMetric[];
}

export interface ModuleMarketingVideo {
  id: ModuleVideoId;
  number: string;
  fileSlug: string;
  moduleName: string;
  shortName: string;
  tagline: string;
  accentHex: string;
  accentTailwindText: string;
  accentTailwindBg: string;
  outcomeLine: string;
  scenes: ModuleVideoScene[];
}

export const MODULE_MARKETING_VIDEOS: ModuleMarketingVideo[] = [
  {
    id: 'DAVI-01',
    number: '01.',
    fileSlug: '01_Portfolio_Manager',
    moduleName: 'Davi Portfolio Manager',
    shortName: 'Portfolio Manager',
    tagline: 'Spot NOI leakage, occupancy dips, and refinancing windows before month-end',
    accentHex: '#2563eb',
    accentTailwindText: 'text-blue-400',
    accentTailwindBg: 'bg-blue-600',
    outcomeLine: 'Reclaims 12–18 analyst hours/mo with real-time margin alerts',
    scenes: [
      {
        id: 'm1-s1',
        index: '01.',
        shortLabel: 'Live Roll-Up',
        kicker: 'Step 1 · Real-Time Portfolio Pulse',
        title: 'See every property live—no waiting on spreadsheets',
        caption: 'Unit-level revenue, occupancy, and DSCR stream continuously across every asset.',
        voiceover:
          'Stop waiting weeks after month-end to see how your portfolio performed. Davi Portfolio Ecosystem pulls live occupancy, rent collections, and debt coverage across every property into one calm view.',
        durationSec: 6,
        highlightPoints: ['Aspen Ridge Commons · 97.4% occ.', 'Cedar Park Lofts · 94.8% occ.', 'Riverbend Senior · 98.1% occ.'],
        metrics: [
          { label: 'Portfolio Occupancy', value: '96.8%', delta: '+1.2% YoY' },
          { label: 'Weighted DSCR', value: '1.38x', delta: 'Above target' },
          { label: 'Analyst Hrs Saved', value: '15 hrs', delta: 'Monthly' },
        ],
      },
      {
        id: 'm1-s2',
        index: '02.',
        shortLabel: 'Leak Alerts',
        kicker: 'Step 2 · Anomaly Detection',
        title: 'Catch expense spikes and concession creep immediately',
        caption: 'Automated monitors flag unusual utility bills, overtime, and renewal gaps before they hurt NOI.',
        voiceover:
          'The moment a utility bill spikes, overtime climbs, or renewals lag behind schedule, Davi Portfolio Ecosystem highlights the exact property and root cause before your quarterly NOI takes a hit.',
        durationSec: 6,
        highlightPoints: ['Water variance flagged · +18% vs budget', 'Renewal pace lagging · 6 leases open', 'Concession drift detected · Building C'],
        metrics: [
          { label: 'Flagged Variance', value: '+18%', delta: 'Water · Bldg C' },
          { label: 'Renewal Window', value: '45 days', delta: '6 units due' },
          { label: 'Time to Detect', value: 'Same day', delta: 'vs. 28 days' },
        ],
      },
      {
        id: 'm1-s3',
        index: '03.',
        shortLabel: 'Yield Model',
        kicker: 'Step 3 · Scenario Modeling',
        title: 'Model cap-rate shifts and refinancing windows in seconds',
        caption: 'Compare rent schedules, reserve contributions, and debt terms side by side.',
        voiceover:
          'Test financing scenarios without rebuilding complex workbooks. Compare cap-rate sensitivity, reserve projections, and cash-on-cash outcomes across your entire portfolio in seconds.',
        durationSec: 6,
        highlightPoints: ['Base case vs. Refi Rate -65 bps', 'Automated 12-month cash forecast', 'Reserve funding compliance check'],
        metrics: [
          { label: 'Projected DSCR', value: '1.49x', delta: 'Post-refi' },
          { label: 'Cap-Rate Buffer', value: '+42 bps', delta: 'Stress tested' },
          { label: 'Forecast Horizon', value: '12 mo', delta: 'Live rolling' },
        ],
      },
      {
        id: 'm1-s4',
        index: '04.',
        shortLabel: 'One Suite',
        kicker: 'Step 4 · Actionable Ownership',
        title: 'Every insight linked straight to leasing, accounting, and compliance',
        caption: 'All 6 modules included together—own the software outright or run online.',
        voiceover:
          'Because Portfolio Manager shares live data with compliance, financials, leasing, and maintenance, every alert turns straight into action. Talk to sales to see the full all-inclusive suite.',
        durationSec: 6,
        highlightPoints: ['Zero separate BI add-on required', 'Own-it license or online cloud', 'Talk to sales for custom quote'],
        metrics: [
          { label: 'Modules Linked', value: '6 / 6', delta: 'All-inclusive' },
          { label: 'Per-Action AI Fees', value: 'None', delta: 'Zero add-ons' },
          { label: 'Next Step', value: 'Sales', delta: 'Custom quote' },
        ],
      },
    ],
  },
  {
    id: 'DAVI-02',
    number: '02.',
    fileSlug: '02_Compliance_HUD_TRACS',
    moduleName: 'Davi Compliance & HUD / TRACS',
    shortName: 'Compliance & HUD',
    tagline: 'Automate HUD 4350.3, LIHTC, PBRA, Public Housing & ONAP compliance',
    accentHex: '#059669',
    accentTailwindText: 'text-emerald-400',
    accentTailwindBg: 'bg-emerald-600',
    outcomeLine: 'Scales specialist capacity 2x–3x with zero unverified releases',
    scenes: [
      {
        id: 'm2-s1',
        index: '01.',
        shortLabel: 'Master RAG',
        kicker: 'Step 1 · Grounded Federal & State Rules',
        title: 'Backed by a verified Master RAG regulatory library',
        caption: 'HUD 4350.3, 4050.5, 4410.1, CHFA Pre-HOTMA & HOTMA, Public Housing (PIH), and Indian Housing (ONAP).',
        voiceover:
          'Every compliance check in Davi Portfolio Ecosystem is grounded in authoritative federal and state handbooks—including HUD 4350.3, 4050.5, 4410.1, CHFA tax credit guidance, Public Housing, and Indian Housing.',
        durationSec: 6,
        highlightPoints: ['HUD 4350.3 REV-1 CHG-4 indexed', 'CHFA Pre-HOTMA & HOTMA tables', 'PIH & ONAP / NAHASDA guidance'],
        metrics: [
          { label: 'Master Sources', value: '9 Docs', delta: 'Verified' },
          { label: 'Handbook Lines', value: '52,696', delta: 'Searchable' },
          { label: 'CY 2026 Passbook', value: '0.40%', delta: 'Synced' },
        ],
      },
      {
        id: 'm2-s2',
        index: '02.',
        shortLabel: 'Audit Gate',
        kicker: 'Step 2 · Deterministic Compliance Gate',
        title: 'Stop findings before a certification is ever released',
        caption: 'Automatically enforces 120-day verification validity, 140% NAU, student rules, and signature checks.',
        voiceover:
          'Before any 50059 or Recert can advance, our deterministic Compliance Gate verifies 120-day document validity, turning-18 release forms, asset thresholds, and student rules automatically.',
        durationSec: 6,
        highlightPoints: ['120-day verification window verified', 'HUD-9887 turning-18 check passed', 'Asset threshold & passbook rate checked'],
        metrics: [
          { label: 'Validity Rule', value: '120 days', delta: 'Auto-checked' },
          { label: 'NAU Rule Lock', value: '140%', delta: 'Enforced' },
          { label: 'Release Policy', value: 'Strict', delta: 'Zero bypass' },
        ],
      },
      {
        id: 'm2-s3',
        index: '03.',
        shortLabel: '41 Forms',
        kicker: 'Step 3 · Complete Forms Library',
        title: '41 official HUD, CHFA, PIH & ONAP forms ready to dispatch',
        caption: 'AI sends the exact packet—HUD-50059, 50059-A, 9887, 50058, 52737, or Recert—straight to the tenant portal.',
        voiceover:
          'No more hunting for PDFs or missing attachments. Davi Portfolio Ecosystem includes forty-one official forms across Multifamily, LIHTC, Public Housing, and Indian Housing, dispatched straight to tenants for e-signature.',
        durationSec: 6,
        highlightPoints: ['HUD-50059 / 50059-A & TRACS MAT10/30', 'CHFA asset & Pre-HOTMA packet forms', 'HUD-50058, 52641 & ONAP HUD-52737'],
        metrics: [
          { label: 'Official Forms', value: '41', delta: 'Built in' },
          { label: 'Programs Covered', value: '5+', delta: 'PBRA · PIH · ONAP' },
          { label: 'Dispatch Method', value: 'AI E-Sign', delta: 'Tenant portal' },
        ],
      },
      {
        id: 'm2-s4',
        index: '04.',
        shortLabel: 'Audit Trail',
        kicker: 'Step 4 · Human Sign-Off & SHA-256 Lock',
        title: 'Human approval paired with tamper-evident audit records',
        caption: 'Staff sign off on exceptions while every record seals with a SHA-256 audit hash.',
        voiceover:
          'Autonomous AI prepares the file, flags anomalies, and builds the packet—then routes to your specialist for final sign-off backed by a tamper-evident audit trail. Talk to sales to see it live.',
        durationSec: 6,
        highlightPoints: ['Human-in-the-loop approval queue', 'SHA-256 sealed audit bundle', 'MOR & Form 8823 inspection ready'],
        metrics: [
          { label: 'Team Capacity', value: '2x – 3x', delta: 'Per specialist' },
          { label: 'Audit Seal', value: 'SHA-256', delta: 'Immutable' },
          { label: 'Pricing Model', value: 'Sales', delta: 'All-inclusive' },
        ],
      },
    ],
  },
  {
    id: 'DAVI-03',
    number: '03.',
    fileSlug: '03_Financials_Accounting',
    moduleName: 'Davi Financials & Accounting',
    shortName: 'Financials & GL',
    tagline: 'Turn a 14-day manual month-end close into continuous daily reconciliation',
    accentHex: '#0284c7',
    accentTailwindText: 'text-sky-400',
    accentTailwindBg: 'bg-sky-600',
    outcomeLine: 'Cuts month-end close effort by 70%+ (~24–40 controller hrs saved/mo)',
    scenes: [
      {
        id: 'm3-s1',
        index: '01.',
        shortLabel: 'Daily Feeds',
        kicker: 'Step 1 · Continuous Ingestion',
        title: 'Bank feeds and HAP vouchers sync automatically every day',
        caption: 'Tenant payments, subsidy deposits, and vendor bills arrive pre-structured for reconciliation.',
        voiceover:
          'Why wait until the thirtieth to chase missing deposits? Davi Portfolio Ecosystem ingests daily bank feeds, HAP voucher remittances, and rent-roll postings continuously in real time.',
        durationSec: 6,
        highlightPoints: ['Operating bank deposit feed synced', 'HUD HAP voucher batch imported', 'Security deposit trust separated'],
        metrics: [
          { label: 'Sync Cadence', value: 'Daily', delta: 'Continuous' },
          { label: 'Trust Accounts', value: 'Segregated', delta: 'GAAP ready' },
          { label: 'Manual Entry', value: 'Eliminated', delta: 'Auto-ingested' },
        ],
      },
      {
        id: 'm3-s2',
        index: '02.',
        shortLabel: 'Auto-Match',
        kicker: 'Step 2 · Three-Way Reconciliation',
        title: 'Match deposits, rent rolls, and HAP vouchers automatically',
        caption: 'Line items pair down to the penny while surfacing only true exceptions for review.',
        voiceover:
          'Our accounting engine matches every bank deposit against tenant ledgers and HAP vouchers automatically—eliminating hundreds of manual ticks and leaving controllers only real exceptions.',
        durationSec: 6,
        highlightPoints: ['Rent roll vs. bank deposit matched', 'HAP adjustment delta isolated', 'Variance explanation pre-drafted'],
        metrics: [
          { label: 'Auto-Match Rate', value: '98.4%', delta: 'Exact penny' },
          { label: 'Open Exceptions', value: '2 items', delta: 'Ready to clear' },
          { label: 'Close Reduction', value: '70%+', delta: 'Faster close' },
        ],
      },
      {
        id: 'm3-s3',
        index: '03.',
        shortLabel: 'GL Coding',
        kicker: 'Step 3 · Rule-Driven Expense Coding',
        title: 'Code vendor invoices to the right property GL automatically',
        caption: 'Consistent chart-of-accounts rules catch duplicates and alert on budget variance.',
        voiceover:
          'Incoming invoices are read, mapped to your property chart of accounts, checked against work-order approvals, and flagged immediately if a line item exceeds monthly budget.',
        durationSec: 6,
        highlightPoints: ['Duplicate invoice blocker active', 'GL 5210 Plumbing auto-assigned', 'COI / W-9 status verified before pay'],
        metrics: [
          { label: 'Duplicate Guard', value: 'Active', delta: 'Pre-payment' },
          { label: 'PO Match Check', value: 'Verified', delta: 'SLA linked' },
          { label: 'Hours Reclaimed', value: '24–40 hrs', delta: 'Monthly' },
        ],
      },
      {
        id: 'm3-s4',
        index: '04.',
        shortLabel: 'GAAP Reports',
        kicker: 'Step 4 · Owner-Ready Financials',
        title: 'Publish GAAP P&Ls and 12-month cash forecasts on demand',
        caption: 'Grounded in Principles of Financial Accounting—zero reformatting spreadsheets required.',
        voiceover:
          'Generate clean GAAP property P&Ls, balance sheets, and twelve-month cash flow forecasts in one click, with every module bundled together. Talk to sales for a custom quote.',
        durationSec: 6,
        highlightPoints: ['Accrual & cash property P&Ls', 'Audit-ready balance sheet pack', 'Included with zero GL add-on fees'],
        metrics: [
          { label: 'Accounting Basis', value: 'GAAP', delta: 'Audit ready' },
          { label: 'Owner Exports', value: '1-Click', delta: 'Live view' },
          { label: 'Add-On GL Fees', value: 'None', delta: 'All-inclusive' },
        ],
      },
    ],
  },
  {
    id: 'DAVI-04',
    number: '04.',
    fileSlug: '04_Leasing_Screening',
    moduleName: 'Davi Leasing & Screening',
    shortName: 'Leasing & Screening',
    tagline: 'Fill vacant units faster without agency markups or compliance risk',
    accentHex: '#7c3aed',
    accentTailwindText: 'text-violet-400',
    accentTailwindBg: 'bg-violet-600',
    outcomeLine: 'Cuts average unit turn time by 5–9 days without bundled add-on fees',
    scenes: [
      {
        id: 'm4-s1',
        index: '01.',
        shortLabel: 'Syndicate',
        kicker: 'Step 1 · Instant Listing Syndication',
        title: 'Publish open units everywhere the moment notice is received',
        caption: 'Every vacant day costs $50–$90 in lost rent—fill pipelines before move-out day.',
        voiceover:
          'Every vacant apartment costs fifty to ninety dollars a day. The moment a notice to vacate lands, Davi Portfolio Ecosystem updates pricing, verifies availability, and syndicates the listing automatically.',
        durationSec: 6,
        highlightPoints: ['Unit 204B notice received · Day 0', 'Waitlist & listing channels synced', 'Fair-housing copy check passed'],
        metrics: [
          { label: 'Vacancy Cost', value: '$50–$90', delta: 'Saved per day' },
          { label: 'Waitlist Ping', value: 'Instant', delta: 'Auto-matched' },
          { label: 'Turn Reduction', value: '5–9 days', delta: 'Faster fill' },
        ],
      },
      {
        id: 'm4-s2',
        index: '02.',
        shortLabel: '24/7 Tours',
        kicker: 'Step 2 · Autonomous Tour Scheduling',
        title: 'Capture inquiries and book qualified tours around the clock',
        caption: 'Prospects get immediate answers on unit eligibility, amenities, and open tour windows.',
        voiceover:
          'After-hours leads never go cold. Davi Portfolio Ecosystem answers prospect questions, checks basic household program fit, and books confirmed tour slots straight onto your team calendar.',
        durationSec: 6,
        highlightPoints: ['Inquiry answered in under 15 seconds', 'Household size & AMI pre-screened', 'Tour reminders sent automatically'],
        metrics: [
          { label: 'Coverage', value: '24 / 7', delta: 'Zero missed' },
          { label: 'No-Show Drop', value: '-34%', delta: 'Auto-reminders' },
          { label: 'CRM Add-On', value: 'None', delta: 'Built in' },
        ],
      },
      {
        id: 'm4-s3',
        index: '03.',
        shortLabel: 'Fair Screen',
        kicker: 'Step 3 · TSP / FHA / FCRA Screening',
        title: 'Screen income, assets, and eligibility with fair-housing guardrails',
        caption: 'Applies consistent written Tenant Selection Plan rules with human review on adverse actions.',
        voiceover:
          'Applications move through consistent income, asset, student, and identity screening aligned with your Tenant Selection Plan, FHA, and FCRA—requiring human sign-off on any adverse action.',
        durationSec: 6,
        highlightPoints: ['Consistent TSP scoring applied', 'Student & asset checks attached', 'Human review before any denial'],
        metrics: [
          { label: 'Policy Rules', value: 'TSP / FHA', delta: 'Enforced' },
          { label: 'FCRA Review', value: 'Required', delta: 'Human gate' },
          { label: 'Audit Record', value: 'Saved', delta: 'Timestamped' },
        ],
      },
      {
        id: 'm4-s4',
        index: '04.',
        shortLabel: 'Lease Pack',
        kicker: 'Step 4 · One-Click Lease Assembly',
        title: 'Send complete move-in and Recert lease packets for e-signature',
        caption: 'Includes HUD addenda, VAWA notices, lead disclosures, and move-in checklists automatically.',
        voiceover:
          'Once approved, Davi Portfolio Ecosystem assembles the jurisdiction-matched lease, VAWA notice, and move-in packet, then sends it to the resident portal for electronic signature. Talk to sales to get started.',
        durationSec: 6,
        highlightPoints: ['HUD Model Lease & VAWA forms bundled', 'Move-in & Recert packets ready', 'Zero per-envelope e-sign markup'],
        metrics: [
          { label: 'Packet Build', value: 'Auto', delta: 'Program matched' },
          { label: 'E-Sign Tool', value: 'Included', delta: 'Tenant portal' },
          { label: 'License Options', value: '2 Ways', delta: 'Own or Cloud' },
        ],
      },
    ],
  },
  {
    id: 'DAVI-05',
    number: '05.',
    fileSlug: '05_Maintenance_Asset_Ops',
    moduleName: 'Davi Maintenance & Asset Operations',
    shortName: 'Maintenance Ops',
    tagline: 'Stop minor work orders from becoming $2,500 after-hours emergency dispatches',
    accentHex: '#d97706',
    accentTailwindText: 'text-amber-400',
    accentTailwindBg: 'bg-amber-600',
    outcomeLine: 'Lowers reactive emergency dispatch spend by 20%–35% across units',
    scenes: [
      {
        id: 'm5-s1',
        index: '01.',
        shortLabel: 'AI Triage',
        kicker: 'Step 1 · Severity Triage',
        title: 'Separate life-safety emergencies from routine tickets instantly',
        caption: 'Incoming portal requests are scored, categorized, and checked for active equipment warranties first.',
        voiceover:
          'When maintenance tickets flood in, urgent safety issues cannot sit behind lightbulbs. Davi Portfolio Ecosystem triages every request by severity, checks active warranties, and routes emergencies first.',
        durationSec: 6,
        highlightPoints: ['P1 Gas / Water Leak · Immediate SLA', 'P2 HVAC Unit Out · Same-day window', 'P3 Cabinet Hinge · Warranty checked'],
        metrics: [
          { label: 'Life-Safety SLA', value: '< 15 min', delta: 'Auto-escalated' },
          { label: 'Warranty Check', value: 'Automatic', delta: 'Saves cash' },
          { label: 'Spend Cut', value: '20%–35%', delta: 'Less overtime' },
        ],
      },
      {
        id: 'm5-s2',
        index: '02.',
        shortLabel: 'Vendor Gate',
        kicker: 'Step 2 · COI / W-9 Verified Dispatch',
        title: 'Dispatch only vetted, insured contractors under SLA rules',
        caption: 'Blocks expired insurance or missing W-9s automatically before a work order leaves the queue.',
        voiceover:
          'No vendor gets dispatched without current insurance and a W-9 on file. Davi Portfolio Ecosystem assigns the right trade, enforces SLA timelines, and keeps residents updated automatically.',
        durationSec: 6,
        highlightPoints: ['COI expiration gate verified', 'W-9 & licensing active on file', 'Resident ETA sent via portal'],
        metrics: [
          { label: 'Vendor Compliance', value: '100%', delta: 'Gated dispatch' },
          { label: 'Expired COI Block', value: 'On', delta: 'Risk protected' },
          { label: 'Third-Party Fee', value: 'None', delta: 'All-inclusive' },
        ],
      },
      {
        id: 'm5-s3',
        index: '03.',
        shortLabel: 'NSPIRE Ready',
        kicker: 'Step 3 · NSPIRE & REAC Inspections',
        title: 'Stay inspection-ready year-round with digital checklists',
        caption: 'Track unit deficiencies, life-safety corrections, and photo proof ahead of HUD inspections.',
        voiceover:
          'Run NSPIRE and REAC pre-audit walkthroughs right inside the platform. Capture photo proof, assign deficiency fixes with strict deadlines, and protect your inspection scores before auditors arrive.',
        durationSec: 6,
        highlightPoints: ['Life-safety 24-hr fix tracker', 'Unit & common area photo logs', 'Linked to asset capital registry'],
        metrics: [
          { label: 'Audit Protocol', value: 'NSPIRE', delta: 'Pre-built' },
          { label: 'Correction Logs', value: 'Photo', delta: 'Timestamped' },
          { label: 'Capital History', value: 'Unit-level', delta: 'Synced to GL' },
        ],
      },
      {
        id: 'm5-s4',
        index: '04.',
        shortLabel: 'Invoice Match',
        kicker: 'Step 4 · Preventive Ops & GL Sync',
        title: 'Verify completed work and match invoices straight to accounting',
        caption: 'Close work orders with photo confirmation, preventive schedules, and clean GL coding.',
        voiceover:
          'Every completed ticket feeds your preventive equipment schedule and matches the contractor invoice directly to your accounting ledger. One connected suite—talk to sales for pricing.',
        durationSec: 6,
        highlightPoints: ['HVAC & boiler preventive calendar', 'Work-order to invoice verification', 'Zero separate maintenance software'],
        metrics: [
          { label: 'PO / Invoice Match', value: 'Synced', delta: 'To Financials' },
          { label: 'Equipment Ledger', value: 'Active', delta: 'Lifecycle track' },
          { label: 'Buying Options', value: 'Own / Cloud', delta: 'Talk to sales' },
        ],
      },
    ],
  },
  {
    id: 'DAVI-06',
    number: '06.',
    fileSlug: '06_Resident_Owner_Portal',
    moduleName: 'Davi Resident & Owner Portal',
    shortName: 'Resident & Owner Portal',
    tagline: 'Give residents instant self-service and owners live asset visibility',
    accentHex: '#0f766e',
    accentTailwindText: 'text-teal-400',
    accentTailwindBg: 'bg-teal-600',
    outcomeLine: 'Cuts routine tenant and owner status inquiries by 60%+ each month',
    scenes: [
      {
        id: 'm6-s1',
        index: '01.',
        shortLabel: 'AI Dispatch',
        kicker: 'Step 1 · Proactive Form Dispatch',
        title: 'AI sends the exact form straight to the resident portal',
        caption: 'Annual Recert, interim Recert, HUD-9887, VAWA notices, and verification requests arrive ready to sign.',
        voiceover:
          'Stop chasing paper packets down hallways. When an annual or interim Recert comes due, our AI agent automatically sends the exact required forms straight to the resident portal.',
        durationSec: 6,
        highlightPoints: ['Annual Recert packet dispatched', 'HUD-9887 & income consent attached', 'Automated gentle reminders sent'],
        metrics: [
          { label: 'Delivery', value: 'Instant', delta: 'Direct to unit' },
          { label: 'Paper Chases', value: '-80%', delta: 'Digital first' },
          { label: 'Forms Library', value: '41 Forms', delta: 'Built in' },
        ],
      },
      {
        id: 'm6-s2',
        index: '02.',
        shortLabel: 'E-Sign Inbox',
        kicker: 'Step 2 · Built-In Electronic Signature',
        title: 'Residents review, sign, and upload documents from any phone',
        caption: 'Signed forms return timestamped straight into the Compliance Gate and audit file.',
        voiceover:
          'Residents open their mobile-friendly inbox, upload pay stubs, and sign electronically in seconds. Every completed signature flows straight back into the compliance file automatically.',
        durationSec: 6,
        highlightPoints: ['Mobile-first signature capture', 'Pay stub & ID upload drawer', 'Timestamped return to HUD file'],
        metrics: [
          { label: 'E-Sign Cost', value: 'Included', delta: 'Zero add-ons' },
          { label: 'Return Status', value: 'Live', delta: 'Synced to Gate' },
          { label: 'Status Calls', value: '-60%+', delta: 'Monthly drop' },
        ],
      },
      {
        id: 'm6-s3',
        index: '03.',
        shortLabel: 'Self-Service',
        kicker: 'Step 3 · Payments & Tickets',
        title: 'One calm home for rent payments, notices, and repair updates',
        caption: 'Residents see balance history, submit work orders with photos, and track technician ETAs.',
        voiceover:
          'No more switching apps for payments, maintenance, and notices. Residents handle balances, submit repair photos, and follow live ticket updates in one clean timeline.',
        durationSec: 6,
        highlightPoints: ['Payment ledger & instant receipts', 'Photo-backed work order submission', 'Unified resident message timeline'],
        metrics: [
          { label: 'Support Tickets', value: '-60%+', delta: 'Self-service' },
          { label: 'Message Log', value: 'Unified', delta: 'Audit ready' },
          { label: 'Portal Add-On', value: 'None', delta: 'Included' },
        ],
      },
      {
        id: 'm6-s4',
        index: '04.',
        shortLabel: 'Owner View',
        kicker: 'Step 4 · Live Read-Only Owner Dashboard',
        title: 'Owners see occupancy, NOI, and compliance readiness anytime',
        caption: 'Private read-only dashboards replace weekly email threads—all included with Davi Portfolio Ecosystem.',
        voiceover:
          'Property owners log into a private read-only view showing real-time occupancy, collections, NOI, and compliance status—zero status emails needed. Talk to sales for a custom quote.',
        durationSec: 6,
        highlightPoints: ['Private read-only owner logins', 'Real-time NOI & delinquency feed', 'Own-it license OR online cloud'],
        metrics: [
          { label: 'Visibility', value: 'Live', delta: 'Read-only safe' },
          { label: 'All 6 Modules', value: 'Included', delta: 'One suite' },
          { label: 'Pricing', value: 'Sales', delta: 'Custom quote' },
        ],
      },
    ],
  },
];
