import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  BookMarked,
  BookOpenCheck,
  Building2,
  CalendarClock,
  ClipboardCheck,
  ClipboardList,
  Database,
  DoorOpen,
  FileCode2,
  FolderOpen,
  History,
  LayoutDashboard,
  LogOut,
  Menu,
  Plus,
  ShieldCheck,
  UserCheck,
  Wrench,
  X,
} from 'lucide-react';
import { subscribeComplianceQueueStore } from '../../lib/complianceQueueStore';
import {
  clearHousingStore,
  subscribeHousingStore,
} from '../../lib/housingFirestoreShim';
import { seedSamplePortfolio } from '../../lib/housingSeedPortfolio';
import type { Application, Certification, Property, Unit } from '../../types/housingCompliance';
import { ComplianceQueueView } from './ComplianceQueueView';
import { ComplianceRulebookView } from './ComplianceRulebookView';
import { FormsLibraryView } from './FormsLibraryView';
import { HudTracsConsoleView } from './HudTracsConsoleView';
import { LeasingIntakeView } from './LeasingIntakeView';
import { MaintenanceOpsView } from './MaintenanceOpsView';
import { MasterRagGateView } from './MasterRagGateView';
import { PortfolioOverview } from './PortfolioOverview';
import { PropertyModal } from './PropertyModal';
import { RecertificationView } from './RecertificationView';
import { ScreeningQueueOpsView } from './ScreeningQueueOpsView';
import { UnitBoardView } from './UnitBoardView';

export type HousingWorkspaceTab =
  | 'overview'
  | 'leasing'
  | 'screening'
  | 'units'
  | 'maintenance'
  | 'hud-tracs'
  | 'recert'
  | 'compliance-queue'
  | 'forms-library'
  | 'rag-gate'
  | 'audit';

interface RolleroHousingWorkspaceProps {
  ownerId: string;
  userDisplayName: string;
  userEmail: string;
  initialTab?: HousingWorkspaceTab;
  onOpenLegacyOps?: () => void;
  onBackToRolleroOs?: () => void;
  onSignOut?: () => void;
  compactMode?: boolean;
}

interface NavItem {
  key: HousingWorkspaceTab;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  group: 'operations' | 'compliance';
}

const NAV_ITEMS: NavItem[] = [
  { key: 'overview', label: 'Portfolio Overview', icon: LayoutDashboard, group: 'operations' },
  { key: 'leasing', label: 'Leasing & Move-In', icon: ClipboardList, group: 'operations' },
  { key: 'screening', label: 'Screening & Tours', icon: UserCheck, group: 'operations' },
  { key: 'units', label: 'Apartments & Units', icon: DoorOpen, group: 'operations' },
  { key: 'maintenance', label: 'Maintenance & SLA', icon: Wrench, group: 'operations' },
  { key: 'hud-tracs', label: 'HUD 50059 & TRACS', icon: FileCode2, group: 'compliance' },
  { key: 'recert', label: 'Recertification & TRACS', icon: CalendarClock, group: 'compliance' },
  { key: 'compliance-queue', label: 'Compliance Queue', icon: ClipboardCheck, group: 'compliance' },
  { key: 'forms-library', label: 'Forms Library & E-Sign', icon: FolderOpen, group: 'compliance' },
  { key: 'rag-gate', label: 'RAG Library & Gate', icon: BookMarked, group: 'compliance' },
  { key: 'audit', label: 'Compliance Rulebook', icon: BookOpenCheck, group: 'compliance' },
];

