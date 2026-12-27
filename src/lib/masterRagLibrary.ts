import type {
  ComplianceGateEvaluation,
  ComplianceGateSubmission,
  GateCertificationType,
  GateCheckStatus,
  GateDocumentKey,
  GateProgram,
  GateRuleDefinition,
  GateRuleResult,
  MasterRagStoreSnapshot,
  RagDocumentRecord,
  RagProgram,
  RagRuleCode,
} from '../types/ragLibrary';

export const MASTER_RAG_STORAGE_KEY = 'rollero_master_rag_library_v1';
const MAX_STORED_TEXT_CHARS = 120_000;
const MAX_EVALUATIONS_HISTORY = 30;
const DEFAULT_CURRENT_FORM_VERSION = 'HUD-50059 (Rev. 2025)';
const DEFAULT_AI_CONFIDENCE_THRESHOLD = 90;

export const RAG_PROGRAMS: RagProgram[] = [
  'All Programs',
  'Section 8 (S8)',
  'LIHTC',
  'HOME',
  'CHFA',
  'HUD 4350.3',
  'VAWA',
  'Public Housing (PIH)',
  'Indian Housing (ONAP)',
];

export const GATE_PROGRAMS: GateProgram[] = [
  'Section 8 (S8)',
  'LIHTC',
  'HOME',
  'CHFA',
  'HUD 4350.3',
  'Mixed (S8 + LIHTC)',
];

export const GATE_CERTIFICATIONS: { value: GateCertificationType; label: string }[] = [
  { value: 'annual', label: 'annual' },
  { value: 'move-in', label: 'move-in' },
  { value: 'interim', label: 'interim' },
  { value: 'unit-transfer', label: 'unit-transfer' },
  { value: 'move-out', label: 'move-out' },
];

export const GATE_DOCUMENT_LABELS: Record<GateDocumentKey, string> = {
  paystub: 'paystub',
  consent: 'consent',
  application: 'application',
  tic: 'tic',
  vawa_5380: 'VAWA 5380 notice',
  vawa_5382: 'VAWA 5382 form',
  lease: 'signed lease',
  bank_statement: 'bank statement',
};

export const RAG_AGENT_SCOPES = [
  'Compliance Gate Agent',
  'Leasing & Intake Agent',
  'Recertification & TRACS Agent',
  'Resident Support Agent',
  'Audit Readiness Agent',
  'Accounting & Fiscal Agent',
  'Portfolio Ops Agent',
];

export const GATE_RULE_DEFINITIONS: GateRuleDefinition[] = [
  {
    code: 'DOCS-REQ',
    title: 'Required documents',
    description: 'Required-document checklist for program and certification type',
    sourceLabel: 'Rule Source Library; VERIFY',
    isAiAssisted: false,
    requiresVerifyPlaceholder: true,
  },
  {
    code: 'SIG-REQ',
    title: 'Required signatures',
    description: 'Required signatures and dates',
    sourceLabel: 'Rule Source Library; VERIFY',
    isAiAssisted: false,
    requiresVerifyPlaceholder: true,
  },
  {
    code: 'FORM-VER',
    title: 'Form version',
    description: 'Current form version',
    sourceLabel: 'Rule Source Library; VERIFY',
    isAiAssisted: false,
    requiresVerifyPlaceholder: true,
  },
  {
    code: 'TIMELY',
    title: 'Timely recertification',
    description: 'Timely recertification',
    sourceLabel: 'Rule Source Library; VERIFY',
    isAiAssisted: false,
    requiresVerifyPlaceholder: true,
  },
  {
    code: 'INC-LIMIT',
    title: 'Income limit',
    description: 'Income limit for program and household size',
    sourceLabel: 'Rule Source Library; VERIFY',
    isAiAssisted: false,
    requiresVerifyPlaceholder: true,
  },
  {
    code: 'INC-MATCH',
    title: 'Income cross-check',
    description: 'Entered income agrees with source documents',
    sourceLabel: 'AI-assisted check',
    isAiAssisted: true,
    requiresVerifyPlaceholder: false,
  },
  {
    code: 'AI-CONF',
    title: 'Extraction confidence',
    description: 'Extraction confidence above threshold',
    sourceLabel: 'AI-assisted check',
    isAiAssisted: true,
    requiresVerifyPlaceholder: false,
  },
];

// Placeholder income ceilings (Denver/Front Range reference figures — replace via uploaded RAG file)
const PLACEHOLDER_INCOME_LIMITS_BY_HH_SIZE: Record<GateProgram, Record<number, number>> = {
  'Section 8 (S8)': { 1: 48200, 2: 55100, 3: 62000, 4: 68850, 5: 74400, 6: 79900, 7: 85400, 8: 90900 },
  LIHTC: { 1: 57840, 2: 66120, 3: 74400, 4: 82620, 5: 89280, 6: 95880, 7: 102480, 8: 109080 },
  HOME: { 1: 57840, 2: 66120, 3: 74400, 4: 82620, 5: 89280, 6: 95880, 7: 102480, 8: 109080 },
  CHFA: { 1: 57840, 2: 66120, 3: 74400, 4: 82620, 5: 89280, 6: 95880, 7: 102480, 8: 109080 },
  'HUD 4350.3': { 1: 48200, 2: 55100, 3: 62000, 4: 68850, 5: 74400, 6: 79900, 7: 85400, 8: 90900 },
  'Mixed (S8 + LIHTC)': { 1: 48200, 2: 55100, 3: 62000, 4: 68850, 5: 74400, 6: 79900, 7: 85400, 8: 90900 },
};

