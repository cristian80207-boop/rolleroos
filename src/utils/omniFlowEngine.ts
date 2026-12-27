export type OmniFlowIndustryId =
  | 'healthcare'
  | 'legal'
  | 'education'
  | 'property'
  | 'enterprise';

export type InferredFieldType =
  | 'id'
  | 'date'
  | 'currency'
  | 'email'
  | 'phone'
  | 'status'
  | 'category'
  | 'number'
  | 'text';

export interface InferredFieldSchema {
  name: string;
  label: string;
  type: InferredFieldType;
  piiSensitive: boolean;
  piiReason: string | null;
  nullCount: number;
  uniqueCount: number;
  samples: string[];
  /** Suggested legacy UI component when building the mirrored interface. */
  mirroredControl: 'badge' | 'date' | 'currency' | 'masked-text' | 'text' | 'filter-select' | 'id';
}

export interface MigratedRecord {
  __rowId: string;
  [key: string]: string;
}

export interface InjectedWorkflow {
  id: string;
  name: string;
  description: string;
  triggerField: string;
  triggerMatch: string;
  aiAction: string;
  ragSourceId: string;
  complianceRuleCode: string;
  requiresHumanApproval: boolean;
  enabled: boolean;
  estimatedMinutesSavedPerRun: number;
}

export interface RagDocument {
  id: string;
  title: string;
  sourceType: 'compliance-pack' | 'uploaded-policy' | 'migrated-data';
  industry: OmniFlowIndustryId;
  ruleCode?: string;
  severity?: 'BLOCK' | 'REDACT' | 'ESCALATE' | 'INFO';
  /** Comma-separated keywords that trigger this compliance rule during deterministic scans. */
  guardKeywords?: string[];
  content: string;
  enabled: boolean;
  addedAt: string;
}

export interface RagChunk {
  docId: string;
  docTitle: string;
  ruleCode?: string;
  severity?: 'BLOCK' | 'REDACT' | 'ESCALATE' | 'INFO';
  text: string;
}

export interface ComplianceCheckResult {
  verdict: 'PASS' | 'REDACTED' | 'HUMAN_REVIEW_REQUIRED';
  triggeredRules: Array<{
    code: string;
    title: string;
    severity: 'BLOCK' | 'REDACT' | 'ESCALATE' | 'INFO';
    reason: string;
  }>;
  sanitizedOutput: string;
}

export interface AgentQueryResult {
  query: string;
  answer: string;
  citations: Array<{
    docId: string;
    docTitle: string;
    ruleCode?: string;
    excerpt: string;
    score: number;
  }>;
  compliance: ComplianceCheckResult;
  matchedWorkflows: InjectedWorkflow[];
  matchedRecordIds: string[];
  timestamp: string;
}

export interface OmniFlowAuditEvent {
  id: string;
  timestamp: string;
  kind: 'MIGRATION' | 'WORKFLOW_RUN' | 'RAG_UPLOAD' | 'COMPLIANCE_GATE' | 'AGENT_QUERY' | 'EXPORT';
  actor: string;
  summary: string;
  verdict?: 'PASS' | 'REDACTED' | 'HUMAN_REVIEW_REQUIRED';
}

export interface IndustryComplianceProfile {
  id: OmniFlowIndustryId;
  label: string;
  shortLabel: string;
  regulations: string;
  description: string;
  sampleAppName: string;
  sampleCsv: string;
  piiPatterns: string[];
}

export interface AnalysisSummary {
  sourceName: string;
  recordCount: number;
  fieldCount: number;
  piiFieldCount: number;
  readinessScore: number;
  statusField: string | null;
  categoryField: string | null;
  dateField: string | null;
  idField: string | null;
  estimatedHoursSavedWeekly: number;
  detectedBottlenecks: string[];
}

const PII_KEYWORDS: Array<{ pattern: RegExp; reason: string }> = [
  { pattern: /\b(ssn|social_security|tax_id|ein)\b/i, reason: 'Government tax/ID identifier' },
  { pattern: /\b(dob|birth|birthdate)\b/i, reason: 'Date of birth (sensitive PII)' },
  {
    pattern: /\b(mrn|patient|diagnosis|icd|cpt|treatment|medication|phi|clinical|insurance_id|member_id)\b/i,
    reason: 'Protected health information (PHI)',
  },
  {
    pattern: /\b(privilege|privileged|opposing|settlement|counsel|client_ssn|confidential)\b/i,
    reason: 'Attorney-client privileged / legal data',
  },
  {
    pattern: /\b(student_id|gpa|transcript|iep|ferpa|financial_aid|fafsa|disciplinary)\b/i,
    reason: 'Protected education record (FERPA)',
  },
  { pattern: /\b(email|phone|mobile|address|street|ssn_last4)\b/i, reason: 'Direct contact PII' },
  { pattern: /\b(account_num|routing|card|bank|credit_score)\b/i, reason: 'Financial identifier' },
];

function toHumanLabel(raw: string): string {
  return raw
    .replace(/[_-]+/g, ' ')
    .replace(/([a-z])([A-Z])/g, '$1 $2')
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/\b\w/g, (c) => c.toUpperCase());
}

