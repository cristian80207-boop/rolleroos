import React, { useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  ClipboardCheck,
  History,
  RotateCcw,
  ShieldAlert,
  ShieldCheck,
  XCircle,
} from 'lucide-react';
import {
  canRoleResolveEscalation,
  COMPLIANCE_ROLE_LABELS,
  resetComplianceQueueStore,
  resolveHitlEscalation,
  subscribeComplianceQueueStore,
} from '../../lib/complianceQueueStore';
import type {
  ComplianceQueueSnapshot,
  ComplianceRole,
  HitlEscalationRecord,
} from '../../types/complianceQueue';

interface ComplianceQueueViewProps {
  actorUid: string;
  actorName: string;
}

const TRIGGER_LABELS: Record<HitlEscalationRecord['triggerType'], string> = {
  TRACS_FAULT: 'TRACS Fault',
  ADVERSE_ACTION_LEGAL: 'Statutory Notice / Legal',
  STUDENT_EXEMPTION: 'Student Exemption',
  OVER_INCOME_140: '140% Over-Income (NAUR)',
};

export function ComplianceQueueView({ actorUid, actorName }: ComplianceQueueViewProps) {
  const [snap, setSnap] = useState<ComplianceQueueSnapshot | null>(null);
  const [selectedPropertyId, setSelectedPropertyId] = useState<string>('ALL');
  const [filter, setFilter] = useState<'PENDING' | 'ALL'>('PENDING');
  const [activeRole, setActiveRole] = useState<ComplianceRole>('COMPLIANCE_OFFICER');
  const [notes, setNotes] = useState<Record<string, string>>({});
  const [processingId, setProcessingId] = useState<string | null>(null);
  const [showAuditLog, setShowAuditLog] = useState(false);

  useEffect(() => {
    return subscribeComplianceQueueStore(setSnap);
  }, []);

  const propertyMap = useMemo(() => {
    const map = new Map<string, string>();
    snap?.properties.forEach((p) => map.set(p.propertyId, p.name));
    return map;
  }, [snap?.properties]);

  const scopedEscalations = useMemo(() => {
    if (!snap) return [];
    return snap.escalations.filter((e) =>
      selectedPropertyId === 'ALL' ? true : e.propertyId === selectedPropertyId
    );
  }, [snap, selectedPropertyId]);

  const pendingCount = scopedEscalations.filter(
    (e) => e.status === 'PENDING_HUMAN_SIGN_OFF'
  ).length;
  const approvedCount = scopedEscalations.filter((e) => e.status === 'APPROVED_SIGNED').length;
  const rejectedCount = scopedEscalations.filter((e) => e.status === 'REJECTED_HALTED').length;

  const visible =
    filter === 'PENDING'
      ? scopedEscalations.filter((e) => e.status === 'PENDING_HUMAN_SIGN_OFF')
      : scopedEscalations;

  async function handleResolution(
    esc: HitlEscalationRecord,
    decision: 'APPROVED_SIGNED' | 'REJECTED_HALTED'
  ) {
    if (!canRoleResolveEscalation(activeRole, esc)) return;
    setProcessingId(esc.escalationId);
    try {
      const noteText =
        (notes[esc.escalationId] || '').trim() ||
        `Reviewed and ${decision === 'APPROVED_SIGNED' ? 'approved' : 'halted'} by ${actorName} (${activeRole})`;
      await resolveHitlEscalation({
        escalationId: esc.escalationId,
        decision,
        actorUid,
        actorRole: activeRole,
        noteText,
      });
    } finally {
      setProcessingId(null);
    }
  }

  if (!snap) return null;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 border-b border-slate-200 pb-5">
        <div className="space-y-1">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-blue-700">
            Deterministic Guardrail Interlocks · Human-in-the-Loop (HITL)
          </p>
          <h1 className="font-display text-xl font-bold text-slate-900">
            Compliance Queue &amp; Sign-Off Escalations
          </h1>
          <p className="text-xs text-slate-600 max-w-2xl">
            Every TRACS variance, 140% over-income (NAUR) event, pending student exemption, and
            Colorado statutory notice halts here until a qualified human reviewer signs off with a
            SHA-256 audit seal.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <select
            aria-label="Filter queue by property"
            value={selectedPropertyId}
            onChange={(e) => setSelectedPropertyId(e.target.value)}
            className="px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded-md"
          >
            <option value="ALL">All Compliance Sites</option>
            {snap.properties.map((p) => (
              <option key={p.propertyId} value={p.propertyId}>
                {p.name} ({p.city}, {p.state})
              </option>
            ))}
          </select>

          <select
            aria-label="Active reviewer role"
            value={activeRole}
            onChange={(e) => setActiveRole(e.target.value as ComplianceRole)}
            className="px-2.5 py-1.5 text-xs bg-slate-900 text-white border border-slate-800 rounded-md"
          >
            {(Object.keys(COMPLIANCE_ROLE_LABELS) as ComplianceRole[]).map((role) => (
              <option key={role} value={role}>
                Reviewer: {COMPLIANCE_ROLE_LABELS[role].title}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={() => setShowAuditLog((v) => !v)}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-md cursor-pointer"
          >
            <History className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Audit Log ({snap.auditLogs.length})</span>
          </button>

          <button
            type="button"
            onClick={() => resetComplianceQueueStore()}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-slate-600 hover:text-slate-900 bg-white border border-slate-200 rounded-md cursor-pointer"
            title="Reset sample queue records"
          >
            <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Reset</span>
          </button>
        </div>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 bg-white border border-slate-200 rounded-md divide-y sm:divide-y-0 sm:divide-x divide-slate-200">
        <div className="px-4 py-3">
          <div className="text-[11px] font-medium text-slate-500">Pending Sign-Off</div>
          <div className="font-mono text-xl font-bold text-amber-700 tabular-nums mt-0.5">
            {pendingCount}
          </div>
        </div>
        <div className="px-4 py-3">
          <div className="text-[11px] font-medium text-slate-500">Approved &amp; Propagated</div>
          <div className="font-mono text-xl font-bold text-emerald-700 tabular-nums mt-0.5">
            {approvedCount}
          </div>
        </div>
        <div className="px-4 py-3">
          <div className="text-[11px] font-medium text-slate-500">Rejected &amp; Halted</div>
          <div className="font-mono text-xl font-bold text-rose-700 tabular-nums mt-0.5">
            {rejectedCount}
          </div>
        </div>
        <div className="px-4 py-3">
          <div className="text-[11px] font-medium text-slate-500">Linked Properties</div>
          <div className="font-mono text-xl font-bold text-slate-900 tabular-nums mt-0.5">
            {snap.properties.length}
          </div>
        </div>
      </div>

      {/* Filter Tabs */}
      <div className="flex items-center justify-between gap-3">
        <div className="inline-flex items-center gap-1 p-1 bg-slate-200/70 rounded-lg">
          <button
            type="button"
            onClick={() => setFilter('PENDING')}
            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
              filter === 'PENDING'
                ? 'bg-white text-slate-900 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Pending Sign-Off ({pendingCount})
          </button>
          <button
            type="button"
            onClick={() => setFilter('ALL')}
            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
              filter === 'ALL'
                ? 'bg-white text-slate-900 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            All Escalations ({scopedEscalations.length})
          </button>
        </div>

        <span className="text-[11px] text-slate-500 hidden sm:inline">
          Scope: {COMPLIANCE_ROLE_LABELS[activeRole].scope}
        </span>
      </div>

      {/* Escalation Cards */}
      {visible.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-lg p-10 text-center space-y-2">
          <ShieldCheck className="w-8 h-8 text-emerald-600 mx-auto" aria-hidden="true" />
          <div className="text-sm font-semibold text-slate-900">
            {filter === 'PENDING' ? 'All Compliance Escalations Cleared' : 'No Escalations Found'}
          </div>
          <p className="text-xs text-slate-500">
            No items are currently blocked awaiting human sign-off for this filter.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {visible.map((esc) => {
            const isPending = esc.status === 'PENDING_HUMAN_SIGN_OFF';
            const allowed = canRoleResolveEscalation(activeRole, esc);
            const propName = propertyMap.get(esc.propertyId) ?? esc.propertyId;
            return (
              <div
                key={esc.escalationId}
                className="bg-white border border-slate-200 rounded-lg p-5 space-y-4"
              >
                <div className="flex flex-col md:flex-row md:items-start justify-between gap-3">
                  <div className="space-y-1.5 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`inline-flex items-center gap-1 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide rounded ${
                          esc.status === 'PENDING_HUMAN_SIGN_OFF'
                            ? 'bg-amber-100 text-amber-800'
                            : esc.status === 'APPROVED_SIGNED'
                              ? 'bg-emerald-100 text-emerald-800'
                              : 'bg-rose-100 text-rose-800'
                        }`}
                      >
                        {esc.status === 'PENDING_HUMAN_SIGN_OFF' ? (
                          <ShieldAlert className="w-3 h-3" aria-hidden="true" />
                        ) : esc.status === 'APPROVED_SIGNED' ? (
                          <CheckCircle2 className="w-3 h-3" aria-hidden="true" />
                        ) : (
                          <XCircle className="w-3 h-3" aria-hidden="true" />
                        )}
                        {esc.status.replace(/_/g, ' ')}
                      </span>
                      <span className="px-2 py-0.5 text-[10px] font-semibold bg-slate-100 text-slate-700 rounded">
                        {TRIGGER_LABELS[esc.triggerType]}
                      </span>
                      <span className="text-[11px] font-mono text-slate-500">{propName}</span>
                    </div>

                    <h3 className="text-sm font-semibold text-slate-900">{esc.summary}</h3>
                    <p className="text-xs text-slate-600 leading-relaxed">{esc.aiReasoning}</p>
                  </div>

                  <div className="shrink-0 text-left md:text-right space-y-1">
                    <div className="text-[11px] text-slate-500">
                      Target Role:{' '}
                      <span className="font-semibold text-slate-800">
                        {esc.targetRole.replace(/_/g, ' ')}
                      </span>
                    </div>
                    <div className="text-[11px] font-mono text-slate-500">
                      AI Confidence: <span className="font-semibold text-slate-900">{esc.confidenceScore.toFixed(1)}%</span>
                    </div>
                    <div className="text-[11px] font-mono text-slate-400">
                      Ref: {esc.resourceType} · {esc.resourceId}
                    </div>
                  </div>
                </div>

                {/* SHA-256 Digest */}
                <div className="bg-slate-50 border border-slate-200 rounded px-3 py-2 flex flex-wrap items-center justify-between gap-2 text-[11px]">
                  <span className="font-mono text-slate-600 truncate max-w-full">
                    SHA-256: <span className="text-slate-900">{esc.sha256Hash}</span>
                  </span>
                  {esc.resolvedBy && (
                    <span className="text-slate-500">
                      Signed by <span className="font-medium text-slate-800">{esc.resolvedBy}</span>
                    </span>
                  )}
                </div>

                {/* Action Controls or Resolution Note */}
                {isPending ? (
                  <div className="flex flex-col sm:flex-row sm:items-center gap-3 pt-1">
                    <input
                      type="text"
                      value={notes[esc.escalationId] ?? ''}
                      onChange={(e) =>
                        setNotes((prev) => ({ ...prev, [esc.escalationId]: e.target.value }))
                      }
                      placeholder="Optional compliance review note or exception citation..."
                      disabled={!allowed || processingId === esc.escalationId}
                      className="flex-1 px-3 py-2 text-xs border border-slate-300 rounded-md focus:outline-none focus:border-blue-500 disabled:bg-slate-100"
                    />
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        disabled={!allowed || processingId === esc.escalationId}
                        onClick={() => void handleResolution(esc, 'APPROVED_SIGNED')}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-emerald-700 hover:bg-emerald-600 disabled:opacity-50 rounded-md cursor-pointer"
                      >
                        <ClipboardCheck className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Approve &amp; Sign Off</span>
                      </button>
                      <button
                        type="button"
                        disabled={!allowed || processingId === esc.escalationId}
                        onClick={() => void handleResolution(esc, 'REJECTED_HALTED')}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-rose-700 hover:bg-rose-600 disabled:opacity-50 rounded-md cursor-pointer"
                      >
                        <XCircle className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Reject &amp; Halt</span>
                      </button>
                    </div>
                    {!allowed && (
                      <span className="text-[11px] text-amber-700">
                        Role ({COMPLIANCE_ROLE_LABELS[activeRole].title}) cannot sign off this trigger.
                      </span>
                    )}
                  </div>
                ) : (
                  esc.resolutionNote && (
                    <div className="text-xs text-slate-600 bg-slate-50 border-l-2 border-slate-400 px-3 py-2">
                      <span className="font-semibold text-slate-800">Resolution Note:</span>{' '}
                      {esc.resolutionNote}
                    </div>
                  )
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Immutable Audit Log Panel */}
      {showAuditLog && (
        <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
          <div className="px-4 py-3 border-b border-slate-200 bg-slate-50">
            <h2 className="font-display text-sm font-semibold text-slate-900">
              Immutable SHA-256 Compliance Audit Log
            </h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead className="bg-slate-50 border-b border-slate-200 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-4 py-2">Timestamp</th>
                  <th className="px-4 py-2">Action</th>
                  <th className="px-4 py-2">Actor</th>
                  <th className="px-4 py-2">Status</th>
                  <th className="px-4 py-2">Hash</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 text-xs">
                {snap.auditLogs.map((log) => (
                  <tr key={log.logId} className="hover:bg-slate-50">
                    <td className="px-4 py-2 text-slate-500 whitespace-nowrap">
                      {new Date(log.timestamp).toLocaleString()}
                    </td>
                    <td className="px-4 py-2 font-mono font-semibold text-slate-900">
                      {log.action}
                    </td>
                    <td className="px-4 py-2 text-slate-600">{log.actorRole}</td>
                    <td className="px-4 py-2 text-slate-700">{log.status}</td>
                    <td className="px-4 py-2 font-mono text-[11px] text-slate-400">
                      {log.sha256Hash.slice(0, 16)}…
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