export function createPlaceholderRagDocuments(): RagDocumentRecord[] {
  const now = new Date().toISOString();
  return [
    {
      id: 'RAG-DOCS-REQ',
      title: 'Required Document Checklist (Placeholder)',
      fileName: null,
      mimeType: 'text/plain',
      sizeBytes: 0,
      program: 'All Programs',
      category: 'Document Checklist',
      ruleCodes: ['DOCS-REQ'],
      status: 'placeholder',
      active: true,
      uploadedAt: now,
      updatedAt: now,
      notes: 'Rule Source Library; VERIFY. Upload your official program checklist (HUD 4350.3, CHFA, or state QAP) to replace this placeholder.',
      contentPreview:
        'PLACEHOLDER RULE [DOCS-REQ]: Required-document checklist varies by program and certification type (annual, move-in, interim, unit-transfer, move-out). Upload authoritative source documents so AI agents cite exact handbook chapters.',
      agentScope: ['Compliance Gate Agent', 'Leasing & Intake Agent', 'Recertification & TRACS Agent'],
      versionTag: 'Placeholder v0',
    },
    {
      id: 'RAG-SIG-REQ',
      title: 'Required Signatures & Dates Policy (Placeholder)',
      fileName: null,
      mimeType: 'text/plain',
      sizeBytes: 0,
      program: 'All Programs',
      category: 'Execution & Signatures',
      ruleCodes: ['SIG-REQ'],
      status: 'placeholder',
      active: true,
      uploadedAt: now,
      updatedAt: now,
      notes: 'Rule Source Library; VERIFY. Upload signature policy (HUD-50059, Form 9887/9887-A, TIC, and e-signature rules).',
      contentPreview:
        'PLACEHOLDER RULE [SIG-REQ]: Head of household, co-applicant (when applicable), and property manager signatures plus execution dates must be verified before approval.',
      agentScope: ['Compliance Gate Agent', 'Leasing & Intake Agent', 'Audit Readiness Agent'],
      versionTag: 'Placeholder v0',
    },
    {
      id: 'RAG-FORM-VER',
      title: 'Current Approved Form Versions (Placeholder)',
      fileName: null,
      mimeType: 'text/plain',
      sizeBytes: 0,
      program: 'HUD 4350.3',
      category: 'Forms Registry',
      ruleCodes: ['FORM-VER'],
      status: 'placeholder',
      active: true,
      uploadedAt: now,
      updatedAt: now,
      notes: 'Rule Source Library; VERIFY. Upload current OMB/HUD/CHFA form revision schedule.',
      contentPreview:
        `PLACEHOLDER RULE [FORM-VER]: Reference baseline is ${DEFAULT_CURRENT_FORM_VERSION}. Upload official revision memos to keep agents aligned when HUD or state agencies release updated forms.`,
      agentScope: ['Compliance Gate Agent', 'Recertification & TRACS Agent'],
      versionTag: 'Placeholder v0',
    },
    {
      id: 'RAG-TIMELY',
      title: 'Timely Recertification Schedule (Placeholder)',
      fileName: null,
      mimeType: 'text/plain',
      sizeBytes: 0,
      program: 'Section 8 (S8)',
      category: 'Deadlines & Notices',
      ruleCodes: ['TIMELY'],
      status: 'placeholder',
      active: true,
      uploadedAt: now,
      updatedAt: now,
      notes: 'Rule Source Library; VERIFY. Upload 120/90/60/30-day recertification notice rules and TRACS submission deadlines.',
      contentPreview:
        'PLACEHOLDER RULE [TIMELY]: Certifications should be completed on or before the due date (with recommended 30-day review buffer prior to annual effective date).',
      agentScope: ['Compliance Gate Agent', 'Recertification & TRACS Agent'],
      versionTag: 'Placeholder v0',
    },
    {
      id: 'RAG-INC-LIMIT',
      title: 'Annual Income Limit Tables (Placeholder)',
      fileName: null,
      mimeType: 'text/plain',
      sizeBytes: 0,
      program: 'All Programs',
      category: 'Income & Rent Limits',
      ruleCodes: ['INC-LIMIT'],
      status: 'placeholder',
      active: true,
      uploadedAt: now,
      updatedAt: now,
      notes: 'Rule Source Library; VERIFY. Upload current county HUD/MTSP/CHFA income limit tables (CSV, JSON, PDF, or Markdown).',
      contentPreview:
        'PLACEHOLDER RULE [INC-LIMIT]: Reference limits are sample Front Range figures only. Upload current HUD/MTSP published tables for each property county and AMI election.',
      agentScope: ['Compliance Gate Agent', 'Leasing & Intake Agent', 'Recertification & TRACS Agent'],
      versionTag: 'Placeholder v0',
    },
    {
      id: 'RAG-INC-MATCH',
      title: 'Income Reconciliation Guidance (AI-Assisted)',
      fileName: null,
      mimeType: 'text/plain',
      sizeBytes: 0,
      program: 'All Programs',
      category: 'AI Verification Rules',
      ruleCodes: ['INC-MATCH'],
      status: 'placeholder',
      active: true,
      uploadedAt: now,
      updatedAt: now,
      notes: 'AI-assisted check. Upload HOTMA annualization formulas and tolerance thresholds used to compare entered income against source documents.',
      contentPreview:
        'PLACEHOLDER RULE [INC-MATCH]: Entered annual household income must reconcile with verified source documents within tolerance (strict <= $120 warning threshold; > $500 fail threshold).',
      agentScope: ['Compliance Gate Agent', 'Audit Readiness Agent'],
      versionTag: 'Placeholder v0',
    },
    {
      id: 'RAG-AI-CONF',
      title: 'AI Extraction Confidence Thresholds (AI-Assisted)',
      fileName: null,
      mimeType: 'text/plain',
      sizeBytes: 0,
      program: 'All Programs',
      category: 'AI Verification Rules',
      ruleCodes: ['AI-CONF'],
      status: 'placeholder',
      active: true,
      uploadedAt: now,
      updatedAt: now,
      notes: 'AI-assisted check. Upload human-in-the-loop escalation policy and minimum extraction confidence targets.',
      contentPreview:
        `PLACEHOLDER RULE [AI-CONF]: Default minimum OCR/extraction confidence is ${DEFAULT_AI_CONFIDENCE_THRESHOLD}%. Files between 75% and 89% trigger manual review warning; below 75% fail the gate.`,
      agentScope: ['Compliance Gate Agent', 'Audit Readiness Agent'],
      versionTag: 'Placeholder v0',
    },
  ];
}

const BUNDLED_SEEDED_AT = '2026-12-26T00:00:00.000Z';