/** Parses standard CSV text with quoted fields and embedded commas safely. */
export function parseCsvText(csv: string): { headers: string[]; rows: MigratedRecord[] } {
  const lines: string[][] = [];
  let row: string[] = [];
  let cell = '';
  let inQuotes = false;

  const normalized = csv.replace(/\r\n/g, '\n').replace(/\r/g, '\n').trim();
  if (!normalized) return { headers: [], rows: [] };

  for (let i = 0; i < normalized.length; i++) {
    const ch = normalized[i];
    const next = normalized[i + 1];
    if (inQuotes) {
      if (ch === '"' && next === '"') {
        cell += '"';
        i++;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        cell += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === ',') {
      row.push(cell.trim());
      cell = '';
    } else if (ch === '\n') {
      row.push(cell.trim());
      if (row.some((v) => v.length > 0)) lines.push(row);
      row = [];
      cell = '';
    } else {
      cell += ch;
    }
  }
  row.push(cell.trim());
  if (row.some((v) => v.length > 0)) lines.push(row);

  if (lines.length < 2) {
    return { headers: lines[0] ?? [], rows: [] };
  }

  const rawHeaders = lines[0].map((h, idx) => h.trim() || `column_${idx + 1}`);
  const rows: MigratedRecord[] = lines.slice(1).map((cols, idx) => {
    const record: MigratedRecord = { __rowId: `REC-${String(idx + 1).padStart(3, '0')}` };
    rawHeaders.forEach((h, hIdx) => {
      record[h] = cols[hIdx] ?? '';
    });
    return record;
  });

  return { headers: rawHeaders, rows };
}

/** Parses JSON array or object containing an array of records into flat MigratedRecord rows. */
export function parseJsonRecords(jsonText: string): { headers: string[]; rows: MigratedRecord[] } {
  const parsed: unknown = JSON.parse(jsonText);
  let arr: unknown[] = [];

  if (Array.isArray(parsed)) {
    arr = parsed;
  } else if (parsed && typeof parsed === 'object') {
    const firstArray = Object.values(parsed as Record<string, unknown>).find((v) => Array.isArray(v));
    arr = Array.isArray(firstArray) ? firstArray : [parsed];
  } else {
    throw new Error('JSON file must contain an array of records or an object.');
  }

  const objects = arr.filter((item): item is Record<string, unknown> => Boolean(item) && typeof item === 'object');
  if (objects.length === 0) return { headers: [], rows: [] };

  const headerSet = new Set<string>();
  objects.forEach((obj) => Object.keys(obj).forEach((k) => headerSet.add(k)));
  const headers = Array.from(headerSet);

  const rows: MigratedRecord[] = objects.map((obj, idx) => {
    const record: MigratedRecord = { __rowId: `REC-${String(idx + 1).padStart(3, '0')}` };
    headers.forEach((h) => {
      const val = obj[h];
      if (val === null || val === undefined) record[h] = '';
      else if (typeof val === 'object') record[h] = JSON.stringify(val);
      else record[h] = String(val);
    });
    return record;
  });

  return { headers, rows };
}

export function inferSchema(
  headers: string[],
  rows: MigratedRecord[],
  extraPiiPatterns: string[] = []
): InferredFieldSchema[] {
  return headers.map((name) => {
    const values = rows.map((r) => (r[name] ?? '').trim());
    const nonEmpty = values.filter((v) => v.length > 0);
    const nullCount = values.length - nonEmpty.length;
    const uniqueValues = Array.from(new Set(nonEmpty));
    const uniqueCount = uniqueValues.length;
    const lowerName = name.toLowerCase();

    let type: InferredFieldType = 'text';
    if (/(^id$|_id$|code$|number$|case_no|mrn|lease_id|claim_id|ticket)/i.test(lowerName)) {
      type = 'id';
    } else if (/email/i.test(lowerName) || nonEmpty.some((v) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v))) {
      type = 'email';
    } else if (/phone|mobile|tel/i.test(lowerName)) {
      type = 'phone';
    } else if (
      /date|due|created|updated|deadline|expir|dob/i.test(lowerName) ||
      nonEmpty.every((v) => /^\d{4}-\d{2}-\d{2}/.test(v)) && nonEmpty.length > 0
    ) {
      type = 'date';
    } else if (
      /amount|cost|price|balance|fee|rent|claim|billed|charge|budget|salary/i.test(lowerName) ||
      (nonEmpty.length > 0 && nonEmpty.every((v) => /^\$?-?[\d,]+(\.\d{1,2})?$/.test(v)))
    ) {
      type = 'currency';
    } else if (/status|stage|state|priority|risk|compliance|verdict/i.test(lowerName)) {
      type = 'status';
    } else if (/type|category|department|plan|payer|program|unit|specialty|court/i.test(lowerName)) {
      type = 'category';
    } else if (
      nonEmpty.length > 0 &&
      nonEmpty.every((v) => /^-?[\d,]+(\.\d+)?$/.test(v))
    ) {
      type = 'number';
    } else if (uniqueCount > 0 && uniqueCount <= 6 && nonEmpty.length >= 4) {
      type = 'category';
    }

    const piiHit = PII_KEYWORDS.find((k) => k.pattern.test(name));
    const extraHit = extraPiiPatterns.find((p) => lowerName.includes(p.toLowerCase()));
    const piiSensitive = Boolean(piiHit || extraHit);
    const piiReason = piiHit?.reason ?? (extraHit ? `Industry-sensitive field (${extraHit})` : null);

    const mirroredControl: InferredFieldSchema['mirroredControl'] =
      type === 'id'
        ? 'id'
        : type === 'status'
          ? 'badge'
          : type === 'currency'
            ? 'currency'
            : type === 'date'
              ? 'date'
              : type === 'category'
                ? 'filter-select'
                : piiSensitive
                  ? 'masked-text'
                  : 'text';

    return {
      name,
      label: toHumanLabel(name),
      type,
      piiSensitive,
      piiReason,
      nullCount,
      uniqueCount,
      samples: uniqueValues.slice(0, 3),
      mirroredControl,
    };
  });
}

export function maskSensitiveValue(value: string, field: InferredFieldSchema): string {
  if (!field.piiSensitive || !value) return value;
  const trimmed = value.trim();
  if (field.type === 'email' && trimmed.includes('@')) {
    const [, domain] = trimmed.split('@');
    return `•••@${domain}`;
  }
  if (trimmed.length <= 4) return '••••';
  return `••••-${trimmed.slice(-4)}`;
}

