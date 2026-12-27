import { FormEvent, useEffect, useMemo, useState } from 'react';
import {
  ArrowDown,
  ArrowRight,
  ArrowUp,
  ClipboardList,
  Download,
  Plus,
  Trash2,
  Users,
} from 'lucide-react';
import { DAVI_PROPERTIES, DaviPropertyId, rowsToCsv } from '../../data/daviHistoricalData';

export type ApplicationStatus = 'Submitted' | 'Screening' | 'Approved' | 'Waitlisted' | 'Declined';
export type WaitlistStatus = 'Active' | 'Unit Offered' | 'Converted' | 'Removed';
export type WaitlistPriority = 'Standard' | 'Current Resident Transfer' | 'Priority / ADA';

export interface DaviRentalApplication {
  id: string;
  fullName: string;
  email: string;
  phone: string;
  propertyId: DaviPropertyId;
  propertyName: string;
  desiredUnit: string;
  moveInDate: string;
  monthlyIncomeUsd: number;
  status: ApplicationStatus;
  submittedDate: string;
  notes: string;
}

export interface DaviWaitlistEntry {
  id: string;
  fullName: string;
  email: string;
  phone: string;
  propertyId: DaviPropertyId;
  propertyName: string;
  unitType: string;
  maxBudgetUsd: number;
  moveInWindow: string;
  priority: WaitlistPriority;
  status: WaitlistStatus;
  addedDate: string;
  notes: string;
}

const APPS_STORAGE_KEY = 'davi_leasing_applications_v1';
const WAITLIST_STORAGE_KEY = 'davi_leasing_waitlist_v1';

const INITIAL_APPLICATIONS: DaviRentalApplication[] = [
  {
    id: 'APP-26-014',
    fullName: 'Maya Alvarez',
    email: 'maya.alvarez@example.com',
    phone: '(303) 555-0148',
    propertyId: 'PROP-01',
    propertyName: DAVI_PROPERTIES[0].name,
    desiredUnit: '2-Bed Corner (Unit 408)',
    moveInDate: '2027-01-15',
    monthlyIncomeUsd: 6850,
    status: 'Screening',
    submittedDate: '2026-12-20',
    notes: 'Employer verification received; credit & rental history check in progress.',
  },
  {
    id: 'APP-26-015',
    fullName: 'Devon Brooks',
    email: 'devon.brooks@example.com',
    phone: '(720) 555-0192',
    propertyId: 'PROP-02',
    propertyName: DAVI_PROPERTIES[1]?.name ?? DAVI_PROPERTIES[0].name,
    desiredUnit: '1-Bed Garden',
    moveInDate: '2027-02-01',
    monthlyIncomeUsd: 5400,
    status: 'Submitted',
    submittedDate: '2026-12-22',
    notes: 'Walk-in application entered by leasing desk; requested parking bay.',
  },
  {
    id: 'APP-26-016',
    fullName: 'Sofia Patel',
    email: 'sofia.patel@example.com',
    phone: '(303) 555-0117',
    propertyId: 'PROP-01',
    propertyName: DAVI_PROPERTIES[0].name,
    desiredUnit: 'Studio Loft',
    moveInDate: '2027-01-05',
    monthlyIncomeUsd: 5100,
    status: 'Approved',
    submittedDate: '2026-12-16',
    notes: 'Approved — awaiting lease e-signature and move-in deposit.',
  },
];

const INITIAL_WAITLIST: DaviWaitlistEntry[] = [
  {
    id: 'WL-26-001',
    fullName: 'Jordan Kim',
    email: 'jordan.kim@example.com',
    phone: '(303) 555-0163',
    propertyId: 'PROP-01',
    propertyName: DAVI_PROPERTIES[0].name,
    unitType: '1-Bed w/ Garage',
    maxBudgetUsd: 1950,
    moveInWindow: 'Feb 2027',
    priority: 'Priority / ADA',
    status: 'Active',
    addedDate: '2026-11-28',
    notes: 'Prefers lower floor or elevator-adjacent unit.',
  },
  {
    id: 'WL-26-002',
    fullName: 'Elena Morales',
    email: 'elena.morales@example.com',
    phone: '(720) 555-0129',
    propertyId: 'PROP-02',
    propertyName: DAVI_PROPERTIES[1]?.name ?? DAVI_PROPERTIES[0].name,
    unitType: '2-Bed Townhome',
    maxBudgetUsd: 2450,
    moveInWindow: 'Q1 2027',
    priority: 'Current Resident Transfer',
    status: 'Unit Offered',
    addedDate: '2026-12-02',
    notes: 'Current resident upgrading from 1-Bed; offered Unit 214.',
  },
  {
    id: 'WL-26-003',
    fullName: 'Caleb Dawson',
    email: 'caleb.dawson@example.com',
    phone: '(303) 555-0174',
    propertyId: 'PROP-01',
    propertyName: DAVI_PROPERTIES[0].name,
    unitType: 'Studio',
    maxBudgetUsd: 1550,
    moveInWindow: 'Mar 2027',
    priority: 'Standard',
    status: 'Active',
    addedDate: '2026-12-10',
    notes: 'Flexible start date within 30 days.',
  },
];

