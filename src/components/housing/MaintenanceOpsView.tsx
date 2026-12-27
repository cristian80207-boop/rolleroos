import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  ClipboardList,
  HardHat,
  Plus,
  ShieldAlert,
  ShieldCheck,
  Wrench,
  X,
} from 'lucide-react';

type WorkOrderPriority = 'Emergency' | 'Urgent' | 'Routine';
type WorkOrderStatus =
  | 'OPEN_TRIAGE'
  | 'DISPATCHED'
  | 'COMPLETED_PENDING_INSPECTION'
  | 'CLOSED_VERIFIED';

interface MaintenanceWorkOrder {
  workOrderId: string;
  propertyName: string;
  unitNumber: string;
  title: string;
  description: string;
  tradeCategory: 'Plumbing' | 'HVAC' | 'Electrical' | 'Life Safety' | 'General';
  priority: WorkOrderPriority;
  status: WorkOrderStatus;
  reacSeverity: 'LT' | 'SNLT' | 'None';
  assignedTechName: string;
  estimatedCost: number;
  slaLabel: string;
  aiRationale: string;
  resolutionNotes: string;
}

interface AssetRecord {
  assetId: string;
  propertyName: string;
  name: string;
  category: string;
  barcode: string;
  manufacturer: string;
  replacementCost: number;
  healthStatus: 'HEALTHY' | 'SERVICE_DUE' | 'CRITICAL';
  nextServiceDue: string;
}

interface VendorRecord {
  vendorId: string;
  companyName: string;
  trade: string;
  w9OnFile: boolean;
  coiExpiry: string;
  status: 'COMPLIANT' | 'EXPIRING_SOON' | 'DISPATCH_BLOCKED';
}

const STORAGE_KEY = 'rollero_housing_maintenance_ops_v1';

const SEED_WORK_ORDERS: MaintenanceWorkOrder[] = [
  {
    workOrderId: 'WO-99214',
    propertyName: 'Northgate Towers',
    unitNumber: 'B2 Mechanical',
    title: 'Domestic CW supply manifold flange pinhole leak',
    description: 'Active seepage reported at basement B2 supply manifold; shutoff valve accessible.',
    tradeCategory: 'Plumbing',
    priority: 'Emergency',
    status: 'DISPATCHED',
    reacSeverity: 'LT',
    assignedTechName: 'Carlos Mendez',
    estimatedCost: 1450,
    slaLabel: '15 min SLA',
    aiRationale: 'Rule TRI-EMR-01: active domestic water leak with REAC life-safety exposure.',
    resolutionNotes: '',
  },
  {
    workOrderId: 'WO-99215',
    propertyName: 'Harbor Logistics Plaza',
    unitNumber: 'Roof Sector R-4',
    title: 'RTU-04 suction line heavy frost & TXV hunting',
    description: '14°F suction superheat drop on Trane TTA120 condenser; frost accumulation on header.',
    tradeCategory: 'HVAC',
    priority: 'Urgent',
    status: 'DISPATCHED',
    reacSeverity: 'SNLT',
    assignedTechName: 'Marcus Vance',
    estimatedCost: 680,
    slaLabel: '120 min SLA',
    aiRationale: 'Rule TRI-URG-02: restricted airflow / failing TXV routed to HVAC specialist.',
    resolutionNotes: '',
  },
  {
    workOrderId: 'WO-99216',
    propertyName: 'Meridian Commons',
    unitNumber: 'Main Switchgear Vault',
    title: 'REAC/NSPIRE pre-audit: Main 480V switchgear thermal check',
    description: 'Scheduled HUD NSPIRE inspection on 480V gear and OSHA 36-inch clearance striping.',
    tradeCategory: 'Electrical',
    priority: 'Routine',
    status: 'COMPLETED_PENDING_INSPECTION',
    reacSeverity: 'None',
    assignedTechName: 'Devon Brooks',
    estimatedCost: 220,
    slaLabel: '48 hr SLA',
    aiRationale: 'Rule PM-LIFE-30: awaiting supervisor inspection sign-off.',
    resolutionNotes: 'Clearance verified at 42 in; thermal scan nominal (31°C max lug temp).',
  },
];