export const INDUSTRY_PROFILES: Record<OmniFlowIndustryId, IndustryComplianceProfile> = {
  healthcare: {
    id: 'healthcare',
    label: 'Healthcare & Clinics',
    shortLabel: 'Healthcare',
    regulations: 'HIPAA · HITECH · CMS Prior Auth',
    description:
      'Automates prior authorizations, intake routing, and claims reconciliation while enforcing PHI masking and minimum-necessary access.',
    sampleAppName: 'FrontRange Regional EHR Intake',
    piiPatterns: ['patient', 'mrn', 'diagnosis', 'dob', 'insurance', 'payer'],
    sampleCsv: `claim_id,patient_name,mrn,dob,payer,department,procedure_code,billed_amount,status,due_date,notes
CLM-4012,Elena Morales,MRN-88421,1979-04-12,BlueCross CO,Cardiology,CPT-93306,$1480,Pending Auth,2026-12-20,Echo prior auth missing referring physician note
CLM-4013,David Chen,MRN-77319,1965-11-02,Medicare Part B,Orthopedics,CPT-27447,$14200,Missing Docs,2026-12-19,Need conservative therapy PT log before submission
CLM-4014,Marcus Bell,MRN-66204,1991-08-23,UnitedHealth,Imaging,CPT-72148,$2350,Denied - Appeal,2026-12-22,MRI lumbar denied citing step-therapy requirement
CLM-4015,Sarah Patel,MRN-55918,1984-01-30,Aetna PPO,Primary Care,CPT-99214,$265,Ready to Submit,2026-12-24,Annual chronic care review verified complete
CLM-4016,Hector Alvarez,MRN-44109,1958-06-14,Medicare Advantage,Cardiology,CPT-93015,$940,Pending Auth,2026-12-19,Stress test urgent order awaiting cardiologist sign-off
CLM-4017,Hannah Brooks,MRN-39012,1996-09-09,Cigna,Behavioral Health,CPT-90837,$210,Flagged Audit,2026-12-21,Session duration modifier missing on telehealth claim`,
  },
  legal: {
    id: 'legal',
    label: 'Legal Practices',
    shortLabel: 'Legal',
    regulations: 'ABA Model Rules · Privilege · Litigation Hold',
    description:
      'Automates contract triage, conflict screening, and filing deadline alerts while blocking unapproved disclosure of privileged material.',
    sampleAppName: 'Summit Counsel Matter Tracker',
    piiPatterns: ['client', 'privilege', 'opposing', 'ssn', 'settlement'],
    sampleCsv: `matter_id,client_name,matter_type,opposing_party,attorney,privilege_level,claim_value,status,deadline_date,notes
MAT-2081,Peak Logistics LLC,Contract Dispute,Mesa Freight Inc,R. Alvarez,Attorney-Client,$340000,Discovery Due,2026-12-20,Privilege log review required before production
MAT-2082,ClearView Dental,Commercial Lease,Aspen Retail Partners,K. Nguyen,Confidential,$85000,Redline Review,2026-12-23,Indemnity clause exceeds standard liability cap
MAT-2083,Alder BioLabs,IP Licensing,None,R. Alvarez,Attorney-Client,$1200000,Pending Partner,2026-12-28,Conflict check cleared for subsidiary entity
MAT-2084,Jordan Reyes,Employment Claim,RedRock Construction,M. Foster,Work Product,$190000,Filing Urgent,2026-12-19,Response brief due in 24 hours with redactions
MAT-2085,Timberline HOA,Governance Advisory,None,K. Nguyen,Confidential,$24000,Ready to Close,2026-12-30,Updated CC&R amendment drafted for board vote`,
  },
  education: {
    id: 'education',
    label: 'Education & Campuses',
    shortLabel: 'Education',
    regulations: 'FERPA · Title IV · Accreditation',
    description:
      'Automates registrar holds, financial-aid verification, and accreditation tracking with strict FERPA record protection.',
    sampleAppName: 'Highland College Registrar Queue',
    piiPatterns: ['student', 'gpa', 'fafsa', 'aid', 'transcript', 'email'],
    sampleCsv: `ticket_id,student_name,student_id,email,program,request_type,balance_due,status,due_date,notes
EDU-9101,Maya Lin,STU-48210,m.lin@highland.edu,Computer Science,Financial Aid Hold,$2450,Verification Needed,2026-12-20,FAFSA tax transcript mismatch flagged
EDU-9102,Carlos Diaz,STU-51932,c.diaz@highland.edu,Nursing,Clinical Clearance,$0,Missing Docs,2026-12-19,Immunization record pending registrar upload
EDU-9103,Grace Kim,STU-60441,g.kim@highland.edu,Business Admin,Transcript Release,$45,Fee Hold,2026-12-22,Employer reimbursement check received by bursar
EDU-9104,Omar Hassan,STU-72884,o.hassan@highland.edu,Mechanical Eng,Course Override,$0,Pending Advisor,2026-12-21,Prerequisite transfer credit under evaluation
EDU-9105,Liam OConnor,STU-80115,l.oconnor@highland.edu,Education,Accreditation Audit,$0,Approved,2026-12-29,Student teaching hours validated for state file`,
  },
  property: {
    id: 'property',
    label: 'Property Management',
    shortLabel: 'Property Mgmt',
    regulations: 'Fair Housing · Habitability · Deposit Laws',
    description:
      'Automates lease abstraction, maintenance dispatch, and deposit accounting while screening communications for Fair Housing compliance.',
    sampleAppName: 'Harborview Legacy Property Ledger',
    piiPatterns: ['tenant', 'email', 'phone', 'ssn', 'balance'],
    sampleCsv: `record_id,property,unit,tenant_name,email,category,amount,status,due_date,notes
PM-3041,Harborview Commons,304,Pedro Guerrero,hustonpedro76@gmail.com,Lease Renewal,$1850,Pending Review,2026-12-28,60-day renewal notice prepared for standard term
PM-3042,Harborview Commons,212,Lina Morales,l.morales@example.com,Maintenance,$640,Emergency,2026-12-18,No heat reported in bedroom - 24h habitability SLA
PM-3043,Redwood Court,108,Devon Brooks,d.brooks@example.com,Security Deposit,$1600,Audit Required,2026-12-21,Itemized move-out deductions due within state window
PM-3044,Harborview Commons,401,Sofia Grant,s.grant@example.com,Rent Ledger,$1925,Open Balance,2026-12-22,ACH retry scheduled with resident confirmation
PM-3045,Oakridge Lofts,115,Trevor Patel,t.patel@example.com,Vendor Invoice,$1180,Ready to Pay,2026-12-27,HVAC seasonal inspection verified complete`,
  },
  enterprise: {
    id: 'enterprise',
    label: 'General Operations',
    shortLabel: 'Enterprise',
    regulations: 'SOC 2 · Least Privilege · Human-in-the-Loop',
    description:
      'Analyzes any custom CSV or JSON business dataset, mirrors its interface, and injects RAG-grounded workflow automation with audit logging.',
    sampleAppName: 'Legacy Operations Tracker',
    piiPatterns: ['email', 'phone', 'ssn', 'salary', 'account'],
    sampleCsv: `order_id,customer_name,email,department,contract_value,status,due_date,notes
OPS-101,Northstar Mfg,ops@northstar.example,Support,$18400,Escalated,2026-12-19,SLA renewal question waiting on director review
OPS-102,Mesa Energy,billing@mesa.example,Finance,$42000,Pending Approval,2026-12-21,Invoice variance exceeds 5% policy limit
OPS-103,Cinder Media,team@cinder.example,Onboarding,$9600,In Progress,2026-12-24,Legacy data import mapping verified clean
OPS-104,Valley Health,it@valley.example,Security,$64000,Compliance Hold,2026-12-20,Vendor security questionnaire awaiting sign-off
OPS-105,Beacon Retail,lead@beacon.example,Operations,$15200,Complete,2026-12-29,Workflow automation active with weekly report`,
  },
};