export function createBundledMasterRagDocuments(): RagDocumentRecord[] {
  return [
    {
      id: 'RAG-HUD-4350-3',
      title: 'HUD Handbook 4350.3 REV-1, CHG-4 — Occupancy Requirements',
      fileName: '43503hsgh.pdf.txt',
      mimeType: 'text/plain',
      sizeBytes: 1_844_779,
      lineCount: 35_481,
      assetPath: '/assets/aistudio/43503hsgh.pdf_cfb66b13.txt',
      isBundledMaster: true,
      program: 'HUD 4350.3',
      category: 'Authoritative HUD Handbook',
      ruleCodes: ['DOCS-REQ', 'SIG-REQ', 'FORM-VER', 'TIMELY', 'INC-LIMIT', 'INC-MATCH', 'AI-CONF'],
      status: 'verified',
      active: true,
      uploadedAt: BUNDLED_SEEDED_AT,
      updatedAt: BUNDLED_SEEDED_AT,
      versionTag: '4350.3 REV-1 CHG-4',
      notes:
        'Full HUD Multifamily Occupancy Handbook stored for all Davi Portfolio Ecosystem agents. Key rules verified: 120-day verification validity (¶5-17.B.1), HUD-9887/9887-A signed by HOH/spouse/co-head & adults turning 18 before EIV use (¶3-11.B, ¶5-15.B.2), HUD-50059-A gross rent changes with 60-day signature window (¶7-17, ¶9-8.C), $200+/mo interim threshold (¶7-11.A.2), 30-day rent increase notice, repayment agreements (¶8-23), and Appendix 3 verification matrix.',
      contentPreview: [
        'HUD HANDBOOK 4350.3 REV-1, CHG-4 — SUMMARY INDEX (Full 35,481-line file stored in /assets/aistudio/)',
        '',
        '• Ch. 1–2: Program Overview, Fair Housing, Section 504, LEP, Civil Rights',
        '• Ch. 3: Eligibility, SSN (Appendix 3; no self-declaration), Noncitizens, Students, Turn-18 HUD-9887 note (¶3-11.B)',
        '• Ch. 4: Waiting Lists, Tenant Selection Plan (TSP), AFHMP (HUD-935.2A)',
        '• Ch. 5: Income, Assets, Deductions, Dependent Earned Cap ($480 Pre-HOTMA), EIV & HUD-9887/9887-A (¶5-15.B.2), 120-Day Verification Validity (¶5-17.B.1), Signatures Before TRACS Submission (¶5-31.F)',
        '• Ch. 6: Leases, Addenda, VAWA (HUD-5380 / 5382), Lead-Based Paint, Pets, HUD-50059-A attachment',
        '• Ch. 7: Annual Recertifications (120/90/60/30-day milestones), Interims ($200+/mo rule, ¶7-11.A.2), Unit Transfers, Gross Rent Changes (HUD-50059-A, ¶7-17)',
        '• Ch. 8: Terminations, Fraud, Criminal Record Retention, Repayment Agreements (¶8-23)',
        '• Ch. 9: TRACS Subsidy Reporting, HUD-50059, 60-Day Gross Rent Signature Window (¶9-8.C), Utility Reimbursements',
        '• Appendices 1–7: Verification Matrix (App. 3), Forms HUD-9887/9887-A, HUD-50059 / 50059-A, HUD-90100–90106',
        '',
        'Click "Load Full Text & Search" below to search all 35,481 lines directly in the browser.',
      ].join('\n'),
      agentScope: [
        'Compliance Gate Agent',
        'Leasing & Intake Agent',
        'Recertification & TRACS Agent',
        'Resident Support Agent',
        'Audit Readiness Agent',
        'Portfolio Ops Agent',
      ],
    },
    {
      id: 'RAG-CHFA-PREHOTMA',
      title: 'CHFA Pre-HOTMA Tax Credit Compliance Guidance & Form Map',
      fileName: null,
      mimeType: 'text/markdown',
      sizeBytes: 0,
      externalUrl: 'https://www.chfainfo.com/rental-housing/asset-management/pre-hotma-documents',
      isBundledMaster: true,
      program: 'CHFA',
      category: 'State HFA / LIHTC Guidance',
      ruleCodes: ['DOCS-REQ', 'SIG-REQ', 'FORM-VER', 'TIMELY', 'INC-LIMIT', 'INC-MATCH'],
      status: 'verified',
      active: true,
      uploadedAt: BUNDLED_SEEDED_AT,
      updatedAt: BUNDLED_SEEDED_AT,
      versionTag: 'CHFA Pre-HOTMA / HOTMA Bridge',
      notes:
        'Extracted from CHFA Asset Management Pre-HOTMA Documents portal (chfainfo.com). Guides LIHTC & CHFA Loan compliance across Pre-HOTMA ($5,000 asset threshold, 0.06% legacy passbook rate) and mandatory post-July 1, 2025 HOTMA rules ($52,787 threshold / 0.40% passbook rate for CY 2026; $54,898 / 0.38% for CY 2027). All companion forms added to the Forms Library.',
      contentPreview: [
        'CHFA PRE-HOTMA TAX CREDIT COMPLIANCE GUIDANCE',
        'Source: https://www.chfainfo.com/rental-housing/asset-management/pre-hotma-documents',
        '',
        '1. TRANSITION & APPLICABILITY TIMELINE',
        '   • Pre-HOTMA Manual & Forms govern certifications dated prior to a property’s full HOTMA adoption.',
        '   • Full HOTMA implementation required for HTC (LIHTC) & CHFA Loan properties no later than July 1, 2025.',
        '   • Layering check: Follow the strictest applicable rule when combined with HUD Section 8 PBRA or HOME.',
        '',
        '2. ASSET THRESHOLDS & IMPUTED PASSBOOK RATES',
        '   • Pre-HOTMA: Self-certification permitted if net household assets ≤ $5,000; imputed passbook rate 0.06% when assets > $5,000.',
        '   • HOTMA CY 2026: Inflation-adjusted asset threshold = $52,787; Passbook rate = 0.40%.',
        '   • HOTMA CY 2027: Inflation-adjusted asset threshold = $54,898; Passbook rate = 0.38%.',
        '   • Disposals: Declare assets disposed of for less than fair market value within the past 2 years.',
        '',
        '3. KEY TAX CREDIT (IRC §42) FILE REQUIREMENTS',
        '   • Move-In Application + Certification Questionnaire (Standard / Large Font) signed by every adult (18+).',
        '   • Verification of Employment (VOE), Verification of Assets (VOA), Self-Employment P&L + Schedule C.',
        '   • Zero- / Extremely Low-Income Household Questionnaire disclosing recurring gifts & living-expense support.',
        '   • Child Support / Alimony Affidavit (separate Pre-HOTMA Child Support Affidavit; combined under HOTMA).',
        '   • Student Status Certification (IRC §42(i)(3)(D)) — waived post-Year 15 unless Tax-Exempt Bonds are active.',
        '   • Third-party verifications strictly valid for 120 calendar days from effective date.',
        '   • Utility Allowance schedules (PHA, HUD Utility Schedule Model, or Energy Consumption Model).',
        '',
        '4. COMPANION FORMS ADDED TO DAVI PORTFOLIO ECOSYSTEM FORMS LIBRARY',
        '   • CHFA-AST-PH (Pre-HOTMA Asset Certification)',
        '   • CHFA-CQ-PH (Pre-HOTMA Certification Questionnaire)',
        '   • CHFA-CS-PH (Pre-HOTMA Child Support / Alimony Affidavit)',
        '   • CHFA-APP-PH (Pre-HOTMA Move-in Application)',
        '   • CHFA-CHK-PH (Pre-HOTMA LIHTC & Multifamily Loan File Requirements Checklist)',
        '   • CHFA-VOE, CHFA-VOA, CHFA-SE-PL, CHFA-ZERO',
      ].join('\n'),
      agentScope: [
        'Compliance Gate Agent',
        'Leasing & Intake Agent',
        'Recertification & TRACS Agent',
        'Audit Readiness Agent',
        'Portfolio Ops Agent',
      ],
    },
    {
      id: 'RAG-HUD-4050-5-CH1',
      title: 'HUD Handbook 4050.5 REV-1, Ch. 1 — Section 8 MIS Flow',
      fileName: '40505c1hsgh.pdf.txt',
      mimeType: 'text/plain',
      sizeBytes: 18_214,
      lineCount: 462,
      assetPath: '/assets/aistudio/40505c1hsgh.pdf_1d98923e.txt',
      isBundledMaster: true,
      program: 'Section 8 (S8)',
      category: 'Authoritative HUD Handbook',
      ruleCodes: ['DOCS-REQ', 'TIMELY', 'INC-MATCH'],
      status: 'verified',
      active: true,
      uploadedAt: BUNDLED_SEEDED_AT,
      updatedAt: BUNDLED_SEEDED_AT,
      versionTag: '4050.5 REV-1 Ch. 1 (09/91)',
      notes:
        'Defines Section 8 Management Information System (MIS) responsibilities, HQ/Field/Regional Office data quality controls, edit checks, and reporting flow.',
      contentPreview: [
        'HUD HANDBOOK 4050.5 REV-1, CHAPTER 1 — SECTION 8 MIS',
        '• 1-1 Purpose: Responsibility, system flow, and general reporting instructions for Section 8 activity.',
        '• 1-2 Responsibilities: Office of Evaluation (HFEI) maintains forms, edit rules & data quality; IPS/AISH supports processing & automated interfaces.',
        '• Data integrity & correction workflows coordinate across Field Office and Regional Office reviewers.',
        '',
        'Click "Load Full Text & Search" below to inspect all 462 lines.',
      ].join('\n'),
      agentScope: ['Compliance Gate Agent', 'Recertification & TRACS Agent', 'Audit Readiness Agent', 'Portfolio Ops Agent'],
    },
    {
      id: 'RAG-HUD-4050-5-CH10',
      title: 'HUD Handbook 4050.5 REV-1, Ch. 10 — HFDA Fast Track Reporting',
      fileName: '40505c10hsgh.pdf.txt',
      mimeType: 'text/plain',
      sizeBytes: 30_228,
      lineCount: 920,
      assetPath: '/assets/aistudio/40505c10hsgh.pdf_75c4975c.txt',
      isBundledMaster: true,
      program: 'Section 8 (S8)',
      category: 'Authoritative HUD Handbook',
      ruleCodes: ['DOCS-REQ', 'FORM-VER', 'TIMELY'],
      status: 'verified',
      active: true,
      uploadedAt: BUNDLED_SEEDED_AT,
      updatedAt: BUNDLED_SEEDED_AT,
      versionTag: '4050.5 REV-1 Ch. 10 (09/91)',
      notes:
        'Establishes Fast Track reporting procedures for non-insured Housing Finance & Development Agency (HFDA) New Construction & Substantial Rehabilitation (HUD-52491.4, HUD-52684, HUD-52491.7, AHAS/PAS).',
      contentPreview: [
        'HUD HANDBOOK 4050.5 REV-1, CHAPTER 10 — HFDA FAST TRACK (FORM HUD-52491.4)',
        '• Covers Non-insured HFDA New Construction, Substantial Rehab, and NSAs.',
        '• Interfaces Reservation & Contract data with AHAS / PAS Housing Funding Control systems.',
        '• Mandates Geographic Code System identifiers (State, County, Locality, SMSA, Congressional District) & staff initial/date sign-off on each development stage.',
        '',
        'Click "Load Full Text & Search" below to inspect all 920 lines.',
      ].join('\n'),
      agentScope: ['Compliance Gate Agent', 'Recertification & TRACS Agent', 'Leasing & Intake Agent', 'Audit Readiness Agent'],
    },
    {
      id: 'RAG-HUD-4410-1',
      title: 'HUD Handbook 4410.1 REV-2 (CHG-1 & CHG-2) — Project Fiscal Procedures',
      fileName: '44101hsgh.pdf.txt',
      mimeType: 'text/plain',
      sizeBytes: 153_271,
      lineCount: 4_025,
      assetPath: '/assets/aistudio/44101hsgh.pdf_013ac019.txt',
      isBundledMaster: true,
      program: 'HUD 4350.3',
      category: 'Fiscal & Accounting Guidance',
      ruleCodes: ['FORM-VER', 'DOCS-REQ'],
      status: 'verified',
      active: true,
      uploadedAt: BUNDLED_SEEDED_AT,
      updatedAt: BUNDLED_SEEDED_AT,
      versionTag: '4410.1 REV-2 CHG-2 (08/93)',
      notes:
        'FHA/HUD project fiscal procedures: project numbering & suffix-change routing (Housing Information Systems Division per CHG-2), fees & premiums, HUD-27038, HUD-3416, SF-1047, FHA-3635, and Appendices 1–7.',
      contentPreview: [
        'HUD HANDBOOK 4410.1 REV-2 (CHG-1 & CHG-2) — PROJECT FISCAL PROCEDURES',
        '• Ch. 1: Numbering New Projects & Suffix Changes (CHG-2: route suffix changes to Housing Information Systems Division).',
        '• Fees, Mortgage Insurance Premiums, Voucher Disbursements & Fiscal Forms (HUD-27038, HUD-3416, SF-1047, FHA-3635).',
        '• Appendices 1–7: Project Number Codes, Section-of-Act Identifiers & Accounting Reconciliation Controls.',
        '',
        'Click "Load Full Text & Search" below to inspect all 4,025 lines.',
      ].join('\n'),
      agentScope: ['Accounting & Fiscal Agent', 'Audit Readiness Agent', 'Portfolio Ops Agent'],
    },
    {
      id: 'RAG-FIN-ACCOUNTING',
      title: 'Principles of Financial Accounting (GAAP Reference Textbook)',
      fileName: 'Principles-of-Financial-Accounting.pdf.txt',
      mimeType: 'text/plain',
      sizeBytes: 589_391,
      lineCount: 11_808,
      assetPath: '/assets/aistudio/Principles-of-Financial-Accounting.pdf_63cea1ee.txt',
      isBundledMaster: true,
      program: 'All Programs',
      category: 'Fiscal & Accounting Guidance',
      ruleCodes: ['INC-MATCH'],
      status: 'verified',
      active: true,
      uploadedAt: BUNDLED_SEEDED_AT,
      updatedAt: BUNDLED_SEEDED_AT,
      versionTag: 'Jonick, UNG Press (2017)',
      notes:
        'Authoritative GAAP accounting reference for Davi Portfolio Ecosystem / OS finance agents: cash & accrual cycles, matching principle, adjusting/closing entries, bank reconciliations, receivables, fixed assets & depreciation, notes/bonds, equity, cash flows, and financial ratios.',
      contentPreview: [
        'PRINCIPLES OF FINANCIAL ACCOUNTING — Christine Jonick, Ed.D. (UNG Press, 2017)',
        '• Ch. 1: Cash-Basis Accounting Cycle, Debits/Credits, Trial Balance, Core Financial Statements',
        '• Ch. 2: Accrual Basis, Matching Principle, Deferrals & Accruals, Adjusting Entries',
        '• Ch. 3–7: Merchandising/Inventory, Bank Reconciliations, Receivables, Fixed Assets & Depreciation, Liabilities & Bonds, Stockholders’ Equity, Cash Flows & Ratios',
        '• Used by Accounting & Fiscal Agent to enforce rent-ledger vs. HAP voucher accrual tie-outs.',
        '',
        'Click "Load Full Text & Search" below to inspect all 11,808 lines.',
      ].join('\n'),
      agentScope: ['Accounting & Fiscal Agent', 'Portfolio Ops Agent', 'Audit Readiness Agent'],
    },
    {
      id: 'RAG-HUD-PBRA-HOTMA',
      title: 'HUD.gov Multifamily & Project-Based Section 8 (PBRA) — Notice H 2023-10 & MOR',
      fileName: null,
      mimeType: 'text/markdown',
      sizeBytes: 0,
      externalUrl: 'https://www.hud.gov/program_offices/housing/mfh/hotma',
      isBundledMaster: true,
      program: 'Section 8 (S8)',
      category: 'HUD.gov Program Guidance',
      ruleCodes: ['DOCS-REQ', 'SIG-REQ', 'FORM-VER', 'TIMELY', 'INC-LIMIT', 'INC-MATCH'],
      status: 'verified',
      active: true,
      uploadedAt: BUNDLED_SEEDED_AT,
      updatedAt: BUNDLED_SEEDED_AT,
      versionTag: 'Notice H 2023-10 · MOR 9834',
      notes:
        'Authoritative HUD.gov guidance for Multifamily Housing & Project-Based Section 8 (PBRA): HOTMA Sections 102 & 104 (full Multifamily transition date Jan 1, 2028), Model Lease HUD-90105a/b/c updates, Form HUD-9834 Management & Occupancy Review (MOR), monthly HAP vouchers (HUD-52670 & HUD-52670-A), and partial certifications (HUD-50059-A for MAT40/MAT65/MAT70).',
      contentPreview: [
        'HUD.GOV MULTIFAMILY & PROJECT-BASED SECTION 8 (PBRA) GUIDANCE',
        'Source: https://www.hud.gov/program_offices/housing/mfh/hotma',
        '',
        '• Notice H 2023-10 (HOTMA Sections 102 & 104): Governs income exclusions, net family asset limits, self-certification thresholds, imputed passbook rate updates, and revised Tenant Selection Plan (TSP) / EIV rules.',
        '• Model Lease Transition: Updated Model Leases (HUD-90105a/b/c) aligned with HOTMA; full Multifamily compliance effective January 1, 2028.',
        '• Monthly HAP Subsidy Billing: Submit HUD-52670 & HUD-52670-A via TRACS (MAT30); reconcile against rent ledger before transmission.',
        '• Partial Certifications: Use HUD-50059-A for interim changes, gross rent changes, unit transfers, and move-outs (TRACS MAT40 / MAT65 / MAT70).',
        '• Management & Occupancy Reviews (MOR): Evaluated using Form HUD-9834 covering leasing, maintenance, NSPIRE, financial controls, and tenant files.',
        '• Fair Housing Marketing: Maintain current Affirmative Fair Housing Marketing Plan (AFHMP, Form HUD-935.2A).',
      ].join('\n'),
      agentScope: [
        'Compliance Gate Agent',
        'Leasing & Intake Agent',
        'Recertification & TRACS Agent',
        'Audit Readiness Agent',
        'Accounting & Fiscal Agent',
      ],
    },
    {
      id: 'RAG-HUD-PUBLIC-HOUSING',
      title: 'HUD.gov Public Housing & Housing Choice Voucher (PIH — 24 CFR 960 & 982)',
      fileName: null,
      mimeType: 'text/markdown',
      sizeBytes: 0,
      externalUrl: 'https://www.hud.gov/topics/housing_choice_voucher_program_section_8',
      isBundledMaster: true,
      program: 'Public Housing (PIH)',
      category: 'HUD.gov Program Guidance',
      ruleCodes: ['DOCS-REQ', 'SIG-REQ', 'FORM-VER', 'TIMELY', 'INC-LIMIT'],
      status: 'verified',
      active: true,
      uploadedAt: BUNDLED_SEEDED_AT,
      updatedAt: BUNDLED_SEEDED_AT,
      versionTag: '24 CFR 960 / 982 · HUD-50058',
      notes:
        'HUD.gov Office of Public and Indian Housing (PIH) guidance for Public Housing (24 CFR Part 960) and Housing Choice Vouchers (24 CFR Part 982): admissions/eligibility, reexaminations, Form HUD-50058 Family Report, HUD-9886-A Privacy/Release consent, Voucher (HUD-52646), RTA (HUD-52517), HAP Contract/Tenancy Addendum (HUD-52641), community service, and pet policies.',
      contentPreview: [
        'HUD.GOV PUBLIC HOUSING & HCV (PIH) COMPLIANCE GUIDANCE',
        'Authority: 24 CFR Part 960 (Public Housing) & 24 CFR Part 982 (Housing Choice Voucher)',
        '',
        '• Electronic Reporting: Submit household demographic, income, and rent data via Form HUD-50058 (Family Report) in IMS-PIC / PIC-NG.',
        '• Consent & Verification: Collect signed Form HUD-9886-A (Authorization for Release of Information / Privacy Act Notice) for all adult household members.',
        '• Voucher Leasing Workflow: Issue HUD-52646 Voucher -> receive landlord HUD-52517 Request for Tenancy Approval (RTA) -> NSPIRE inspection -> execute HUD-52641 HAP Contract & Tenancy Addendum.',
        '• Public Housing Operations: Enforce flat-rent vs. income-based rent elections, annual/interim reexaminations, community service compliance, and pet/assistance animal policies under 24 CFR 960.',
      ].join('\n'),
      agentScope: [
        'Compliance Gate Agent',
        'Leasing & Intake Agent',
        'Recertification & TRACS Agent',
        'Audit Readiness Agent',
      ],
    },
    {
      id: 'RAG-HUD-INDIAN-HOUSING',
      title: 'HUD.gov Indian Housing & ONAP / NAHASDA (24 CFR Part 1000 / IHBG)',
      fileName: null,
      mimeType: 'text/markdown',
      sizeBytes: 0,
      externalUrl: 'https://www.hud.gov/codetalk',
      isBundledMaster: true,
      program: 'Indian Housing (ONAP)',
      category: 'HUD.gov Program Guidance',
      ruleCodes: ['DOCS-REQ', 'SIG-REQ', 'FORM-VER', 'TIMELY', 'INC-LIMIT'],
      status: 'verified',
      active: true,
      uploadedAt: BUNDLED_SEEDED_AT,
      updatedAt: BUNDLED_SEEDED_AT,
      versionTag: 'NAHASDA · 24 CFR 1000',
      notes:
        'HUD.gov Office of Native American Programs (ONAP / CodeTalk) guidance for Tribes & Tribally Designated Housing Entities (TDHEs) administering Indian Housing Block Grant (IHBG) funds under NAHASDA (24 CFR Part 1000): combined Form HUD-52737 (IHP/APR, replacing legacy HUD-52735 / 52735-AS) and Depository Agreements HUD-52736-A (Accounts) & HUD-52736-B (Broker/Dealers).',
      contentPreview: [
        'HUD.GOV INDIAN HOUSING (ONAP / NAHASDA / IHBG) COMPLIANCE GUIDANCE',
        'Source: https://www.hud.gov/codetalk · Authority: 24 CFR Part 1000',
        '',
        '• Combined Planning & Performance: Tribes & TDHEs submit Form HUD-52737 (Indian Housing Plan / Annual Performance Report — IHP/APR) via GEMS; replaced legacy HUD-52735 & HUD-52735-AS starting FY 2012.',
        '• Grant Fund Custody: Execute Form HUD-52736-A (Depository Agreement — Accounts) and HUD-52736-B (Broker/Dealers) for IHBG & Title VI loan guarantee funds.',
        '• Income & Eligibility: Verify low-income status under 24 CFR 1000.104/110 (80% of greater of local area median or U.S. median income), self-determination procurement, environmental review (24 CFR 58), and Total Development Cost (TDC) limits.',
        '• Companion Forms Added to Forms Library: HUD-52737, HUD-52736-A, HUD-52736-B.',
      ].join('\n'),
      agentScope: [
        'Compliance Gate Agent',
        'Audit Readiness Agent',
        'Accounting & Fiscal Agent',
        'Portfolio Ops Agent',
      ],
    },
  ];
}

