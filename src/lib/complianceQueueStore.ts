import type {
  ComplianceAuditLogRecord,
  CompliancePropertyRecord,
  ComplianceQueueSnapshot,
  ComplianceRole,
  HitlEscalationRecord,
  StatutoryNoticeRecord,
  TenantComplianceFileRecord,
  TracsSubmissionRecord,
} from '../types/complianceQueue';

export const COMPLIANCE_QUEUE_STORAGE_KEY = 'rollero_housing_compliance_queue_v1';

export const COMPLIANCE_ROLE_LABELS: Record<ComplianceRole, { title: string; scope: string }> = {
  SUPER_ADMIN: {
    title: 'Platform Super Admin',
    scope: 'Global System & All Portfolio Sites',
  },
  TENANT_ADMIN: {
    title: 'Portfolio Administrator',
    scope: 'Organization-Wide',
  },
  COMPLIANCE_OFFICER: {
    title: 'Compliance Specialist',
    scope: 'Designated Property Portfolio',
  },
  PROPERTY_MANAGER: {
    title: 'Site Property Manager',
    scope: 'Assigned Local Property Site(s)',
  },
  AUDIT_OBSERVER: {
    title: 'Compliance Auditor',
    scope: 'Read-Only Review',
  },
};

export async function sha256Hex(payload: unknown): Promise<string> {
  const text = typeof payload === 'string' ? payload : JSON.stringify(payload);
  if (typeof window !== 'undefined' && window.crypto?.subtle) {
    const data = new TextEncoder().encode(text);
    const hashBuffer = await window.crypto.subtle.digest('SHA-256', data);
    return Array.from(new Uint8Array(hashBuffer))
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('');
  }
  // Fallback deterministic digest for non-browser unit tests
  let h1 = 0xdeadbeef ^ text.length;
  let h2 = 0x41c6ce57 ^ text.length;
  for (let i = 0; i < text.length; i += 1) {
    const ch = text.charCodeAt(i);
    h1 = Math.imul(h1 ^ ch, 2654435761);
    h2 = Math.imul(h2 ^ ch, 1597334677);
  }
  const part = (n: number) => (n >>> 0).toString(16).padStart(8, '0');
  return `${part(h1)}${part(h2)}${part(h1 ^ h2)}${part(h1 + h2)}`.repeat(2).slice(0, 64);
}