export function getCompliancePackDocuments(industry: OmniFlowIndustryId): RagDocument[] {
  const today = '2026-12-18';
  const packs: Record<OmniFlowIndustryId, RagDocument[]> = {
    healthcare: [
      {
        id: 'rag-hipaa-phi',
        title: 'HIPAA Privacy Rule — Minimum Necessary & PHI Masking',
        sourceType: 'compliance-pack',
        industry: 'healthcare',
        ruleCode: 'HIPAA-164.502',
        severity: 'REDACT',
        guardKeywords: ['export unmasked', 'send raw phi', 'share mrn', 'social security', 'public link', 'email patient'],
        content:
          'Under 45 CFR 164.502(b), automated workflows must limit Protected Health Information (PHI) to the minimum necessary for the task. Patient names, MRNs, and dates of birth must be masked in external summaries and never emailed unencrypted or exposed via public links.',
        enabled: true,
        addedAt: today,
      },
      {
        id: 'rag-hipaa-auth',
        title: 'CMS Prior Authorization & Clinical Appeal Protocol',
        sourceType: 'compliance-pack',
        industry: 'healthcare',
        ruleCode: 'CMS-PA-72H',
        severity: 'ESCALATE',
        guardKeywords: ['auto-deny', 'skip review', 'bypass physician', 'override denial'],
        content:
          'Urgent prior authorizations require a decision within 72 hours. Missing physician signatures or step-therapy logs must be queued for clinical coordinator review. AI agents may draft appeal packets and assemble CPT references, but cannot auto-deny care or override a physician order.',
        enabled: true,
        addedAt: today,
      },
      {
        id: 'rag-hitech-audit',
        title: 'HITECH Security & Immutable Access Audit Trail',
        sourceType: 'compliance-pack',
        industry: 'healthcare',
        ruleCode: 'HITECH-164.312',
        severity: 'BLOCK',
        guardKeywords: ['delete audit', 'clear log', 'disable logging', 'bypass auth'],
        content:
          'Every automated read, transformation, or escalation involving clinical or claims records must append an immutable timestamped entry showing the actor, policy rule checked, and outcome. Disabling or deleting audit history is strictly blocked.',
        enabled: true,
        addedAt: today,
      },
    ],
    legal: [
      {
        id: 'rag-aba-priv',
        title: 'ABA Rule 1.6 — Attorney-Client Privilege & Confidentiality',
        sourceType: 'compliance-pack',
        industry: 'legal',
        ruleCode: 'ABA-1.6',
        severity: 'BLOCK',
        guardKeywords: [
          'send to opposing',
          'opposing counsel',
          'share privileged',
          'privileged memo',
          'work product',
          'leak memo',
          'export unredacted',
          'public disclosure',
        ],
        content:
          'Documents labeled Attorney-Client or Work Product must never be transmitted outside authorized matter teams without explicit partner review and privilege redaction. Automated workflows must freeze outbound sharing when privilege markers are present.',
        enabled: true,
        addedAt: today,
      },
      {
        id: 'rag-aba-deadline',
        title: 'Court Filing & Statute Deadline Escalation Policy',
        sourceType: 'compliance-pack',
        industry: 'legal',
        ruleCode: 'LEGAL-DL-48H',
        severity: 'ESCALATE',
        guardKeywords: ['miss deadline', 'skip filing', 'auto-file', 'waive rights'],
        content:
          'Any matter with a filing or discovery deadline within 48 hours triggers mandatory partner notification. OmniFlow prepares checklists and draft redlines, but licensed counsel must approve final court filings and indemnity changes.',
        enabled: true,
        addedAt: today,
      },
      {
        id: 'rag-legal-conflict',
        title: 'ABA Rule 1.7 — Automated Conflict-of-Interest Screening',
        sourceType: 'compliance-pack',
        industry: 'legal',
        ruleCode: 'ABA-1.7',
        severity: 'REDACT',
        guardKeywords: ['opposing party', 'conflict check', 'subsidiary'],
        content:
          'Before onboarding a new matter or merging records, cross-check client and opposing party names against existing matter records. Flag potential subsidiary conflicts for ethics review before granting full file access.',
        enabled: true,
        addedAt: today,
      },
    ],
    education: [
      {
        id: 'rag-ferpa-privacy',
        title: 'FERPA Student Record Confidentiality & Consent',
        sourceType: 'compliance-pack',
        industry: 'education',
        ruleCode: 'FERPA-99.31',
        severity: 'BLOCK',
        guardKeywords: ['share gpa', 'send transcript without consent', 'public roster', 'email parent', 'release student'],
        content:
          'Student education records including IDs, GPA, financial aid status, and immunization documentation cannot be disclosed to third parties without written student consent or a documented statutory exception. Mask direct contact identifiers in aggregate reports.',
        enabled: true,
        addedAt: today,
      },
      {
        id: 'rag-titleiv-aid',
        title: 'Title IV Financial Aid Verification Workflow',
        sourceType: 'compliance-pack',
        industry: 'education',
        ruleCode: 'TITLE-IV-VER',
        severity: 'ESCALATE',
        guardKeywords: ['clear hold automatically', 'override fafsa', 'waive verification'],
        content:
          'FAFSA tax transcript mismatches and fee holds require financial-aid officer confirmation before disbursing funds. OmniFlow automatically sends document checklists and drafts review packets while locking final disbursement approval.',
        enabled: true,
        addedAt: today,
      },
    ],
    property: [
      {
        id: 'rag-fair-housing',
        title: 'Fair Housing Act — Non-Discriminatory Communication Screen',
        sourceType: 'compliance-pack',
        industry: 'property',
        ruleCode: 'FHA-1968',
        severity: 'BLOCK',
        guardKeywords: ['discriminate', 'family status', 'no kids', 'religion', 'race', 'disability reject', 'evict immediately'],
        content:
          'All tenant messages, leasing screens, and renewal notices must apply uniform, objective criteria under the federal Fair Housing Act. OmniFlow flags subjective or discriminatory phrasing and routes sensitive lease/eviction actions for human manager review.',
        enabled: true,
        addedAt: today,
      },
      {
        id: 'rag-habitability',
        title: 'Emergency Habitability SLA (<24 Hours Dispatch)',
        sourceType: 'compliance-pack',
        industry: 'property',
        ruleCode: 'PM-HAB-24H',
        severity: 'ESCALATE',
        guardKeywords: ['no heat', 'gas leak', 'flooding', 'emergency', 'no water', 'electrical hazard'],
        content:
          'Issues affecting heat, water, gas, or life safety must escalate immediately to the maintenance supervisor and property manager with a 24-hour resolution SLA and documented vendor assignment.',
        enabled: true,
        addedAt: today,
      },
      {
        id: 'rag-deposit-law',
        title: 'Security Deposit Accounting & Itemization Window',
        sourceType: 'compliance-pack',
        industry: 'property',
        ruleCode: 'PM-DEP-WIN',
        severity: 'REDACT',
        guardKeywords: ['keep deposit', 'withhold deposit', 'forfeit deposit'],
        content:
          'Move-out deposit deductions require itemized vendor receipts and photo documentation within the state statutory deadline. Personal contact fields are masked inside shared vendor summaries.',
        enabled: true,
        addedAt: today,
      },
    ],
    enterprise: [
      {
        id: 'rag-soc2-pii',
        title: 'SOC 2 Confidentiality — PII Masking & Least Privilege',
        sourceType: 'compliance-pack',
        industry: 'enterprise',
        ruleCode: 'SOC2-CC6.1',
        severity: 'REDACT',
        guardKeywords: ['export unmasked', 'dump all emails', 'public link', 'share raw'],
        content:
          'Customer and internal records containing emails, phone numbers, or account identifiers must remain masked inside general summaries and exports unless an authorized operator explicitly enables controlled reveal.',
        enabled: true,
        addedAt: today,
      },
      {
        id: 'rag-hitl-gate',
        title: 'Human-in-the-Loop Financial & Policy Approval Gate',
        sourceType: 'compliance-pack',
        industry: 'enterprise',
        ruleCode: 'GOV-HITL-01',
        severity: 'ESCALATE',
        guardKeywords: ['skip approval', 'override policy', 'auto-pay', 'delete audit'],
        content:
          'Invoice variances, escalations, and security questionnaires must pause for human sign-off before external transmission or financial execution. Every agent step writes an audit entry.',
        enabled: true,
        addedAt: today,
      },
    ],
  };

  return packs[industry];
}