function mergeBundledMasterDocuments(existing: RagDocumentRecord[]): RagDocumentRecord[] {
  const existingIds = new Set(existing.map((d) => d.id));
  const missingBundled = createBundledMasterRagDocuments().filter((d) => !existingIds.has(d.id));
  if (missingBundled.length === 0) return existing;
  return [...missingBundled, ...existing];
}

function createInitialSnapshot(): MasterRagStoreSnapshot {
  return {
    documents: [...createBundledMasterRagDocuments(), ...createPlaceholderRagDocuments()],
    evaluations: [],
    updatedAt: new Date().toISOString(),
  };
}

const listeners = new Set<(snap: MasterRagStoreSnapshot) => void>();

function canUseStorage(): boolean {
  return typeof window !== 'undefined' && typeof window.localStorage !== 'undefined';
}

export function loadMasterRagStore(): MasterRagStoreSnapshot {
  if (!canUseStorage()) return createInitialSnapshot();
  try {
    const raw = window.localStorage.getItem(MASTER_RAG_STORAGE_KEY);
    if (!raw) return createInitialSnapshot();
    const parsed = JSON.parse(raw) as Partial<MasterRagStoreSnapshot>;
    if (!Array.isArray(parsed.documents)) return createInitialSnapshot();
    return {
      documents: mergeBundledMasterDocuments(parsed.documents),
      evaluations: Array.isArray(parsed.evaluations) ? parsed.evaluations : [],
      updatedAt: typeof parsed.updatedAt === 'string' ? parsed.updatedAt : new Date().toISOString(),
    };
  } catch {
    return createInitialSnapshot();
  }
}

