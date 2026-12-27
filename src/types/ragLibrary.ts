export type RagRuleCode =
  | 'DOCS-REQ'
  | 'SIG-REQ'
  | 'FORM-VER'
  | 'TIMELY'
  | 'INC-LIMIT'
  | 'INC-MATCH'
  | 'AI-CONF';

export type RagProgram =
  | 'All Programs'
  | 'Section 8 (S8)'
  | 'LIHTC'
  | 'HOME'
  | 'CHFA'
  | 'HUD 4350.3'
  | 'VAWA'
  | 'Public Housing (PIH)'
  | 'Indian Housing (ONAP)';

export type GateProgram =
  | 'Section 8 (S8)'
  | 'LIHTC'
  | 'HOME'
  | 'CHFA'
  | 'HUD 4350.3'
  | 'Mixed (S8 + LIHTC)';

export type GateCertificationType =
  | 'annual'
  | 'move-in'
  | 'interim'
  | 'unit-transfer'
  | 'move-out';

export type GateDocumentKey =
  | 'paystub'
  | 'consent'
  | 'application'
  | 'tic'
  | 'vawa_5380'
  | 'vawa_5382'
  | 'lease'
  | 'bank_statement';

export type GateSignatureKey =
  | 'head_of_household'
  | 'manager'
  | 'co_applicant'
  | 'dates_present';

export type RagDocumentStatus = 'placeholder' | 'uploaded' | 'verified';

export interface RagDocumentRecord {
  id: string;
  title: string;
  fileName: string | null;
  mimeType: string;
  sizeBytes: number;
  program: RagProgram;
  category: string;
  ruleCodes: RagRuleCode[];
  status: RagDocumentStatus;
  active: boolean;
  uploadedAt: string;
  updatedAt: string;
  notes: string;
  contentPreview: string;
  contentTruncated?: boolean;
  agentScope: string[];
  versionTag?: string;
  assetPath?: string;
  lineCount?: number;
  isBundledMaster?: boolean;
  externalUrl?: string;
}

export interface GateRuleDefinition {
  code: RagRuleCode;
  title: string;
  description: string;
  sourceLabel: string;
  isAiAssisted: boolean;
  requiresVerifyPlaceholder: boolean;
}

export interface ComplianceGateSubmission {
  fileId: string;
  program: GateProgram;
  certification: GateCertificationType;
  dueDate: string; // YYYY-MM-DD
  submittedDate: string; // YYYY-MM-DD
  documentsPresent: Record<GateDocumentKey, boolean>;
  signatures: Record<GateSignatureKey, boolean>;
  householdSize: number;
  enteredIncome: number | null;
  sourceDocIncome: number | null;
  extractionConfidence: number | null; // 0-100
  formVersion: string;
  notes?: string;
}

export type GateCheckStatus = 'PASS' | 'WARNING' | 'FAIL';

export interface GateRuleResult {
  code: RagRuleCode;
  title: string;
  status: GateCheckStatus;
  finding: string;
  remediation?: string;
  sourceDocIds: string[];
  sourceDocLabels: string[];
  usesPlaceholderRule: boolean;
  isAiAssisted: boolean;
}

export interface ComplianceGateEvaluation {
  id: string;
  fileId: string;
  program: GateProgram;
  certification: GateCertificationType;
  evaluatedAt: string;
  overallStatus: GateCheckStatus;
  passCount: number;
  warningCount: number;
  failCount: number;
  results: GateRuleResult[];
  submission: ComplianceGateSubmission;
}

export interface MasterRagStoreSnapshot {
  documents: RagDocumentRecord[];
  evaluations: ComplianceGateEvaluation[];
  updatedAt: string;
}