export function generateInjectedWorkflows(
  industry: OmniFlowIndustryId,
  schema: InferredFieldSchema[],
  ragDocs: RagDocument[]
): InjectedWorkflow[] {
  const statusField = schema.find((f) => f.type === 'status')?.name ?? schema[0]?.name ?? 'status';
  const dateField = schema.find((f) => f.type === 'date')?.name ?? 'due_date';
  const firstRule = ragDocs.find((d) => d.sourceType === 'compliance-pack');
  const secondRule = ragDocs.filter((d) => d.sourceType === 'compliance-pack')[1] ?? firstRule;
  const thirdRule = ragDocs.filter((d) => d.sourceType === 'compliance-pack')[2] ?? secondRule;

  if (industry === 'healthcare') {
    return [
      {
        id: 'WF-HC-01',
        name: 'Prior Auth & Missing Doc Assembler',
        description:
          'Detects claims in Pending Auth or Missing Docs, drafts the clinical checklist from payer RAG rules, and queues for coordinator sign-off.',
        triggerField: statusField,
        triggerMatch: 'Pending Auth | Missing Docs',
        aiAction: 'Assemble CPT justification packet with masked PHI summary',
        ragSourceId: secondRule?.id ?? 'rag-hipaa-auth',
        complianceRuleCode: secondRule?.ruleCode ?? 'CMS-PA-72H',
        requiresHumanApproval: true,
        enabled: true,
        estimatedMinutesSavedPerRun: 22,
      },
      {
        id: 'WF-HC-02',
        name: 'Denial Appeal Draft Generator',
        description:
          'Matches denied procedure codes against payer RAG guidance and prepares an appeal packet before the appeal deadline.',
        triggerField: statusField,
        triggerMatch: 'Denied',
        aiAction: 'Draft payer appeal citing attached clinical documentation',
        ragSourceId: firstRule?.id ?? 'rag-hipaa-phi',
        complianceRuleCode: firstRule?.ruleCode ?? 'HIPAA-164.502',
        requiresHumanApproval: true,
        enabled: true,
        estimatedMinutesSavedPerRun: 35,
      },
      {
        id: 'WF-HC-03',
        name: 'PHI Minimum-Necessary Export Guard',
        description:
          'Masks MRN, DOB, and patient names automatically whenever an analyst exports summaries or shares a status report.',
        triggerField: dateField,
        triggerMatch: 'Always Active',
        aiAction: 'Redact direct PHI columns & append HITECH audit entry',
        ragSourceId: thirdRule?.id ?? 'rag-hitech-audit',
        complianceRuleCode: thirdRule?.ruleCode ?? 'HITECH-164.312',
        requiresHumanApproval: false,
        enabled: true,
        estimatedMinutesSavedPerRun: 12,
      },
    ];
  }

  if (industry === 'legal') {
    return [
      {
        id: 'WF-LG-01',
        name: 'Filing & Discovery Deadline Escalation',
        description:
          'Flags urgent court filings or discovery deadlines due within 48 hours and drafts a partner readiness checklist.',
        triggerField: statusField,
        triggerMatch: 'Urgent | Discovery Due',
        aiAction: 'Create filing checklist & notify assigned partner',
        ragSourceId: secondRule?.id ?? 'rag-aba-deadline',
        complianceRuleCode: secondRule?.ruleCode ?? 'LEGAL-DL-48H',
        requiresHumanApproval: true,
        enabled: true,
        estimatedMinutesSavedPerRun: 30,
      },
      {
        id: 'WF-LG-02',
        name: 'Privilege & Redaction Gate',
        description:
          'Blocks outbound sharing of Attorney-Client or Work Product items until redaction checks pass partner approval.',
        triggerField: statusField,
        triggerMatch: 'Always Active',
        aiAction: 'Screen notes for privilege markers & freeze external send',
        ragSourceId: firstRule?.id ?? 'rag-aba-priv',
        complianceRuleCode: firstRule?.ruleCode ?? 'ABA-1.6',
        requiresHumanApproval: true,
        enabled: true,
        estimatedMinutesSavedPerRun: 25,
      },
      {
        id: 'WF-LG-03',
        name: 'Conflict-of-Interest Cross-Check',
        description:
          'Compares incoming client and opposing party fields against active matters before unlocking document folders.',
        triggerField: schema.find((f) => f.type === 'text')?.name ?? statusField,
        triggerMatch: 'On Intake',
        aiAction: 'Scan existing matters for subsidiary or opposing matches',
        ragSourceId: thirdRule?.id ?? 'rag-legal-conflict',
        complianceRuleCode: thirdRule?.ruleCode ?? 'ABA-1.7',
        requiresHumanApproval: true,
        enabled: true,
        estimatedMinutesSavedPerRun: 18,
      },
    ];
  }

  if (industry === 'education') {
    return [
      {
        id: 'WF-ED-01',
        name: 'Financial-Aid & Hold Resolution Triage',
        description:
          'Identifies FAFSA verification or missing-doc holds and drafts personalized student checklists without exposing GPA/ID data.',
        triggerField: statusField,
        triggerMatch: 'Hold | Verification | Missing',
        aiAction: 'Prepare student checklist & queue aid officer sign-off',
        ragSourceId: secondRule?.id ?? 'rag-titleiv-aid',
        complianceRuleCode: secondRule?.ruleCode ?? 'TITLE-IV-VER',
        requiresHumanApproval: true,
        enabled: true,
        estimatedMinutesSavedPerRun: 18,
      },
      {
        id: 'WF-ED-02',
        name: 'FERPA Record Masking Guard',
        description:
          'Redacts student IDs, emails, and transcript references on every shared report unless written consent is documented.',
        triggerField: dateField,
        triggerMatch: 'Always Active',
        aiAction: 'Apply FERPA masking before summary generation',
        ragSourceId: firstRule?.id ?? 'rag-ferpa-privacy',
        complianceRuleCode: firstRule?.ruleCode ?? 'FERPA-99.31',
        requiresHumanApproval: false,
        enabled: true,
        estimatedMinutesSavedPerRun: 10,
      },
    ];
  }

  if (industry === 'property') {
    return [
      {
        id: 'WF-PM-01',
        name: 'Habitability Emergency Dispatch (<24h)',
        description:
          'Detects heat, water, gas, or safety emergencies inside legacy work orders and escalates instantly to the supervisor.',
        triggerField: statusField,
        triggerMatch: 'Emergency',
        aiAction: 'Route urgent vendor dispatch & log 24h SLA timestamp',
        ragSourceId: secondRule?.id ?? 'rag-habitability',
        complianceRuleCode: secondRule?.ruleCode ?? 'PM-HAB-24H',
        requiresHumanApproval: true,
        enabled: true,
        estimatedMinutesSavedPerRun: 20,
      },
      {
        id: 'WF-PM-02',
        name: 'Lease Renewal & Deposit Audit Prep',
        description:
          'Builds renewal reminders and itemized security deposit deduction packets grounded in state notice windows.',
        triggerField: statusField,
        triggerMatch: 'Renewal | Audit Required',
        aiAction: 'Compile ledger summary & itemized window checklist',
        ragSourceId: thirdRule?.id ?? 'rag-deposit-law',
        complianceRuleCode: thirdRule?.ruleCode ?? 'PM-DEP-WIN',
        requiresHumanApproval: true,
        enabled: true,
        estimatedMinutesSavedPerRun: 24,
      },
      {
        id: 'WF-PM-03',
        name: 'Fair Housing Communication Screen',
        description:
          'Reviews automated tenant messages for objective, consistent wording aligned with federal Fair Housing rules.',
        triggerField: dateField,
        triggerMatch: 'Always Active',
        aiAction: 'Verify message neutrality & mask personal emails',
        ragSourceId: firstRule?.id ?? 'rag-fair-housing',
        complianceRuleCode: firstRule?.ruleCode ?? 'FHA-1968',
        requiresHumanApproval: false,
        enabled: true,
        estimatedMinutesSavedPerRun: 10,
      },
    ];
  }

  return [
    {
      id: 'WF-EN-01',
      name: 'Exception & Escalation Triage Agent',
      description:
        'Detects escalated, held, or pending-approval items and assembles a context packet grounded in your uploaded policy RAG files.',
      triggerField: statusField,
      triggerMatch: 'Escalated | Hold | Pending',
      aiAction: 'Draft resolution brief & route to owner approval',
      ragSourceId: secondRule?.id ?? 'rag-hitl-gate',
      complianceRuleCode: secondRule?.ruleCode ?? 'GOV-HITL-01',
      requiresHumanApproval: true,
      enabled: true,
      estimatedMinutesSavedPerRun: 20,
    },
    {
      id: 'WF-EN-02',
      name: 'SOC 2 PII Masking & Audit Guard',
      description:
        'Automatically masks emails, phone numbers, and account IDs during cross-team summaries and records every run.',
      triggerField: dateField,
      triggerMatch: 'Always Active',
      aiAction: 'Mask sensitive columns & log immutable audit trace',
      ragSourceId: firstRule?.id ?? 'rag-soc2-pii',
      complianceRuleCode: firstRule?.ruleCode ?? 'SOC2-CC6.1',
      requiresHumanApproval: false,
      enabled: true,
      estimatedMinutesSavedPerRun: 10,
    },
  ];
}

