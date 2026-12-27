import React, { useEffect, useMemo, useState } from 'react';
import {
  FileCheck2,
  FileSignature,
  Plus,
  Search,
  ShieldAlert,
  ShieldCheck,
  UserCheck,
  X,
} from 'lucide-react';

type ApplicationStatus =
  | 'SUBMITTED'
  | 'SCREENED_PASS'
  | 'PENDING_HUMAN_REVIEW'
  | 'CONDITIONALLY_APPROVED'
  | 'APPROVED'
  | 'ADVERSE_ACTION_ISSUED'
  | 'LEASE_EXECUTED';

type RecommendedOutcome = 'MATCH_PASSED' | 'CONDITIONAL' | 'DENIAL';

interface PropertyListing {
  propertyId: string;
  name: string;
  address: string;
  cityState: string;
  yearBuilt: number;
  totalUnits: number;
  availableUnits: number;
  baseRentMin: number;
  baseRentMax: number;
  rentStabilized: boolean;
  leadPaintRequired: boolean;
  floorPlans: Array<{ unitNumber: string; label: string; monthlyRent: number }>;
}

interface ScreeningApplication {
  applicationId: string;
  propertyId: string;
  propertyName: string;
  unitNumber: string;
  monthlyRent: number;
  applicantName: string;
  applicantEmail: string;
  creditScore: number;
  monthlyGrossIncome: number;
  incomeRatio: number;
  evictionCount: number;
  recommendedOutcome: RecommendedOutcome;
  status: ApplicationStatus;
  aiSummary: string;
  fairHousingGuardrailPassed: boolean;
  submittedAt: string;
  humanReviewerEmail?: string;
  humanSignOffNote?: string;
  adverseActionNoticeText?: string;
  leadPaintAcknowledged?: boolean;
  leaseSignatureBlock?: string;
}

const STORAGE_KEY = 'rollero_housing_leasing_screening_v1';

const DEFAULT_TSP = {
  minCreditScore: 620,
  minIncomeRatio: 2.5,
  maxEvictions: 0,
};

const PROPERTIES: PropertyListing[] = [
  {
    propertyId: 'orchard-court-1968',
    name: 'Orchard Court Residences',
    address: '412 Hawthorne Ave',
    cityState: 'Portland, OR',
    yearBuilt: 1968,
    totalUnits: 64,
    availableUnits: 4,
    baseRentMin: 1850,
    baseRentMax: 2450,
    rentStabilized: true,
    leadPaintRequired: true,
    floorPlans: [
      { unitNumber: '204B', label: '1 Bed / 1 Bath Courtyard', monthlyRent: 1850 },
      { unitNumber: '311A', label: '2 Bed / 1.5 Bath Corner', monthlyRent: 2450 },
    ],
  },
  {
    propertyId: 'meridian-lofts-2019',
    name: 'The Meridian Lofts',
    address: '890 W Fulton Market',
    cityState: 'Chicago, IL',
    yearBuilt: 2019,
    totalUnits: 128,
    availableUnits: 7,
    baseRentMin: 2350,
    baseRentMax: 3400,
    rentStabilized: false,
    leadPaintRequired: false,
    floorPlans: [
      { unitNumber: '508', label: 'Studio Loft', monthlyRent: 2350 },
      { unitNumber: '714', label: '2 Bed / 2 Bath Terrace', monthlyRent: 3400 },
    ],
  },
  {
    propertyId: 'aurora-terraces-2023',
    name: 'Aurora Terraces',
    address: '150 Waterfront Esplanade',
    cityState: 'Seattle, WA',
    yearBuilt: 2023,
    totalUnits: 210,
    availableUnits: 9,
    baseRentMin: 2790,
    baseRentMax: 4250,
    rentStabilized: true,
    leadPaintRequired: false,
    floorPlans: [
      { unitNumber: '1102', label: '1 Bed / 1 Bath Bay View', monthlyRent: 2790 },
      { unitNumber: '1804', label: '2 Bed / 2 Bath Penthouse', monthlyRent: 4250 },
    ],
  },
];