function createInitialSnapshot(): ComplianceQueueSnapshot {
  const now = new Date().toISOString();
  const properties: CompliancePropertyRecord[] = [
    {
      propertyId: 'prop_denver_01',
      name: 'Mariposa Terrace Apartments',
      city: 'Denver',
      state: 'CO',
      totalUnits: 84,
      setAsideElection: '40_60',
      amiLimitYear: 2026,
      morReadinessScore: 86,
      binderSyncStatus: 'NEEDS_PRINT',
    },
    {
      propertyId: 'prop_boulder_04',
      name: 'Flatirons Commons',
      city: 'Boulder',
      state: 'CO',
      totalUnits: 64,
      setAsideElection: 'AVERAGE_INCOME',
      amiLimitYear: 2026,
      morReadinessScore: 94,
      binderSyncStatus: 'SYNCED',
    },
  ];

  const tenantFiles: TenantComplianceFileRecord[] = [
    {
      fileId: 'file_den_104',
      propertyId: 'prop_denver_01',
      unitNumber: '104B',
      headOfHousehold: 'Elena Martinez',
      householdSize: 3,
      certificationType: 'ANNUAL',
      recertMilestoneDays: 58,
      dueDate: '2027-01-29',
      grossAnnualIncome: 46800,
      amiLimitPercent: 60,
      incomePercentOfAmi: 54.2,
      studentStatus: 'NON_STUDENT',
      overIncome140Flag: false,
      hapContractAmount: 1180,
      tenantRent: 645,
      utilityAllowance: 112,
      completedTabs: ['TAB_I', 'TAB_II', 'TAB_III', 'TAB_IV', 'TAB_V', 'TAB_VIII'],
      sha256Hash: 'a3e91c48b2f06d11e7c3480f9b2e11748a62cd90512e7d34fa01982c31e507ab',
      status: 'RECERT_60_DAY',
    },
    {
      fileId: 'file_den_209',
      propertyId: 'prop_denver_01',
      unitNumber: '209A',
      headOfHousehold: 'Marcus Vance',
      householdSize: 2,
      certificationType: 'ANNUAL',
      recertMilestoneDays: 88,
      dueDate: '2027-02-28',
      grossAnnualIncome: 98400,
      amiLimitPercent: 60,
      incomePercentOfAmi: 146.5,
      studentStatus: 'NON_STUDENT',
      overIncome140Flag: true,
      hapContractAmount: 0,
      tenantRent: 1420,
      utilityAllowance: 95,
      completedTabs: ['TAB_I', 'TAB_II', 'TAB_III', 'TAB_IV', 'TAB_V', 'TAB_VI', 'TAB_VIII'],
      sha256Hash: 'f82c10ad44e921b7a1360de8843f2a0156c29b41087e65a3dc290184fe776512',
      status: 'HITL_ESCALATED',
    },
    {
      fileId: 'file_den_312',
      propertyId: 'prop_denver_01',
      unitNumber: '312C',
      headOfHousehold: 'Hannah & Lucas Park',
      householdSize: 2,
      certificationType: 'INITIAL',
      recertMilestoneDays: 118,
      dueDate: '2027-03-30',
      grossAnnualIncome: 31200,
      amiLimitPercent: 50,
      incomePercentOfAmi: 46.1,
      studentStatus: 'ALL_FULL_TIME_EXEMPT_PENDING',
      overIncome140Flag: false,
      hapContractAmount: 1290,
      tenantRent: 480,
      utilityAllowance: 98,
      completedTabs: ['TAB_I', 'TAB_III', 'TAB_IV', 'TAB_V'],
      sha256Hash: '5c19de8812f3a074b68c014e73a90d5f2e41cb8697a0351d24f892c07a13be44',
      status: 'RECERT_120_DAY',
    },
    {
      fileId: 'file_bld_101',
      propertyId: 'prop_boulder_04',
      unitNumber: '101',
      headOfHousehold: 'David Chen',
      householdSize: 1,
      certificationType: 'ANNUAL',
      recertMilestoneDays: 145,
      dueDate: '2027-04-26',
      grossAnnualIncome: 38400,
      amiLimitPercent: 60,
      incomePercentOfAmi: 58.0,
      studentStatus: 'NON_STUDENT',
      overIncome140Flag: false,
      hapContractAmount: 985,
      tenantRent: 710,
      utilityAllowance: 84,
      completedTabs: [
        'TAB_I',
        'TAB_II',
        'TAB_III',
        'TAB_IV',
        'TAB_V',
        'TAB_VI',
        'TAB_VII',
        'TAB_VIII',
      ],
      sha256Hash: '791be02a46c883df10542e8a71b0c936d4512f890e7a436cb205d187e904ac21',
      status: 'COMPLIANT',
    },
  ];

  const tracsSubmissions: TracsSubmissionRecord[] = [
    {
      submissionId: 'tracs_2026_12_den01',
      propertyId: 'prop_denver_01',
      matType: 'MAT30',
      batchNumber: 'MAT30-DEN01-202612',
      hapVoucherAmount: 42650.0,
      ledgerReconciledAmount: 42635.5,
      varianceAmount: 14.5,
      recordCount: 38,
      matPayloadPreview:
        'HDR|TRACS202D|CO99M000182|MAT30|20261201|38\nMAT30|104B|MARTINEZ,ELENA|HAP:1180.00|TR:645.00\nMAT30|312C|PARK,HANNAH|HAP:1290.00|TR:480.00\nSIG:PENDING_COMPLIANCE_OFFICER',
      validationStatus: 'FAULT_DETECTED',
      requiresHitl: true,
      sha256Hash: '2f81d4e69a0b3412c78ef50129da647b8319cf20a45e61d790b3c8412f6e7d50',
      status: 'BLOCKED_HITL',
      createdAt: now,
      updatedAt: now,
    },
  ];

  const notices: StatutoryNoticeRecord[] = [
    {
      noticeId: 'notice_99182',
      propertyId: 'prop_denver_01',
      noticeType: 'CO_10_DAY_RESIDENTIAL_DEMAND',
      unitNumber: '104B',
      residentName: 'Elena Martinez',
      curePeriodDays: 10,
      statutoryBasis: 'C.R.S. § 13-40-104(1)(d) — Colorado 10-Day Residential Demand',
      draftBody:
        'DEMAND FOR COMPLIANCE OR POSSESSION (10-DAY STATUTORY NOTICE)\nProperty: Mariposa Terrace Apartments, Unit 104B\nResident: Elena Martinez\nPursuant to C.R.S. § 13-40-104(1)(d) and HUD Handbook 4350.3 REV-1, please submit outstanding Tab VI Asset & Tab VII Expense verifications within ten (10) calendar days.\n\n[HOLD: PENDING HUMAN-IN-THE-LOOP SIGN-OFF BEFORE SERVICE]',
      proofOfServiceStatus: 'NOT_SERVED',
      requiresHitl: true,
      sha256Hash: 'c804ab192d57f6138e294b0c735a129d8f64301e57b2a98c4d105e73b62f8190',
      status: 'PENDING_HUMAN_SIGN_OFF',
    },
  ];

  const escalations: HitlEscalationRecord[] = [
    {
      escalationId: 'esc_tracs_den01_01',
      propertyId: 'prop_denver_01',
      triggerType: 'TRACS_FAULT',
      targetRole: 'COMPLIANCE_OFFICER',
      resourceType: 'TRACS_SUBMISSION',
      resourceId: 'tracs_2026_12_den01',
      summary:
        'TRACS MAT30 Batch MAT30-DEN01-202612 halted: $14.50 HAP voucher variance (> $1.00 limit).',
      aiReasoning:
        'HUD 50059 / TRACS File Validator detected a $14.50 variance between HAP Voucher claim ($42,650.00) and active tenant ledger ($42,635.50). Automated transmission is blocked by deterministic guardrail.',
      confidenceScore: 98.4,
      sha256Hash: '2f81d4e69a0b3412c78ef50129da647b8319cf20a45e61d790b3c8412f6e7d50',
      status: 'PENDING_HUMAN_SIGN_OFF',
      createdAt: now,
      updatedAt: now,
    },
    {
      escalationId: 'esc_naur_209_02',
      propertyId: 'prop_denver_01',
      triggerType: 'OVER_INCOME_140',
      targetRole: 'COMPLIANCE_OFFICER',
      resourceType: 'TENANT_FILE',
      resourceId: 'file_den_209',
      summary:
        'Unit 209A (Marcus Vance) reached 146.5% AMI — Next Available Unit Rule (NAUR) triggered.',
      aiReasoning:
        'IRC §42(g)(2)(D) 140% Over-Income rule triggered at annual recertification. The next available comparable unit in Mariposa Terrace must be rented to an income-qualified household under human supervisor sign-off.',
      confidenceScore: 99.1,
      sha256Hash: 'f82c10ad44e921b7a1360de8843f2a0156c29b41087e65a3dc290184fe776512',
      status: 'PENDING_HUMAN_SIGN_OFF',
      createdAt: now,
      updatedAt: now,
    },
    {
      escalationId: 'esc_notice_99182',
      propertyId: 'prop_denver_01',
      triggerType: 'ADVERSE_ACTION_LEGAL',
      targetRole: 'PROPERTY_MANAGER',
      resourceType: 'STATUTORY_NOTICE',
      resourceId: 'notice_99182',
      summary: 'Colorado 10-Day Residential Demand draft for Unit 104B requires operator signature.',
      aiReasoning:
        'Statutory Notice & Legal Agent generated draft notice_99182 under C.R.S. § 13-40-104(1)(d). Autonomous service is blocked pending manual review and digital sign-off.',
      confidenceScore: 96.7,
      sha256Hash: 'c804ab192d57f6138e294b0c735a129d8f64301e57b2a98c4d105e73b62f8190',
      status: 'PENDING_HUMAN_SIGN_OFF',
      createdAt: now,
      updatedAt: now,
    },
  ];

  const auditLogs: ComplianceAuditLogRecord[] = [
    {
      logId: 'evt_init_001',
      timestamp: now,
      actorUid: 'system-seed',
      actorRole: 'AI_SUB_AGENT',
      propertyId: 'prop_denver_01',
      action: 'TRACS_MAT30_GUARDRAIL_BLOCK',
      resourcePath: '/properties/prop_denver_01/tracs_submissions/tracs_2026_12_den01',
      sha256Hash: '2f81d4e69a0b3412c78ef50129da647b8319cf20a45e61d790b3c8412f6e7d50',
      escalationRequired: true,
      status: 'BLOCKED_HITL',
    },
  ];

  return {
    properties,
    tenantFiles,
    tracsSubmissions,
    notices,
    escalations,
    auditLogs,
    updatedAt: now,
  };
}

