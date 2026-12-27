import { useEffect, useMemo, useState } from 'react';
import {
  Building2,
  Check,
  ChevronDown,
  ChevronUp,
  ClipboardList,
  Download,
  FileText,
  Landmark,
  Search,
  ShieldCheck,
  Users,
  Wrench,
} from 'lucide-react';
import {
  DAVI_ANNUAL_HISTORY,
  DAVI_COMPLIANCE_HISTORY,
  DAVI_DEMO_ORG_NAME,
  DAVI_LEASE_HISTORY,
  DAVI_MAINTENANCE_HISTORY,
  DAVI_PROPERTIES,
  DAVI_PROPERTY_ANNUAL_METRICS,
  DaviMaintenanceRecord,
  DaviPropertyId,
  rowsToCsv,
} from '../../data/daviHistoricalData';
import {
  DaviLeasingPipelinePanel,
  useDaviLeasingState,
} from './DaviLeasingPipelinePanel';
import { DaviLiveOperationsPanel } from './DaviLiveOperationsPanel';
import { DaviResidentFileDrawer } from './DaviResidentFileDrawer';

type HistoryTab =
  | 'live'
  | 'maintenance'
  | 'applications'
  | 'waitlist'
  | 'financials'
  | 'properties'
  | 'leases'
  | 'compliance';
type EraFilter = 'all' | '2006-2010' | '2011-2015' | '2016-2020' | '2021-2026';
type ChartMetric = 'revenue-vs-expense' | 'noi' | 'occupancy';

const ERA_OPTIONS: Array<{ id: EraFilter; label: string; min: number; max: number }> = [
  { id: 'all', label: 'All 20 Years', min: 2006, max: 2026 },
  { id: '2006-2010', label: '2006–2010', min: 2006, max: 2010 },
  { id: '2011-2015', label: '2011–2015', min: 2011, max: 2015 },
  { id: '2016-2020', label: '2016–2020', min: 2016, max: 2020 },
  { id: '2021-2026', label: '2021–2026', min: 2021, max: 2026 },
];

function formatUsd(val: number): string {
  return `$${Math.round(val).toLocaleString('en-US')}`;
}

function formatCompactUsd(val: number): string {
  if (val >= 1_000_000) return `$${(val / 1_000_000).toFixed(1)}M`;
  if (val >= 1_000) return `$${Math.round(val / 1_000)}K`;
  return `$${Math.round(val)}`;
}