function evaluateTsp(credit: number, income: number, rent: number, evictions: number): {
  ratio: number;
  outcome: RecommendedOutcome;
  summary: string;
} {
  const ratio = rent > 0 ? Number((income / rent).toFixed(2)) : 0;
  if (evictions > DEFAULT_TSP.maxEvictions) {
    return {
      ratio,
      outcome: 'DENIAL',
      summary: `Prior eviction filing (${evictions}) exceeds TSP ceiling (${DEFAULT_TSP.maxEvictions}). Mandatory human leasing manager review & FCRA adverse action notice required.`,
    };
  }
  if (credit < DEFAULT_TSP.minCreditScore || ratio < DEFAULT_TSP.minIncomeRatio) {
    return {
      ratio,
      outcome: 'CONDITIONAL',
      summary: `Credit (${credit}) or income ratio (${ratio}×) falls below standard TSP (${DEFAULT_TSP.minCreditScore} / ${DEFAULT_TSP.minIncomeRatio}×). Eligible for guarantor or increased deposit under human sign-off.`,
    };
  }
  return {
    ratio,
    outcome: 'MATCH_PASSED',
    summary: `Meets objective Fair Housing / TSP screening thresholds (Credit ${credit} ≥ ${DEFAULT_TSP.minCreditScore}, Income ${ratio}× ≥ ${DEFAULT_TSP.minIncomeRatio}×, Evictions ${evictions}).`,
  };
}

function seedApplications(): ScreeningApplication[] {
  const now = new Date().toISOString();
  return [
    {
      applicationId: 'APP-8841',
      propertyId: 'orchard-court-1968',
      propertyName: 'Orchard Court Residences',
      unitNumber: '204B',
      monthlyRent: 1850,
      applicantName: 'Maya Lin',
      applicantEmail: 'maya.lin@example.com',
      creditScore: 718,
      monthlyGrossIncome: 5800,
      incomeRatio: 3.14,
      evictionCount: 0,
      recommendedOutcome: 'MATCH_PASSED',
      status: 'SCREENED_PASS',
      aiSummary:
        'Meets objective Fair Housing / TSP thresholds (Credit 718, Income 3.14×, 0 evictions). Pre-1978 Lead-Based Paint disclosure required before lease execution.',
      fairHousingGuardrailPassed: true,
      submittedAt: now,
    },
    {
      applicationId: 'APP-8842',
      propertyId: 'meridian-lofts-2019',
      propertyName: 'The Meridian Lofts',
      unitNumber: '508',
      monthlyRent: 2350,
      applicantName: 'Jordan Ramirez',
      applicantEmail: 'j.ramirez@example.com',
      creditScore: 595,
      monthlyGrossIncome: 6200,
      incomeRatio: 2.64,
      evictionCount: 0,
      recommendedOutcome: 'CONDITIONAL',
      status: 'PENDING_HUMAN_REVIEW',
      aiSummary:
        'Credit score (595) is below standard TSP minimum (620); income ratio passes (2.64×). Routed for Human Leasing Manager conditional approval or guarantor review.',
      fairHousingGuardrailPassed: true,
      submittedAt: now,
    },
    {
      applicationId: 'APP-8843',
      propertyId: 'aurora-terraces-2023',
      propertyName: 'Aurora Terraces',
      unitNumber: '1102',
      monthlyRent: 2790,
      applicantName: 'Noah Alvarez',
      applicantEmail: 'noah.alvarez@example.com',
      creditScore: 682,
      monthlyGrossIncome: 8100,
      incomeRatio: 2.9,
      evictionCount: 1,
      recommendedOutcome: 'DENIAL',
      status: 'PENDING_HUMAN_REVIEW',
      aiSummary:
        'Prior eviction record (1) triggers mandatory FCRA adverse action review. Autonomous denial is blocked pending Leasing Manager digital sign-off.',
      fairHousingGuardrailPassed: true,
      submittedAt: now,
    },
  ];
}

function loadApps(): ScreeningApplication[] {
  if (typeof window === 'undefined') return seedApplications();
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return seedApplications();
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : seedApplications();
  } catch {
    return seedApplications();
  }
}

function saveApps(apps: ScreeningApplication[]): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(apps));
  } catch {
    // ignore storage quota errors
  }
}