const listeners = new Set<(snap: ComplianceQueueSnapshot) => void>();

function canUseStorage(): boolean {
  return typeof window !== 'undefined' && typeof window.localStorage !== 'undefined';
}

export function loadComplianceQueueStore(): ComplianceQueueSnapshot {
  if (!canUseStorage()) return createInitialSnapshot();
  try {
    const raw = window.localStorage.getItem(COMPLIANCE_QUEUE_STORAGE_KEY);
    if (!raw) return createInitialSnapshot();
    const parsed = JSON.parse(raw) as Partial<ComplianceQueueSnapshot>;
    if (!Array.isArray(parsed.properties) || !Array.isArray(parsed.escalations)) {
      return createInitialSnapshot();
    }
    return {
      properties: parsed.properties,
      tenantFiles: Array.isArray(parsed.tenantFiles) ? parsed.tenantFiles : [],
      tracsSubmissions: Array.isArray(parsed.tracsSubmissions) ? parsed.tracsSubmissions : [],
      notices: Array.isArray(parsed.notices) ? parsed.notices : [],
      escalations: parsed.escalations,
      auditLogs: Array.isArray(parsed.auditLogs) ? parsed.auditLogs : [],
      updatedAt: typeof parsed.updatedAt === 'string' ? parsed.updatedAt : new Date().toISOString(),
    };
  } catch {
    return createInitialSnapshot();
  }
}

