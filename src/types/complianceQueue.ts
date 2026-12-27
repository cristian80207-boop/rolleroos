export type ComplianceRole =
  | 'SUPER_ADMIN'
  | 'TENANT_ADMIN'
  | 'COMPLIANCE_OFFICER'
  | 'PROPERTY_MANAGER'
  | 'AUDIT_OBSERVER';

export type BinderTabCode =
  | 'TAB_I'
  | 'TAB_II'
  | 'TAB_III'
  | 'TAB_IV'
  | 'TAB_V'
  | 'TAB_VI'
  | 'TAB_VII'
  | 'TAB_VIII';

export interface CompliancePropertyRecord {
  propertyId: string;
  name: string;
  city: string;
  state: string;
  totalUnits: number;
  setAsideElection: '20_50' | '40_60' | 'AVERAGE_INCOME';
  amiLimitYear: number;
  morReadinessScore: number;
  binderSyncStatus: 'SYNCED' | 'NEEDS_PRINT' | 'AUDIT_REVIEW';
}

export interface TenantComplianceFileRecord {
  fileId: string;
  propertyId: string;
  unitNumber: string;
  headOfHousehold: string;
  householdSize: number;
  certificationType: 'INITIAL' | 'ANNUAL' | 'INTERIM' | 'TERMINATION';
  recertMilestoneDays: number;
  dueDate: string;
  grossAnnualIncome: number;
  amiLimitPercent: 30 | 50 | 60 | 80;
  incomePercentOfAmi: number;
  studentStatus: 'NON_STUDENT' | 'MIXED' | 'ALL_FULL_TIME_EXEMPT_PENDING' | 'EXEMPT_VERIFIED';
  overIncome140Flag: boolean;
  hapContractAmount: number;
  tenantRent: number;
  utilityAllowance: number;
  completedTabs: BinderTabCode[];
  sha256Hash: string;
  status:
    | 'COMPLIANT'
    | 'PENDING_DOCS'
    | 'RECERT_120_DAY'
    | 'RECERT_90_DAY'
    | 'RECERT_60_DAY'
    | 'HITL_ESCALATED';
}

export interface TracsSubmissionRecord {
  submissionId: string;
  propertyId: string;
  matType: 'MAT10' | 'MAT30';
  batchNumber: string;
  hapVoucherAmount: number;
  ledgerReconciledAmount: number;
  varianceAmount: number;
  recordCount: number;
  matPayloadPreview: string;
  validationStatus: 'PASSED' | 'FAULT_DETECTED';
  requiresHitl: boolean;
  signedOffBy?: string;
  sha256Hash: string;
  status: 'DRAFT' | 'BLOCKED_HITL' | 'TRANSMITTED';
  createdAt: string;
  updatedAt: string;
}

export interface StatutoryNoticeRecord {
  noticeId: string;
  propertyId: string;
  noticeType:
    | 'CO_10_DAY_RESIDENTIAL_DEMAND'
    | 'CO_3_DAY_COMMERCIAL_EXEMPT'
    | 'ADVERSE_ACTION_NOTICE'
    | 'RENT_ADJUSTMENT_NOTICE'
    | 'RECERT_NON_COMPLIANCE';
  unitNumber: string;
  residentName: string;
  curePeriodDays: number;
  statutoryBasis: string;
  draftBody: string;
  proofOfServiceStatus: 'NOT_SERVED' | 'POSTED_AND_MAILED' | 'PERSONAL_SERVICE_VERIFIED';
  requiresHitl: boolean;
  signedOffBy?: string;
  sha256Hash: string;
  status: 'DRAFT' | 'PENDING_HUMAN_SIGN_OFF' | 'ISSUED_SERVED';
}

export interface HitlEscalationRecord {
  escalationId: string;
  propertyId: string;
  triggerType: 'TRACS_FAULT' | 'ADVERSE_ACTION_LEGAL' | 'STUDENT_EXEMPTION' | 'OVER_INCOME_140';
  targetRole: 'TENANT_ADMIN' | 'COMPLIANCE_OFFICER' | 'PROPERTY_MANAGER';
  resourceType: 'TENANT_FILE' | 'TRACS_SUBMISSION' | 'STATUTORY_NOTICE';
  resourceId: string;
  summary: string;
  aiReasoning: string;
  confidenceScore: number;
  resolutionNote?: string;
  resolvedBy?: string;
  sha256Hash: string;
  status: 'PENDING_HUMAN_SIGN_OFF' | 'APPROVED_SIGNED' | 'REJECTED_HALTED';
  createdAt: string;
  updatedAt: string;
}

export interface ComplianceAuditLogRecord {
  logId: string;
  timestamp: string;
  actorUid: string;
  actorRole: ComplianceRole | 'AI_SUB_AGENT';
  propertyId: string;
  action: string;
  resourcePath: string;
  sha256Hash: string;
  escalationRequired: boolean;
  status: string;
}

export interface ComplianceQueueSnapshot {
  properties: CompliancePropertyRecord[];
  tenantFiles: TenantComplianceFileRecord[];
  tracsSubmissions: TracsSubmissionRecord[];
  notices: StatutoryNoticeRecord[];
  escalations: HitlEscalationRecord[];
  auditLogs: ComplianceAuditLogRecord[];
  updatedAt: string;
}