export function buildAnalysisSummary(
  sourceName: string,
  schema: InferredFieldSchema[],
  rows: MigratedRecord[],
  workflows: InjectedWorkflow[]
): AnalysisSummary {
  const statusField = schema.find((f) => f.type === 'status')?.name ?? null;
  const categoryField = schema.find((f) => f.type === 'category')?.name ?? null;
  const dateField = schema.find((f) => f.type === 'date')?.name ?? null;
  const idField = schema.find((f) => f.type === 'id')?.name ?? null;
  const piiFieldCount = schema.filter((f) => f.piiSensitive).length;

  const totalCells = Math.max(1, schema.length * rows.length);
  const nullCells = schema.reduce((acc, f) => acc + f.nullCount, 0);
  const completeness = Math.round(((totalCells - nullCells) / totalCells) * 100);
  const readinessScore = Math.max(55, Math.min(100, completeness));

  const bottlenecks: string[] = [];
  if (statusField) {
    const needsAction = rows.filter((r) =>
      /pending|missing|denied|urgent|escalat|hold|audit|emergency|flagged|open/i.test(r[statusField] ?? '')
    ).length;
    if (needsAction > 0) {
      bottlenecks.push(
        `${needsAction} of ${rows.length} imported records are waiting in actionable status states inside "${statusField}".`
      );
    }
  }
  if (piiFieldCount > 0) {
    bottlenecks.push(
      `${piiFieldCount} column${piiFieldCount === 1 ? '' : 's'} contain sensitive/regulated data and require compliance masking.`
    );
  }
  if (nullCells > 0) {
    bottlenecks.push(`${nullCells} blank field values detected across legacy rows; fallback validation injected.`);
  }
  if (bottlenecks.length === 0) {
    bottlenecks.push('Schema is clean and ready for autonomous RAG workflow execution.');
  }

  const activeMins = workflows
    .filter((w) => w.enabled)
    .reduce((sum, w) => sum + w.estimatedMinutesSavedPerRun * Math.max(1, Math.ceil(rows.length / 2)), 0);

  return {
    sourceName,
    recordCount: rows.length,
    fieldCount: schema.length,
    piiFieldCount,
    readinessScore,
    statusField,
    categoryField,
    dateField,
    idField,
    estimatedHoursSavedWeekly: Math.round((activeMins / 60) * 10) / 10,
    detectedBottlenecks: bottlenecks,
  };
}