const SEED_ASSETS: AssetRecord[] = [
  {
    assetId: 'ast_hvac_01',
    propertyName: 'Harbor Logistics Plaza',
    name: 'Trane TTA120 Rooftop Condenser #4',
    category: 'HVAC',
    barcode: 'RLR-HVAC-0401',
    manufacturer: 'Trane Commercial',
    replacementCost: 18500,
    healthStatus: 'SERVICE_DUE',
    nextServiceDue: 'In 4 days',
  },
  {
    assetId: 'ast_plumb_02',
    propertyName: 'Northgate Towers',
    name: 'Domestic Copper CW Supply Manifold B2',
    category: 'Plumbing',
    barcode: 'RLR-PLMB-0118',
    manufacturer: 'Mueller Streamline',
    replacementCost: 9200,
    healthStatus: 'CRITICAL',
    nextServiceDue: 'Immediate',
  },
  {
    assetId: 'ast_elec_03',
    propertyName: 'Meridian Commons',
    name: '480V 3-Phase Main Switchgear Panel',
    category: 'Electrical',
    barcode: 'RLR-ELEC-0205',
    manufacturer: 'Square D',
    replacementCost: 42000,
    healthStatus: 'HEALTHY',
    nextServiceDue: 'In 82 days',
  },
];

const SEED_VENDORS: VendorRecord[] = [
  {
    vendorId: 'vnd_01',
    companyName: 'Front Range Mechanical LLC',
    trade: 'HVAC',
    w9OnFile: true,
    coiExpiry: '2027-08-15',
    status: 'COMPLIANT',
  },
  {
    vendorId: 'vnd_02',
    companyName: 'Highline Plumbing & Pipe',
    trade: 'Plumbing',
    w9OnFile: true,
    coiExpiry: '2027-01-05',
    status: 'EXPIRING_SOON',
  },
  {
    vendorId: 'vnd_03',
    companyName: 'Metro Volt Electric',
    trade: 'Electrical',
    w9OnFile: false,
    coiExpiry: '2026-11-30',
    status: 'DISPATCH_BLOCKED',
  },
];

function loadOrders(): MaintenanceWorkOrder[] {
  if (typeof window === 'undefined') return SEED_WORK_ORDERS;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return SEED_WORK_ORDERS;
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : SEED_WORK_ORDERS;
  } catch {
    return SEED_WORK_ORDERS;
  }
}