function loadFromStorage<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as T;
    return Array.isArray(parsed) ? parsed : fallback;
  } catch {
    return fallback;
  }
}

function saveToStorage<T>(key: string, value: T) {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage errors
  }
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

function formatUsd(val: number): string {
  return `$${Math.round(val).toLocaleString('en-US')}`;
}

function todayIso(): string {
  return new Date().toISOString().slice(0, 10);
}

export function useDaviLeasingState() {
  const [applications, setApplications] = useState<DaviRentalApplication[]>(() =>
    loadFromStorage(APPS_STORAGE_KEY, INITIAL_APPLICATIONS)
  );
  const [waitlist, setWaitlist] = useState<DaviWaitlistEntry[]>(() =>
    loadFromStorage(WAITLIST_STORAGE_KEY, INITIAL_WAITLIST)
  );

  useEffect(() => {
    saveToStorage(APPS_STORAGE_KEY, applications);
  }, [applications]);

  useEffect(() => {
    saveToStorage(WAITLIST_STORAGE_KEY, waitlist);
  }, [waitlist]);

  return { applications, setApplications, waitlist, setWaitlist };
}

interface DaviLeasingPipelinePanelProps {
  mode: 'applications' | 'waitlist';
  propertyFilter: 'all' | DaviPropertyId;
  searchQuery: string;
  applications: DaviRentalApplication[];
  setApplications: React.Dispatch<React.SetStateAction<DaviRentalApplication[]>>;
  waitlist: DaviWaitlistEntry[];
  setWaitlist: React.Dispatch<React.SetStateAction<DaviWaitlistEntry[]>>;
  onSwitchTab: (tab: 'applications' | 'waitlist') => void;
}