function downloadCsvFile(filename: string, content: string) {
  const blob = new Blob([content], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  anchor.click();
  URL.revokeObjectURL(url);
}

interface DaviHistoricalDatabaseProps {
  organizationName?: string;
  attachedEmail?: string;
  operatorEmail?: string;
  operatorName?: string;
  dashboardTitle?: string;
  dashboardSubtitle?: string;
  initialTab?: HistoryTab;
  focusMaintenance?: boolean;
}

export function DaviHistoricalDatabase({
  organizationName = DAVI_DEMO_ORG_NAME,
  attachedEmail,
  operatorEmail,
  operatorName,
  dashboardTitle,
  dashboardSubtitle,
  initialTab = 'financials',
  focusMaintenance = false,
}: DaviHistoricalDatabaseProps) {
  const [activeTab, setActiveTab] = useState<HistoryTab>(initialTab);

  useEffect(() => {
    setActiveTab(initialTab);
  }, [initialTab]);
  const { applications, setApplications, waitlist, setWaitlist } = useDaviLeasingState();
  const [eraFilter, setEraFilter] = useState<EraFilter>('all');
  const [propertyFilter, setPropertyFilter] = useState<'all' | DaviPropertyId>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [chartMetric, setChartMetric] = useState<ChartMetric>('revenue-vs-expense');
  const [hoveredYear, setHoveredYear] = useState<number | null>(null);
  const [expandedYear, setExpandedYear] = useState<number | null>(2026);
  const [leaseStatusFilter, setLeaseStatusFilter] = useState<
    'all' | 'in-residence' | 'Active' | 'Renewed' | 'Moved Out'
  >('all');
  const [selectedLeaseId, setSelectedLeaseId] = useState<string | null>(null);
  const [maintCategoryFilter, setMaintCategoryFilter] = useState<string>('all');
  const [maintStatusFilter, setMaintStatusFilter] = useState<'all' | 'open' | DaviMaintenanceRecord['status']>('all');
  const [woStatusOverrides, setWoStatusOverrides] = useState<Record<string, DaviMaintenanceRecord['status']>>(() => {
    try {
      const saved = window.localStorage.getItem('davi_open_wo_statuses_v1');
      return saved ? (JSON.parse(saved) as Record<string, DaviMaintenanceRecord['status']>) : {};
    } catch {
      return {};
    }
  });
  const [complianceOutcomeFilter, setComplianceOutcomeFilter] = useState<string>('all');

  function updateWoStatus(woId: string, nextStatus: DaviMaintenanceRecord['status']) {
    setWoStatusOverrides((prev) => {
      const updated = { ...prev, [woId]: nextStatus };
      try {
        window.localStorage.setItem('davi_open_wo_statuses_v1', JSON.stringify(updated));
      } catch {
        // Ignore storage errors
      }
      return updated;
    });
  }

  const allMaintenanceWithStatus = useMemo(() => {
    return DAVI_MAINTENANCE_HISTORY.map((wo) => ({
      ...wo,
      status: woStatusOverrides[wo.id] ?? wo.status,
    }));
  }, [woStatusOverrides]);

  const q = searchQuery.trim().toLowerCase();

  const openWorkOrders = useMemo(() => {
    return allMaintenanceWithStatus
      .filter((wo) => wo.status !== 'Completed')
      .filter((wo) => propertyFilter === 'all' || wo.propertyId === propertyFilter)
      .filter((wo) => maintCategoryFilter === 'all' || wo.category === maintCategoryFilter)
      .filter((wo) => {
        if (!q) return true;
        return (
          wo.title.toLowerCase().includes(q) ||
          wo.vendor.toLowerCase().includes(q) ||
          wo.propertyName.toLowerCase().includes(q) ||
          wo.id.toLowerCase().includes(q) ||
          wo.unitOrArea.toLowerCase().includes(q)
        );
      })
      .sort((a, b) => {
        const rank = (p: DaviMaintenanceRecord['priority']) =>
          p === 'Emergency' ? 0 : p === 'High' ? 1 : p === 'Standard' ? 2 : 3;
        return rank(a.priority) - rank(b.priority) || b.year - a.year;
      });
  }, [allMaintenanceWithStatus, maintCategoryFilter, propertyFilter, q]);

  const activeEra = ERA_OPTIONS.find((e) => e.id === eraFilter) ?? ERA_OPTIONS[0];

  const filteredAnnual = useMemo(() => {
    const base =
      propertyFilter === 'all'
        ? DAVI_ANNUAL_HISTORY
        : DAVI_ANNUAL_HISTORY.flatMap((annual) => {
            const propRow = DAVI_PROPERTY_ANNUAL_METRICS.find(
              (m) => m.year === annual.year && m.propertyId === propertyFilter
            );
            if (!propRow) return [];
            const otherIncomeUsd = Math.round(propRow.grossRentUsd * 0.042);
            return [
              {
                ...annual,
                activeUnits: propRow.units,
                activeProperties: 1,
                occupancyPct: propRow.occupancyPct,
                grossRentUsd: propRow.grossRentUsd,
                otherIncomeUsd,
                operatingExpensesUsd: propRow.operatingExpensesUsd,
                capexUsd: propRow.capexUsd,
                noiUsd: propRow.grossRentUsd + otherIncomeUsd - propRow.operatingExpensesUsd,
                avgMonthlyRentUsd: propRow.avgMonthlyRentUsd,
              },
            ];
          });

    return base.filter((row) => {
      if (row.year < activeEra.min || row.year > activeEra.max) return false;
      if (!q) return true;
      return (
        String(row.year).includes(q) ||
        row.majorEvent.toLowerCase().includes(q)
      );
    });
  }, [activeEra.max, activeEra.min, propertyFilter, q]);

  const filteredLeases = useMemo(() => {
    return DAVI_LEASE_HISTORY.filter((lease) => {
      if (lease.year < activeEra.min || lease.year > activeEra.max) return false;
      if (propertyFilter !== 'all' && lease.propertyId !== propertyFilter) return false;
      if (leaseStatusFilter === 'in-residence' && lease.status === 'Moved Out') return false;
      if (
        leaseStatusFilter !== 'all' &&
        leaseStatusFilter !== 'in-residence' &&
        lease.status !== leaseStatusFilter
      ) {
        return false;
      }
      if (!q) return true;
      return (
        lease.tenantName.toLowerCase().includes(q) ||
        lease.unit.toLowerCase().includes(q) ||
        lease.propertyName.toLowerCase().includes(q) ||
        lease.id.toLowerCase().includes(q) ||
        lease.note.toLowerCase().includes(q)
      );
    });
  }, [activeEra.max, activeEra.min, leaseStatusFilter, propertyFilter, q]);

  const leasePoolByEraAndProperty = useMemo(() => {
    return DAVI_LEASE_HISTORY.filter((lease) => {
      if (lease.year < activeEra.min || lease.year > activeEra.max) return false;
      if (propertyFilter !== 'all' && lease.propertyId !== propertyFilter) return false;
      return true;
    });
  }, [activeEra.max, activeEra.min, propertyFilter]);

  const selectedLease = useMemo(
    () => DAVI_LEASE_HISTORY.find((l) => l.id === selectedLeaseId) ?? null,
    [selectedLeaseId]
  );

  const filteredMaintenance = useMemo(() => {
    return allMaintenanceWithStatus.filter((wo) => {
      if (wo.year < activeEra.min || wo.year > activeEra.max) return false;
      if (propertyFilter !== 'all' && wo.propertyId !== propertyFilter) return false;
      if (maintCategoryFilter !== 'all' && wo.category !== maintCategoryFilter) return false;
      if (maintStatusFilter === 'open' && wo.status === 'Completed') return false;
      if (
        maintStatusFilter !== 'all' &&
        maintStatusFilter !== 'open' &&
        wo.status !== maintStatusFilter
      ) {
        return false;
      }
      if (!q) return true;
      return (
        wo.title.toLowerCase().includes(q) ||
        wo.vendor.toLowerCase().includes(q) ||
        wo.propertyName.toLowerCase().includes(q) ||
        wo.id.toLowerCase().includes(q) ||
        wo.unitOrArea.toLowerCase().includes(q)
      );
    });
  }, [activeEra.max, activeEra.min, allMaintenanceWithStatus, maintCategoryFilter, maintStatusFilter, propertyFilter, q]);

  const filteredCompliance = useMemo(() => {
    return DAVI_COMPLIANCE_HISTORY.filter((rec) => {
      if (rec.year < activeEra.min || rec.year > activeEra.max) return false;
      if (propertyFilter !== 'all' && rec.propertyId !== propertyFilter) return false;
      if (complianceOutcomeFilter !== 'all' && rec.outcome !== complianceOutcomeFilter) return false;
      if (!q) return true;
      return (
        rec.auditType.toLowerCase().includes(q) ||
        rec.agencyOrAuditor.toLowerCase().includes(q) ||
        rec.propertyName.toLowerCase().includes(q) ||
        rec.id.toLowerCase().includes(q) ||
        rec.note.toLowerCase().includes(q)
      );
    });
  }, [activeEra.max, activeEra.min, complianceOutcomeFilter, propertyFilter, q]);

  const totals = useMemo(() => {
    const totalRevenue = filteredAnnual.reduce((s, r) => s + r.grossRentUsd + r.otherIncomeUsd, 0);
    const totalExpenses = filteredAnnual.reduce((s, r) => s + r.operatingExpensesUsd, 0);
    const totalNoi = filteredAnnual.reduce((s, r) => s + r.noiUsd, 0);
    const totalCapex = filteredAnnual.reduce((s, r) => s + r.capexUsd, 0);
    const avgOcc =
      filteredAnnual.length > 0
        ? filteredAnnual.reduce((s, r) => s + r.occupancyPct, 0) / filteredAnnual.length
        : 0;
    const noiMargin = totalRevenue > 0 ? (totalNoi / totalRevenue) * 100 : 0;
    return {
      totalRevenue,
      totalExpenses,
      totalNoi,
      totalCapex,
      avgOcc,
      noiMargin,
      eventCount: filteredLeases.length + filteredMaintenance.length + filteredCompliance.length,
    };
  }, [filteredAnnual, filteredCompliance.length, filteredLeases.length, filteredMaintenance.length]);

  const propertyRollups = useMemo(() => {
    return DAVI_PROPERTIES.filter((p) => propertyFilter === 'all' || p.id === propertyFilter).map((prop) => {
      const rows = DAVI_PROPERTY_ANNUAL_METRICS.filter(
        (m) => m.propertyId === prop.id && m.year >= activeEra.min && m.year <= activeEra.max
      );
      const totalNoi = rows.reduce((s, r) => s + r.noiUsd, 0);
      const totalCapex = rows.reduce((s, r) => s + r.capexUsd, 0);
      const avgOcc = rows.length ? rows.reduce((s, r) => s + r.occupancyPct, 0) / rows.length : prop.currentOccupancyPct;
      const latest = rows[rows.length - 1];
      return {
        ...prop,
        yearsTracked: rows.length,
        totalNoi,
        totalCapex,
        avgOcc,
        latestRent: latest?.avgMonthlyRentUsd ?? prop.currentAvgRentUsd,
      };
    });
  }, [activeEra.max, activeEra.min, propertyFilter]);

  function handleExportCsv() {
    if (activeTab === 'financials') {
      downloadCsvFile(
        `davi-financials-${eraFilter}-${propertyFilter}.csv`,
        rowsToCsv(filteredAnnual.map((r) => ({ ...r, totalRevenue: r.grossRentUsd + r.otherIncomeUsd })), [
          { key: 'year', label: 'Year' },
          { key: 'activeUnits', label: 'Active Units' },
          { key: 'occupancyPct', label: 'Occupancy %' },
          { key: 'grossRentUsd', label: 'Gross Rent USD' },
          { key: 'otherIncomeUsd', label: 'Other Income USD' },
          { key: 'operatingExpensesUsd', label: 'Operating Expenses USD' },
          { key: 'capexUsd', label: 'CapEx USD' },
          { key: 'noiUsd', label: 'NOI USD' },
          { key: 'avgMonthlyRentUsd', label: 'Avg Monthly Rent USD' },
          { key: 'collectionRatePct', label: 'Collection Rate %' },
          { key: 'delinquencyPct', label: 'Delinquency %' },
          { key: 'turnoverPct', label: 'Turnover %' },
          { key: 'majorEvent', label: 'Major Event' },
        ])
      );
      return;
    }
    if (activeTab === 'leases') {
      downloadCsvFile(
        `davi-residents-leases-${eraFilter}-${propertyFilter}.csv`,
        rowsToCsv(filteredLeases, [
          { key: 'id', label: 'Lease ID' },
          { key: 'propertyName', label: 'Property' },
          { key: 'unit', label: 'Unit' },
          { key: 'tenantName', label: 'Resident' },
          { key: 'leaseType', label: 'Type' },
          { key: 'moveInDate', label: 'Move-In Date' },
          { key: 'leaseEnd', label: 'Lease End' },
          { key: 'moveOutDate', label: 'Move-Out Date' },
          { key: 'nextRecertDue', label: 'Next Recert Due' },
          { key: 'annualRecertCount', label: 'Annual Recerts On File' },
          { key: 'monthlyRentUsd', label: 'Monthly Rent USD' },
          { key: 'renewals', label: 'Renewals' },
          { key: 'status', label: 'Status' },
          { key: 'paymentStanding', label: 'Payment Standing' },
        ])
      );
      return;
    }
    if (activeTab === 'maintenance') {
      downloadCsvFile(
        `davi-maintenance-${eraFilter}-${propertyFilter}.csv`,
        rowsToCsv(filteredMaintenance, [
          { key: 'id', label: 'Work Order ID' },
          { key: 'completedDate', label: 'Date' },
          { key: 'propertyName', label: 'Property' },
          { key: 'unitOrArea', label: 'Area / Unit' },
          { key: 'title', label: 'Title' },
          { key: 'category', label: 'Category' },
          { key: 'priority', label: 'Priority' },
          { key: 'vendor', label: 'Vendor' },
          { key: 'costUsd', label: 'Cost USD' },
          { key: 'resolutionDays', label: 'Resolution Days' },
          { key: 'status', label: 'Status' },
        ])
      );
      return;
    }
    if (activeTab === 'compliance') {
      downloadCsvFile(
        `davi-compliance-${eraFilter}-${propertyFilter}.csv`,
        rowsToCsv(filteredCompliance, [
          { key: 'id', label: 'Audit ID' },
          { key: 'inspectionDate', label: 'Date' },
          { key: 'propertyName', label: 'Property' },
          { key: 'auditType', label: 'Audit Type' },
          { key: 'agencyOrAuditor', label: 'Agency / Auditor' },
          { key: 'outcome', label: 'Outcome' },
          { key: 'findingsCount', label: 'Findings' },
          { key: 'resolvedDate', label: 'Resolved Date' },
          { key: 'note', label: 'Notes' },
        ])
      );
      return;
    }
    downloadCsvFile(
      `davi-properties-${propertyFilter}.csv`,
      rowsToCsv(propertyRollups, [
        { key: 'id', label: 'Property ID' },
        { key: 'name', label: 'Name' },
        { key: 'cityState', label: 'Location' },
        { key: 'assetType', label: 'Type' },
        { key: 'units', label: 'Units' },
        { key: 'yearOnboarded', label: 'Onboarded' },
        { key: 'totalNoi', label: 'Filtered NOI USD' },
        { key: 'totalCapex', label: 'Filtered CapEx USD' },
        { key: 'latestRent', label: 'Latest Avg Rent USD' },
      ])
    );
  }

  // SVG chart dimensions
  const chartW = 860;
  const chartH = 220;
  const padL = 56;
  const padR = 16;
  const padT = 18;
  const padB = 34;
  const innerW = chartW - padL - padR;
  const innerH = chartH - padT - padB;

  const maxBarValue = useMemo(() => {
    if (chartMetric === 'occupancy') return 100;
    const vals = filteredAnnual.flatMap((r) =>
      chartMetric === 'revenue-vs-expense'
        ? [r.grossRentUsd + r.otherIncomeUsd, r.operatingExpensesUsd]
        : [r.noiUsd]
    );
    return Math.max(...vals, 1) * 1.12;
  }, [chartMetric, filteredAnnual]);

  const minOcc = 82;
  const hoveredRecord = hoveredYear !== null ? filteredAnnual.find((r) => r.year === hoveredYear) : null;

  return (
    <section className="bg-white border border-slate-200 rounded-lg overflow-hidden">
      {/* Header & Controls */}
      <div className="p-5 sm:p-6 border-b border-slate-200 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
              <span className="font-medium text-blue-700">Demo Sandbox</span>
              <span aria-hidden="true">·</span>
              <span>20-Year Historical Database (2006–2026)</span>
              {attachedEmail && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono text-slate-600">{attachedEmail}</span>
                </>
              )}
            </div>
            <h2 className="font-display text-lg font-semibold text-slate-900">
              {dashboardTitle ?? `${organizationName} — Portfolio Ledger`}
            </h2>
            <p className="text-xs text-slate-600">
              {dashboardSubtitle ??
                'Simulated multi-cycle residential history spanning 4 properties (240 units), 21 fiscal years, 48 leases, 40 maintenance projects, and 32 compliance audits.'}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleExportCsv}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-md hover:bg-slate-50 whitespace-nowrap cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Export CSV</span>
            </button>
          </div>
        </div>

        {/* Filter Toolbar */}
        <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-100 rounded-lg">
            {ERA_OPTIONS.map((era) => (
              <button
                key={era.id}
                type="button"
                onClick={() => setEraFilter(era.id)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md whitespace-nowrap cursor-pointer transition-colors ${
                  eraFilter === era.id
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {era.label}
              </button>
            ))}
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
            <select
              aria-label="Filter by property"
              value={propertyFilter}
              onChange={(e) => setPropertyFilter(e.target.value as 'all' | DaviPropertyId)}
              className="px-3 py-1.5 text-xs bg-white border border-slate-300 rounded-md text-slate-700"
            >
              <option value="all">All Properties (4 · 240 units)</option>
              {DAVI_PROPERTIES.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name} ({p.units} units · since {p.yearOnboarded})
                </option>
              ))}
            </select>

            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" aria-hidden="true" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search year, tenant, vendor..."
                className="w-full sm:w-56 pl-8 pr-3 py-1.5 text-xs bg-white border border-slate-300 rounded-md text-slate-800 placeholder:text-slate-400"
              />
            </div>
          </div>
        </div>
      </div>

      {/* Summary KPI Strip (Financials view) */}
      {activeTab === 'financials' && (
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-slate-200 border-b border-slate-200">
        <div className="p-5">
          <div className="text-xs font-medium text-slate-500">Gross Revenue ({activeEra.min}–{activeEra.max})</div>
          <div className="font-mono text-2xl font-semibold text-slate-900 tabular-nums mt-1">
            {formatCompactUsd(totals.totalRevenue)}
          </div>
          <div className="text-xs text-slate-500 mt-1 tabular-nums">
            OpEx: {formatCompactUsd(totals.totalExpenses)}
          </div>
        </div>

        <div className="p-5">
          <div className="text-xs font-medium text-slate-500">Net Operating Income</div>
          <div className="font-mono text-2xl font-semibold text-slate-900 tabular-nums mt-1">
            {formatCompactUsd(totals.totalNoi)}
          </div>
          <div className="text-xs text-emerald-700 font-medium mt-1 tabular-nums">
            {totals.noiMargin.toFixed(1)}% NOI margin · CapEx {formatCompactUsd(totals.totalCapex)}
          </div>
        </div>

        <div className="p-5">
          <div className="text-xs font-medium text-slate-500">Average Occupancy</div>
          <div className="font-mono text-2xl font-semibold text-slate-900 tabular-nums mt-1">
            {totals.avgOcc.toFixed(1)}%
          </div>
          <div className="text-xs text-slate-500 mt-1 tabular-nums">
            Across {filteredAnnual.length} fiscal {filteredAnnual.length === 1 ? 'year' : 'years'}
          </div>
        </div>

        <div className="p-5">
          <div className="text-xs font-medium text-slate-500">Historical Records</div>
          <div className="font-mono text-2xl font-semibold text-slate-900 tabular-nums mt-1">
            {totals.eventCount}
          </div>
          <div className="text-xs text-slate-500 mt-1 tabular-nums">
            {filteredLeases.length} leases · {filteredMaintenance.length} WOs · {filteredCompliance.length} audits
          </div>
        </div>
      </div>
      )}

      {/* Inline SVG Performance Trend Chart (Financials view) */}
      {activeTab === 'financials' && (
      <div className="p-5 sm:p-6 border-b border-slate-200">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
          <div>
            <h3 className="text-sm font-semibold text-slate-900">
              {chartMetric === 'revenue-vs-expense'
                ? 'Annual Revenue vs. Operating Expenses'
                : chartMetric === 'noi'
                  ? 'Annual Net Operating Income (NOI)'
                  : 'Annual Portfolio Occupancy %'}
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              {hoveredRecord ? (
                <span className="font-mono text-slate-700 tabular-nums">
                  {hoveredRecord.year}: Rev {formatUsd(hoveredRecord.grossRentUsd + hoveredRecord.otherIncomeUsd)} · OpEx{' '}
                  {formatUsd(hoveredRecord.operatingExpensesUsd)} · NOI {formatUsd(hoveredRecord.noiUsd)} · Occ{' '}
                  {hoveredRecord.occupancyPct}%
                </span>
              ) : (
                'Hover any year bar to inspect exact dollar figures and occupancy.'
              )}
            </p>
          </div>

          <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg self-start">
            {(
              [
                { id: 'revenue-vs-expense', label: 'Rev vs OpEx' },
                { id: 'noi', label: 'NOI' },
                { id: 'occupancy', label: 'Occupancy' },
              ] as Array<{ id: ChartMetric; label: string }>
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setChartMetric(opt.id)}
                className={`px-2.5 py-1 text-xs font-medium rounded-md whitespace-nowrap cursor-pointer ${
                  chartMetric === opt.id
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        {filteredAnnual.length === 0 ? (
          <div className="py-10 text-center text-xs text-slate-500">
            No annual records match this filter. Try clearing the search box or switching properties.
          </div>
        ) : (
          <div className="w-full overflow-x-auto">
            <svg
              viewBox={`0 0 ${chartW} ${chartH}`}
              className="w-full min-w-[600px] h-auto"
              role="img"
              aria-label="20-year Davi Portfolio Ecosystem portfolio performance chart"
            >
              {/* Horizontal grid lines */}
              {[0, 0.25, 0.5, 0.75, 1].map((t) => {
                const y = padT + innerH * (1 - t);
                const labelVal =
                  chartMetric === 'occupancy'
                    ? `${Math.round(minOcc + (100 - minOcc) * t)}%`
                    : formatCompactUsd(maxBarValue * t);
                return (
                  <g key={t}>
                    <line
                      x1={padL}
                      x2={chartW - padR}
                      y1={y}
                      y2={y}
                      stroke="#e2e8f0"
                      strokeWidth="1"
                    />
                    <text
                      x={padL - 8}
                      y={y + 4}
                      textAnchor="end"
                      fill="#64748b"
                      fontSize="10"
                      fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace"
                    >
                      {labelVal}
                    </text>
                  </g>
                );
              })}

              {filteredAnnual.map((row, idx) => {
                const slotW = innerW / filteredAnnual.length;
                const centerX = padL + slotW * idx + slotW / 2;
                const isHovered = hoveredYear === row.year;
                const showLabel =
                  filteredAnnual.length <= 12 || idx % 2 === 0 || idx === filteredAnnual.length - 1;

                if (chartMetric === 'revenue-vs-expense') {
                  const barW = Math.max(4, Math.min(18, slotW * 0.34));
                  const rev = row.grossRentUsd + row.otherIncomeUsd;
                  const revH = (rev / maxBarValue) * innerH;
                  const expH = (row.operatingExpensesUsd / maxBarValue) * innerH;
                  return (
                    <g
                      key={row.year}
                      onMouseEnter={() => setHoveredYear(row.year)}
                      onMouseLeave={() => setHoveredYear(null)}
                      onClick={() => setExpandedYear(row.year)}
                      className="cursor-pointer"
                    >
                      <rect
                        x={centerX - slotW / 2}
                        y={padT}
                        width={slotW}
                        height={innerH}
                        fill={isHovered ? '#f1f5f9' : 'transparent'}
                      />
                      <rect
                        x={centerX - barW - 1}
                        y={padT + innerH - revH}
                        width={barW}
                        height={revH}
                        rx="2"
                        fill={isHovered ? '#1e40af' : '#1d4ed8'}
                      />
                      <rect
                        x={centerX + 1}
                        y={padT + innerH - expH}
                        width={barW}
                        height={expH}
                        rx="2"
                        fill={isHovered ? '#475569' : '#94a3b8'}
                      />
                      {showLabel && (
                        <text
                          x={centerX}
                          y={chartH - 12}
                          textAnchor="middle"
                          fill="#475569"
                          fontSize="10"
                          fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace"
                        >
                          {String(row.year).slice(2)}
                        </text>
                      )}
                    </g>
                  );
                }

                if (chartMetric === 'noi') {
                  const barW = Math.max(8, Math.min(28, slotW * 0.56));
                  const barH = (row.noiUsd / maxBarValue) * innerH;
                  return (
                    <g
                      key={row.year}
                      onMouseEnter={() => setHoveredYear(row.year)}
                      onMouseLeave={() => setHoveredYear(null)}
                      onClick={() => setExpandedYear(row.year)}
                      className="cursor-pointer"
                    >
                      <rect
                        x={centerX - slotW / 2}
                        y={padT}
                        width={slotW}
                        height={innerH}
                        fill={isHovered ? '#f1f5f9' : 'transparent'}
                      />
                      <rect
                        x={centerX - barW / 2}
                        y={padT + innerH - barH}
                        width={barW}
                        height={barH}
                        rx="2"
                        fill={isHovered ? '#047857' : '#059669'}
                      />
                      {showLabel && (
                        <text
                          x={centerX}
                          y={chartH - 12}
                          textAnchor="middle"
                          fill="#475569"
                          fontSize="10"
                          fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace"
                        >
                          {String(row.year).slice(2)}
                        </text>
                      )}
                    </g>
                  );
                }

                const barW = Math.max(8, Math.min(28, slotW * 0.56));
                const ratio = Math.max(0, Math.min(1, (row.occupancyPct - minOcc) / (100 - minOcc)));
                const barH = ratio * innerH;
                return (
                  <g
                    key={row.year}
                    onMouseEnter={() => setHoveredYear(row.year)}
                    onMouseLeave={() => setHoveredYear(null)}
                    onClick={() => setExpandedYear(row.year)}
                    className="cursor-pointer"
                  >
                    <rect
                      x={centerX - slotW / 2}
                      y={padT}
                      width={slotW}
                      height={innerH}
                      fill={isHovered ? '#f1f5f9' : 'transparent'}
                    />
                    <rect
                      x={centerX - barW / 2}
                      y={padT + innerH - barH}
                      width={barW}
                      height={barH}
                      rx="2"
                      fill={row.occupancyPct < 92 ? '#d97706' : isHovered ? '#0f172a' : '#334155'}
                    />
                    {showLabel && (
                      <text
                        x={centerX}
                        y={chartH - 12}
                        textAnchor="middle"
                        fill="#475569"
                        fontSize="10"
                        fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace"
                      >
                        {String(row.year).slice(2)}
                      </text>
                    )}
                  </g>
                );
              })}
            </svg>
            {chartMetric === 'revenue-vs-expense' && (
              <div className="flex items-center gap-4 text-[11px] text-slate-600 mt-1 pl-14">
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-sm bg-blue-700 inline-block" aria-hidden="true" />
                  Total Revenue (Gross Rent + Other)
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-sm bg-slate-400 inline-block" aria-hidden="true" />
                  Operating Expenses
                </span>
              </div>
            )}
          </div>
        )}
      </div>
      )}

      {/* Left-Hand Menu + Content Body */}
      <div className="flex flex-col lg:flex-row min-h-[460px]">
        <aside
          aria-label="Davi Portfolio Ecosystem dashboard navigation"
          className="lg:w-60 shrink-0 bg-slate-50/80 border-b lg:border-b-0 lg:border-r border-slate-200 p-3 sm:p-4"
        >
          <div className="flex lg:flex-col gap-5 overflow-x-auto lg:overflow-visible">
            {[
              {
                heading: 'Operations',
                items: [
                  { id: 'live' as HistoryTab, label: 'Live Tenant Queue', icon: Users, count: null },
                  {
                    id: 'maintenance' as HistoryTab,
                    label: 'Maintenance & Work Orders',
                    icon: Wrench,
                    count: `${openWorkOrders.length} open`,
                  },
                  {
                    id: 'applications' as HistoryTab,
                    label: 'Applications',
                    icon: ClipboardList,
                    count: String(applications.length),
                  },
                  {
                    id: 'waitlist' as HistoryTab,
                    label: 'Waitlist',
                    icon: Users,
                    count: String(
                      waitlist.filter((w) => w.status === 'Active' || w.status === 'Unit Offered').length
                    ),
                  },
                ],
              },
              {
                heading: 'Portfolio & Records',
                items: [
                  {
                    id: 'financials' as HistoryTab,
                    label: 'Annual Financials',
                    icon: Landmark,
                    count: String(filteredAnnual.length),
                  },
                  {
                    id: 'properties' as HistoryTab,
                    label: 'Properties',
                    icon: Building2,
                    count: String(propertyRollups.length),
                  },
                  {
                    id: 'leases' as HistoryTab,
                    label: 'Residents & Leases',
                    icon: FileText,
                    count: String(filteredLeases.length),
                  },
                  {
                    id: 'compliance' as HistoryTab,
                    label: 'Compliance & Audits',
                    icon: ShieldCheck,
                    count: String(filteredCompliance.length),
                  },
                ],
              },
            ].map((group) => (
              <div key={group.heading} className="flex lg:flex-col gap-1 shrink-0">
                <div className="hidden lg:block px-2.5 pb-1 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                  {group.heading}
                </div>
                {group.items.map((item) => {
                  const Icon = item.icon;
                  const active = activeTab === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setActiveTab(item.id)}
                      className={`inline-flex lg:flex items-center justify-between gap-2 px-3 py-2 rounded-md text-xs font-medium whitespace-nowrap cursor-pointer transition-colors ${
                        active
                          ? 'bg-blue-700 text-white shadow-xs'
                          : 'text-slate-700 hover:bg-slate-200/70 hover:text-slate-900'
                      }`}
                    >
                      <span className="inline-flex items-center gap-2 min-w-0">
                        <Icon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                        <span className="truncate">{item.label}</span>
                      </span>
                      {item.count !== null && (
                        <span
                          className={`font-mono text-[10px] tabular-nums shrink-0 ${
                            active ? 'text-blue-100' : 'text-slate-500'
                          }`}
                        >
                          {item.count}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            ))}
          </div>
        </aside>

        {/* Main Panel Body */}
        <div className="flex-1 min-w-0 p-5 sm:p-6">
        {activeTab === 'live' && (
          <DaviLiveOperationsPanel
            operatorEmail={operatorEmail ?? attachedEmail ?? 'bmn2179@gmail.com'}
            operatorName={operatorName ?? 'Harborview Portfolio Team'}
            focusMode={focusMaintenance ? 'maintenance' : 'all'}
          />
        )}

        {(activeTab === 'applications' || activeTab === 'waitlist') && (
          <DaviLeasingPipelinePanel
            mode={activeTab}
            propertyFilter={propertyFilter}
            searchQuery={searchQuery}
            applications={applications}
            setApplications={setApplications}
            waitlist={waitlist}
            setWaitlist={setWaitlist}
            onSwitchTab={(nextTab) => setActiveTab(nextTab)}
          />
        )}

        {activeTab === 'financials' && (
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left border-collapse min-w-[780px]">
              <thead>
                <tr className="border-b border-slate-200 text-slate-500">
                  <th className="py-2.5 pr-3 font-medium">Year</th>
                  <th className="py-2.5 px-3 font-medium text-right">Units</th>
                  <th className="py-2.5 px-3 font-medium text-right">Occ %</th>
                  <th className="py-2.5 px-3 font-medium text-right">Avg Rent</th>
                  <th className="py-2.5 px-3 font-medium text-right">Total Revenue</th>
                  <th className="py-2.5 px-3 font-medium text-right">OpEx</th>
                  <th className="py-2.5 px-3 font-medium text-right">CapEx</th>
                  <th className="py-2.5 px-3 font-medium text-right">NOI</th>
                  <th className="py-2.5 pl-3 font-medium">Notable Event</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {[...filteredAnnual].reverse().map((row) => {
                  const isOpen = expandedYear === row.year;
                  const totalRev = row.grossRentUsd + row.otherIncomeUsd;
                  return (
                    <tr
                      key={row.year}
                      onClick={() => setExpandedYear(isOpen ? null : row.year)}
                      className="hover:bg-slate-50 cursor-pointer align-top"
                    >
                      <td className="py-3 pr-3 font-mono font-semibold text-slate-900 tabular-nums whitespace-nowrap">
                        <span className="inline-flex items-center gap-1">
                          {isOpen ? (
                            <ChevronUp className="w-3.5 h-3.5 text-slate-400" aria-hidden="true" />
                          ) : (
                            <ChevronDown className="w-3.5 h-3.5 text-slate-400" aria-hidden="true" />
                          )}
                          {row.year}
                        </span>
                      </td>
                      <td className="py-3 px-3 font-mono text-right text-slate-700 tabular-nums">
                        {row.activeUnits}
                      </td>
                      <td
                        className={`py-3 px-3 font-mono text-right tabular-nums ${
                          row.occupancyPct < 92 ? 'text-amber-700 font-medium' : 'text-slate-700'
                        }`}
                      >
                        {row.occupancyPct.toFixed(1)}%
                      </td>
                      <td className="py-3 px-3 font-mono text-right text-slate-700 tabular-nums">
                        {formatUsd(row.avgMonthlyRentUsd)}
                      </td>
                      <td className="py-3 px-3 font-mono text-right text-slate-900 tabular-nums">
                        {formatUsd(totalRev)}
                      </td>
                      <td className="py-3 px-3 font-mono text-right text-slate-700 tabular-nums">
                        {formatUsd(row.operatingExpensesUsd)}
                      </td>
                      <td className="py-3 px-3 font-mono text-right text-slate-700 tabular-nums">
                        {formatUsd(row.capexUsd)}
                      </td>
                      <td className="py-3 px-3 font-mono text-right font-semibold text-emerald-700 tabular-nums">
                        {formatUsd(row.noiUsd)}
                      </td>
                      <td className="py-3 pl-3 text-slate-600 max-w-[300px]">
                        <div>{row.majorEvent}</div>
                        {isOpen && (
                          <div className="mt-2 pt-2 border-t border-slate-200 grid grid-cols-2 gap-x-4 gap-y-1 text-[11px] font-mono text-slate-600 tabular-nums">
                            <span>Gross Rent: {formatUsd(row.grossRentUsd)}</span>
                            <span>Other Inc: {formatUsd(row.otherIncomeUsd)}</span>
                            <span>Collection: {row.collectionRatePct.toFixed(1)}%</span>
                            <span>Delinquency: {row.delinquencyPct.toFixed(1)}%</span>
                            <span>Turnover: {row.turnoverPct.toFixed(1)}%</span>
                            <span>Work Orders: {row.workOrdersCompleted}</span>
                            <span>Compliance: {row.compliancePassRatePct.toFixed(1)}%</span>
                            <span>Assets: {row.activeProperties}</span>
                          </div>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {activeTab === 'properties' && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {propertyRollups.map((prop) => (
              <div key={prop.id} className="p-5 border border-slate-200 rounded-lg space-y-3">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="text-xs text-slate-500">
                      {prop.id} · {prop.cityState} · Onboarded {prop.yearOnboarded}
                    </div>
                    <h4 className="font-display text-base font-semibold text-slate-900 mt-0.5">
                      {prop.name}
                    </h4>
                    <div className="text-xs text-slate-600">
                      {prop.address} · {prop.assetType}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setPropertyFilter(prop.id);
                      setActiveTab('financials');
                    }}
                    className="text-xs font-medium text-blue-700 hover:text-blue-800 whitespace-nowrap cursor-pointer"
                  >
                    Filter Ledger
                  </button>
                </div>

                <p className="text-xs text-slate-600 leading-relaxed">{prop.managerNote}</p>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-3 border-t border-slate-200 text-xs">
                  <div>
                    <div className="text-slate-500">Units</div>
                    <div className="font-mono font-semibold text-slate-900 tabular-nums mt-0.5">
                      {prop.units}
                    </div>
                  </div>
                  <div>
                    <div className="text-slate-500">Avg Occ</div>
                    <div className="font-mono font-semibold text-slate-900 tabular-nums mt-0.5">
                      {prop.avgOcc.toFixed(1)}%
                    </div>
                  </div>
                  <div>
                    <div className="text-slate-500">Latest Rent</div>
                    <div className="font-mono font-semibold text-slate-900 tabular-nums mt-0.5">
                      {formatUsd(prop.latestRent)}
                    </div>
                  </div>
                  <div>
                    <div className="text-slate-500">Period NOI</div>
                    <div className="font-mono font-semibold text-emerald-700 tabular-nums mt-0.5">
                      {formatCompactUsd(prop.totalNoi)}
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        {activeTab === 'leases' && (
          <div className="space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 pb-2 border-b border-slate-200">
              <div>
                <h3 className="font-display text-base font-semibold text-slate-900">
                  Residents, Leases &amp; Permanent Compliance Files
                </h3>
                <p className="text-xs text-slate-600 mt-0.5">
                  Click any resident row to view their full Move-In certification, Annual Recertifications, renewals, inspections, and Move-Out archive.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-3 text-xs tabular-nums">
                <span className="text-emerald-700 font-medium">
                  {leasePoolByEraAndProperty.filter((l) => l.status !== 'Moved Out').length} Active in Residence
                </span>
                <span className="text-slate-600 font-medium">
                  {leasePoolByEraAndProperty.filter((l) => l.status === 'Moved Out').length} Moved Out (Archived)
                </span>
                <span className="text-blue-700 font-medium">
                  {leasePoolByEraAndProperty.reduce((sum, l) => sum + l.annualRecertCount, 0)} Annual Recerts
                </span>
              </div>
            </div>

            {selectedLease && (
              <DaviResidentFileDrawer
                lease={selectedLease}
                onClose={() => setSelectedLeaseId(null)}
              />
            )}

            <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-100 rounded-lg w-fit">
              {(
                [
                  { id: 'all', label: `All (${leasePoolByEraAndProperty.length})` },
                  {
                    id: 'in-residence',
                    label: `All Active (${leasePoolByEraAndProperty.filter((l) => l.status !== 'Moved Out').length})`,
                  },
                  {
                    id: 'Active',
                    label: `Active (${leasePoolByEraAndProperty.filter((l) => l.status === 'Active').length})`,
                  },
                  {
                    id: 'Renewed',
                    label: `Renewed (${leasePoolByEraAndProperty.filter((l) => l.status === 'Renewed').length})`,
                  },
                  {
                    id: 'Moved Out',
                    label: `Moved Out (${leasePoolByEraAndProperty.filter((l) => l.status === 'Moved Out').length})`,
                  },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setLeaseStatusFilter(tab.id)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md whitespace-nowrap cursor-pointer ${
                    leaseStatusFilter === tab.id
                      ? 'bg-white text-slate-900 shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left border-collapse min-w-[900px]">
                <thead>
                  <tr className="border-b border-slate-200 text-slate-500">
                    <th className="py-2.5 pr-3 font-medium">Lease</th>
                    <th className="py-2.5 px-3 font-medium">Property · Unit</th>
                    <th className="py-2.5 px-3 font-medium">Resident</th>
                    <th className="py-2.5 px-3 font-medium">Move-In</th>
                    <th className="py-2.5 px-3 font-medium">Term End / Out</th>
                    <th className="py-2.5 px-3 font-medium text-right">Rent/mo</th>
                    <th className="py-2.5 px-3 font-medium text-right">Recerts</th>
                    <th className="py-2.5 px-3 font-medium">Status</th>
                    <th className="py-2.5 px-3 font-medium">Standing</th>
                    <th className="py-2.5 pl-3 font-medium text-right">File</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredLeases.map((lease) => {
                    const isSelected = selectedLeaseId === lease.id;
                    return (
                      <tr
                        key={lease.id}
                        onClick={() => setSelectedLeaseId(isSelected ? null : lease.id)}
                        className={`cursor-pointer transition-colors ${
                          isSelected ? 'bg-blue-50/70' : 'hover:bg-slate-50'
                        }`}
                      >
                        <td className="py-2.5 pr-3 font-mono text-slate-600 whitespace-nowrap">
                          {lease.id}
                        </td>
                        <td className="py-2.5 px-3 text-slate-800 whitespace-nowrap">
                          {lease.propertyName} · <span className="font-mono">{lease.unit}</span>
                        </td>
                        <td className="py-2.5 px-3 text-slate-900 font-medium">
                          {lease.tenantName}
                        </td>
                        <td className="py-2.5 px-3 font-mono text-slate-600 tabular-nums whitespace-nowrap">
                          {lease.moveInDate}
                        </td>
                        <td className="py-2.5 px-3 font-mono text-slate-600 tabular-nums whitespace-nowrap">
                          {lease.status === 'Moved Out' && lease.moveOutDate
                            ? `Out ${lease.moveOutDate}`
                            : lease.leaseEnd}
                        </td>
                        <td className="py-2.5 px-3 font-mono text-right text-slate-900 tabular-nums">
                          {formatUsd(lease.monthlyRentUsd)}
                        </td>
                        <td className="py-2.5 px-3 font-mono text-right text-blue-700 tabular-nums">
                          {lease.annualRecertCount}
                        </td>
                        <td
                          className={`py-2.5 px-3 font-medium whitespace-nowrap ${
                            lease.status === 'Active'
                              ? 'text-emerald-700'
                              : lease.status === 'Renewed'
                                ? 'text-blue-700'
                                : 'text-amber-700'
                          }`}
                        >
                          {lease.status === 'Moved Out' ? 'Moved Out (Archived)' : lease.status}
                        </td>
                        <td
                          className={`py-2.5 px-3 whitespace-nowrap ${
                            lease.paymentStanding === 'Late History'
                              ? 'text-amber-700 font-medium'
                              : 'text-slate-600'
                          }`}
                        >
                          {lease.paymentStanding}
                        </td>
                        <td className="py-2.5 pl-3 text-right whitespace-nowrap">
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setSelectedLeaseId(isSelected ? null : lease.id);
                            }}
                            className={`px-2.5 py-1 rounded text-[11px] font-medium cursor-pointer ${
                              isSelected
                                ? 'bg-blue-700 text-white'
                                : 'text-blue-700 bg-blue-50 hover:bg-blue-100 border border-blue-200'
                            }`}
                          >
                            {isSelected ? 'Hide File' : 'View File'}
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                  {filteredLeases.length === 0 && (
                    <tr>
                      <td colSpan={10} className="py-8 text-center text-slate-500">
                        No resident or lease records match your current filters.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {activeTab === 'maintenance' && (
          <div className="space-y-6">
            {/* Active Open Work Orders Queue */}
            <section className="space-y-4">
              <div className="flex flex-wrap items-end justify-between gap-3">
                <div>
                  <h3 className="text-sm font-semibold text-slate-900">
                    Open Work Orders ({openWorkOrders.length})
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Active scheduled and in-progress portfolio work orders ready for dispatch and status updates.
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-3 text-xs tabular-nums">
                  <span className="font-medium text-blue-700">
                    In Progress: {openWorkOrders.filter((w) => w.status === 'In Progress').length}
                  </span>
                  <span className="font-medium text-amber-700">
                    Scheduled: {openWorkOrders.filter((w) => w.status === 'Scheduled').length}
                  </span>
                  <span className="font-mono text-slate-600">
                    Est. Spend: {formatUsd(openWorkOrders.reduce((s, w) => s + w.costUsd, 0))}
                  </span>
                </div>
              </div>

              {openWorkOrders.length === 0 ? (
                <div className="p-5 border border-emerald-200 bg-emerald-50 rounded-lg text-xs text-emerald-800">
                  All portfolio work orders matching your filters are marked completed.
                </div>
              ) : (
                <div className="overflow-x-auto border border-slate-200 rounded-lg">
                  <table className="w-full text-xs text-left border-collapse min-w-[820px]">
                    <thead>
                      <tr className="bg-slate-50 border-b border-slate-200 text-slate-600">
                        <th className="py-2.5 px-3 font-medium">WO ID</th>
                        <th className="py-2.5 px-3 font-medium">Priority</th>
                        <th className="py-2.5 px-3 font-medium">Property &amp; Area</th>
                        <th className="py-2.5 px-3 font-medium">Work Order</th>
                        <th className="py-2.5 px-3 font-medium">Vendor</th>
                        <th className="py-2.5 px-3 font-medium text-right">Est. Cost</th>
                        <th className="py-2.5 px-3 font-medium">Status</th>
                        <th className="py-2.5 px-3 font-medium text-right">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 bg-white">
                      {openWorkOrders.map((wo) => (
                        <tr key={wo.id} className="hover:bg-slate-50">
                          <td className="py-2.5 px-3 font-mono text-slate-700 whitespace-nowrap">{wo.id}</td>
                          <td
                            className={`py-2.5 px-3 font-semibold whitespace-nowrap ${
                              wo.priority === 'Emergency'
                                ? 'text-red-700'
                                : wo.priority === 'High'
                                  ? 'text-amber-700'
                                  : 'text-slate-600'
                            }`}
                          >
                            {wo.priority}
                          </td>
                          <td className="py-2.5 px-3 text-slate-700 whitespace-nowrap">
                            <div className="font-medium text-slate-900">{wo.propertyName}</div>
                            <div className="text-[11px] text-slate-500">{wo.unitOrArea}</div>
                          </td>
                          <td className="py-2.5 px-3">
                            <div className="font-medium text-slate-900">{wo.title}</div>
                            <div className="text-[11px] text-slate-500">
                              {wo.category} · Target {wo.completedDate}
                            </div>
                          </td>
                          <td className="py-2.5 px-3 text-slate-600 whitespace-nowrap">{wo.vendor}</td>
                          <td className="py-2.5 px-3 font-mono text-right text-slate-900 tabular-nums whitespace-nowrap">
                            {formatUsd(wo.costUsd)}
                          </td>
                          <td className="py-2.5 px-3 whitespace-nowrap">
                            <select
                              aria-label={`Update status for ${wo.id}`}
                              value={wo.status}
                              onChange={(e) =>
                                updateWoStatus(wo.id, e.target.value as DaviMaintenanceRecord['status'])
                              }
                              className="px-2 py-1 text-xs bg-white border border-slate-300 rounded text-slate-800"
                            >
                              <option value="Scheduled">Scheduled</option>
                              <option value="In Progress">In Progress</option>
                              <option value="Completed">Completed</option>
                            </select>
                          </td>
                          <td className="py-2.5 px-3 text-right whitespace-nowrap">
                            <button
                              type="button"
                              onClick={() => updateWoStatus(wo.id, 'Completed')}
                              className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-medium text-emerald-700 bg-emerald-50 border border-emerald-200 hover:bg-emerald-100 rounded cursor-pointer"
                            >
                              <Check className="w-3 h-3" aria-hidden="true" />
                              <span>Mark Complete</span>
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>

            {/* Live Tenant Maintenance Queue */}
            <div className="pt-4 border-t border-slate-200">
              <DaviLiveOperationsPanel
                operatorEmail={operatorEmail ?? attachedEmail ?? 'bmn2179@gmail.com'}
                operatorName={operatorName ?? 'Harborview Portfolio Team'}
                focusMode="maintenance"
              />
            </div>

            <div className="pt-4 border-t border-slate-200 space-y-4">
              <h3 className="text-sm font-semibold text-slate-900">
                20-Year Historical Maintenance &amp; CapEx Archive ({filteredMaintenance.length})
              </h3>
            <div className="flex flex-wrap items-center gap-2">
              <select
                aria-label="Filter maintenance category"
                value={maintCategoryFilter}
                onChange={(e) => setMaintCategoryFilter(e.target.value)}
                className="px-3 py-1.5 text-xs bg-white border border-slate-300 rounded-md text-slate-700"
              >
                <option value="all">All Categories</option>
                <option value="Capital Project">Capital Project</option>
                <option value="HVAC / Mechanical">HVAC / Mechanical</option>
                <option value="Plumbing">Plumbing</option>
                <option value="Roof / Exterior">Roof / Exterior</option>
                <option value="Unit Turn">Unit Turn</option>
                <option value="Safety / Electrical">Safety / Electrical</option>
              </select>
              <select
                aria-label="Filter maintenance status"
                value={maintStatusFilter}
                onChange={(e) =>
                  setMaintStatusFilter(
                    e.target.value as 'all' | 'open' | DaviMaintenanceRecord['status']
                  )
                }
                className="px-3 py-1.5 text-xs bg-white border border-slate-300 rounded-md text-slate-700"
              >
                <option value="all">All Statuses</option>
                <option value="open">Open Only (Scheduled / In Progress)</option>
                <option value="In Progress">In Progress</option>
                <option value="Scheduled">Scheduled</option>
                <option value="Completed">Completed</option>
              </select>
              <span className="text-xs text-slate-500 tabular-nums">
                Total filtered spend: {formatUsd(filteredMaintenance.reduce((s, w) => s + w.costUsd, 0))}
              </span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left border-collapse min-w-[780px]">
                <thead>
                  <tr className="border-b border-slate-200 text-slate-500">
                    <th className="py-2.5 pr-3 font-medium">WO ID</th>
                    <th className="py-2.5 px-3 font-medium">Date</th>
                    <th className="py-2.5 px-3 font-medium">Property</th>
                    <th className="py-2.5 px-3 font-medium">Project / Repair</th>
                    <th className="py-2.5 px-3 font-medium">Category</th>
                    <th className="py-2.5 px-3 font-medium">Vendor</th>
                    <th className="py-2.5 px-3 font-medium text-right">Cost</th>
                    <th className="py-2.5 px-3 font-medium text-right">Days</th>
                    <th className="py-2.5 pl-3 font-medium">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {[...filteredMaintenance].reverse().map((wo) => (
                    <tr key={wo.id} className="hover:bg-slate-50">
                      <td className="py-2.5 pr-3 font-mono text-slate-600 whitespace-nowrap">{wo.id}</td>
                      <td className="py-2.5 px-3 font-mono text-slate-600 tabular-nums whitespace-nowrap">
                        {wo.completedDate}
                      </td>
                      <td className="py-2.5 px-3 text-slate-700 whitespace-nowrap">{wo.propertyName}</td>
                      <td className="py-2.5 px-3 text-slate-900 font-medium">{wo.title}</td>
                      <td className="py-2.5 px-3 text-slate-600 whitespace-nowrap">{wo.category}</td>
                      <td className="py-2.5 px-3 text-slate-600 whitespace-nowrap">{wo.vendor}</td>
                      <td className="py-2.5 px-3 font-mono text-right text-slate-900 tabular-nums">
                        {formatUsd(wo.costUsd)}
                      </td>
                      <td className="py-2.5 px-3 font-mono text-right text-slate-700 tabular-nums">
                        {wo.resolutionDays}
                      </td>
                      <td
                        className={`py-2.5 pl-3 font-medium whitespace-nowrap ${
                          wo.status === 'Completed'
                            ? 'text-emerald-700'
                            : wo.status === 'In Progress'
                              ? 'text-blue-700'
                              : 'text-amber-700'
                        }`}
                      >
                        {wo.status}
                      </td>
                    </tr>
                  ))}
                  {filteredMaintenance.length === 0 && (
                    <tr>
                      <td colSpan={9} className="py-8 text-center text-slate-500">
                        No maintenance or capital project records match your current filters.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
            </div>
          </div>
        )}

        {activeTab === 'compliance' && (
          <div className="space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-2 border-b border-slate-200">
              <div>
                <h3 className="font-display text-base font-semibold text-slate-900">
                  Compliance &amp; Regulatory Audits
                </h3>
                <p className="text-xs text-slate-600 mt-0.5">
                  Fair-housing inspections, municipal ordinance checks, safety audits, and resolution notes across all properties.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-3 text-xs tabular-nums">
                <span className="text-emerald-700 font-medium">
                  {filteredCompliance.filter((r) => r.outcome === 'Passed').length} Passed
                </span>
                <span className="text-rose-700 font-medium">
                  {filteredCompliance.filter((r) => r.outcome === 'Action Required').length} Action Required
                </span>
                <span className="text-blue-700 font-medium">
                  {filteredCompliance.filter((r) => r.outcome === 'Scheduled').length} Scheduled
                </span>
                <button
                  type="button"
                  onClick={() => setActiveTab('leases')}
                  className="px-2.5 py-1 text-xs font-medium text-blue-700 bg-blue-50 hover:bg-blue-100 border border-blue-200 rounded-md whitespace-nowrap cursor-pointer"
                >
                  View Resident Files &amp; Recerts
                </button>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-100 rounded-lg w-fit">
              {['all', 'Passed', 'Passed w/ Notes', 'Action Required', 'Scheduled'].map((outcome) => (
                <button
                  key={outcome}
                  type="button"
                  onClick={() => setComplianceOutcomeFilter(outcome)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md whitespace-nowrap cursor-pointer ${
                    complianceOutcomeFilter === outcome
                      ? 'bg-white text-slate-900 shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {outcome === 'all' ? 'All Outcomes' : outcome}
                </button>
              ))}
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left border-collapse min-w-[780px]">
                <thead>
                  <tr className="border-b border-slate-200 text-slate-500">
                    <th className="py-2.5 pr-3 font-medium">Audit ID</th>
                    <th className="py-2.5 px-3 font-medium">Date</th>
                    <th className="py-2.5 px-3 font-medium">Property</th>
                    <th className="py-2.5 px-3 font-medium">Inspection / Audit</th>
                    <th className="py-2.5 px-3 font-medium">Agency</th>
                    <th className="py-2.5 px-3 font-medium">Outcome</th>
                    <th className="py-2.5 pl-3 font-medium">Notes</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {[...filteredCompliance].reverse().map((rec) => (
                    <tr key={rec.id} className="hover:bg-slate-50 align-top">
                      <td className="py-2.5 pr-3 font-mono text-slate-600 whitespace-nowrap">{rec.id}</td>
                      <td className="py-2.5 px-3 font-mono text-slate-600 tabular-nums whitespace-nowrap">
                        {rec.inspectionDate}
                      </td>
                      <td className="py-2.5 px-3 text-slate-700 whitespace-nowrap">{rec.propertyName}</td>
                      <td className="py-2.5 px-3 text-slate-900 font-medium">{rec.auditType}</td>
                      <td className="py-2.5 px-3 text-slate-600 whitespace-nowrap">{rec.agencyOrAuditor}</td>
                      <td
                        className={`py-2.5 px-3 font-medium whitespace-nowrap ${
                          rec.outcome === 'Passed'
                            ? 'text-emerald-700'
                            : rec.outcome === 'Action Required'
                              ? 'text-rose-700'
                              : rec.outcome === 'Scheduled'
                                ? 'text-blue-700'
                                : 'text-amber-700'
                        }`}
                      >
                        {rec.outcome}
                      </td>
                      <td className="py-2.5 pl-3 text-slate-600 max-w-[260px]">{rec.note}</td>
                    </tr>
                  ))}
                  {filteredCompliance.length === 0 && (
                    <tr>
                      <td colSpan={7} className="py-8 text-center text-slate-500">
                        No compliance or inspection records match your current filters.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}
        </div>
      </div>
    </section>
  );
}