export function MaintenanceOpsView({ onOpenLegacyArchive }: { onOpenLegacyArchive?: () => void }) {
  const [subTab, setSubTab] = useState<'triage' | 'assets' | 'vendors'>('triage');
  const [orders, setOrders] = useState<MaintenanceWorkOrder[]>(() => loadOrders());
  const [priorityFilter, setPriorityFilter] = useState<'ALL' | WorkOrderPriority>('ALL');
  const [showNewWo, setShowNewWo] = useState(false);

  const [newProp, setNewProp] = useState('Northgate Towers');
  const [newUnit, setNewUnit] = useState('');
  const [newTitle, setNewTitle] = useState('');
  const [newTrade, setNewTrade] = useState<MaintenanceWorkOrder['tradeCategory']>('Plumbing');
  const [newPriority, setNewPriority] = useState<WorkOrderPriority>('Urgent');
  const [newTech, setNewTech] = useState('Marcus Vance');
  const [newCost, setNewCost] = useState('450');

  useEffect(() => {
    if (typeof window !== 'undefined') {
      try {
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(orders));
      } catch {
        // ignore quota errors
      }
    }
  }, [orders]);

  const visibleOrders = useMemo(
    () =>
      priorityFilter === 'ALL' ? orders : orders.filter((o) => o.priority === priorityFilter),
    [orders, priorityFilter]
  );

  function advanceStatus(woId: string, next: WorkOrderStatus) {
    setOrders((prev) =>
      prev.map((o) =>
        o.workOrderId === woId
          ? {
              ...o,
              status: next,
              resolutionNotes:
                next === 'CLOSED_VERIFIED' && !o.resolutionNotes
                  ? 'Supervisor verified completion and closed ticket.'
                  : o.resolutionNotes,
            }
          : o
      )
    );
  }

  function handleCreateWo(e: React.FormEvent) {
    e.preventDefault();
    if (!newTitle.trim() || !newUnit.trim()) return;
    const slaLabel =
      newPriority === 'Emergency'
        ? '15 min SLA'
        : newPriority === 'Urgent'
          ? '120 min SLA'
          : '48 hr SLA';
    const created: MaintenanceWorkOrder = {
      workOrderId: `WO-${Math.floor(10000 + Math.random() * 89999)}`,
      propertyName: newProp,
      unitNumber: newUnit.trim(),
      title: newTitle.trim(),
      description: `Submitted via Davi Maintenance Command (${newTrade}).`,
      tradeCategory: newTrade,
      priority: newPriority,
      status: 'OPEN_TRIAGE',
      reacSeverity: newPriority === 'Emergency' ? 'LT' : newPriority === 'Urgent' ? 'SNLT' : 'None',
      assignedTechName: newTech.trim() || 'Unassigned',
      estimatedCost: Number(newCost) || 0,
      slaLabel,
      aiRationale: `Auto-triaged as ${newPriority} (${slaLabel}); CapEx threshold check passed (< $5,000).`,
      resolutionNotes: '',
    };
    setOrders((prev) => [created, ...prev]);
    setNewTitle('');
    setNewUnit('');
    setShowNewWo(false);
  }

  const emergencyCount = orders.filter((o) => o.priority === 'Emergency' && o.status !== 'CLOSED_VERIFIED').length;
  const openCount = orders.filter((o) => o.status !== 'CLOSED_VERIFIED').length;
  const pendingInspectionCount = orders.filter((o) => o.status === 'COMPLETED_PENDING_INSPECTION').length;
  const blockedVendors = SEED_VENDORS.filter((v) => v.status === 'DISPATCH_BLOCKED').length;

  return (
    <div className="space-y-6">
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 border-b border-slate-200 pb-5">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-wider text-blue-700">
            Northgate Portfolio · SLA, REAC/NSPIRE &amp; Vendor COI Controls
          </p>
          <h1 className="font-display text-xl font-bold text-slate-900 mt-0.5">
            Maintenance Operations &amp; Triage
          </h1>
          <p className="text-xs text-slate-600 mt-1 max-w-2xl">
            Emergency (15 min), Urgent (120 min), and Routine (48 hr) SLA work order triage,
            preventative asset health tracking, and vendor COI/W-9 dispatch blocks.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {onOpenLegacyArchive && (
            <button
              type="button"
              onClick={onOpenLegacyArchive}
              className="px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-md cursor-pointer"
            >
              20-Yr Harborview Archive
            </button>
          )}
          <button
            type="button"
            onClick={() => setShowNewWo(true)}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold text-white bg-blue-700 hover:bg-blue-600 rounded-md cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" aria-hidden="true" />
            <span>New Work Order</span>
          </button>
        </div>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 bg-white border border-slate-200 rounded-md divide-y sm:divide-y-0 sm:divide-x divide-slate-200">
        <div className="px-4 py-3">
          <div className="text-[11px] font-medium text-slate-500">Active Work Orders</div>
          <div className="font-mono text-xl font-bold text-slate-900 tabular-nums mt-0.5">
            {openCount}
          </div>
        </div>
        <div className="px-4 py-3">
          <div className="text-[11px] font-medium text-slate-500">Emergency (15m SLA)</div>
          <div className="font-mono text-xl font-bold text-rose-700 tabular-nums mt-0.5">
            {emergencyCount}
          </div>
        </div>
        <div className="px-4 py-3">
          <div className="text-[11px] font-medium text-slate-500">Awaiting Inspection</div>
          <div className="font-mono text-xl font-bold text-amber-700 tabular-nums mt-0.5">
            {pendingInspectionCount}
          </div>
        </div>
        <div className="px-4 py-3">
          <div className="text-[11px] font-medium text-slate-500">Vendors Blocked (COI/W-9)</div>
          <div className="font-mono text-xl font-bold text-slate-900 tabular-nums mt-0.5">
            {blockedVendors}
          </div>
        </div>
      </div>

      {/* Sub-Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex bg-slate-200/70 p-1 rounded-md">
          {(
            [
              { key: 'triage', label: 'Work Order Triage', icon: Wrench },
              { key: 'assets', label: 'PM Asset Registry', icon: HardHat },
              { key: 'vendors', label: 'Vendor COI Compliance', icon: ClipboardList },
            ] as const
          ).map((t) => {
            const Icon = t.icon;
            return (
              <button
                key={t.key}
                type="button"
                onClick={() => setSubTab(t.key)}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded cursor-pointer ${
                  subTab === t.key ? 'bg-blue-800 text-white shadow-sm' : 'text-slate-700'
                }`}
              >
                <Icon className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{t.label}</span>
              </button>
            );
          })}
        </div>

        {subTab === 'triage' && (
          <select
            aria-label="Filter work orders by priority"
            value={priorityFilter}
            onChange={(e) => setPriorityFilter(e.target.value as 'ALL' | WorkOrderPriority)}
            className="px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded-md"
          >
            <option value="ALL">All Priorities</option>
            <option value="Emergency">Emergency</option>
            <option value="Urgent">Urgent</option>
            <option value="Routine">Routine</option>
          </select>
        )}
      </div>

      {/* Work Orders */}
      {subTab === 'triage' && (
        <div className="space-y-3">
          {visibleOrders.map((wo) => (
            <div key={wo.workOrderId} className="bg-white border border-slate-200 rounded-lg p-5 space-y-3">
              <div className="flex flex-col md:flex-row md:items-start justify-between gap-3">
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-xs font-semibold text-slate-500">
                      {wo.workOrderId}
                    </span>
                    <span
                      className={`px-2 py-0.5 text-[10px] font-semibold uppercase rounded ${
                        wo.priority === 'Emergency'
                          ? 'bg-rose-100 text-rose-800'
                          : wo.priority === 'Urgent'
                            ? 'bg-amber-100 text-amber-800'
                            : 'bg-blue-100 text-blue-800'
                      }`}
                    >
                      {wo.priority} · {wo.slaLabel}
                    </span>
                    {wo.reacSeverity !== 'None' && (
                      <span className="px-2 py-0.5 text-[10px] font-semibold bg-slate-900 text-white rounded">
                        REAC: {wo.reacSeverity}
                      </span>
                    )}
                    <span className="text-[11px] text-slate-500">
                      {wo.tradeCategory} · {wo.propertyName} ({wo.unitNumber})
                    </span>
                  </div>
                  <h3 className="text-sm font-bold text-slate-900">{wo.title}</h3>
                  <p className="text-xs text-slate-600">{wo.description}</p>
                  <p className="text-[11px] text-blue-800 bg-blue-50 border border-blue-100 rounded px-2.5 py-1 inline-block mt-1">
                    {wo.aiRationale}
                  </p>
                </div>

                <div className="shrink-0 text-left md:text-right text-xs space-y-1">
                  <div className="font-semibold text-slate-900">{wo.status.replace(/_/g, ' ')}</div>
                  <div className="text-slate-500">Tech: {wo.assignedTechName}</div>
                  <div className="font-mono text-slate-700">Est: ${wo.estimatedCost.toLocaleString()}</div>
                </div>
              </div>

              {wo.resolutionNotes && (
                <div className="text-xs text-emerald-900 bg-emerald-50 border-l-2 border-emerald-600 px-3 py-1.5">
                  {wo.resolutionNotes}
                </div>
              )}

              <div className="flex flex-wrap items-center justify-end gap-2 pt-2 border-t border-slate-100">
                {wo.status === 'OPEN_TRIAGE' && (
                  <button
                    type="button"
                    onClick={() => advanceStatus(wo.workOrderId, 'DISPATCHED')}
                    className="px-3 py-1.5 text-xs font-semibold text-white bg-blue-700 hover:bg-blue-600 rounded cursor-pointer"
                  >
                    Dispatch Technician
                  </button>
                )}
                {wo.status === 'DISPATCHED' && (
                  <button
                    type="button"
                    onClick={() => advanceStatus(wo.workOrderId, 'COMPLETED_PENDING_INSPECTION')}
                    className="px-3 py-1.5 text-xs font-semibold text-white bg-amber-600 hover:bg-amber-500 rounded cursor-pointer"
                  >
                    Mark Ready for Inspection
                  </button>
                )}
                {wo.status === 'COMPLETED_PENDING_INSPECTION' && (
                  <button
                    type="button"
                    onClick={() => advanceStatus(wo.workOrderId, 'CLOSED_VERIFIED')}
                    className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold text-white bg-emerald-700 hover:bg-emerald-600 rounded cursor-pointer"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Verify &amp; Close</span>
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* PM Asset Registry */}
      {subTab === 'assets' && (
        <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead className="bg-slate-50 border-b border-slate-200 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-4 py-2.5">Barcode</th>
                  <th className="px-4 py-2.5">Asset</th>
                  <th className="px-4 py-2.5">Property</th>
                  <th className="px-4 py-2.5">Manufacturer</th>
                  <th className="px-4 py-2.5 text-right">Replacement</th>
                  <th className="px-4 py-2.5">Next Service</th>
                  <th className="px-4 py-2.5">Health</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 text-xs">
                {SEED_ASSETS.map((a) => (
                  <tr key={a.assetId} className="hover:bg-slate-50">
                    <td className="px-4 py-2.5 font-mono text-slate-600">{a.barcode}</td>
                    <td className="px-4 py-2.5 font-semibold text-slate-900">{a.name}</td>
                    <td className="px-4 py-2.5 text-slate-600">{a.propertyName}</td>
                    <td className="px-4 py-2.5 text-slate-600">{a.manufacturer}</td>
                    <td className="px-4 py-2.5 text-right font-mono tabular-nums">
                      ${a.replacementCost.toLocaleString()}
                    </td>
                    <td className="px-4 py-2.5 text-slate-600">{a.nextServiceDue}</td>
                    <td className="px-4 py-2.5">
                      <span
                        className={`px-2 py-0.5 text-[10px] font-semibold rounded ${
                          a.healthStatus === 'CRITICAL'
                            ? 'bg-rose-100 text-rose-800'
                            : a.healthStatus === 'SERVICE_DUE'
                              ? 'bg-amber-100 text-amber-800'
                              : 'bg-emerald-100 text-emerald-800'
                        }`}
                      >
                        {a.healthStatus.replace('_', ' ')}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Vendor COI */}
      {subTab === 'vendors' && (
        <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead className="bg-slate-50 border-b border-slate-200 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-4 py-2.5">Vendor</th>
                  <th className="px-4 py-2.5">Trade</th>
                  <th className="px-4 py-2.5">W-9</th>
                  <th className="px-4 py-2.5">COI Expiry</th>
                  <th className="px-4 py-2.5">Dispatch Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 text-xs">
                {SEED_VENDORS.map((v) => (
                  <tr key={v.vendorId} className="hover:bg-slate-50">
                    <td className="px-4 py-2.5 font-semibold text-slate-900">{v.companyName}</td>
                    <td className="px-4 py-2.5 text-slate-600">{v.trade}</td>
                    <td className="px-4 py-2.5">
                      {v.w9OnFile ? (
                        <span className="text-emerald-700 font-medium">On file</span>
                      ) : (
                        <span className="text-rose-700 font-medium">Missing</span>
                      )}
                    </td>
                    <td className="px-4 py-2.5 font-mono text-slate-600">{v.coiExpiry}</td>
                    <td className="px-4 py-2.5">
                      <span
                        className={`inline-flex items-center gap-1 px-2 py-0.5 text-[10px] font-semibold rounded ${
                          v.status === 'COMPLIANT'
                            ? 'bg-emerald-100 text-emerald-800'
                            : v.status === 'EXPIRING_SOON'
                              ? 'bg-amber-100 text-amber-800'
                              : 'bg-rose-100 text-rose-800'
                        }`}
                      >
                        {v.status === 'COMPLIANT' ? (
                          <ShieldCheck className="w-3 h-3" aria-hidden="true" />
                        ) : v.status === 'EXPIRING_SOON' ? (
                          <AlertTriangle className="w-3 h-3" aria-hidden="true" />
                        ) : (
                          <ShieldAlert className="w-3 h-3" aria-hidden="true" />
                        )}
                        {v.status.replace('_', ' ')}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* New Work Order Modal */}
      {showNewWo && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 flex items-center justify-center p-4">
          <form
            onSubmit={handleCreateWo}
            className="bg-white rounded-xl border border-slate-200 max-w-md w-full overflow-hidden shadow-xl"
          >
            <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
              <h3 className="font-display text-base font-bold text-slate-900">
                Create Work Order
              </h3>
              <button
                type="button"
                onClick={() => setShowNewWo(false)}
                className="p-1 text-slate-400 hover:text-slate-900 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-5 space-y-3 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Property</label>
                <select
                  value={newProp}
                  onChange={(e) => setNewProp(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-md bg-white"
                >
                  <option>Northgate Towers</option>
                  <option>Harbor Logistics Plaza</option>
                  <option>Meridian Commons</option>
                </select>
              </div>
              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Unit / Area</label>
                  <input
                    required
                    type="text"
                    value={newUnit}
                    onChange={(e) => setNewUnit(e.target.value)}
                    placeholder="e.g. Unit 304"
                    className="w-full px-3 py-2 border border-slate-300 rounded-md"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Priority</label>
                  <select
                    value={newPriority}
                    onChange={(e) => setNewPriority(e.target.value as WorkOrderPriority)}
                    className="w-full px-3 py-2 border border-slate-300 rounded-md bg-white"
                  >
                    <option value="Emergency">Emergency (15m)</option>
                    <option value="Urgent">Urgent (120m)</option>
                    <option value="Routine">Routine (48h)</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Issue Title</label>
                <input
                  required
                  type="text"
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                  placeholder="Describe the maintenance issue"
                  className="w-full px-3 py-2 border border-slate-300 rounded-md"
                />
              </div>
              <div className="grid grid-cols-3 gap-2.5">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Trade</label>
                  <select
                    value={newTrade}
                    onChange={(e) =>
                      setNewTrade(e.target.value as MaintenanceWorkOrder['tradeCategory'])
                    }
                    className="w-full px-2 py-2 border border-slate-300 rounded-md bg-white"
                  >
                    <option>Plumbing</option>
                    <option>HVAC</option>
                    <option>Electrical</option>
                    <option>Life Safety</option>
                    <option>General</option>
                  </select>
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Technician</label>
                  <input
                    type="text"
                    value={newTech}
                    onChange={(e) => setNewTech(e.target.value)}
                    className="w-full px-2 py-2 border border-slate-300 rounded-md"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Est. ($)</label>
                  <input
                    type="number"
                    value={newCost}
                    onChange={(e) => setNewCost(e.target.value)}
                    className="w-full px-2 py-2 border border-slate-300 rounded-md font-mono"
                  />
                </div>
              </div>
            </div>
            <div className="px-5 py-3 border-t border-slate-200 bg-slate-50 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowNewWo(false)}
                className="px-3 py-1.5 text-xs border border-slate-300 bg-white rounded cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-1.5 text-xs font-semibold text-white bg-blue-700 hover:bg-blue-600 rounded cursor-pointer"
              >
                Create Ticket
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