export function DaviLeasingPipelinePanel({
  mode,
  propertyFilter,
  searchQuery,
  applications,
  setApplications,
  waitlist,
  setWaitlist,
  onSwitchTab,
}: DaviLeasingPipelinePanelProps) {
  const [notice, setNotice] = useState<string | null>(null);
  const [showAddApp, setShowAddApp] = useState(false);
  const [showAddWaitlist, setShowAddWaitlist] = useState(false);
  const [appStatusFilter, setAppStatusFilter] = useState<'all' | ApplicationStatus>('all');
  const [wlStatusFilter, setWlStatusFilter] = useState<'all' | WaitlistStatus>('all');

  // New application form fields
  const [appName, setAppName] = useState('');
  const [appEmail, setAppEmail] = useState('');
  const [appPhone, setAppPhone] = useState('');
  const [appPropId, setAppPropId] = useState<DaviPropertyId>('PROP-01');
  const [appUnit, setAppUnit] = useState('');
  const [appMoveIn, setAppMoveIn] = useState('2027-02-01');
  const [appIncome, setAppIncome] = useState('5200');
  const [appStatus, setAppStatus] = useState<ApplicationStatus>('Submitted');
  const [appNotes, setAppNotes] = useState('');

  // New waitlist form fields
  const [wlName, setWlName] = useState('');
  const [wlEmail, setWlEmail] = useState('');
  const [wlPhone, setWlPhone] = useState('');
  const [wlPropId, setWlPropId] = useState<DaviPropertyId>('PROP-01');
  const [wlUnitType, setWlUnitType] = useState('1-Bed');
  const [wlBudget, setWlBudget] = useState('1900');
  const [wlWindow, setWlWindow] = useState('Q1 2027');
  const [wlPriority, setWlPriority] = useState<WaitlistPriority>('Standard');
  const [wlNotes, setWlNotes] = useState('');

  const q = searchQuery.trim().toLowerCase();

  const filteredApps = useMemo(() => {
    return applications.filter((a) => {
      if (propertyFilter !== 'all' && a.propertyId !== propertyFilter) return false;
      if (appStatusFilter !== 'all' && a.status !== appStatusFilter) return false;
      if (!q) return true;
      return (
        a.fullName.toLowerCase().includes(q) ||
        a.email.toLowerCase().includes(q) ||
        a.desiredUnit.toLowerCase().includes(q) ||
        a.id.toLowerCase().includes(q) ||
        a.propertyName.toLowerCase().includes(q)
      );
    });
  }, [applications, propertyFilter, appStatusFilter, q]);

  const filteredWaitlist = useMemo(() => {
    return waitlist.filter((w) => {
      if (propertyFilter !== 'all' && w.propertyId !== propertyFilter) return false;
      if (wlStatusFilter !== 'all' && w.status !== wlStatusFilter) return false;
      if (!q) return true;
      return (
        w.fullName.toLowerCase().includes(q) ||
        w.email.toLowerCase().includes(q) ||
        w.unitType.toLowerCase().includes(q) ||
        w.id.toLowerCase().includes(q) ||
        w.propertyName.toLowerCase().includes(q)
      );
    });
  }, [waitlist, propertyFilter, wlStatusFilter, q]);

  function flash(msg: string) {
    setNotice(msg);
    window.setTimeout(() => setNotice(null), 3200);
  }

  function handleAddApplication(e: FormEvent) {
    e.preventDefault();
    if (!appName.trim() || !appEmail.trim()) return;
    const prop = DAVI_PROPERTIES.find((p) => p.id === appPropId) ?? DAVI_PROPERTIES[0];
    const nextNum = String(applications.length + 17).padStart(3, '0');
    const created: DaviRentalApplication = {
      id: `APP-26-${nextNum}`,
      fullName: appName.trim(),
      email: appEmail.trim().toLowerCase(),
      phone: appPhone.trim() || '—',
      propertyId: prop.id,
      propertyName: prop.name,
      desiredUnit: appUnit.trim() || '1-Bed',
      moveInDate: appMoveIn || todayIso(),
      monthlyIncomeUsd: Math.max(0, Number(appIncome) || 0),
      status: appStatus,
      submittedDate: todayIso(),
      notes: appNotes.trim(),
    };
    setApplications((prev) => [created, ...prev]);
    setAppName('');
    setAppEmail('');
    setAppPhone('');
    setAppUnit('');
    setAppNotes('');
    setShowAddApp(false);
    flash(`Added application ${created.id} for ${created.fullName}.`);
  }

  function handleMoveAppToWaitlist(app: DaviRentalApplication) {
    const nextNum = String(waitlist.length + 1).padStart(3, '0');
    const entry: DaviWaitlistEntry = {
      id: `WL-26-${nextNum}`,
      fullName: app.fullName,
      email: app.email,
      phone: app.phone,
      propertyId: app.propertyId,
      propertyName: app.propertyName,
      unitType: app.desiredUnit,
      maxBudgetUsd: app.monthlyIncomeUsd > 0 ? Math.round(app.monthlyIncomeUsd / 3) : 1850,
      moveInWindow: app.moveInDate,
      priority: 'Standard',
      status: 'Active',
      addedDate: todayIso(),
      notes: app.notes ? `Moved from ${app.id}: ${app.notes}` : `Moved from ${app.id}.`,
    };
    setWaitlist((prev) => [...prev, entry]);
    setApplications((prev) =>
      prev.map((row) => (row.id === app.id ? { ...row, status: 'Waitlisted' } : row))
    );
    flash(`Moved ${app.fullName} to the Waitlist as ${entry.id}.`);
  }

  function handleAddWaitlist(e: FormEvent) {
    e.preventDefault();
    if (!wlName.trim() || !wlEmail.trim()) return;
    const prop = DAVI_PROPERTIES.find((p) => p.id === wlPropId) ?? DAVI_PROPERTIES[0];
    const nextNum = String(waitlist.length + 1).padStart(3, '0');
    const created: DaviWaitlistEntry = {
      id: `WL-26-${nextNum}`,
      fullName: wlName.trim(),
      email: wlEmail.trim().toLowerCase(),
      phone: wlPhone.trim() || '—',
      propertyId: prop.id,
      propertyName: prop.name,
      unitType: wlUnitType.trim() || '1-Bed',
      maxBudgetUsd: Math.max(0, Number(wlBudget) || 0),
      moveInWindow: wlWindow.trim() || 'TBD',
      priority: wlPriority,
      status: 'Active',
      addedDate: todayIso(),
      notes: wlNotes.trim(),
    };
    setWaitlist((prev) => [...prev, created]);
    setWlName('');
    setWlEmail('');
    setWlPhone('');
    setWlNotes('');
    setShowAddWaitlist(false);
    flash(`Added ${created.fullName} to the Waitlist (#${waitlist.length + 1}).`);
  }

  function handleConvertWaitlistToApp(entry: DaviWaitlistEntry) {
    const nextNum = String(applications.length + 17).padStart(3, '0');
    const newApp: DaviRentalApplication = {
      id: `APP-26-${nextNum}`,
      fullName: entry.fullName,
      email: entry.email,
      phone: entry.phone,
      propertyId: entry.propertyId,
      propertyName: entry.propertyName,
      desiredUnit: entry.unitType,
      moveInDate: todayIso(),
      monthlyIncomeUsd: entry.maxBudgetUsd * 3,
      status: 'Submitted',
      submittedDate: todayIso(),
      notes: `Converted from Waitlist ${entry.id}. ${entry.notes}`.trim(),
    };
    setApplications((prev) => [newApp, ...prev]);
    setWaitlist((prev) =>
      prev.map((row) => (row.id === entry.id ? { ...row, status: 'Converted' } : row))
    );
    flash(`Converted ${entry.fullName} into application ${newApp.id}.`);
  }

  function moveWaitlistRank(id: string, direction: -1 | 1) {
    setWaitlist((prev) => {
      const idx = prev.findIndex((item) => item.id === id);
      if (idx < 0) return prev;
      const target = idx + direction;
      if (target < 0 || target >= prev.length) return prev;
      const copy = [...prev];
      const [moved] = copy.splice(idx, 1);
      copy.splice(target, 0, moved);
      return copy;
    });
  }

  if (mode === 'applications') {
    const pendingCount = applications.filter((a) => a.status === 'Submitted' || a.status === 'Screening').length;
    const approvedCount = applications.filter((a) => a.status === 'Approved').length;
    const waitlistedCount = applications.filter((a) => a.status === 'Waitlisted').length;

    return (
      <div className="space-y-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <ClipboardList className="w-4 h-4 text-blue-700" aria-hidden="true" />
              <h3 className="text-sm font-semibold text-slate-900">
                Rental Applications ({applications.length})
              </h3>
            </div>
            <p className="text-xs text-slate-500 mt-0.5">
              Manually enter walk-in, phone, or referral applications, update screening status, or move applicants straight to the Waitlist. Saved in this browser.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => onSwitchTab('waitlist')}
              className="px-3 py-1.5 text-xs font-medium text-slate-700 border border-slate-300 hover:bg-slate-50 rounded-md cursor-pointer"
            >
              View Waitlist ({waitlist.filter((w) => w.status === 'Active' || w.status === 'Unit Offered').length})
            </button>
            <button
              type="button"
              onClick={() =>
                downloadCsvFile(
                  'davi-applications.csv',
                  rowsToCsv(filteredApps, [
                    { key: 'id', label: 'ID' },
                    { key: 'fullName', label: 'Applicant' },
                    { key: 'email', label: 'Email' },
                    { key: 'phone', label: 'Phone' },
                    { key: 'propertyName', label: 'Property' },
                    { key: 'desiredUnit', label: 'Desired Unit' },
                    { key: 'moveInDate', label: 'Move-In Date' },
                    { key: 'monthlyIncomeUsd', label: 'Monthly Income' },
                    { key: 'status', label: 'Status' },
                    { key: 'submittedDate', label: 'Submitted' },
                    { key: 'notes', label: 'Notes' },
                  ])
                )
              }
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 border border-slate-300 hover:bg-slate-50 rounded-md cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Export CSV</span>
            </button>
            <button
              type="button"
              onClick={() => setShowAddApp((prev) => !prev)}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-medium text-white bg-blue-700 hover:bg-blue-800 rounded-md cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{showAddApp ? 'Close Form' : 'Add New Application'}</span>
            </button>
          </div>
        </div>

        {/* Summary KPIs */}
        <div className="grid grid-cols-2 sm:grid-cols-4 border border-slate-200 rounded-lg divide-y sm:divide-y-0 sm:divide-x divide-slate-200 bg-slate-50/70">
          <div className="p-3.5">
            <div className="text-[11px] font-medium text-slate-500">Total Applications</div>
            <div className="font-mono text-xl font-semibold text-slate-900 tabular-nums mt-0.5">{applications.length}</div>
          </div>
          <div className="p-3.5">
            <div className="text-[11px] font-medium text-slate-500">Pending / Screening</div>
            <div className="font-mono text-xl font-semibold text-blue-700 tabular-nums mt-0.5">{pendingCount}</div>
          </div>
          <div className="p-3.5">
            <div className="text-[11px] font-medium text-slate-500">Approved</div>
            <div className="font-mono text-xl font-semibold text-emerald-700 tabular-nums mt-0.5">{approvedCount}</div>
          </div>
          <div className="p-3.5">
            <div className="text-[11px] font-medium text-slate-500">Moved to Waitlist</div>
            <div className="font-mono text-xl font-semibold text-amber-700 tabular-nums mt-0.5">{waitlistedCount}</div>
          </div>
        </div>

        {notice && (
          <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-md text-xs text-emerald-900">
            {notice}
          </div>
        )}

        {/* Manual New Application Form */}
        {showAddApp && (
          <form
            onSubmit={handleAddApplication}
            className="p-4 sm:p-5 bg-slate-50 border border-slate-200 rounded-lg space-y-3"
          >
            <div className="text-xs font-semibold text-slate-900">Manual Application Entry</div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              <label className="block space-y-1">
                <span className="text-[11px] font-medium text-slate-600">Applicant Full Name *</span>
                <input
                  type="text"
                  required
                  value={appName}
                  onChange={(e) => setAppName(e.target.value)}
                  placeholder="Alex Rivera"
                  className="w-full px-3 py-1.5 text-xs bg-white border border-slate-300 rounded-md"
                />
              </label>
              <label className="block space-y-1">
                <span className="text-[11px] font-medium text-slate-600">Email *</span>
                <input
                  type="email"
                  required
                  value={appEmail}
                  onChange={(e) => setAppEmail(e.target.value)}
                  placeholder="alex@example.com"
                  className="w-full px-3 py-1.5 text-xs bg-white border border-slate-300 rounded-md"
                />
              </label>
              <label className="block space-y-1">
                <span className="text-[11px] font-medium text-slate-600">Phone</span>
                <input
                  type="text"
                  value={appPhone}
                  onChange={(e) => setAppPhone(e.target.value)}
                  placeholder="(303) 555-0199"
                  className="w-full px-3 py-1.5 text-xs bg-white border border-slate-300 rounded-md"
                />
              </label>
              <label className="block space-y-1">
                <span className="text-[11px] font-medium text-slate-600">Property</span>
                <select
                  value={appPropId}
                  onChange={(e) => setAppPropId(e.target.value as DaviPropertyId)}
                  className="w-full px-3 py-1.5 text-xs bg-white border border-slate-300 rounded-md"
                >
                  {DAVI_PROPERTIES.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name}
                    </option>
                  ))}
                </select>
              </label>
              <label className="block space-y-1">
                <span className="text-[11px] font-medium text-slate-600">Desired Unit / Floorplan</span>
                <input
                  type="text"
                  value={appUnit}
                  onChange={(e) => setAppUnit(e.target.value)}
                  placeholder="1-Bed / Unit 204"
                  className="w-full px-3 py-1.5 text-xs bg-white border border-slate-300 rounded-md"
                />
              </label>
              <label className="block space-y-1">
                <span className="text-[11px] font-medium text-slate-600">Desired Move-In</span>
                <input
                  type="date"
                  value={appMoveIn}
                  onChange={(e) => setAppMoveIn(e.target.value)}
                  className="w-full px-3 py-1.5 text-xs bg-white border border-slate-300 rounded-md"
                />
              </label>
              <label className="block space-y-1">
                <span className="text-[11px] font-medium text-slate-600">Monthly Income ($)</span>
                <input
                  type="number"
                  min={0}
                  value={appIncome}
                  onChange={(e) => setAppIncome(e.target.value)}
                  className="w-full px-3 py-1.5 text-xs bg-white border border-slate-300 rounded-md font-mono"
                />
              </label>
              <label className="block space-y-1">
                <span className="text-[11px] font-medium text-slate-600">Status</span>
                <select
                  value={appStatus}
                  onChange={(e) => setAppStatus(e.target.value as ApplicationStatus)}
                  className="w-full px-3 py-1.5 text-xs bg-white border border-slate-300 rounded-md"
                >
                  <option value="Submitted">Submitted</option>
                  <option value="Screening">Screening</option>
                  <option value="Approved">Approved</option>
                  <option value="Waitlisted">Waitlisted</option>
                  <option value="Declined">Declined</option>
                </select>
              </label>
            </div>
            <label className="block space-y-1">
              <span className="text-[11px] font-medium text-slate-600">Screening / Leasing Notes</span>
              <input
                type="text"
                value={appNotes}
                onChange={(e) => setAppNotes(e.target.value)}
                placeholder="References, pets, parking bay requests..."
                className="w-full px-3 py-1.5 text-xs bg-white border border-slate-300 rounded-md"
              />
            </label>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowAddApp(false)}
                className="px-3 py-1.5 text-xs text-slate-600 hover:text-slate-900 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-1.5 text-xs font-medium text-white bg-slate-900 hover:bg-slate-800 rounded-md cursor-pointer"
              >
                Save Application
              </button>
            </div>
          </form>
        )}

        <div className="flex flex-wrap items-center gap-2">
          <select
            aria-label="Filter applications by status"
            value={appStatusFilter}
            onChange={(e) => setAppStatusFilter(e.target.value as 'all' | ApplicationStatus)}
            className="px-3 py-1.5 text-xs bg-white border border-slate-300 rounded-md text-slate-700"
          >
            <option value="all">All Statuses</option>
            <option value="Submitted">Submitted</option>
            <option value="Screening">Screening</option>
            <option value="Approved">Approved</option>
            <option value="Waitlisted">Waitlisted</option>
            <option value="Declined">Declined</option>
          </select>
        </div>

        <div className="overflow-x-auto border border-slate-200 rounded-lg">
          <table className="w-full text-xs text-left border-collapse min-w-[820px]">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-slate-600">
                <th className="py-2.5 px-3 font-medium">ID</th>
                <th className="py-2.5 px-3 font-medium">Applicant</th>
                <th className="py-2.5 px-3 font-medium">Property &amp; Unit</th>
                <th className="py-2.5 px-3 font-medium">Move-In</th>
                <th className="py-2.5 px-3 font-medium text-right">Income / Mo</th>
                <th className="py-2.5 px-3 font-medium">Status</th>
                <th className="py-2.5 px-3 font-medium text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 bg-white">
              {filteredApps.map((app) => (
                <tr key={app.id} className="hover:bg-slate-50 align-top">
                  <td className="py-2.5 px-3 font-mono text-slate-600 whitespace-nowrap">
                    <div>{app.id}</div>
                    <div className="text-[10px] text-slate-400">{app.submittedDate}</div>
                  </td>
                  <td className="py-2.5 px-3">
                    <div className="font-medium text-slate-900">{app.fullName}</div>
                    <div className="text-[11px] text-slate-500 font-mono">{app.email}</div>
                    {app.notes && <div className="text-[11px] text-slate-500 mt-0.5 max-w-xs">{app.notes}</div>}
                  </td>
                  <td className="py-2.5 px-3 whitespace-nowrap">
                    <div className="font-medium text-slate-800">{app.propertyName}</div>
                    <div className="text-[11px] text-slate-500">{app.desiredUnit}</div>
                  </td>
                  <td className="py-2.5 px-3 font-mono text-slate-600 whitespace-nowrap">{app.moveInDate}</td>
                  <td className="py-2.5 px-3 font-mono text-right text-slate-900 tabular-nums whitespace-nowrap">
                    {formatUsd(app.monthlyIncomeUsd)}
                  </td>
                  <td className="py-2.5 px-3 whitespace-nowrap">
                    <select
                      aria-label={`Application status for ${app.id}`}
                      value={app.status}
                      onChange={(e) => {
                        const next = e.target.value as ApplicationStatus;
                        setApplications((prev) =>
                          prev.map((row) => (row.id === app.id ? { ...row, status: next } : row))
                        );
                      }}
                      className="px-2 py-1 text-xs bg-white border border-slate-300 rounded text-slate-800"
                    >
                      <option value="Submitted">Submitted</option>
                      <option value="Screening">Screening</option>
                      <option value="Approved">Approved</option>
                      <option value="Waitlisted">Waitlisted</option>
                      <option value="Declined">Declined</option>
                    </select>
                  </td>
                  <td className="py-2.5 px-3 text-right whitespace-nowrap">
                    <div className="inline-flex items-center gap-1.5">
                      {app.status !== 'Waitlisted' && (
                        <button
                          type="button"
                          onClick={() => handleMoveAppToWaitlist(app)}
                          className="px-2 py-1 text-[11px] font-medium text-blue-700 bg-blue-50 border border-blue-200 hover:bg-blue-100 rounded cursor-pointer"
                        >
                          To Waitlist
                        </button>
                      )}
                      <button
                        type="button"
                        aria-label={`Delete ${app.id}`}
                        onClick={() => setApplications((prev) => prev.filter((row) => row.id !== app.id))}
                        className="p-1 text-slate-400 hover:text-red-600 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
              {filteredApps.length === 0 && (
                <tr>
                  <td colSpan={7} className="py-8 text-center text-slate-500">
                    No applications match your filters. Click &ldquo;Add New Application&rdquo; to enter one manually.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    );
  }

  // WAITLIST VIEW
  const activeWlCount = waitlist.filter((w) => w.status === 'Active').length;
  const offeredCount = waitlist.filter((w) => w.status === 'Unit Offered').length;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <Users className="w-4 h-4 text-blue-700" aria-hidden="true" />
            <h3 className="text-sm font-semibold text-slate-900">
              Prospective Resident Waitlist ({waitlist.length})
            </h3>
          </div>
          <p className="text-xs text-slate-500 mt-0.5">
            Track ranked prospects waiting for upcoming units, reorder priority, offer units, or convert anyone directly into a rental application. Saved in this browser.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => onSwitchTab('applications')}
            className="px-3 py-1.5 text-xs font-medium text-slate-700 border border-slate-300 hover:bg-slate-50 rounded-md cursor-pointer"
          >
            View Applications ({applications.length})
          </button>
          <button
            type="button"
            onClick={() =>
              downloadCsvFile(
                'davi-waitlist.csv',
                rowsToCsv(filteredWaitlist, [
                  { key: 'id', label: 'ID' },
                  { key: 'fullName', label: 'Prospect' },
                  { key: 'email', label: 'Email' },
                  { key: 'phone', label: 'Phone' },
                  { key: 'propertyName', label: 'Property' },
                  { key: 'unitType', label: 'Unit Type' },
                  { key: 'maxBudgetUsd', label: 'Max Budget' },
                  { key: 'moveInWindow', label: 'Move-In Window' },
                  { key: 'priority', label: 'Priority' },
                  { key: 'status', label: 'Status' },
                  { key: 'addedDate', label: 'Added' },
                  { key: 'notes', label: 'Notes' },
                ])
              )
            }
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 border border-slate-300 hover:bg-slate-50 rounded-md cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Export CSV</span>
          </button>
          <button
            type="button"
            onClick={() => setShowAddWaitlist((prev) => !prev)}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-medium text-white bg-blue-700 hover:bg-blue-800 rounded-md cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{showAddWaitlist ? 'Close Form' : 'Add to Waitlist'}</span>
          </button>
        </div>
      </div>

      {/* Summary KPIs */}
      <div className="grid grid-cols-3 border border-slate-200 rounded-lg divide-x divide-slate-200 bg-slate-50/70">
        <div className="p-3.5">
          <div className="text-[11px] font-medium text-slate-500">Total Listed</div>
          <div className="font-mono text-xl font-semibold text-slate-900 tabular-nums mt-0.5">{waitlist.length}</div>
        </div>
        <div className="p-3.5">
          <div className="text-[11px] font-medium text-slate-500">Active Waiting</div>
          <div className="font-mono text-xl font-semibold text-blue-700 tabular-nums mt-0.5">{activeWlCount}</div>
        </div>
        <div className="p-3.5">
          <div className="text-[11px] font-medium text-slate-500">Unit Offered</div>
          <div className="font-mono text-xl font-semibold text-emerald-700 tabular-nums mt-0.5">{offeredCount}</div>
        </div>
      </div>

      {notice && (
        <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-md text-xs text-emerald-900">
          {notice}
        </div>
      )}

      {showAddWaitlist && (
        <form
          onSubmit={handleAddWaitlist}
          className="p-4 sm:p-5 bg-slate-50 border border-slate-200 rounded-lg space-y-3"
        >
          <div className="text-xs font-semibold text-slate-900">Add Prospect to Waitlist</div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <label className="block space-y-1">
              <span className="text-[11px] font-medium text-slate-600">Full Name *</span>
              <input
                type="text"
                required
                value={wlName}
                onChange={(e) => setWlName(e.target.value)}
                placeholder="Jordan Kim"
                className="w-full px-3 py-1.5 text-xs bg-white border border-slate-300 rounded-md"
              />
            </label>
            <label className="block space-y-1">
              <span className="text-[11px] font-medium text-slate-600">Email *</span>
              <input
                type="email"
                required
                value={wlEmail}
                onChange={(e) => setWlEmail(e.target.value)}
                placeholder="jordan@example.com"
                className="w-full px-3 py-1.5 text-xs bg-white border border-slate-300 rounded-md"
              />
            </label>
            <label className="block space-y-1">
              <span className="text-[11px] font-medium text-slate-600">Phone</span>
              <input
                type="text"
                value={wlPhone}
                onChange={(e) => setWlPhone(e.target.value)}
                placeholder="(303) 555-0163"
                className="w-full px-3 py-1.5 text-xs bg-white border border-slate-300 rounded-md"
              />
            </label>
            <label className="block space-y-1">
              <span className="text-[11px] font-medium text-slate-600">Property</span>
              <select
                value={wlPropId}
                onChange={(e) => setWlPropId(e.target.value as DaviPropertyId)}
                className="w-full px-3 py-1.5 text-xs bg-white border border-slate-300 rounded-md"
              >
                {DAVI_PROPERTIES.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </select>
            </label>
            <label className="block space-y-1">
              <span className="text-[11px] font-medium text-slate-600">Preferred Unit Type</span>
              <input
                type="text"
                value={wlUnitType}
                onChange={(e) => setWlUnitType(e.target.value)}
                placeholder="1-Bed w/ Garage"
                className="w-full px-3 py-1.5 text-xs bg-white border border-slate-300 rounded-md"
              />
            </label>
            <label className="block space-y-1">
              <span className="text-[11px] font-medium text-slate-600">Max Monthly Budget ($)</span>
              <input
                type="number"
                min={0}
                value={wlBudget}
                onChange={(e) => setWlBudget(e.target.value)}
                className="w-full px-3 py-1.5 text-xs bg-white border border-slate-300 rounded-md font-mono"
              />
            </label>
            <label className="block space-y-1">
              <span className="text-[11px] font-medium text-slate-600">Target Move-In Window</span>
              <input
                type="text"
                value={wlWindow}
                onChange={(e) => setWlWindow(e.target.value)}
                placeholder="Feb 2027"
                className="w-full px-3 py-1.5 text-xs bg-white border border-slate-300 rounded-md"
              />
            </label>
            <label className="block space-y-1">
              <span className="text-[11px] font-medium text-slate-600">Priority Tier</span>
              <select
                value={wlPriority}
                onChange={(e) => setWlPriority(e.target.value as WaitlistPriority)}
                className="w-full px-3 py-1.5 text-xs bg-white border border-slate-300 rounded-md"
              >
                <option value="Standard">Standard</option>
                <option value="Current Resident Transfer">Current Resident Transfer</option>
                <option value="Priority / ADA">Priority / ADA</option>
              </select>
            </label>
          </div>
          <label className="block space-y-1">
            <span className="text-[11px] font-medium text-slate-600">Notes</span>
            <input
              type="text"
              value={wlNotes}
              onChange={(e) => setWlNotes(e.target.value)}
              placeholder="Accessibility requests, floor preferences, pets..."
              className="w-full px-3 py-1.5 text-xs bg-white border border-slate-300 rounded-md"
            />
          </label>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowAddWaitlist(false)}
              className="px-3 py-1.5 text-xs text-slate-600 hover:text-slate-900 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-1.5 text-xs font-medium text-white bg-slate-900 hover:bg-slate-800 rounded-md cursor-pointer"
            >
              Add to Queue
            </button>
          </div>
        </form>
      )}

      <div className="flex flex-wrap items-center gap-2">
        <select
          aria-label="Filter waitlist by status"
          value={wlStatusFilter}
          onChange={(e) => setWlStatusFilter(e.target.value as 'all' | WaitlistStatus)}
          className="px-3 py-1.5 text-xs bg-white border border-slate-300 rounded-md text-slate-700"
        >
          <option value="all">All Statuses</option>
          <option value="Active">Active</option>
          <option value="Unit Offered">Unit Offered</option>
          <option value="Converted">Converted</option>
          <option value="Removed">Removed</option>
        </select>
      </div>

      <div className="overflow-x-auto border border-slate-200 rounded-lg">
        <table className="w-full text-xs text-left border-collapse min-w-[840px]">
          <thead>
            <tr className="bg-slate-50 border-b border-slate-200 text-slate-600">
              <th className="py-2.5 px-3 font-medium">Rank</th>
              <th className="py-2.5 px-3 font-medium">Prospect</th>
              <th className="py-2.5 px-3 font-medium">Property &amp; Unit</th>
              <th className="py-2.5 px-3 font-medium text-right">Max Budget</th>
              <th className="py-2.5 px-3 font-medium">Priority</th>
              <th className="py-2.5 px-3 font-medium">Status</th>
              <th className="py-2.5 px-3 font-medium text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 bg-white">
            {filteredWaitlist.map((entry, idx) => (
              <tr key={entry.id} className="hover:bg-slate-50 align-top">
                <td className="py-2.5 px-3 font-mono text-slate-700 whitespace-nowrap">
                  <div className="inline-flex items-center gap-1">
                    <span className="font-semibold">#{idx + 1}</span>
                    <button
                      type="button"
                      aria-label={`Move ${entry.fullName} up`}
                      onClick={() => moveWaitlistRank(entry.id, -1)}
                      className="p-0.5 text-slate-400 hover:text-slate-800 cursor-pointer"
                    >
                      <ArrowUp className="w-3 h-3" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      aria-label={`Move ${entry.fullName} down`}
                      onClick={() => moveWaitlistRank(entry.id, 1)}
                      className="p-0.5 text-slate-400 hover:text-slate-800 cursor-pointer"
                    >
                      <ArrowDown className="w-3 h-3" aria-hidden="true" />
                    </button>
                  </div>
                </td>
                <td className="py-2.5 px-3">
                  <div className="font-medium text-slate-900">{entry.fullName}</div>
                  <div className="text-[11px] text-slate-500 font-mono">
                    {entry.email} · {entry.phone}
                  </div>
                  {entry.notes && <div className="text-[11px] text-slate-500 mt-0.5 max-w-xs">{entry.notes}</div>}
                </td>
                <td className="py-2.5 px-3 whitespace-nowrap">
                  <div className="font-medium text-slate-800">{entry.propertyName}</div>
                  <div className="text-[11px] text-slate-500">
                    {entry.unitType} · {entry.moveInWindow}
                  </div>
                </td>
                <td className="py-2.5 px-3 font-mono text-right text-slate-900 tabular-nums whitespace-nowrap">
                  {formatUsd(entry.maxBudgetUsd)}
                </td>
                <td className="py-2.5 px-3 whitespace-nowrap text-slate-700">{entry.priority}</td>
                <td className="py-2.5 px-3 whitespace-nowrap">
                  <select
                    aria-label={`Waitlist status for ${entry.id}`}
                    value={entry.status}
                    onChange={(e) => {
                      const next = e.target.value as WaitlistStatus;
                      setWaitlist((prev) =>
                        prev.map((row) => (row.id === entry.id ? { ...row, status: next } : row))
                      );
                    }}
                    className="px-2 py-1 text-xs bg-white border border-slate-300 rounded text-slate-800"
                  >
                    <option value="Active">Active</option>
                    <option value="Unit Offered">Unit Offered</option>
                    <option value="Converted">Converted</option>
                    <option value="Removed">Removed</option>
                  </select>
                </td>
                <td className="py-2.5 px-3 text-right whitespace-nowrap">
                  <div className="inline-flex items-center gap-1.5">
                    {entry.status !== 'Converted' && (
                      <button
                        type="button"
                        onClick={() => handleConvertWaitlistToApp(entry)}
                        className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-medium text-emerald-700 bg-emerald-50 border border-emerald-200 hover:bg-emerald-100 rounded cursor-pointer"
                      >
                        <span>To App</span>
                        <ArrowRight className="w-3 h-3" aria-hidden="true" />
                      </button>
                    )}
                    <button
                      type="button"
                      aria-label={`Delete ${entry.id}`}
                      onClick={() => setWaitlist((prev) => prev.filter((row) => row.id !== entry.id))}
                      className="p-1 text-slate-400 hover:text-red-600 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
            {filteredWaitlist.length === 0 && (
              <tr>
                <td colSpan={7} className="py-8 text-center text-slate-500">
                  No waitlist entries match your filters. Click &ldquo;Add to Waitlist&rdquo; to add a prospect.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