function saveComplianceQueueStore(snapshot: ComplianceQueueSnapshot): void {
  const next: ComplianceQueueSnapshot = {
    ...snapshot,
    updatedAt: new Date().toISOString(),
  };
  if (canUseStorage()) {
    try {
      window.localStorage.setItem(COMPLIANCE_QUEUE_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // ignore quota issues
    }
  }
  listeners.forEach((cb) => cb(next));
}

export function subscribeComplianceQueueStore(
  listener: (snap: ComplianceQueueSnapshot) => void
): () => void {
  listeners.add(listener);
  listener(loadComplianceQueueStore());
  return () => {
    listeners.delete(listener);
  };
}

export function resetComplianceQueueStore(): ComplianceQueueSnapshot {
  const snap = createInitialSnapshot();
  saveComplianceQueueStore(snap);
  return snap;
}

export function canRoleResolveEscalation(
  role: ComplianceRole,
  esc: Pick<HitlEscalationRecord, 'targetRole'>
): boolean {
  if (role === 'SUPER_ADMIN' || role === 'TENANT_ADMIN') return true;
  if (role === 'COMPLIANCE_OFFICER') return true;
  if (role === 'PROPERTY_MANAGER' && esc.targetRole === 'PROPERTY_MANAGER') return true;
  return false;
}

export async function resolveHitlEscalation(params: {
  escalationId: string;
  decision: 'APPROVED_SIGNED' | 'REJECTED_HALTED';
  actorUid: string;
  actorRole: ComplianceRole;
  noteText: string;
}): Promise<ComplianceQueueSnapshot> {
  const current = loadComplianceQueueStore();
  const target = current.escalations.find((e) => e.escalationId === params.escalationId);
  if (!target) return current;

  const now = new Date().toISOString();
  const nextHash = await sha256Hex({
    ...target,
    status: params.decision,
    resolvedBy: params.actorUid,
    noteText: params.noteText,
  });

  const escalations = current.escalations.map((e) =>
    e.escalationId === params.escalationId
      ? {
          ...e,
          status: params.decision,
          resolvedBy: params.actorUid,
          resolutionNote: params.noteText.slice(0, 1000),
          sha256Hash: nextHash,
          updatedAt: now,
        }
      : e
  );

  let tracsSubmissions = current.tracsSubmissions;
  let notices = current.notices;
  let tenantFiles = current.tenantFiles;

  if (params.decision === 'APPROVED_SIGNED') {
    if (target.resourceType === 'TRACS_SUBMISSION') {
      tracsSubmissions = current.tracsSubmissions.map((t) =>
        t.submissionId === target.resourceId
          ? {
              ...t,
              requiresHitl: false,
              signedOffBy: params.actorUid,
              status: 'TRANSMITTED',
              sha256Hash: nextHash,
              updatedAt: now,
            }
          : t
      );
    } else if (target.resourceType === 'STATUTORY_NOTICE') {
      notices = current.notices.map((n) =>
        n.noticeId === target.resourceId
          ? {
              ...n,
              requiresHitl: false,
              signedOffBy: params.actorUid,
              proofOfServiceStatus: 'POSTED_AND_MAILED',
              status: 'ISSUED_SERVED',
              sha256Hash: nextHash,
            }
          : n
      );
    } else if (target.resourceType === 'TENANT_FILE') {
      tenantFiles = current.tenantFiles.map((f) =>
        f.fileId === target.resourceId
          ? {
              ...f,
              status: 'COMPLIANT',
              sha256Hash: nextHash,
            }
          : f
      );
    }
  }

  const log: ComplianceAuditLogRecord = {
    logId: `evt_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    timestamp: now,
    actorUid: params.actorUid,
    actorRole: params.actorRole,
    propertyId: target.propertyId,
    action: `HITL_${params.decision}`,
    resourcePath: `/properties/${target.propertyId}/escalations/${target.escalationId}`,
    sha256Hash: nextHash,
    escalationRequired: false,
    status: params.decision,
  };

  const next: ComplianceQueueSnapshot = {
    ...current,
    escalations,
    tracsSubmissions,
    notices,
    tenantFiles,
    auditLogs: [log, ...current.auditLogs].slice(0, 60),
    updatedAt: now,
  };

  saveComplianceQueueStore(next);
  return next;
}

export async function createTenantComplianceFile(params: {
  propertyId: string;
  unitNumber: string;
  headOfHousehold: string;
  householdSize: number;
  certificationType: TenantComplianceFileRecord['certificationType'];
  recertMilestoneDays: number;
  grossAnnualIncome: number;
  amiLimitPercent: 30 | 50 | 60 | 80;
  incomePercentOfAmi: number;
  studentStatus: TenantComplianceFileRecord['studentStatus'];
  hapContractAmount: number;
  tenantRent: number;
  utilityAllowance: number;
  actorUid: string;
  actorRole: ComplianceRole;
}): Promise<TenantComplianceFileRecord> {
  const current = loadComplianceQueueStore();
  const now = new Date();
  const due = new Date(now.getTime() + Math.max(0, params.recertMilestoneDays) * 86_400_000)
    .toISOString()
    .slice(0, 10);
  const overIncome140Flag = params.incomePercentOfAmi >= 140;
  const studentNeedsReview = params.studentStatus === 'ALL_FULL_TIME_EXEMPT_PENDING';

  const status: TenantComplianceFileRecord['status'] =
    overIncome140Flag || studentNeedsReview
      ? 'HITL_ESCALATED'
      : params.recertMilestoneDays <= 60
        ? 'RECERT_60_DAY'
        : params.recertMilestoneDays <= 90
          ? 'RECERT_90_DAY'
          : params.recertMilestoneDays <= 120
            ? 'RECERT_120_DAY'
            : 'PENDING_DOCS';

  const fileBase = {
    fileId: `file_${params.unitNumber.toLowerCase().replace(/[^a-z0-9]/g, '')}_${Date.now().toString(36).slice(-4)}`,
    propertyId: params.propertyId,
    unitNumber: params.unitNumber.trim(),
    headOfHousehold: params.headOfHousehold.trim(),
    householdSize: params.householdSize,
    certificationType: params.certificationType,
    recertMilestoneDays: params.recertMilestoneDays,
    dueDate: due,
    grossAnnualIncome: params.grossAnnualIncome,
    amiLimitPercent: params.amiLimitPercent,
    incomePercentOfAmi: params.incomePercentOfAmi,
    studentStatus: params.studentStatus,
    overIncome140Flag,
    hapContractAmount: params.hapContractAmount,
    tenantRent: params.tenantRent,
    utilityAllowance: params.utilityAllowance,
    completedTabs: ['TAB_I', 'TAB_III'] as TenantComplianceFileRecord['completedTabs'],
    status,
  };

  const sha256Hash = await sha256Hex(fileBase);
  const fileRecord: TenantComplianceFileRecord = { ...fileBase, sha256Hash };

  const newEscalations: HitlEscalationRecord[] = [];
  if (overIncome140Flag) {
    newEscalations.push({
      escalationId: `esc_naur_${Date.now().toString(36)}`,
      propertyId: params.propertyId,
      triggerType: 'OVER_INCOME_140',
      targetRole: 'COMPLIANCE_OFFICER',
      resourceType: 'TENANT_FILE',
      resourceId: fileRecord.fileId,
      summary: `Unit ${fileRecord.unitNumber} (${fileRecord.headOfHousehold}) reached ${fileRecord.incomePercentOfAmi}% AMI — 140% NAUR triggered.`,
      aiReasoning:
        'IRC §42(g)(2)(D) 140% over-income guardrail triggered during HUD 50059 intake. Supervisor sign-off required before unit release.',
      confidenceScore: 98.8,
      sha256Hash,
      status: 'PENDING_HUMAN_SIGN_OFF',
      createdAt: now.toISOString(),
      updatedAt: now.toISOString(),
    });
  } else if (studentNeedsReview) {
    newEscalations.push({
      escalationId: `esc_stu_${Date.now().toString(36)}`,
      propertyId: params.propertyId,
      triggerType: 'STUDENT_EXEMPTION',
      targetRole: 'COMPLIANCE_OFFICER',
      resourceType: 'TENANT_FILE',
      resourceId: fileRecord.fileId,
      summary: `Unit ${fileRecord.unitNumber} (${fileRecord.headOfHousehold}) has pending full-time student exemption.`,
      aiReasoning:
        'IRC §42(i)(3)(D) student rule requires human verification of statutory exemption documentation prior to certification approval.',
      confidenceScore: 95.2,
      sha256Hash,
      status: 'PENDING_HUMAN_SIGN_OFF',
      createdAt: now.toISOString(),
      updatedAt: now.toISOString(),
    });
  }

  const log: ComplianceAuditLogRecord = {
    logId: `evt_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    timestamp: now.toISOString(),
    actorUid: params.actorUid,
    actorRole: params.actorRole,
    propertyId: params.propertyId,
    action: 'HUD_50059_CREATED',
    resourcePath: `/properties/${params.propertyId}/tenant_files/${fileRecord.fileId}`,
    sha256Hash,
    escalationRequired: newEscalations.length > 0,
    status: fileRecord.status,
  };

  saveComplianceQueueStore({
    ...current,
    tenantFiles: [fileRecord, ...current.tenantFiles],
    escalations: [...newEscalations, ...current.escalations],
    auditLogs: [log, ...current.auditLogs].slice(0, 60),
    updatedAt: now.toISOString(),
  });

  return fileRecord;
}

export async function generateAndValidateTracsBatch(params: {
  property: CompliancePropertyRecord;
  matType: 'MAT10' | 'MAT30';
  hapVoucherAmount: number;
  ledgerReconciledAmount: number;
  files: TenantComplianceFileRecord[];
  actorUid: string;
  actorRole: ComplianceRole;
}): Promise<TracsSubmissionRecord> {
  const current = loadComplianceQueueStore();
  const now = new Date().toISOString();
  const variance = Number(Math.abs(params.hapVoucherAmount - params.ledgerReconciledAmount).toFixed(2));
  const hasFault = variance > 1.0;
  const dateStamp = now.slice(0, 7).replace('-', '');
  const propCode = params.property.propertyId.replace('prop_', '').toUpperCase().slice(0, 5);
  const batchNumber = `${params.matType}-${propCode}-${dateStamp}-${Math.random().toString(36).slice(2, 5).toUpperCase()}`;

  const lines = [
    `HDR|TRACS202D|CO99M000182|${params.matType}|${dateStamp}01|${Math.max(1, params.files.length)}`,
    ...params.files.slice(0, 8).map(
      (f) =>
        `${params.matType}|${f.unitNumber}|${f.headOfHousehold.toUpperCase().replace(/[^A-Z, ]/g, '')}|HAP:${f.hapContractAmount.toFixed(2)}|TR:${f.tenantRent.toFixed(2)}`
    ),
    `RECON|VOUCHER:${params.hapVoucherAmount.toFixed(2)}|LEDGER:${params.ledgerReconciledAmount.toFixed(2)}|VAR:${variance.toFixed(2)}`,
    `SIG:${hasFault ? 'BLOCKED_PENDING_HITL_SIGN_OFF' : `VERIFIED_${params.actorRole}`}`,
  ];

  const base = {
    submissionId: `tracs_${Date.now().toString(36)}`,
    propertyId: params.property.propertyId,
    matType: params.matType,
    batchNumber,
    hapVoucherAmount: params.hapVoucherAmount,
    ledgerReconciledAmount: params.ledgerReconciledAmount,
    varianceAmount: variance,
    recordCount: Math.max(1, params.files.length),
    matPayloadPreview: lines.join('\n'),
    validationStatus: (hasFault ? 'FAULT_DETECTED' : 'PASSED') as TracsSubmissionRecord['validationStatus'],
    requiresHitl: hasFault,
    signedOffBy: hasFault ? undefined : params.actorUid,
    status: (hasFault ? 'BLOCKED_HITL' : 'TRANSMITTED') as TracsSubmissionRecord['status'],
    createdAt: now,
    updatedAt: now,
  };

  const sha256Hash = await sha256Hex(base);
  const submission: TracsSubmissionRecord = { ...base, sha256Hash };

  const newEscalations: HitlEscalationRecord[] = hasFault
    ? [
        {
          escalationId: `esc_tracs_${Date.now().toString(36)}`,
          propertyId: params.property.propertyId,
          triggerType: 'TRACS_FAULT',
          targetRole: 'COMPLIANCE_OFFICER',
          resourceType: 'TRACS_SUBMISSION',
          resourceId: submission.submissionId,
          summary: `TRACS ${params.matType} Batch ${batchNumber} halted: $${variance.toFixed(2)} HAP voucher variance (> $1.00 limit).`,
          aiReasoning: `Automated reconciliation detected a $${variance.toFixed(2)} discrepancy between voucher claim ($${params.hapVoucherAmount.toLocaleString()}) and tenant ledger ($${params.ledgerReconciledAmount.toLocaleString()}). Human sign-off required in the Compliance Queue before release.`,
          confidenceScore: 98.5,
          sha256Hash,
          status: 'PENDING_HUMAN_SIGN_OFF',
          createdAt: now,
          updatedAt: now,
        },
      ]
    : [];

  const log: ComplianceAuditLogRecord = {
    logId: `evt_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    timestamp: now,
    actorUid: params.actorUid,
    actorRole: hasFault ? 'AI_SUB_AGENT' : params.actorRole,
    propertyId: params.property.propertyId,
    action: hasFault ? `TRACS_${params.matType}_GUARDRAIL_BLOCK` : `TRACS_${params.matType}_TRANSMITTED`,
    resourcePath: `/properties/${params.property.propertyId}/tracs_submissions/${submission.submissionId}`,
    sha256Hash,
    escalationRequired: hasFault,
    status: submission.status,
  };

  saveComplianceQueueStore({
    ...current,
    tracsSubmissions: [submission, ...current.tracsSubmissions],
    escalations: [...newEscalations, ...current.escalations],
    auditLogs: [log, ...current.auditLogs].slice(0, 60),
    updatedAt: now,
  });

  return submission;
}
