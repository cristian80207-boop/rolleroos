import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Download,
  FileCode2,
  Play,
  Plus,
  ShieldAlert,
  ShieldCheck,
  X,
} from 'lucide-react';
import {
  createTenantComplianceFile,
  generateAndValidateTracsBatch,
  subscribeComplianceQueueStore,
} from '../../lib/complianceQueueStore';
import type {
  ComplianceQueueSnapshot,
  TenantComplianceFileRecord,
} from '../../types/complianceQueue';

interface HudTracsConsoleViewProps {
  actorUid: string;
  onOpenComplianceQueue?: () => void;
}

export function HudTracsConsoleView({
  actorUid,
  onOpenComplianceQueue,
}: HudTracsConsoleViewProps) {
  const [snap, setSnap] = useState<ComplianceQueueSnapshot | null>(null);
  const [selectedPropertyId, setSelectedPropertyId] = useState<string>('prop_denver_01');
  const [showNew50059, setShowNew50059] = useState(false);

  // HUD 50059 New File Form
  const [unitNumber, setUnitNumber] = useState('');
  const [headOfHousehold, setHeadOfHousehold] = useState('');
  const [householdSize, setHouseholdSize] = useState('2');
  const [certificationType, setCertificationType] =
    useState<TenantComplianceFileRecord['certificationType']>('ANNUAL');
  const [recertMilestoneDays, setRecertMilestoneDays] = useState('90');
  const [grossAnnualIncome, setGrossAnnualIncome] = useState('42000');
  const [amiLimitPercent, setAmiLimitPercent] = useState<'30' | '50' | '60' | '80'>('60');
  const [incomePercentOfAmi, setIncomePercentOfAmi] = useState('56.5');
  const [studentStatus, setStudentStatus] =
    useState<TenantComplianceFileRecord['studentStatus']>('NON_STUDENT');
  const [hapContractAmount, setHapContractAmount] = useState('1120');
  const [tenantRent, setTenantRent] = useState('620');
  const [utilityAllowance, setUtilityAllowance] = useState('95');

  // TRACS MAT Validator Form
  const [matType, setMatType] = useState<'MAT10' | 'MAT30'>('MAT30');
  const [hapVoucherAmount, setHapVoucherAmount] = useState('42650.00');
  const [ledgerReconciledAmount, setLedgerReconciledAmount] = useState('42650.00');
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [activePayloadId, setActivePayloadId] = useState<string | null>(null);

  useEffect(() => {
    return subscribeComplianceQueueStore(setSnap);
  }, []);

  const activeProperty = useMemo(
    () =>
      snap?.properties.find((p) => p.propertyId === selectedPropertyId) ??
      snap?.properties[0] ??
      null,
    [snap, selectedPropertyId]
  );

  const propertyFiles = useMemo(
    () =>
      snap?.tenantFiles.filter((f) => f.propertyId === activeProperty?.propertyId) ?? [],
    [snap, activeProperty]
  );

  const propertyTracs = useMemo(
    () =>
      snap?.tracsSubmissions.filter((t) => t.propertyId === activeProperty?.propertyId) ?? [],
    [snap, activeProperty]
  );

  const pendingEscalationCount = useMemo(
    () =>
      snap?.escalations.filter((e) => e.status === 'PENDING_HUMAN_SIGN_OFF').length ?? 0,
    [snap]
  );

  async function handleCreate50059(e: React.FormEvent) {
    e.preventDefault();
    if (!activeProperty || !unitNumber.trim() || !headOfHousehold.trim()) return;
    const created = await createTenantComplianceFile({
      propertyId: activeProperty.propertyId,
      unitNumber,
      headOfHousehold,
      householdSize: Math.max(1, Number(householdSize) || 1),
      certificationType,
      recertMilestoneDays: Math.max(0, Number(recertMilestoneDays) || 90),
      grossAnnualIncome: Math.max(0, Number(grossAnnualIncome) || 0),
      amiLimitPercent: Number(amiLimitPercent) as 30 | 50 | 60 | 80,
      incomePercentOfAmi: Math.max(0, Number(incomePercentOfAmi) || 0),
      studentStatus,
      hapContractAmount: Math.max(0, Number(hapContractAmount) || 0),
      tenantRent: Math.max(0, Number(tenantRent) || 0),
      utilityAllowance: Math.max(0, Number(utilityAllowance) || 0),
      actorUid,
      actorRole: 'COMPLIANCE_OFFICER',
    });
    setUnitNumber('');
    setHeadOfHousehold('');
    setShowNew50059(false);
    setStatusMessage(
      created.status === 'HITL_ESCALATED'
        ? `HUD 50059 created for Unit ${created.unitNumber} and routed to Compliance Queue for review.`
        : `HUD 50059 created for Unit ${created.unitNumber} (${created.status.replace(/_/g, ' ')}).`
    );
  }

  async function handleRunTracsValidation(e: React.FormEvent) {
    e.preventDefault();
    if (!activeProperty) return;
    const voucher = Number(hapVoucherAmount) || 0;
    const ledger = Number(ledgerReconciledAmount) || 0;
    const batch = await generateAndValidateTracsBatch({
      property: activeProperty,
      matType,
      hapVoucherAmount: voucher,
      ledgerReconciledAmount: ledger,
      files: propertyFiles,
      actorUid,
      actorRole: 'COMPLIANCE_OFFICER',
    });
    setActivePayloadId(batch.submissionId);
    setStatusMessage(
      batch.status === 'BLOCKED_HITL'
        ? `TRACS ${batch.matType} batch ${batch.batchNumber} blocked ($${batch.varianceAmount.toFixed(2)} variance > $1.00) and escalated to the Compliance Queue.`
        : `TRACS ${batch.matType} batch ${batch.batchNumber} validated and transmitted with $0.00 variance fault.`
    );
  }

  function downloadMatFile(batchNumber: string, payload: string) {
    const blob = new Blob([payload], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${batchNumber}.mat`;
    a.click();
    URL.revokeObjectURL(url);
  }

  if (!snap || !activeProperty) return null;

  const selectedPayload =
    propertyTracs.find((t) => t.submissionId === activePayloadId) ?? propertyTracs[0] ?? null;
  const totalHap = propertyFiles.reduce((acc, f) => acc + f.hapContractAmount, 0);
  const blockedCount = propertyTracs.filter((t) => t.status === 'BLOCKED_HITL').length;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 border-b border-slate-200 pb-5">
        <div className="space-y-1">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-blue-700">
            HUD Handbook 4350.3 · TRACS 202D · Form 50059
          </p>
          <h1 className="font-display text-xl font-bold text-slate-900">
            HUD 50059 &amp; TRACS Console
          </h1>
          <p className="text-xs text-slate-600 max-w-2xl">
            Manage HUD 50059 tenant certifications, generate MAT10/MAT30 voucher batches, reconcile
            HAP claims against the rent ledger, and route faults exceeding $1.00 straight to the
            Compliance Queue.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <select
            aria-label="Active HUD TRACS property"
            value={activeProperty.propertyId}
            onChange={(e) => setSelectedPropertyId(e.target.value)}
            className="px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded-md"
          >
            {snap.properties.map((p) => (
              <option key={p.propertyId} value={p.propertyId}>
                {p.name} ({p.city}, {p.state})
              </option>
            ))}
          </select>

          {onOpenComplianceQueue && pendingEscalationCount > 0 && (
            <button
              type="button"
              onClick={onOpenComplianceQueue}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-amber-900 bg-amber-100 hover:bg-amber-200 border border-amber-300 rounded-md cursor-pointer"
            >
              <ShieldAlert className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Compliance Queue ({pendingEscalationCount})</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => setShowNew50059(true)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-md cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" aria-hidden="true" />
            <span>New HUD 50059</span>
          </button>
        </div>
      </div>

      {statusMessage && (
        <div className="flex items-center justify-between gap-3 px-4 py-2.5 text-xs font-medium bg-blue-50 border border-blue-200 text-blue-900 rounded-md">
          <span>{statusMessage}</span>
          <button
            type="button"
            onClick={() => setStatusMessage(null)}
            className="text-blue-700 hover:text-blue-950 cursor-pointer"
            aria-label="Dismiss notice"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 bg-white border border-slate-200 rounded-md divide-y sm:divide-y-0 sm:divide-x divide-slate-200">
        <div className="px-4 py-3">
          <div className="text-[11px] font-medium text-slate-500">50059 Files</div>
          <div className="font-mono text-xl font-bold text-slate-900 tabular-nums mt-0.5">
            {propertyFiles.length}
          </div>
        </div>
        <div className="px-4 py-3">
          <div className="text-[11px] font-medium text-slate-500">Monthly HAP Roll</div>
          <div className="font-mono text-xl font-bold text-slate-900 tabular-nums mt-0.5">
            ${totalHap.toLocaleString()}
          </div>
        </div>
        <div className="px-4 py-3">
          <div className="text-[11px] font-medium text-slate-500">Blocked TRACS Batches</div>
          <div className="font-mono text-xl font-bold text-rose-700 tabular-nums mt-0.5">
            {blockedCount}
          </div>
        </div>
        <div className="px-4 py-3">
          <div className="text-[11px] font-medium text-slate-500">MOR Readiness Score</div>
          <div className="font-mono text-xl font-bold text-emerald-700 tabular-nums mt-0.5">
            {activeProperty.morReadinessScore}%
          </div>
        </div>
      </div>

      {/* Main Split: TRACS .MAT Batch Validator + Payload Preview */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
        <form
          onSubmit={(e) => void handleRunTracsValidation(e)}
          className="xl:col-span-5 bg-white border border-slate-200 rounded-lg p-5 space-y-4"
        >
          <div className="flex items-center gap-2">
            <FileCode2 className="w-4 h-4 text-blue-700" aria-hidden="true" />
            <h2 className="font-display text-sm font-bold text-slate-900">
              TRACS .MAT Batch Validator
            </h2>
          </div>
          <p className="text-xs text-slate-600">
            Reconcile monthly HAP voucher claim against the active tenant ledger. Any variance over{' '}
            <span className="font-mono font-semibold">$1.00</span> automatically halts transmission
            and opens a Compliance Queue escalation.
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
            <div>
              <label htmlFor="tracs-mat-type" className="block font-semibold text-slate-700 mb-1">
                MAT Type
              </label>
              <select
                id="tracs-mat-type"
                value={matType}
                onChange={(e) => setMatType(e.target.value as 'MAT10' | 'MAT30')}
                className="w-full px-2.5 py-2 border border-slate-300 rounded-md bg-white"
              >
                <option value="MAT30">MAT30 (HAP Voucher)</option>
                <option value="MAT10">MAT10 (Tenant Data)</option>
              </select>
            </div>
            <div>
              <label htmlFor="tracs-voucher" className="block font-semibold text-slate-700 mb-1">
                HAP Voucher ($)
              </label>
              <input
                id="tracs-voucher"
                type="number"
                step="0.01"
                value={hapVoucherAmount}
                onChange={(e) => setHapVoucherAmount(e.target.value)}
                className="w-full px-2.5 py-2 border border-slate-300 rounded-md font-mono"
              />
            </div>
            <div>
              <label htmlFor="tracs-ledger" className="block font-semibold text-slate-700 mb-1">
                Ledger Total ($)
              </label>
              <input
                id="tracs-ledger"
                type="number"
                step="0.01"
                value={ledgerReconciledAmount}
                onChange={(e) => setLedgerReconciledAmount(e.target.value)}
                className="w-full px-2.5 py-2 border border-slate-300 rounded-md font-mono"
              />
            </div>
          </div>

          <button
            type="submit"
            className="w-full inline-flex items-center justify-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-md cursor-pointer"
          >
            <Play className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Validate &amp; Generate {matType} Batch</span>
          </button>

          {/* Submissions History */}
          <div className="pt-3 border-t border-slate-200 space-y-2">
            <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
              Recent Batches ({propertyTracs.length})
            </div>
            {propertyTracs.length === 0 ? (
              <p className="text-xs text-slate-500">No TRACS batches generated for this site yet.</p>
            ) : (
              propertyTracs.map((batch) => (
                <button
                  key={batch.submissionId}
                  type="button"
                  onClick={() => setActivePayloadId(batch.submissionId)}
                  className={`w-full text-left p-2.5 rounded-md border text-xs transition-colors cursor-pointer ${
                    selectedPayload?.submissionId === batch.submissionId
                      ? 'border-blue-600 bg-blue-50/50'
                      : 'border-slate-200 hover:bg-slate-50'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono font-semibold text-slate-900">
                      {batch.batchNumber}
                    </span>
                    <span
                      className={`px-1.5 py-0.5 text-[10px] font-semibold rounded ${
                        batch.status === 'TRANSMITTED'
                          ? 'bg-emerald-100 text-emerald-800'
                          : 'bg-rose-100 text-rose-800'
                      }`}
                    >
                      {batch.status === 'TRANSMITTED' ? 'TRANSMITTED' : 'BLOCKED (HITL)'}
                    </span>
                  </div>
                  <div className="mt-1 flex items-center justify-between text-[11px] text-slate-600 font-mono">
                    <span>Claim: ${batch.hapVoucherAmount.toLocaleString()}</span>
                    <span>Var: ${batch.varianceAmount.toFixed(2)}</span>
                  </div>
                </button>
              ))
            )}
          </div>
        </form>

        {/* Payload Preview Panel */}
        <div className="xl:col-span-7 bg-[#0b1120] border border-slate-800 rounded-lg p-5 text-slate-100 flex flex-col">
          <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-800">
            <div>
              <div className="text-[11px] font-mono text-slate-400">
                {selectedPayload ? selectedPayload.batchNumber : 'No batch selected'}
              </div>
              <h2 className="font-display text-sm font-bold text-white mt-0.5">
                TRACS .MAT File Payload Preview
              </h2>
            </div>

            {selectedPayload && (
              <div className="flex items-center gap-2">
                <span
                  className={`inline-flex items-center gap-1 px-2 py-0.5 text-[10px] font-semibold rounded ${
                    selectedPayload.validationStatus === 'PASSED'
                      ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                      : 'bg-rose-500/20 text-rose-300 border border-rose-500/30'
                  }`}
                >
                  {selectedPayload.validationStatus === 'PASSED' ? (
                    <CheckCircle2 className="w-3 h-3" aria-hidden="true" />
                  ) : (
                    <AlertTriangle className="w-3 h-3" aria-hidden="true" />
                  )}
                  {selectedPayload.validationStatus}
                </span>
                <button
                  type="button"
                  onClick={() =>
                    downloadMatFile(selectedPayload.batchNumber, selectedPayload.matPayloadPreview)
                  }
                  className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-medium bg-slate-800 hover:bg-slate-700 text-white rounded border border-slate-700 cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Download .MAT</span>
                </button>
              </div>
            )}
          </div>

          <pre className="flex-1 mt-4 p-4 rounded-md bg-[#0f172a] border border-slate-800 font-mono text-xs text-emerald-200 whitespace-pre-wrap break-words leading-relaxed overflow-x-auto">
            {selectedPayload
              ? selectedPayload.matPayloadPreview
              : 'Generate a MAT10 or MAT30 batch to preview the HUD TRACS payload.'}
          </pre>

          {selectedPayload && (
            <div className="mt-3 pt-3 border-t border-slate-800 flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono text-slate-400">
              <span className="truncate">SHA-256: {selectedPayload.sha256Hash}</span>
              <span>
                {selectedPayload.signedOffBy
                  ? `Signed by: ${selectedPayload.signedOffBy}`
                  : 'Awaiting Compliance Officer Sign-Off'}
              </span>
            </div>
          )}
        </div>
      </div>

      {/* HUD 50059 Tenant Certifications Table */}
      <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
        <div className="px-5 py-3.5 border-b border-slate-200 flex items-center justify-between">
          <h2 className="font-display text-sm font-bold text-slate-900">
            Active HUD 50059 Certifications — {activeProperty.name}
          </h2>
          <span className="text-xs font-mono text-slate-500">{propertyFiles.length} records</span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead className="bg-slate-50 border-b border-slate-200 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
              <tr>
                <th className="px-4 py-2.5">Unit</th>
                <th className="px-4 py-2.5">Head of Household</th>
                <th className="px-4 py-2.5">Type</th>
                <th className="px-4 py-2.5">Due Date</th>
                <th className="px-4 py-2.5 text-right">Annual Income</th>
                <th className="px-4 py-2.5 text-right">% AMI</th>
                <th className="px-4 py-2.5 text-right">HAP / Rent</th>
                <th className="px-4 py-2.5">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 text-xs">
              {propertyFiles.map((file) => (
                <tr key={file.fileId} className="hover:bg-slate-50">
                  <td className="px-4 py-2.5 font-mono font-semibold text-slate-900">
                    {file.unitNumber}
                  </td>
                  <td className="px-4 py-2.5 text-slate-800">{file.headOfHousehold}</td>
                  <td className="px-4 py-2.5 text-slate-600">{file.certificationType}</td>
                  <td className="px-4 py-2.5 font-mono text-slate-600">{file.dueDate}</td>
                  <td className="px-4 py-2.5 text-right font-mono tabular-nums text-slate-900">
                    ${file.grossAnnualIncome.toLocaleString()}
                  </td>
                  <td
                    className={`px-4 py-2.5 text-right font-mono font-semibold tabular-nums ${
                      file.overIncome140Flag ? 'text-rose-700' : 'text-slate-700'
                    }`}
                  >
                    {file.incomePercentOfAmi.toFixed(1)}%
                  </td>
                  <td className="px-4 py-2.5 text-right font-mono tabular-nums text-slate-600 whitespace-nowrap">
                    ${file.hapContractAmount.toLocaleString()} / ${file.tenantRent.toLocaleString()}
                  </td>
                  <td className="px-4 py-2.5">
                    <span
                      className={`inline-flex items-center gap-1 px-2 py-0.5 text-[10px] font-semibold rounded whitespace-nowrap ${
                        file.status === 'COMPLIANT'
                          ? 'bg-emerald-100 text-emerald-800'
                          : file.status === 'HITL_ESCALATED'
                            ? 'bg-rose-100 text-rose-800'
                            : 'bg-amber-100 text-amber-800'
                      }`}
                    >
                      {file.status === 'COMPLIANT' && (
                        <ShieldCheck className="w-3 h-3" aria-hidden="true" />
                      )}
                      {file.status.replace(/_/g, ' ')}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* New HUD 50059 Modal */}
      {showNew50059 && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 flex items-center justify-center p-4">
          <form
            onSubmit={(e) => void handleCreate50059(e)}
            className="bg-white rounded-xl border border-slate-200 max-w-xl w-full max-h-[85vh] flex flex-col overflow-hidden shadow-xl"
          >
            <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
              <h3 className="font-display text-base font-bold text-slate-900">
                New HUD 50059 Certification — {activeProperty.name}
              </h3>
              <button
                type="button"
                onClick={() => setShowNew50059(false)}
                className="p-1 text-slate-400 hover:text-slate-900 cursor-pointer"
                aria-label="Close modal"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-5 overflow-y-auto grid grid-cols-1 sm:grid-cols-2 gap-3.5 text-xs">
              <div>
                <label htmlFor="f50059-unit" className="block font-semibold text-slate-700 mb-1">
                  Unit Number
                </label>
                <input
                  id="f50059-unit"
                  required
                  type="text"
                  value={unitNumber}
                  onChange={(e) => setUnitNumber(e.target.value)}
                  placeholder="e.g. 205B"
                  className="w-full px-3 py-2 border border-slate-300 rounded-md"
                />
              </div>
              <div>
                <label htmlFor="f50059-hoh" className="block font-semibold text-slate-700 mb-1">
                  Head of Household
                </label>
                <input
                  id="f50059-hoh"
                  required
                  type="text"
                  value={headOfHousehold}
                  onChange={(e) => setHeadOfHousehold(e.target.value)}
                  placeholder="Full legal name"
                  className="w-full px-3 py-2 border border-slate-300 rounded-md"
                />
              </div>
              <div>
                <label htmlFor="f50059-type" className="block font-semibold text-slate-700 mb-1">
                  Certification Type
                </label>
                <select
                  id="f50059-type"
                  value={certificationType}
                  onChange={(e) =>
                    setCertificationType(
                      e.target.value as TenantComplianceFileRecord['certificationType']
                    )
                  }
                  className="w-full px-3 py-2 border border-slate-300 rounded-md bg-white"
                >
                  <option value="ANNUAL">ANNUAL</option>
                  <option value="INITIAL">INITIAL</option>
                  <option value="INTERIM">INTERIM</option>
                  <option value="TERMINATION">TERMINATION</option>
                </select>
              </div>
              <div>
                <label htmlFor="f50059-hh" className="block font-semibold text-slate-700 mb-1">
                  Household Size
                </label>
                <input
                  id="f50059-hh"
                  type="number"
                  min={1}
                  max={10}
                  value={householdSize}
                  onChange={(e) => setHouseholdSize(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-md"
                />
              </div>
              <div>
                <label htmlFor="f50059-inc" className="block font-semibold text-slate-700 mb-1">
                  Gross Annual Income ($)
                </label>
                <input
                  id="f50059-inc"
                  type="number"
                  value={grossAnnualIncome}
                  onChange={(e) => setGrossAnnualIncome(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-md font-mono"
                />
              </div>
              <div>
                <label htmlFor="f50059-ami" className="block font-semibold text-slate-700 mb-1">
                  % of AMI (140%+ triggers NAUR)
                </label>
                <input
                  id="f50059-ami"
                  type="number"
                  step="0.1"
                  value={incomePercentOfAmi}
                  onChange={(e) => setIncomePercentOfAmi(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-md font-mono"
                />
              </div>
              <div>
                <label htmlFor="f50059-tier" className="block font-semibold text-slate-700 mb-1">
                  AMI Tier Limit
                </label>
                <select
                  id="f50059-tier"
                  value={amiLimitPercent}
                  onChange={(e) => setAmiLimitPercent(e.target.value as '30' | '50' | '60' | '80')}
                  className="w-full px-3 py-2 border border-slate-300 rounded-md bg-white"
                >
                  <option value="30">30% AMI</option>
                  <option value="50">50% AMI</option>
                  <option value="60">60% AMI</option>
                  <option value="80">80% AMI</option>
                </select>
              </div>
              <div>
                <label htmlFor="f50059-stu" className="block font-semibold text-slate-700 mb-1">
                  Student Status
                </label>
                <select
                  id="f50059-stu"
                  value={studentStatus}
                  onChange={(e) =>
                    setStudentStatus(e.target.value as TenantComplianceFileRecord['studentStatus'])
                  }
                  className="w-full px-3 py-2 border border-slate-300 rounded-md bg-white"
                >
                  <option value="NON_STUDENT">Non-Student</option>
                  <option value="MIXED">Mixed Household</option>
                  <option value="ALL_FULL_TIME_EXEMPT_PENDING">
                    All Full-Time (Exemption Pending — Escalates)
                  </option>
                  <option value="EXEMPT_VERIFIED">Exempt Verified</option>
                </select>
              </div>
              <div>
                <label htmlFor="f50059-hap" className="block font-semibold text-slate-700 mb-1">
                  HAP Subsidy ($)
                </label>
                <input
                  id="f50059-hap"
                  type="number"
                  value={hapContractAmount}
                  onChange={(e) => setHapContractAmount(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-md font-mono"
                />
              </div>
              <div>
                <label htmlFor="f50059-rent" className="block font-semibold text-slate-700 mb-1">
                  Tenant Rent ($)
                </label>
                <input
                  id="f50059-rent"
                  type="number"
                  value={tenantRent}
                  onChange={(e) => setTenantRent(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-md font-mono"
                />
              </div>
              <div>
                <label htmlFor="f50059-ua" className="block font-semibold text-slate-700 mb-1">
                  Utility Allowance ($)
                </label>
                <input
                  id="f50059-ua"
                  type="number"
                  value={utilityAllowance}
                  onChange={(e) => setUtilityAllowance(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-md font-mono"
                />
              </div>
              <div>
                <label htmlFor="f50059-days" className="block font-semibold text-slate-700 mb-1">
                  Days Until Due
                </label>
                <input
                  id="f50059-days"
                  type="number"
                  value={recertMilestoneDays}
                  onChange={(e) => setRecertMilestoneDays(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-md font-mono"
                />
              </div>
            </div>

            <div className="px-5 py-3 border-t border-slate-200 bg-slate-50 flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowNew50059(false)}
                className="px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-1.5 text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded cursor-pointer"
              >
                Save HUD 50059
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