function persistMasterRagStore(snapshot: MasterRagStoreSnapshot): void {
  const next: MasterRagStoreSnapshot = {
    ...snapshot,
    updatedAt: new Date().toISOString(),
  };
  if (canUseStorage()) {
    try {
      window.localStorage.setItem(MASTER_RAG_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // Storage quota safeguard: preserve metadata even if large previews cannot be saved
      const trimmed: MasterRagStoreSnapshot = {
        ...next,
        documents: next.documents.map((doc) => ({
          ...doc,
          contentPreview: doc.contentPreview.slice(0, 4000),
          contentTruncated: doc.contentPreview.length > 4000 || doc.contentTruncated,
        })),
      };
      try {
        window.localStorage.setItem(MASTER_RAG_STORAGE_KEY, JSON.stringify(trimmed));
      } catch {
        // Ignore if browser completely blocks storage
      }
    }
  }
  listeners.forEach((cb) => cb(next));
}

export function subscribeMasterRagStore(
  listener: (snap: MasterRagStoreSnapshot) => void
): () => void {
  listeners.add(listener);
  listener(loadMasterRagStore());
  return () => {
    listeners.delete(listener);
  };
}

export function addRagDocument(doc: RagDocumentRecord): MasterRagStoreSnapshot {
  const current = loadMasterRagStore();
  const next: MasterRagStoreSnapshot = {
    ...current,
    documents: [doc, ...current.documents],
  };
  persistMasterRagStore(next);
  return next;
}

export function updateRagDocument(
  id: string,
  patch: Partial<Omit<RagDocumentRecord, 'id'>>
): MasterRagStoreSnapshot {
  const current = loadMasterRagStore();
  const now = new Date().toISOString();
  const next: MasterRagStoreSnapshot = {
    ...current,
    documents: current.documents.map((doc) =>
      doc.id === id ? { ...doc, ...patch, updatedAt: now } : doc
    ),
  };
  persistMasterRagStore(next);
  return next;
}

export function deleteRagDocument(id: string): MasterRagStoreSnapshot {
  const current = loadMasterRagStore();
  const next: MasterRagStoreSnapshot = {
    ...current,
    documents: current.documents.filter((doc) => doc.id !== id),
  };
  persistMasterRagStore(next);
  return next;
}

export function resetMasterRagPlaceholders(): MasterRagStoreSnapshot {
  const current = loadMasterRagStore();
  const next: MasterRagStoreSnapshot = {
    ...current,
    documents: [...createBundledMasterRagDocuments(), ...createPlaceholderRagDocuments()],
  };
  persistMasterRagStore(next);
  return next;
}

export function recordGateEvaluation(evaluation: ComplianceGateEvaluation): MasterRagStoreSnapshot {
  const current = loadMasterRagStore();
  const next: MasterRagStoreSnapshot = {
    ...current,
    evaluations: [evaluation, ...current.evaluations].slice(0, MAX_EVALUATIONS_HISTORY),
  };
  persistMasterRagStore(next);
  return next;
}

export function clearGateEvaluationHistory(): MasterRagStoreSnapshot {
  const current = loadMasterRagStore();
  const next: MasterRagStoreSnapshot = {
    ...current,
    evaluations: [],
  };
  persistMasterRagStore(next);
  return next;
}

export function importMasterRagSnapshot(rawJson: string): {
  ok: boolean;
  message: string;
  count?: number;
} {
  try {
    const parsed = JSON.parse(rawJson) as Partial<MasterRagStoreSnapshot> & {
      documents?: RagDocumentRecord[];
    };
    if (!Array.isArray(parsed.documents)) {
      return { ok: false, message: 'JSON file must contain a "documents" array.' };
    }
    const sanitized: RagDocumentRecord[] = parsed.documents
      .filter((d) => d && typeof d.id === 'string' && typeof d.title === 'string')
      .map((d) => ({
        ...d,
        ruleCodes: Array.isArray(d.ruleCodes) ? d.ruleCodes : [],
        agentScope: Array.isArray(d.agentScope) ? d.agentScope : ['Compliance Gate Agent'],
        contentPreview: typeof d.contentPreview === 'string'
          ? d.contentPreview.slice(0, MAX_STORED_TEXT_CHARS)
          : '',
        active: typeof d.active === 'boolean' ? d.active : true,
        status:
          d.status === 'verified' || d.status === 'uploaded' || d.status === 'placeholder'
            ? d.status
            : 'uploaded',
      }));
    const current = loadMasterRagStore();
    persistMasterRagStore({
      ...current,
      documents: sanitized,
    });
    return {
      ok: true,
      message: `Imported ${sanitized.length} Master RAG Library record${sanitized.length === 1 ? '' : 's'}.`,
      count: sanitized.length,
    };
  } catch {
    return { ok: false, message: 'Could not parse JSON library file.' };
  }
}

export function isReadableTextFile(file: File): boolean {
  const lower = file.name.toLowerCase();
  if (
    lower.endsWith('.txt') ||
    lower.endsWith('.md') ||
    lower.endsWith('.json') ||
    lower.endsWith('.csv') ||
    lower.endsWith('.yaml') ||
    lower.endsWith('.yml')
  ) {
    return true;
  }
  return file.type.startsWith('text/') || file.type === 'application/json';
}

export function inferRuleCodesFromFilename(fileName: string): RagRuleCode[] {
  const lower = fileName.toLowerCase();
  const hits: RagRuleCode[] = [];
  if (/doc|checklist|packet|file/.test(lower)) hits.push('DOCS-REQ');
  if (/sig|sign|9887|consent|exec/.test(lower)) hits.push('SIG-REQ');
  if (/form|ver|50059|50058|tic|rev/.test(lower)) hits.push('FORM-VER');
  if (/time|deadline|recert|notice|tracs|schedule/.test(lower)) hits.push('TIMELY');
  if (/income|limit|mtsp|ami|chfa|hud/.test(lower)) hits.push('INC-LIMIT');
  if (/match|recon|hotma|calc|verify/.test(lower)) hits.push('INC-MATCH');
  if (/conf|ocr|ai|threshold|qa/.test(lower)) hits.push('AI-CONF');
  return hits.length > 0 ? hits : ['DOCS-REQ'];
}

export function formatBytes(bytes: number): string {
  if (!bytes || bytes <= 0) return '—';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function getRequiredDocumentsForSubmission(
  program: GateProgram,
  certification: GateCertificationType
): GateDocumentKey[] {
  if (certification === 'move-out') {
    return ['consent'];
  }
  if (certification === 'interim') {
    return ['paystub', 'consent'];
  }
  const base: GateDocumentKey[] = ['paystub', 'consent', 'application'];
  if (
    program === 'LIHTC' ||
    program === 'HOME' ||
    program === 'CHFA' ||
    program === 'Mixed (S8 + LIHTC)' ||
    certification === 'annual' ||
    certification === 'move-in' ||
    certification === 'unit-transfer'
  ) {
    base.push('tic');
  }
  return Array.from(new Set(base));
}

function resolveDocsForRule(
  docs: RagDocumentRecord[],
  code: RagRuleCode,
  program: GateProgram
): {
  matched: RagDocumentRecord[];
  usesPlaceholder: boolean;
  labels: string[];
} {
  const activeDocs = docs.filter((d) => d.active && d.ruleCodes.includes(code));
  const programMatched = activeDocs.filter(
    (d) => d.program === 'All Programs' || d.program === program || (program === 'Mixed (S8 + LIHTC)' && (d.program === 'Section 8 (S8)' || d.program === 'LIHTC'))
  );
  const pool = programMatched.length > 0 ? programMatched : activeDocs;
  const hasVerified = pool.some((d) => d.status === 'verified');
  const hasUploaded = pool.some((d) => d.status === 'uploaded');
  return {
    matched: pool,
    usesPlaceholder: !hasVerified && !hasUploaded,
    labels: pool.map((d) =>
      d.status === 'placeholder'
        ? `${d.title} [VERIFY]`
        : `${d.fileName || d.title} (${d.status === 'verified' ? 'Verified' : 'Uploaded'})`
    ),
  };
}

function daysBetween(startIso: string, endIso: string): number | null {
  const start = Date.parse(`${startIso}T00:00:00Z`);
  const end = Date.parse(`${endIso}T00:00:00Z`);
  if (Number.isNaN(start) || Number.isNaN(end)) return null;
  return Math.round((end - start) / (1000 * 60 * 60 * 24));
}

export function evaluateComplianceGateSubmission(
  submission: ComplianceGateSubmission,
  ragDocs: RagDocumentRecord[]
): ComplianceGateEvaluation {
  const fileId = submission.fileId.trim() || `GATE-${Date.now().toString(36).toUpperCase().slice(-6)}`;
  const results: GateRuleResult[] = [];

  // 1. DOCS-REQ
  {
    const source = resolveDocsForRule(ragDocs, 'DOCS-REQ', submission.program);
    const required = getRequiredDocumentsForSubmission(submission.program, submission.certification);
    const missing = required.filter((k) => !submission.documentsPresent[k]);
    const status: GateCheckStatus =
      missing.length === 0 ? (source.usesPlaceholder ? 'WARNING' : 'PASS') : 'FAIL';
    results.push({
      code: 'DOCS-REQ',
      title: 'Required documents',
      status,
      finding:
        missing.length === 0
          ? source.usesPlaceholder
            ? `All ${required.length} baseline required document(s) checked (${required.map((k) => GATE_DOCUMENT_LABELS[k]).join(', ')}). Rule source is still a placeholder — verify against uploaded checklist.`
            : `All ${required.length} required document(s) present (${required.map((k) => GATE_DOCUMENT_LABELS[k]).join(', ')}).`
          : `Missing required document(s) for ${submission.program} (${submission.certification}): ${missing.map((k) => GATE_DOCUMENT_LABELS[k]).join(', ')}.`,
      remediation:
        missing.length > 0
          ? `Attach ${missing.map((k) => GATE_DOCUMENT_LABELS[k]).join(', ')} before releasing the file.`
          : source.usesPlaceholder
            ? 'Upload and verify your official document checklist in the Master RAG Library.'
            : undefined,
      sourceDocIds: source.matched.map((d) => d.id),
      sourceDocLabels: source.labels,
      usesPlaceholderRule: source.usesPlaceholder,
      isAiAssisted: false,
    });
  }

  // 2. SIG-REQ
  {
    const source = resolveDocsForRule(ragDocs, 'SIG-REQ', submission.program);
    const missingSigs: string[] = [];
    if (!submission.signatures.head_of_household) missingSigs.push('head of household');
    if (!submission.signatures.manager) missingSigs.push('manager');
    const missingDates = !submission.signatures.dates_present;
    let status: GateCheckStatus = 'PASS';
    let finding = 'Head of household and manager signatures and dates are confirmed.';
    let remediation: string | undefined;

    if (missingSigs.length > 0) {
      status = 'FAIL';
      finding = `Missing required signature(s): ${missingSigs.join(', ')}.`;
      remediation = `Obtain executed signature(s) for ${missingSigs.join(' and ')} prior to TRACS/agency submission (HUD 4350.3 ¶5-31.F).`;
    } else if (missingDates) {
      status = 'WARNING';
      finding = 'Signatures are checked, but execution dates were not confirmed.';
      remediation = 'Verify all signature blocks carry legible execution dates (and HUD-9887 covers all adults 18+).';
    } else if (source.usesPlaceholder) {
      status = 'WARNING';
      finding = 'Signatures and dates checked against placeholder rule. Verify against uploaded signature policy.';
      remediation = 'Upload and verify your signature requirements document in the Master RAG Library.';
    } else {
      finding = 'Head of household and manager signatures & dates confirmed (verify HUD-9887 for any member turning 18 before EIV use).';
    }

    results.push({
      code: 'SIG-REQ',
      title: 'Required signatures',
      status,
      finding,
      remediation,
      sourceDocIds: source.matched.map((d) => d.id),
      sourceDocLabels: source.labels,
      usesPlaceholderRule: source.usesPlaceholder,
      isAiAssisted: false,
    });
  }

  // 3. FORM-VER
  {
    const source = resolveDocsForRule(ragDocs, 'FORM-VER', submission.program);
    const versionEntered = submission.formVersion.trim();
    const isOutdated =
      versionEntered.length > 0 &&
      /(201\d|2020|2021|2022|2023|old|expired|draft)/i.test(versionEntered);
    const status: GateCheckStatus = !versionEntered
      ? 'WARNING'
      : isOutdated
        ? 'FAIL'
        : source.usesPlaceholder
          ? 'WARNING'
          : 'PASS';
    results.push({
      code: 'FORM-VER',
      title: 'Form version',
      status,
      finding: !versionEntered
        ? 'No form revision string supplied; unable to confirm against current OMB/agency form registry.'
        : isOutdated
          ? `Entered form version "${versionEntered}" appears outdated. Current baseline reference is ${DEFAULT_CURRENT_FORM_VERSION}.`
          : source.usesPlaceholder
            ? `Form version "${versionEntered}" noted. Verify against uploaded official form revision schedule.`
            : `Form version "${versionEntered}" matches active library guidance.`,
      remediation: isOutdated
        ? `Re-issue certification on current approved form (${DEFAULT_CURRENT_FORM_VERSION}).`
        : source.usesPlaceholder
          ? 'Upload current form revision list in the Master RAG Library.'
          : undefined,
      sourceDocIds: source.matched.map((d) => d.id),
      sourceDocLabels: source.labels,
      usesPlaceholderRule: source.usesPlaceholder,
      isAiAssisted: false,
    });
  }

  // 4. TIMELY
  {
    const source = resolveDocsForRule(ragDocs, 'TIMELY', submission.program);
    const diff = submission.dueDate && submission.submittedDate
      ? daysBetween(submission.submittedDate, submission.dueDate)
      : null;
    let status: GateCheckStatus = 'WARNING';
    let finding = 'Enter both due date and submission date to evaluate timeliness.';
    let remediation: string | undefined;

    if (diff !== null) {
      if (diff < 0) {
        status = 'FAIL';
        finding = `Overdue by ${Math.abs(diff)} day${Math.abs(diff) === 1 ? '' : 's'} (submitted ${submission.submittedDate}, due ${submission.dueDate}).`;
        remediation = 'Document late recertification reason, confirm 30-day rent notice, and review HUD-50059-A 60-day signature window (4350.3 ¶9-8.C).';
      } else if (diff < 15) {
        status = 'WARNING';
        finding = `Tight deadline buffer: ${diff} day${diff === 1 ? '' : 's'} remaining until due date (${submission.dueDate}).`;
        remediation = 'Prioritize manager sign-off and confirm supporting verifications are within 120 calendar days (4350.3 ¶5-17.B.1).';
      } else {
        status = source.usesPlaceholder ? 'WARNING' : 'PASS';
        finding = source.usesPlaceholder
          ? `Submitted ${diff} days before due date (${submission.dueDate}). Placeholder timing rule — verify 120/90/60-day notice milestones.`
          : `Timely: submitted ${diff} days before due date (${submission.dueDate}); keep verifications ≤ 120 days old.`;
      }
    }

    results.push({
      code: 'TIMELY',
      title: 'Timely recertification',
      status,
      finding,
      remediation,
      sourceDocIds: source.matched.map((d) => d.id),
      sourceDocLabels: source.labels,
      usesPlaceholderRule: source.usesPlaceholder,
      isAiAssisted: false,
    });
  }

  // 5. INC-LIMIT
  {
    const source = resolveDocsForRule(ragDocs, 'INC-LIMIT', submission.program);
    const hhSize = Math.min(8, Math.max(1, Math.round(submission.householdSize || 1)));
    const ceiling = PLACEHOLDER_INCOME_LIMITS_BY_HH_SIZE[submission.program][hhSize];
    let status: GateCheckStatus = 'WARNING';
    let finding = `Provide entered annual income to test against ${submission.program} limit (placeholder HH-${hhSize}: $${ceiling.toLocaleString()}).`;
    let remediation: string | undefined = 'Upload county MTSP / HUD income limit tables to replace placeholders.';

    if (submission.enteredIncome !== null && Number.isFinite(submission.enteredIncome)) {
      if (submission.enteredIncome > ceiling) {
        status = submission.certification === 'annual' ? 'WARNING' : 'FAIL';
        finding = `Annual income $${submission.enteredIncome.toLocaleString()} exceeds placeholder HH-${hhSize} limit of $${ceiling.toLocaleString()} for ${submission.program}${submission.certification === 'annual' ? ' (check 140% Next Available Unit rule for LIHTC recerts).' : '.'}`;
        remediation =
          submission.certification === 'annual'
            ? 'Review 140% NAU / over-income rule and verify actual county limit table.'
            : 'Household exceeds initial eligibility ceiling; verify source documents and county limits.';
      } else {
        status = source.usesPlaceholder ? 'WARNING' : 'PASS';
        finding = source.usesPlaceholder
          ? `Annual income $${submission.enteredIncome.toLocaleString()} is within placeholder HH-${hhSize} limit ($${ceiling.toLocaleString()}). Verify against uploaded county tables.`
          : `Annual income $${submission.enteredIncome.toLocaleString()} is within HH-${hhSize} limit ($${ceiling.toLocaleString()}).`;
        remediation = source.usesPlaceholder
          ? 'Upload verified HUD/CHFA county income tables in the Master RAG Library.'
          : undefined;
      }
    }

    results.push({
      code: 'INC-LIMIT',
      title: 'Income limit',
      status,
      finding,
      remediation,
      sourceDocIds: source.matched.map((d) => d.id),
      sourceDocLabels: source.labels,
      usesPlaceholderRule: source.usesPlaceholder,
      isAiAssisted: false,
    });
  }

  // 6. INC-MATCH (AI-assisted)
  {
    const source = resolveDocsForRule(ragDocs, 'INC-MATCH', submission.program);
    let status: GateCheckStatus = 'WARNING';
    let finding = 'Enter both reported income and source-document income to run reconciliation.';
    let remediation: string | undefined = 'Supply source-document income total from paystubs or verification forms.';

    if (
      submission.enteredIncome !== null &&
      submission.sourceDocIncome !== null &&
      Number.isFinite(submission.enteredIncome) &&
      Number.isFinite(submission.sourceDocIncome)
    ) {
      const variance = Math.abs(submission.enteredIncome - submission.sourceDocIncome);
      if (variance > 500) {
        status = 'FAIL';
        finding = `Income mismatch of $${variance.toLocaleString()} between entered ($${submission.enteredIncome.toLocaleString()}) and source docs ($${submission.sourceDocIncome.toLocaleString()}).`;
        remediation = 'Re-annualize paystubs/benefits and resolve variance before approval.';
      } else if (variance > 120) {
        status = 'WARNING';
        finding = `Minor income variance of $${variance.toLocaleString()} between entered and source docs — requires reviewer note.`;
        remediation = 'Document rounding or pay-frequency explanation in file notes.';
      } else {
        status = 'PASS';
        finding = `Entered income ($${submission.enteredIncome.toLocaleString()}) agrees with source documents ($${submission.sourceDocIncome.toLocaleString()}, Δ $${variance.toLocaleString()}).`;
        remediation = undefined;
      }
    }

    results.push({
      code: 'INC-MATCH',
      title: 'Income cross-check',
      status,
      finding,
      remediation,
      sourceDocIds: source.matched.map((d) => d.id),
      sourceDocLabels: source.labels,
      usesPlaceholderRule: source.usesPlaceholder,
      isAiAssisted: true,
    });
  }

  // 7. AI-CONF (AI-assisted)
  {
    const source = resolveDocsForRule(ragDocs, 'AI-CONF', submission.program);
    let status: GateCheckStatus = 'WARNING';
    let finding = `No extraction confidence score provided (default threshold: ${DEFAULT_AI_CONFIDENCE_THRESHOLD}%).`;
    let remediation: string | undefined = 'Confirm OCR/document extraction quality manually or attach a clearer scan.';

    if (submission.extractionConfidence !== null && Number.isFinite(submission.extractionConfidence)) {
      const conf = Math.min(100, Math.max(0, submission.extractionConfidence));
      if (conf < 75) {
        status = 'FAIL';
        finding = `Extraction confidence ${conf}% is below minimum cutoff (75%).`;
        remediation = 'Request legible source scans and complete manual data entry.';
      } else if (conf < DEFAULT_AI_CONFIDENCE_THRESHOLD) {
        status = 'WARNING';
        finding = `Extraction confidence ${conf}% is below target (${DEFAULT_AI_CONFIDENCE_THRESHOLD}%). Manual spot-check required.`;
        remediation = 'Have compliance reviewer verify highlighted fields against original PDFs.';
      } else {
        status = 'PASS';
        finding = `Extraction confidence ${conf}% meets the ${DEFAULT_AI_CONFIDENCE_THRESHOLD}% threshold.`;
        remediation = undefined;
      }
    }

    results.push({
      code: 'AI-CONF',
      title: 'Extraction confidence',
      status,
      finding,
      remediation,
      sourceDocIds: source.matched.map((d) => d.id),
      sourceDocLabels: source.labels,
      usesPlaceholderRule: source.usesPlaceholder,
      isAiAssisted: true,
    });
  }

  const failCount = results.filter((r) => r.status === 'FAIL').length;
  const warningCount = results.filter((r) => r.status === 'WARNING').length;
  const passCount = results.filter((r) => r.status === 'PASS').length;
  const overallStatus: GateCheckStatus =
    failCount > 0 ? 'FAIL' : warningCount > 0 ? 'WARNING' : 'PASS';

  return {
    id: `EVAL-${Date.now().toString(36).toUpperCase()}`,
    fileId,
    program: submission.program,
    certification: submission.certification,
    evaluatedAt: new Date().toISOString(),
    overallStatus,
    passCount,
    warningCount,
    failCount,
    results,
    submission: { ...submission, fileId },
  };
}