/** Splits RAG documents + migrated dataset rows into searchable text chunks. */
export function buildRagChunks(
  docs: RagDocument[],
  rows: MigratedRecord[],
  schema: InferredFieldSchema[],
  maskPii: boolean
): RagChunk[] {
  const chunks: RagChunk[] = [];

  for (const doc of docs) {
    if (!doc.enabled) continue;
    const paragraphs = doc.content
      .split(/\n{2,}/)
      .map((p) => p.trim())
      .filter(Boolean);
    const pieces = paragraphs.length ? paragraphs : [doc.content.trim()];
    pieces.forEach((piece) => {
      chunks.push({
        docId: doc.id,
        docTitle: doc.title,
        ruleCode: doc.ruleCode,
        severity: doc.severity,
        text: piece.slice(0, 600),
      });
    });
  }

  rows.forEach((row) => {
    const summary = schema
      .map((f) => {
        const raw = row[f.name] ?? '';
        const display = maskPii ? maskSensitiveValue(raw, f) : raw;
        return `${f.label}: ${display || '—'}`;
      })
      .join(' | ');
    chunks.push({
      docId: row.__rowId,
      docTitle: `Migrated Record ${row.__rowId}`,
      text: summary,
    });
  });

  return chunks;
}

function tokenize(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length >= 3);
}