export function RolleroHousingWorkspace({
  ownerId,
  userDisplayName,
  userEmail,
  initialTab = 'overview',
  onOpenLegacyOps,
  onBackToRolleroOs,
  onSignOut,
  compactMode = false,
}: RolleroHousingWorkspaceProps) {
  const [activeTab, setActiveTab] = useState<HousingWorkspaceTab>(initialTab);
  const [properties, setProperties] = useState<Property[]>([]);
  const [units, setUnits] = useState<Unit[]>([]);
  const [applications, setApplications] = useState<Application[]>([]);
  const [certifications, setCertifications] = useState<Certification[]>([]);
  const [pendingQueueCount, setPendingQueueCount] = useState<number>(0);
  const [selectedPropertyId, setSelectedPropertyId] = useState<string>('');
  const [showPropertyModal, setShowPropertyModal] = useState(false);
  const [editingProperty, setEditingProperty] = useState<Property | null>(null);
  const [seeding, setSeeding] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [autoSeedAttempted, setAutoSeedAttempted] = useState(false);

  useEffect(() => {
    setActiveTab(initialTab);
  }, [initialTab]);

  useEffect(() => {
    const unsub = subscribeHousingStore((snap) => {
      setProperties(snap.properties);
      setUnits(snap.units);
      setApplications(snap.applications);
      setCertifications(snap.certifications);
    });
    return unsub;
  }, []);

  useEffect(() => {
    return subscribeComplianceQueueStore((snap) => {
      setPendingQueueCount(
        snap.escalations.filter((e) => e.status === 'PENDING_HUMAN_SIGN_OFF').length
      );
    });
  }, []);

  useEffect(() => {
    if (autoSeedAttempted || properties.length > 0) return;
    setAutoSeedAttempted(true);
    setSeeding(true);
    void seedSamplePortfolio(ownerId || 'rollero-housing-demo')
      .then((propId) => {
        setSelectedPropertyId(propId);
      })
      .finally(() => {
        setSeeding(false);
      });
  }, [autoSeedAttempted, ownerId, properties.length]);

  useEffect(() => {
    if (properties.length > 0 && !properties.some((p) => p.id === selectedPropertyId)) {
      setSelectedPropertyId(properties[0].id);
    }
  }, [properties, selectedPropertyId]);

  const activeProperty = useMemo(
    () => properties.find((p) => p.id === selectedPropertyId) ?? properties[0] ?? null,
    [properties, selectedPropertyId]
  );

  const activeNavLabel = NAV_ITEMS.find((n) => n.key === activeTab)?.label ?? 'Portfolio Overview';
  const operationsNav = NAV_ITEMS.filter((i) => i.group === 'operations');
  const complianceNav = NAV_ITEMS.filter((i) => i.group === 'compliance');

  // Tabs that work standalone even if no sample property is loaded yet
  const isStandaloneTab =
    activeTab === 'forms-library' ||
    activeTab === 'rag-gate' ||
    activeTab === 'compliance-queue' ||
    activeTab === 'hud-tracs' ||
    activeTab === 'screening' ||
    activeTab === 'maintenance';

  async function handleSeedSample() {
    setSeeding(true);
    try {
      const propId = await seedSamplePortfolio(ownerId || 'rollero-housing-demo');
      setSelectedPropertyId(propId);
    } finally {
      setSeeding(false);
    }
  }

  async function handleResetSample() {
    setSeeding(true);
    try {
      clearHousingStore();
      const propId = await seedSamplePortfolio(ownerId || 'rollero-housing-demo');
      setSelectedPropertyId(propId);
      setActiveTab('overview');
    } finally {
      setSeeding(false);
    }
  }

  function renderNavButton(item: NavItem) {
    const Icon = item.icon;
    const isActive = activeTab === item.key;
    const showPendingBadge = item.key === 'compliance-queue' && pendingQueueCount > 0;
    return (
      <button
        key={item.key}
        type="button"
        onClick={() => {
          setActiveTab(item.key);
          setMobileMenuOpen(false);
        }}
        className={`w-full flex items-center justify-between gap-2 px-3 py-2 text-xs font-medium rounded-md transition-colors cursor-pointer ${
          isActive
            ? 'bg-blue-600 text-white shadow-sm'
            : 'text-blue-100 hover:bg-blue-800/80 hover:text-white'
        }`}
      >
        <span className="flex items-center gap-2.5 min-w-0">
          <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span className="truncate">{item.label}</span>
        </span>
        {showPendingBadge && (
          <span
            className={`px-1.5 py-0.5 text-[10px] font-mono font-bold rounded-full leading-none shrink-0 ${
              isActive ? 'bg-white text-blue-900' : 'bg-amber-400 text-blue-950'
            }`}
          >
            {pendingQueueCount}
          </span>
        )}
      </button>
    );
  }

  const sidebarContent = (
    <div className="h-full flex flex-col bg-blue-900 text-white">
      {/* Brand Header */}
      <div className="px-4 py-4 border-b border-blue-800 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-8 h-8 rounded-md bg-blue-600 border border-blue-400/40 flex items-center justify-center shrink-0">
            <ShieldCheck className="w-4.5 h-4.5 text-white" aria-hidden="true" />
          </div>
          <div className="min-w-0">
            <div className="font-display text-sm font-bold text-white leading-tight truncate">
              Davi Portfolio Ecosystem
            </div>
            <div className="text-[10px] text-blue-200 leading-tight truncate">
              HUD · Section 8 · LIHTC
            </div>
          </div>
        </div>
        <button
          type="button"
          onClick={() => setMobileMenuOpen(false)}
          className="lg:hidden p-1 text-blue-200 hover:text-white rounded cursor-pointer"
          aria-label="Close navigation"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Property Switcher */}
      <div className="p-3 border-b border-blue-800">
        <label
          htmlFor="rh-property-selector"
          className="block text-[10px] font-semibold uppercase tracking-wider text-blue-200 mb-1.5"
        >
          Active Property
        </label>
        <select
          id="rh-property-selector"
          value={activeProperty?.id ?? ''}
          onChange={(e) => setSelectedPropertyId(e.target.value)}
          disabled={properties.length === 0}
          className="w-full px-2.5 py-1.5 text-xs bg-blue-950 text-white border border-blue-700 rounded focus:outline-none focus:border-blue-400"
        >
          {properties.length === 0 ? (
            <option value="">No Properties Registered</option>
          ) : (
            properties.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name} ({p.county})
              </option>
            ))
          )}
        </select>
      </div>

      {/* Navigation Links */}
      <nav aria-label="Davi Portfolio Ecosystem navigation" className="flex-1 p-3 space-y-4 overflow-y-auto">
        <div className="space-y-1">
          <div className="px-2 pb-1 text-[10px] font-semibold uppercase tracking-wider text-blue-300">
            Operations
          </div>
          {operationsNav.map(renderNavButton)}
        </div>

        <div className="space-y-1 pt-2 border-t border-blue-800">
          <div className="px-2 pb-1 text-[10px] font-semibold uppercase tracking-wider text-blue-300">
            Compliance, HUD &amp; AI
          </div>
          {complianceNav.map(renderNavButton)}
        </div>

        {(onOpenLegacyOps || onBackToRolleroOs) && (
          <div className="pt-3 border-t border-blue-800 space-y-1">
            {onOpenLegacyOps && (
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  onOpenLegacyOps();
                }}
                className="w-full flex items-center gap-2.5 px-3 py-2 text-xs font-medium rounded-md text-blue-100 hover:bg-blue-800/80 hover:text-white transition-colors cursor-pointer"
              >
                <History className="w-4 h-4 shrink-0 text-blue-300" aria-hidden="true" />
                <span className="truncate">Work Orders &amp; 20-Yr Archive</span>
              </button>
            )}
            {onBackToRolleroOs && (
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  onBackToRolleroOs();
                }}
                className="w-full flex items-center gap-2.5 px-3 py-2 text-xs font-medium rounded-md text-blue-100 hover:bg-blue-800/80 hover:text-white transition-colors cursor-pointer"
              >
                <ArrowLeft className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span className="truncate">Back to Rollero OS</span>
              </button>
            )}
          </div>
        )}
      </nav>

      {/* Footer */}
      <div className="p-3.5 border-t border-blue-800 space-y-2.5 bg-blue-950/60">
        <button
          type="button"
          onClick={() => void handleResetSample()}
          disabled={seeding}
          className="w-full flex items-center justify-center gap-1.5 px-2.5 py-1.5 text-[11px] font-medium text-blue-100 bg-blue-800/80 hover:bg-blue-700 border border-blue-700 rounded cursor-pointer disabled:opacity-50"
        >
          <Database className="w-3.5 h-3.5" aria-hidden="true" />
          <span>{seeding ? 'Loading...' : 'Reset Sample Portfolio'}</span>
        </button>

        <div className="flex items-center justify-between gap-2 pt-1">
          <div className="min-w-0">
            <div className="text-xs font-medium text-white truncate">{userDisplayName}</div>
            <div className="text-[11px] font-mono text-blue-200 truncate">{userEmail}</div>
          </div>
          {onSignOut && (
            <button
              type="button"
              onClick={onSignOut}
              title="Sign Out"
              className="p-1.5 text-blue-200 hover:text-white rounded hover:bg-blue-800 cursor-pointer shrink-0"
            >
              <LogOut className="w-4 h-4" aria-hidden="true" />
            </button>
          )}
        </div>
      </div>
    </div>
  );

  return (
    <div
      className={`${
        compactMode ? 'min-h-[680px] rounded-xl overflow-hidden border border-slate-200' : 'min-h-screen'
      } flex bg-slate-50 relative`}
    >
      {/* Desktop Blue Left-Hand Menu */}
      <aside className="hidden lg:block w-64 shrink-0 border-r border-blue-800 sticky top-0 h-screen">
        {sidebarContent}
      </aside>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-blue-950/60"
            onClick={() => setMobileMenuOpen(false)}
            aria-hidden="true"
          />
          <aside className="relative z-10 w-64 max-w-[82vw] h-full">{sidebarContent}</aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Bar Contract: Breadcrumb on Left, Primary Action on Right */}
        <header className="bg-white border-b border-slate-200 px-4 sm:px-6 py-3.5 flex items-center justify-between gap-4 sticky top-0 z-20">
          <div className="flex items-center gap-2.5 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden p-1.5 text-blue-900 hover:bg-blue-50 border border-blue-200 rounded cursor-pointer"
              aria-label="Open Davi Portfolio Ecosystem navigation"
            >
              <Menu className="w-4 h-4" />
            </button>
            <div className="text-xs text-slate-500 flex items-center gap-2 min-w-0 truncate">
              <span className="font-semibold text-blue-900 hidden sm:inline">Davi Portfolio Ecosystem</span>
              <span className="hidden sm:inline">/</span>
              <span className="truncate">{activeProperty?.name ?? 'Portfolio'}</span>
              <span>/</span>
              <span className="font-semibold text-slate-900 truncate">{activeNavLabel}</span>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => {
                setEditingProperty(null);
                setShowPropertyModal(true);
              }}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-blue-700 hover:bg-blue-600 rounded whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" aria-hidden="true" />
              <span>New Property</span>
            </button>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 max-w-7xl w-full mx-auto">
          {!activeProperty && !isStandaloneTab ? (
            <div className="bg-white border border-slate-200 rounded-md p-10 text-center max-w-xl mx-auto mt-8 space-y-4">
              <Building2 className="w-9 h-9 text-blue-600 mx-auto" aria-hidden="true" />
              <div>
                <h2 className="font-display text-base font-semibold text-slate-900">
                  Initialize Your Regulated Housing Portfolio
                </h2>
                <p className="mt-1 text-xs text-slate-600 leading-relaxed">
                  Register a property manually with your county MTSP limits and IRS §42 election, or
                  load a complete sample CHFA LIHTC + Section 8 PBRA portfolio.
                </p>
              </div>
              <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => {
                    setEditingProperty(null);
                    setShowPropertyModal(true);
                  }}
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-blue-700 hover:bg-blue-600 rounded cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Create Property</span>
                </button>
                <button
                  type="button"
                  disabled={seeding}
                  onClick={() => void handleSeedSample()}
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded disabled:opacity-50 cursor-pointer"
                >
                  <Database className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>
                    {seeding
                      ? 'Provisioning Sample Portfolio...'
                      : 'Load Sample CHFA / Section 8 Portfolio'}
                  </span>
                </button>
              </div>
            </div>
          ) : (
            <>
              {activeTab === 'overview' && activeProperty && (
                <PortfolioOverview
                  property={activeProperty}
                  units={units}
                  applications={applications}
                  certifications={certifications}
                  onNavigateTab={(tab) => setActiveTab(tab)}
                  onEditProperty={() => {
                    setEditingProperty(activeProperty);
                    setShowPropertyModal(true);
                  }}
                />
              )}
              {activeTab === 'leasing' && activeProperty && (
                <LeasingIntakeView
                  ownerId={ownerId || 'rollero-housing-demo'}
                  property={activeProperty}
                  units={units}
                  applications={applications}
                />
              )}
              {activeTab === 'screening' && (
                <ScreeningQueueOpsView reviewerEmail={userEmail || 'manager@rolleroassets.com'} />
              )}
              {activeTab === 'units' && activeProperty && (
                <UnitBoardView
                  ownerId={ownerId || 'rollero-housing-demo'}
                  property={activeProperty}
                  units={units}
                />
              )}
              {activeTab === 'maintenance' && (
                <MaintenanceOpsView onOpenLegacyArchive={onOpenLegacyOps} />
              )}
              {activeTab === 'hud-tracs' && (
                <HudTracsConsoleView
                  actorUid={userEmail || ownerId}
                  onOpenComplianceQueue={() => setActiveTab('compliance-queue')}
                />
              )}
              {activeTab === 'recert' && activeProperty && (
                <RecertificationView
                  ownerId={ownerId || 'rollero-housing-demo'}
                  property={activeProperty}
                  units={units}
                  certifications={certifications}
                />
              )}
              {activeTab === 'compliance-queue' && (
                <ComplianceQueueView
                  actorUid={userEmail || ownerId}
                  actorName={userDisplayName}
                />
              )}
              {activeTab === 'forms-library' && (
                <FormsLibraryView
                  managerName={userDisplayName}
                  activePropertyName={activeProperty?.name}
                />
              )}
              {activeTab === 'rag-gate' && (
                <MasterRagGateView activePropertyName={activeProperty?.name} />
              )}
              {activeTab === 'audit' && (
                <ComplianceRulebookView
                  properties={properties}
                  units={units}
                  applications={applications}
                  certifications={certifications}
                />
              )}
            </>
          )}
        </main>
      </div>

      {showPropertyModal && (
        <PropertyModal
          ownerId={ownerId || 'rollero-housing-demo'}
          existingProperty={editingProperty}
          onClose={() => {
            setShowPropertyModal(false);
            setEditingProperty(null);
          }}
          onSaved={(propId) => {
            setSelectedPropertyId(propId);
            setShowPropertyModal(false);
            setEditingProperty(null);
          }}
        />
      )}
    </div>
  );
}
