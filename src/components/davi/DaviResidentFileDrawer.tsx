import { useMemo, useState } from 'react';
import {
  Archive,
  CheckCircle2,
  Clock,
  Download,
  FileCheck2,
  FileText,
  X,
} from 'lucide-react';
import {
  DaviLeaseRecord,
  DaviResidentFileEvent,
  rowsToCsv,
} from '../../data/daviHistoricalData';

type EventFilter = 'all' | DaviResidentFileEvent['type'];

function formatUsd(val: number): string {
  return `$${Math.round(val).toLocaleString('en-US')}`;
}

function downloadResidentCsv(lease: DaviLeaseRecord) {
  const csv = rowsToCsv(
    lease.fileEvents.map((ev) => ({
      leaseId: lease.id,
      tenantName: lease.tenantName,
      propertyName: lease.propertyName,
      unit: lease.unit,
      residentStatus: lease.status,
      eventDate: ev.date,
      eventType: ev.type,
      eventStatus: ev.status,
      monthlyRentUsd: ev.monthlyRentUsd,
      householdIncomeUsd: ev.householdIncomeUsd ?? '',
      handledBy: ev.handledBy,
      documents: ev.documents.join(' | '),
      note: ev.note,
    })),
    [
      { key: 'leaseId', label: 'Lease ID' },
      { key: 'tenantName', label: 'Resident' },
      { key: 'propertyName', label: 'Property' },
      { key: 'unit', label: 'Unit' },
      { key: 'residentStatus', label: 'Resident Status' },
      { key: 'eventDate', label: 'Event Date' },
      { key: 'eventType', label: 'Record Type' },
      { key: 'eventStatus', label: 'Record Status' },
      { key: 'monthlyRentUsd', label: 'Monthly Rent USD' },
      { key: 'householdIncomeUsd', label: 'Verified Income USD' },
      { key: 'handledBy', label: 'Handled By' },
      { key: 'documents', label: 'Documents On File' },
      { key: 'note', label: 'Notes' },
    ]
  );
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = `davi-resident-file-${lease.id.toLowerCase()}.csv`;
  anchor.click();
  URL.revokeObjectURL(url);
}

interface DaviResidentFileDrawerProps {
  lease: DaviLeaseRecord;
  onClose: () => void;
}