/** Runs deterministic compliance RAG checks against a query or action string. */
export function evaluateComplianceRag(
  query: string,
  docs: RagDocument[]
): ComplianceCheckResult {
  const lower = query.toLowerCase();
  const triggeredRules: ComplianceCheckResult['triggeredRules'] = [];

  for (const doc of docs) {
    if (!doc.enabled || !doc.ruleCode || !doc.guardKeywords?.length) continue;
    const hit = doc.guardKeywords.find((kw) => lower.includes(kw.toLowerCase()));
    if (hit) {
      triggeredRules.push({
        code: doc.ruleCode,
        title: doc.title,
        severity: doc.severity ?? 'INFO',
        reason: `Matched compliance guardrail trigger "${hit}" under ${doc.ruleCode}.`,
      });
    }
  }

  const hasBlock = triggeredRules.some((r) => r.severity === 'BLOCK');
  const hasEscalate = triggeredRules.some((r) => r.severity === 'ESCALATE');
  const hasRedact = triggeredRules.some((r) => r.severity === 'REDACT');

  const verdict: ComplianceCheckResult['verdict'] = hasBlock || hasEscalate
    ? 'HUMAN_REVIEW_REQUIRED'
    : hasRedact
      ? 'REDACTED'
      : 'PASS';

  const sanitizedOutput =
    verdict === 'HUMAN_REVIEW_REQUIRED'
      ? 'Execution paused by industry compliance RAG gate. Review the cited rule and approve manually before sending externally.'
      : verdict === 'REDACTED'
        ? 'Sensitive fields masked automatically under active compliance policy before generating this response.'
        : 'Cleared all active industry legal and security compliance RAG rules.';

  return { verdict, triggeredRules, sanitizedOutput };
}

/** Runs a grounded local RAG query across active compliance docs, uploaded policies, and migrated rows. */
export function runOmniFlowAgentQuery(params: {
  query: string;
  docs: RagDocument[];
  rows: MigratedRecord[];
  schema: InferredFieldSchema[];
  workflows: InjectedWorkflow[];
  maskPii: boolean;
  focusRecordId?: string | null;
}): AgentQueryResult {
  const { query, docs, rows, schema, workflows, maskPii, focusRecordId } = params;
  const compliance = evaluateComplianceRag(query, docs);
  const chunks = buildRagChunks(docs, rows, schema, maskPii);
  const qTokens = tokenize(query);

  const scored = chunks
    .map((chunk) => {
      const lowerText = `${chunk.docTitle} ${chunk.ruleCode ?? ''} ${chunk.text}`.toLowerCase();
      let score = 0;
      for (const tok of qTokens) {
        if (lowerText.includes(tok)) score += 2;
      }
      if (focusRecordId && chunk.docId === focusRecordId) score += 8;
      if (chunk.ruleCode && compliance.triggeredRules.some((r) => r.code === chunk.ruleCode)) {
        score += 10;
      }
      return { chunk, score };
    })
    .filter((entry) => entry.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, 4);

  const fallbackTop =
    scored.length > 0
      ? scored
      : chunks.slice(0, 3).map((chunk) => ({ chunk, score: 1 }));

  const matchedRecordIds = Array.from(
    new Set(
      fallbackTop
        .filter((e) => e.chunk.docId.startsWith('REC-'))
        .map((e) => e.chunk.docId)
    )
  );

  const matchedWorkflows = workflows.filter((w) => {
    if (!w.enabled) return false;
    const blob = `${w.name} ${w.description} ${w.triggerMatch} ${w.complianceRuleCode}`.toLowerCase();
    return (
      qTokens.some((tok) => blob.includes(tok)) ||
      compliance.triggeredRules.some((r) => r.code === w.complianceRuleCode)
    );
  });

  const leadComplianceNote =
    compliance.verdict === 'HUMAN_REVIEW_REQUIRED'
      ? `Compliance gate paused automatic execution (${compliance.triggeredRules.map((r) => r.code).join(', ')}). `
      : compliance.verdict === 'REDACTED'
        ? `Sensitive fields were masked automatically (${compliance.triggeredRules.map((r) => r.code).join(', ')}). `
        : 'All active compliance RAG checks passed. ';

  const workflowNote =
    matchedWorkflows.length > 0
      ? `Recommended workflow: ${matchedWorkflows[0].name} — ${matchedWorkflows[0].aiAction}.`
      : 'No automated mutation triggered; answer assembled directly from your active RAG vault.';

  const recordNote =
    matchedRecordIds.length > 0
      ? ` Matched ${matchedRecordIds.length} migrated record${matchedRecordIds.length === 1 ? '' : 's'} (${matchedRecordIds.join(', ')}).`
      : '';

  return {
    query,
    answer: `${leadComplianceNote}${workflowNote}${recordNote}`,
    citations: fallbackTop.map(({ chunk, score }) => ({
      docId: chunk.docId,
      docTitle: chunk.docTitle,
      ruleCode: chunk.ruleCode,
      excerpt: chunk.text.slice(0, 220),
      score,
    })),
    compliance,
    matchedWorkflows,
    matchedRecordIds,
    timestamp: new Date().toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' }),
  };
}

export function recordsToCsv(schema: InferredFieldSchema[], rows: MigratedRecord[], maskPii: boolean): string {
  const esc = (v: string) => `"${v.replace(/"/g, '""')}"`;
  const headerLine = schema.map((f) => esc(f.name)).join(',');
  const bodyLines = rows.map((row) =>
    schema
      .map((f) => esc(maskPii ? maskSensitiveValue(row[f.name] ?? '', f) : row[f.name] ?? ''))
      .join(',')
  );
  return [headerLine, ...bodyLines].join('\n');
}