function statusLabel(status: ApplicationStatus): string {
  switch (status) {
    case 'SCREENED_PASS':
      return 'Match Passed';
    case 'PENDING_HUMAN_REVIEW':
      return 'Pending Human Review';
    case 'CONDITIONALLY_APPROVED':
      return 'Conditionally Approved';
    case 'APPROVED':
      return 'Manager Approved';
    case 'ADVERSE_ACTION_ISSUED':
      return 'Adverse Action Issued';
    case 'LEASE_EXECUTED':
      return 'Lease Executed';
    default:
      return 'Submitted';
  }
}

function statusBadge(status: ApplicationStatus): string {
  if (status === 'LEASE_EXECUTED' || status === 'APPROVED' || status === 'SCREENED_PASS') {
    return 'bg-emerald-100 text-emerald-800';
  }
  if (status === 'ADVERSE_ACTION_ISSUED') {
    return 'bg-rose-100 text-rose-800';
  }
  return 'bg-amber-100 text-amber-800';
}

interface ScreeningQueueOpsViewProps {
  reviewerEmail: string;
}

export function ScreeningQueueOpsView({ reviewerEmail }: ScreeningQueueOpsViewProps) {
  const [apps, setApps] = useState<ScreeningApplication[]>(() => loadApps());
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'PENDING' | 'PASSED'>('ALL');
  const [showNewModal, setShowNewModal] = useState(false);
  const [signOffTarget, setSignOffTarget] = useState<ScreeningApplication | null>(null);
  const [signOffNote, setSignOffNote] = useState('');
  const [leaseTarget, setLeaseTarget] = useState<ScreeningApplication | null>(null);
  const [leadPaintAck, setLeadPaintAck] = useState(false);
  const [signatureBlock, setSignatureBlock] = useState('');

  // New Application State
  const [newPropId, setNewPropId] = useState(PROPERTIES[0].propertyId);
  const [newApplicantName, setNewApplicantName] = useState('');
  const [newApplicantEmail, setNewApplicantEmail] = useState('');
  const [newCredit, setNewCredit] = useState('685');
  const [newIncome, setNewIncome] = useState('6200');
  const [newEvictions, setNewEvictions] = useState('0');

  useEffect(() => {
    saveApps(apps);
  }, [apps]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return apps.filter((a) => {
      if (statusFilter === 'PENDING' && a.status !== 'PENDING_HUMAN_REVIEW') return false;
      if (
        statusFilter === 'PASSED' &&
        a.status !== 'SCREENED_PASS' &&
        a.status !== 'APPROVED' &&
        a.status !== 'LEASE_EXECUTED'
      ) {
        return false;
      }
      if (!q) return true;
      return (
        a.applicantName.toLowerCase().includes(q) ||
        a.propertyName.toLowerCase().includes(q) ||
        a.unitNumber.toLowerCase().includes(q) ||
        a.applicationId.toLowerCase().includes(q)
      );
    });
  }, [apps, search, statusFilter]);

  function handleCreateApp(e: React.FormEvent) {
    e.preventDefault();
    const prop = PROPERTIES.find((p) => p.propertyId === newPropId) ?? PROPERTIES[0];
    const plan = prop.floorPlans[0];
    const credit = Math.max(300, Math.min(850, Number(newCredit) || 650));
    const income = Math.max(0, Number(newIncome) || 0);
    const evictions = Math.max(0, Math.round(Number(newEvictions) || 0));
    const evalRes = evaluateTsp(credit, income, plan.monthlyRent, evictions);
    const created: ScreeningApplication = {
      applicationId: `APP-${Math.floor(1000 + Math.random() * 9000)}`,
      propertyId: prop.propertyId,
      propertyName: prop.name,
      unitNumber: plan.unitNumber,
      monthlyRent: plan.monthlyRent,
      applicantName: newApplicantName.trim(),
      applicantEmail: newApplicantEmail.trim(),
      creditScore: credit,
      monthlyGrossIncome: income,
      incomeRatio: evalRes.ratio,
      evictionCount: evictions,
      recommendedOutcome: evalRes.outcome,
      status: evalRes.outcome === 'MATCH_PASSED' ? 'SCREENED_PASS' : 'PENDING_HUMAN_REVIEW',
      aiSummary: evalRes.summary,
      fairHousingGuardrailPassed: true,
      submittedAt: new Date().toISOString(),
    };
    setApps((prev) => [created, ...prev]);
    setNewApplicantName('');
    setNewApplicantEmail('');
    setShowNewModal(false);
  }

  function applySignOff(app: ScreeningApplication, decision: ApplicationStatus) {
    setApps((prev) =>
      prev.map((item) =>
        item.applicationId === app.applicationId
          ? {
              ...item,
              status: decision,
              humanReviewerEmail: reviewerEmail,
              humanSignOffNote:
                signOffNote.trim() || `Decision signed off by ${reviewerEmail} under FHA/FCRA review.`,
              adverseActionNoticeText:
                decision === 'ADVERSE_ACTION_ISSUED'
                  ? `FCRA Adverse Action Notice issued for ${item.applicantName} (${item.propertyName} #${item.unitNumber}) on ${new Date().toISOString().slice(0, 10)}.`
                  : item.adverseActionNoticeText,
            }
          : item
      )
    );
    setSignOffTarget(null);
    setSignOffNote('');
  }

  function handleExecuteLease(e: React.FormEvent) {
    e.preventDefault();
    if (!leaseTarget || !signatureBlock.trim()) return;
    setApps((prev) =>
      prev.map((item) =>
        item.applicationId === leaseTarget.applicationId
          ? {
              ...item,
              status: 'LEASE_EXECUTED',
              leadPaintAcknowledged: leadPaintAck,
              leaseSignatureBlock: signatureBlock.trim(),
            }
          : item
      )
    );
    setLeaseTarget(null);
    setLeadPaintAck(false);
    setSignatureBlock('');
  }

  const pendingCount = apps.filter((a) => a.status === 'PENDING_HUMAN_REVIEW').length;
  const approvedCount = apps.filter(
    (a) => a.status === 'APPROVED' || a.status === 'LEASE_EXECUTED'
  ).length;
  const totalAvailableUnits = PROPERTIES.reduce((acc, p) => acc + p.availableUnits, 0);

  return (
    <div className="space-y-6">
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 border-b border-slate-200 pb-5">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-wider text-blue-700">
            Fair Housing (FHA) &amp; FCRA Screening · Tenant Selection Plan
          </p>
          <h1 className="font-display text-xl font-bold text-slate-900 mt-0.5">
            Leasing &amp; Screening Queue
          </h1>
          <p className="text-xs text-slate-600 mt-1 max-w-2xl">
            Objective TSP screening (Credit ≥ {DEFAULT_TSP.minCreditScore}, Income ≥{' '}
            {DEFAULT_TSP.minIncomeRatio}× rent, Evictions ≤ {DEFAULT_TSP.maxEvictions}) with
            mandatory human manager sign-off for conditional approvals and adverse actions.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setShowNewModal(true)}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-blue-700 hover:bg-blue-600 rounded-md cursor-pointer self-start lg:self-auto"
        >
          <Plus className="w-3.5 h-3.5" aria-hidden="true" />
          <span>New Screening Application</span>
        </button>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 bg-white border border-slate-200 rounded-md divide-y sm:divide-y-0 sm:divide-x divide-slate-200">
        <div className="px-4 py-3">
          <div className="text-[11px] font-medium text-slate-500">Applications</div>
          <div className="font-mono text-xl font-bold text-slate-900 tabular-nums mt-0.5">
            {apps.length}
          </div>
        </div>
        <div className="px-4 py-3">
          <div className="text-[11px] font-medium text-slate-500">Pending Human Review</div>
          <div className="font-mono text-xl font-bold text-amber-700 tabular-nums mt-0.5">
            {pendingCount}
          </div>
        </div>
        <div className="px-4 py-3">
          <div className="text-[11px] font-medium text-slate-500">Approved / Executed</div>
          <div className="font-mono text-xl font-bold text-emerald-700 tabular-nums mt-0.5">
            {approvedCount}
          </div>
        </div>
        <div className="px-4 py-3">
          <div className="text-[11px] font-medium text-slate-500">Open Portfolio Units</div>
          <div className="font-mono text-xl font-bold text-blue-700 tabular-nums mt-0.5">
            {totalAvailableUnits}
          </div>
        </div>
      </div>

      {/* Property Cards Strip */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {PROPERTIES.map((prop) => (
          <div key={prop.propertyId} className="bg-white border border-slate-200 rounded-lg p-4 space-y-1.5">
            <div className="flex items-start justify-between gap-2">
              <div className="font-semibold text-sm text-slate-900">{prop.name}</div>
              <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-blue-50 text-blue-800">
                {prop.availableUnits} open
              </span>
            </div>
            <div className="text-xs text-slate-500">
              {prop.address}, {prop.cityState} · Built {prop.yearBuilt}
            </div>
            <div className="text-xs font-mono text-slate-700 pt-1">
              ${prop.baseRentMin.toLocaleString()}–${prop.baseRentMax.toLocaleString()}/mo
            </div>
            <div className="flex flex-wrap gap-1.5 pt-1 text-[10px]">
              {prop.rentStabilized && (
                <span className="px-1.5 py-0.5 bg-slate-100 text-slate-700 rounded">
                  Rent Stabilized
                </span>
              )}
              {prop.leadPaintRequired && (
                <span className="px-1.5 py-0.5 bg-amber-100 text-amber-800 rounded">
                  Lead Paint Disclosure
                </span>
              )}
            </div>
          </div>
        ))}
      </div>

      {/* Search & Filter */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="relative flex-1 max-w-sm">
          <Search
            className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2"
            aria-hidden="true"
          />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search applicant, property, or unit..."
            className="w-full pl-8 pr-3 py-2 text-xs bg-white border border-slate-300 rounded-md focus:outline-none focus:border-blue-500"
          />
        </div>

        <div className="inline-flex bg-slate-200/70 p-1 rounded-md self-start">
          {(
            [
              { key: 'ALL', label: `All (${apps.length})` },
              { key: 'PENDING', label: `Review (${pendingCount})` },
              { key: 'PASSED', label: 'Passed / Active' },
            ] as const
          ).map((t) => (
            <button
              key={t.key}
              type="button"
              onClick={() => setStatusFilter(t.key)}
              className={`px-3 py-1 text-xs font-medium rounded cursor-pointer ${
                statusFilter === t.key ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {/* Queue List */}
      <div className="space-y-3">
        {filtered.map((app) => {
          const prop = PROPERTIES.find((p) => p.propertyId === app.propertyId);
          return (
            <div key={app.applicationId} className="bg-white border border-slate-200 rounded-lg p-5 space-y-3">
              <div className="flex flex-col md:flex-row md:items-start justify-between gap-3">
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-xs font-semibold text-slate-500">
                      {app.applicationId}
                    </span>
                    <span className="text-sm font-bold text-slate-900">{app.applicantName}</span>
                    <span className={`px-2 py-0.5 text-[10px] font-semibold rounded ${statusBadge(app.status)}`}>
                      {statusLabel(app.status)}
                    </span>
                    {app.fairHousingGuardrailPassed && (
                      <span className="inline-flex items-center gap-1 text-[10px] font-medium text-emerald-700">
                        <ShieldCheck className="w-3 h-3" aria-hidden="true" />
                        FHA Clean
                      </span>
                    )}
                  </div>
                  <div className="text-xs text-slate-600">
                    {app.propertyName} · Unit {app.unitNumber} · ${app.monthlyRent.toLocaleString()}/mo ·{' '}
                    <span className="font-mono">{app.applicantEmail}</span>
                  </div>
                  <p className="text-xs text-slate-600 leading-relaxed pt-1">{app.aiSummary}</p>
                </div>

                <div className="flex flex-wrap items-center gap-3 text-xs font-mono shrink-0">
                  <div className="bg-slate-50 border border-slate-200 rounded px-2.5 py-1.5 text-center">
                    <div className="text-[10px] text-slate-500 font-sans">Credit</div>
                    <div className={app.creditScore < DEFAULT_TSP.minCreditScore ? 'text-amber-700 font-bold' : 'text-slate-900 font-bold'}>
                      {app.creditScore}
                    </div>
                  </div>
                  <div className="bg-slate-50 border border-slate-200 rounded px-2.5 py-1.5 text-center">
                    <div className="text-[10px] text-slate-500 font-sans">Income Ratio</div>
                    <div className={app.incomeRatio < DEFAULT_TSP.minIncomeRatio ? 'text-amber-700 font-bold' : 'text-slate-900 font-bold'}>
                      {app.incomeRatio.toFixed(2)}×
                    </div>
                  </div>
                  <div className="bg-slate-50 border border-slate-200 rounded px-2.5 py-1.5 text-center">
                    <div className="text-[10px] text-slate-500 font-sans">Evictions</div>
                    <div className={app.evictionCount > 0 ? 'text-rose-700 font-bold' : 'text-slate-900 font-bold'}>
                      {app.evictionCount}
                    </div>
                  </div>
                </div>
              </div>

              {app.humanSignOffNote && (
                <div className="text-[11px] text-slate-600 bg-slate-50 border-l-2 border-blue-600 px-3 py-1.5">
                  <span className="font-semibold text-slate-800">Reviewer ({app.humanReviewerEmail}):</span>{' '}
                  {app.humanSignOffNote}
                </div>
              )}

              <div className="flex flex-wrap items-center justify-end gap-2 pt-1 border-t border-slate-100">
                {(app.status === 'PENDING_HUMAN_REVIEW' || app.status === 'SUBMITTED') && (
                  <button
                    type="button"
                    onClick={() => setSignOffTarget(app)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded cursor-pointer"
                  >
                    <UserCheck className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Human Sign-Off</span>
                  </button>
                )}
                {(app.status === 'SCREENED_PASS' ||
                  app.status === 'APPROVED' ||
                  app.status === 'CONDITIONALLY_APPROVED') && (
                  <button
                    type="button"
                    onClick={() => {
                      setLeaseTarget(app);
                      setLeadPaintAck(!prop?.leadPaintRequired);
                      setSignatureBlock(app.applicantName);
                    }}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-emerald-700 hover:bg-emerald-600 rounded cursor-pointer"
                  >
                    <FileSignature className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Execute Lease</span>
                  </button>
                )}
                {app.status === 'LEASE_EXECUTED' && (
                  <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-700">
                    <FileCheck2 className="w-3.5 h-3.5" aria-hidden="true" />
                    Signed by {app.leaseSignatureBlock}
                  </span>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* New Application Modal */}
      {showNewModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 flex items-center justify-center p-4">
          <form
            onSubmit={handleCreateApp}
            className="bg-white rounded-xl border border-slate-200 max-w-md w-full overflow-hidden shadow-xl"
          >
            <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
              <h3 className="font-display text-base font-bold text-slate-900">
                New Screening Application
              </h3>
              <button
                type="button"
                onClick={() => setShowNewModal(false)}
                className="p-1 text-slate-400 hover:text-slate-900 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-5 space-y-3 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Property</label>
                <select
                  value={newPropId}
                  onChange={(e) => setNewPropId(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-md bg-white"
                >
                  {PROPERTIES.map((p) => (
                    <option key={p.propertyId} value={p.propertyId}>
                      {p.name} ({p.cityState}) — ${p.floorPlans[0].monthlyRent}/mo
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Applicant Name</label>
                <input
                  required
                  type="text"
                  value={newApplicantName}
                  onChange={(e) => setNewApplicantName(e.target.value)}
                  placeholder="Full legal name"
                  className="w-full px-3 py-2 border border-slate-300 rounded-md"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Applicant Email</label>
                <input
                  required
                  type="email"
                  value={newApplicantEmail}
                  onChange={(e) => setNewApplicantEmail(e.target.value)}
                  placeholder="applicant@example.com"
                  className="w-full px-3 py-2 border border-slate-300 rounded-md"
                />
              </div>
              <div className="grid grid-cols-3 gap-2.5">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Credit</label>
                  <input
                    type="number"
                    value={newCredit}
                    onChange={(e) => setNewCredit(e.target.value)}
                    className="w-full px-2.5 py-2 border border-slate-300 rounded-md font-mono"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Income/mo</label>
                  <input
                    type="number"
                    value={newIncome}
                    onChange={(e) => setNewIncome(e.target.value)}
                    className="w-full px-2.5 py-2 border border-slate-300 rounded-md font-mono"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Evictions</label>
                  <input
                    type="number"
                    min={0}
                    value={newEvictions}
                    onChange={(e) => setNewEvictions(e.target.value)}
                    className="w-full px-2.5 py-2 border border-slate-300 rounded-md font-mono"
                  />
                </div>
              </div>
            </div>
            <div className="px-5 py-3 border-t border-slate-200 bg-slate-50 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowNewModal(false)}
                className="px-3 py-1.5 text-xs border border-slate-300 bg-white rounded cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-1.5 text-xs font-semibold text-white bg-blue-700 hover:bg-blue-600 rounded cursor-pointer"
              >
                Run TSP Screening
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Human Sign-Off Modal */}
      {signOffTarget && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl border border-slate-200 max-w-md w-full overflow-hidden shadow-xl">
            <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <ShieldAlert className="w-4 h-4 text-amber-600" aria-hidden="true" />
                <h3 className="font-display text-sm font-bold text-slate-900">
                  Human Sign-Off — {signOffTarget.applicantName}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setSignOffTarget(null)}
                className="p-1 text-slate-400 hover:text-slate-900 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-5 space-y-3 text-xs">
              <p className="text-slate-600">{signOffTarget.aiSummary}</p>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Reviewer Note</label>
                <textarea
                  rows={3}
                  value={signOffNote}
                  onChange={(e) => setSignOffNote(e.target.value)}
                  placeholder="Document objective basis for approval, conditional terms, or FCRA adverse action..."
                  className="w-full px-3 py-2 border border-slate-300 rounded-md"
                />
              </div>
              <div className="grid grid-cols-1 gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => applySignOff(signOffTarget, 'APPROVED')}
                  className="w-full py-2 text-xs font-semibold text-white bg-emerald-700 hover:bg-emerald-600 rounded-md cursor-pointer"
                >
                  Approve Application
                </button>
                <button
                  type="button"
                  onClick={() => applySignOff(signOffTarget, 'CONDITIONALLY_APPROVED')}
                  className="w-full py-2 text-xs font-semibold text-white bg-amber-600 hover:bg-amber-500 rounded-md cursor-pointer"
                >
                  Conditionally Approve (Guarantor / Deposit)
                </button>
                <button
                  type="button"
                  onClick={() => applySignOff(signOffTarget, 'ADVERSE_ACTION_ISSUED')}
                  className="w-full py-2 text-xs font-semibold text-white bg-rose-700 hover:bg-rose-600 rounded-md cursor-pointer"
                >
                  Issue FCRA Adverse Action Notice
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Lease Execution Modal */}
      {leaseTarget && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 flex items-center justify-center p-4">
          <form
            onSubmit={handleExecuteLease}
            className="bg-white rounded-xl border border-slate-200 max-w-md w-full overflow-hidden shadow-xl"
          >
            <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
              <h3 className="font-display text-sm font-bold text-slate-900">
                Execute Digital Lease — Unit {leaseTarget.unitNumber}
              </h3>
              <button
                type="button"
                onClick={() => setLeaseTarget(null)}
                className="p-1 text-slate-400 hover:text-slate-900 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-5 space-y-3 text-xs">
              <div className="text-slate-600">
                {leaseTarget.propertyName} · ${leaseTarget.monthlyRent.toLocaleString()}/mo
              </div>
              {PROPERTIES.find((p) => p.propertyId === leaseTarget.propertyId)?.leadPaintRequired && (
                <label className="flex items-start gap-2 p-3 bg-amber-50 border border-amber-200 rounded-md text-amber-900 cursor-pointer">
                  <input
                    required
                    type="checkbox"
                    checked={leadPaintAck}
                    onChange={(e) => setLeadPaintAck(e.target.checked)}
                    className="mt-0.5 accent-amber-700"
                  />
                  <span>
                    Pre-1978 EPA Lead-Based Paint disclosure packet acknowledged by resident and
                    leasing manager.
                  </span>
                </label>
              )}
              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Electronic Signature
                </label>
                <input
                  required
                  type="text"
                  value={signatureBlock}
                  onChange={(e) => setSignatureBlock(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-md font-mono"
                />
              </div>
            </div>
            <div className="px-5 py-3 border-t border-slate-200 bg-slate-50 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setLeaseTarget(null)}
                className="px-3 py-1.5 text-xs border border-slate-300 bg-white rounded cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-1.5 text-xs font-semibold text-white bg-emerald-700 hover:bg-emerald-600 rounded cursor-pointer"
              >
                Sign &amp; Execute Lease
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