export function DaviResidentFileDrawer({ lease, onClose }: DaviResidentFileDrawerProps) {
  const [eventFilter, setEventFilter] = useState<EventFilter>('all');

  const filteredEvents = useMemo(() => {
    if (eventFilter === 'all') return lease.fileEvents;
    return lease.fileEvents.filter((ev) => ev.type === eventFilter);
  }, [eventFilter, lease.fileEvents]);

  const moveInCount = lease.fileEvents.filter((e) => e.type === 'Move-In Certification').length;
  const annualCount = lease.fileEvents.filter(
    (e) => e.type === 'Annual Recertification' && e.status !== 'Due Soon'
  ).length;
  const dueSoonCount = lease.fileEvents.filter((e) => e.status === 'Due Soon').length;
  const renewalCount = lease.fileEvents.filter((e) => e.type === 'Lease Renewal').length;
  const inspectionCount = lease.fileEvents.filter((e) => e.type === 'Unit Inspection').length;

  const isMovedOut = lease.status === 'Moved Out';

  return (
    <section
      aria-label={`Resident compliance file for ${lease.tenantName}`}
      className="border border-slate-300 rounded-lg bg-slate-50/70 overflow-hidden"
    >
      {/* Top File Header */}
      <div className="bg-white border-b border-slate-200 px-5 py-4 flex flex-col sm:flex-row sm:items-start justify-between gap-3">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className="font-mono text-slate-500">{lease.id}</span>
            <span aria-hidden="true" className="text-slate-300">
              ·
            </span>
            <span className="text-slate-700 font-medium">
              {lease.propertyName} · Unit {lease.unit}
            </span>
            <span
              className={`font-semibold ${
                lease.status === 'Active'
                  ? 'text-emerald-700'
                  : lease.status === 'Renewed'
                    ? 'text-blue-700'
                    : 'text-slate-600'
              }`}
            >
              {isMovedOut ? 'Moved Out · File Permanently Retained' : lease.status}
            </span>
          </div>
          <h4 className="font-display text-base font-semibold text-slate-900">
            {lease.tenantName} — Resident File &amp; Certification Archive
          </h4>
          <p className="text-xs text-slate-600">{lease.note}</p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => downloadResidentCsv(lease)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-md hover:bg-slate-50 whitespace-nowrap cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Export File CSV</span>
          </button>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close resident file"
            className="p-1.5 text-slate-500 hover:text-slate-900 border border-slate-200 bg-white rounded-md cursor-pointer"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>
      </div>

      {/* Permanent Retention Notice for Moved-Out Residents */}
      {isMovedOut && (
        <div className="px-5 py-2.5 bg-amber-50 border-b border-amber-200 flex items-center gap-2 text-xs text-amber-900">
          <Archive className="w-3.5 h-3.5 text-amber-700 shrink-0" aria-hidden="true" />
          <span>
            Archived former resident (moved out {lease.moveOutDate ?? lease.leaseEnd}). All Move-In
            certifications, Annual Recertifications, inspections, and move-out reconciliations stay
            permanently accessible for compliance &amp; audit.
          </span>
        </div>
      )}

      {/* Key File Dates & Metrics */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 divide-y sm:divide-y-0 sm:divide-x divide-slate-200 bg-white border-b border-slate-200 text-xs">
        <div className="px-4 py-3">
          <div className="text-slate-500">Move-In Date</div>
          <div className="font-mono font-semibold text-slate-900 tabular-nums mt-0.5">
            {lease.moveInDate}
          </div>
        </div>
        <div className="px-4 py-3">
          <div className="text-slate-500">{isMovedOut ? 'Move-Out Date' : 'Current Term End'}</div>
          <div className="font-mono font-semibold text-slate-900 tabular-nums mt-0.5">
            {isMovedOut ? (lease.moveOutDate ?? lease.leaseEnd) : lease.leaseEnd}
          </div>
        </div>
        <div className="px-4 py-3">
          <div className="text-slate-500">Monthly Rent</div>
          <div className="font-mono font-semibold text-slate-900 tabular-nums mt-0.5">
            {formatUsd(lease.monthlyRentUsd)}
          </div>
        </div>
        <div className="px-4 py-3">
          <div className="text-slate-500">Security Deposit</div>
          <div className="font-mono font-semibold text-slate-900 tabular-nums mt-0.5">
            {formatUsd(lease.securityDepositUsd)}
          </div>
        </div>
        <div className="px-4 py-3">
          <div className="text-slate-500">Annual Recerts</div>
          <div className="font-mono font-semibold text-blue-700 tabular-nums mt-0.5">
            {annualCount} on file
          </div>
        </div>
        <div className="px-4 py-3">
          <div className="text-slate-500">{isMovedOut ? 'Standing' : 'Next Recert Due'}</div>
          <div
            className={`font-mono font-semibold tabular-nums mt-0.5 ${
              isMovedOut ? 'text-slate-700' : 'text-emerald-700'
            }`}
          >
            {isMovedOut ? lease.paymentStanding : (lease.nextRecertDue ?? 'Scheduled')}
          </div>
        </div>
      </div>

      {/* Record Type Filter Bar */}
      <div className="px-5 py-3 border-b border-slate-200 flex flex-wrap items-center gap-1.5 bg-slate-50">
        {(
          [
            { id: 'all', label: `All Records (${lease.fileEvents.length})` },
            { id: 'Move-In Certification', label: `Move-In (${moveInCount})` },
            {
              id: 'Annual Recertification',
              label: `Annual Recerts (${annualCount + dueSoonCount})`,
            },
            { id: 'Lease Renewal', label: `Renewals (${renewalCount})` },
            { id: 'Unit Inspection', label: `Inspections (${inspectionCount})` },
            ...(isMovedOut
              ? [{ id: 'Move-Out Reconciliation' as EventFilter, label: 'Move-Out (1)' }]
              : []),
          ] as Array<{ id: EventFilter; label: string }>
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setEventFilter(tab.id)}
            className={`px-2.5 py-1 text-xs font-medium rounded-md whitespace-nowrap cursor-pointer transition-colors ${
              eventFilter === tab.id
                ? 'bg-slate-900 text-white'
                : 'bg-white text-slate-700 border border-slate-200 hover:bg-slate-100'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Chronological Permanent File Timeline */}
      <div className="p-5 space-y-3 max-h-[460px] overflow-y-auto">
        {filteredEvents.map((ev) => {
          const isDueSoon = ev.status === 'Due Soon';
          const isArchived = ev.status === 'Archived';
          return (
            <div
              key={ev.id}
              className="bg-white border border-slate-200 rounded-md p-4 space-y-2.5"
            >
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  {isDueSoon ? (
                    <Clock className="w-4 h-4 text-amber-600 shrink-0" aria-hidden="true" />
                  ) : isArchived ? (
                    <Archive className="w-4 h-4 text-slate-500 shrink-0" aria-hidden="true" />
                  ) : ev.type === 'Move-In Certification' ||
                    ev.type === 'Annual Recertification' ? (
                    <FileCheck2 className="w-4 h-4 text-blue-700 shrink-0" aria-hidden="true" />
                  ) : (
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" aria-hidden="true" />
                  )}
                  <span className="text-sm font-semibold text-slate-900">{ev.type}</span>
                  <span className="font-mono text-xs text-slate-500 tabular-nums">{ev.date}</span>
                  <span className="font-mono text-[11px] text-slate-400">{ev.id}</span>
                </div>

                <div className="flex flex-wrap items-center gap-3 text-xs tabular-nums">
                  <span className="text-slate-600">
                    Rent: <span className="font-mono font-medium text-slate-900">{formatUsd(ev.monthlyRentUsd)}</span>
                  </span>
                  {ev.householdIncomeUsd !== undefined && (
                    <span className="text-slate-600">
                      Income:{' '}
                      <span className="font-mono font-medium text-slate-900">
                        {formatUsd(ev.householdIncomeUsd)}/yr
                      </span>
                    </span>
                  )}
                  <span
                    className={`font-semibold ${
                      isDueSoon
                        ? 'text-amber-700'
                        : isArchived
                          ? 'text-slate-600'
                          : 'text-emerald-700'
                    }`}
                  >
                    {ev.status}
                  </span>
                </div>
              </div>

              <p className="text-xs text-slate-600 leading-relaxed">{ev.note}</p>

              <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 pt-1.5 border-t border-slate-100 text-[11px] text-slate-600">
                <span className="font-medium text-slate-500">Handled by {ev.handledBy}</span>
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                  {ev.documents.map((doc) => (
                    <span key={doc} className="inline-flex items-center gap-1 text-slate-700">
                      <FileText className="w-3 h-3 text-slate-400 shrink-0" aria-hidden="true" />
                      <span>{doc}</span>
                    </span>
                  ))}
                </div>
              </div>
            </div>
          );
        })}

        {filteredEvents.length === 0 && (
          <div className="py-6 text-center text-xs text-slate-500">
            No records of this type in {lease.tenantName}’s file.
          </div>
        )}
      </div>
    </section>
  );
}
