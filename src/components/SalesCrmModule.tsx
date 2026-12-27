import { FormEvent, useEffect, useMemo, useState } from 'react';
import {
  Activity,
  Award,
  BarChart3,
  BookOpen,
  Building2,
  CheckCircle2,
  ChevronRight,
  Command,
  Kanban,
  LayoutDashboard,
  Plus,
  RotateCcw,
  Search,
  Table2,
  TrendingUp,
  Users,
  X,
} from 'lucide-react';
import {
  BuyingRole,
  computeWeightedForecast,
  createInitialCrmState,
  CRM_OPEN_STAGES,
  CRM_PLAYBOOKS,
  CRM_PRODUCT_ENTITY_MAP,
  CRM_PRODUCTS,
  CRM_REPS,
  CRM_STAGES,
  CrmActivity,
  CrmActivityType,
  CrmDeal,
  CrmDealStage,
  CrmProduct,
  CrmWorkspaceState,
  loadCrmState,
  saveCrmState,
  STAGE_DEFAULT_PROBABILITY,
} from '../data/rolleroCrmData';
import { FinancialCategory, FinancialEntryType } from '../types/governance';

interface SalesCrmModuleProps {
  currentUserName?: string;
  canRecordSaleInFinancials?: boolean;
  onRecordSaleToFinancials?: (params: {
    entityId: string;
    type: FinancialEntryType;
    category: FinancialCategory;
    period: string;
    amountUsd: number;
    description: string;
  }) => Promise<void>;
}

type CrmView =
  | 'overview'
  | 'pipeline'
  | 'forecast'
  | 'companies'
  | 'contacts'
  | 'committees'
  | 'activities'
  | 'leaderboard'
  | 'winloss'
  | 'playbooks';

function money(val: number): string {
  return `$${Math.round(val).toLocaleString('en-US')}`;
}

export function SalesCrmModule({
  currentUserName = 'Pedro G.',
  canRecordSaleInFinancials = true,
  onRecordSaleToFinancials,
}: SalesCrmModuleProps) {
  const [crm, setCrm] = useState<CrmWorkspaceState>(() => loadCrmState());
  const [view, setView] = useState<CrmView>('overview');
  const [pipelineMode, setPipelineMode] = useState<'kanban' | 'table'>('kanban');
  const [search, setSearch] = useState('');
  const [productFilter, setProductFilter] = useState<string>('ALL');
  const [repFilter, setRepFilter] = useState<string>('ALL');

  // Modals & Drawer & Command Palette
  const [createOpen, setCreateOpen] = useState(false);
  const [closingDeal, setClosingDeal] = useState<CrmDeal | null>(null);
  const [inspectedDealId, setInspectedDealId] = useState<string | null>(null);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [paletteQuery, setPaletteQuery] = useState('');
  const [notice, setNotice] = useState<string | null>(null);

  // Create Deal form
  const [newTitle, setNewTitle] = useState('');
  const [newCompanyId, setNewCompanyId] = useState(crm.companies[0]?.id ?? '');
  const [newProduct, setNewProduct] = useState<CrmProduct>('OmniFlow AI Studio');
  const [newAmount, setNewAmount] = useState('18000');
  const [newStage, setNewStage] = useState<CrmDealStage>('Discovery');
  const [newCloseDate, setNewCloseDate] = useState('2027-01-30');
  const [newOwnerRep, setNewOwnerRep] = useState<string>(CRM_REPS[0]);
  const [newNextStep, setNewNextStep] = useState('');

  // Close Deal modal form
  const [closeOutcome, setCloseOutcome] = useState<'Closed Won' | 'Closed Lost'>('Closed Won');
  const [closeReason, setCloseReason] = useState('');
  const [syncToFinancials, setSyncToFinancials] = useState(true);

  // Activity form
  const [actDealId, setActDealId] = useState('');
  const [actType, setActType] = useState<CrmActivityType>('Call');
  const [actSummary, setActSummary] = useState('');

  // Add Stakeholder form (Buying Committee)
  const [committeeCompanyId, setCommitteeCompanyId] = useState(crm.companies[0]?.id ?? 'cmp-alder');
  const [cntName, setCntName] = useState('');
  const [cntTitle, setCntTitle] = useState('');
  const [cntRole, setCntRole] = useState<BuyingRole>('Champion');
  const [cntEmail, setCntEmail] = useState('');

  useEffect(() => {
    saveCrmState(crm);
  }, [crm]);

  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setPaletteOpen((prev) => !prev);
      } else if (e.key === 'Escape') {
        setPaletteOpen(false);
      }
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const stats = useMemo(() => computeWeightedForecast(crm.deals), [crm.deals]);

  const companyById = useMemo(() => {
    const map = new Map(crm.companies.map((c) => [c.id, c]));
    return map;
  }, [crm.companies]);

  const filteredDeals = useMemo(() => {
    const q = search.trim().toLowerCase();
    return crm.deals.filter((d) => {
      if (productFilter !== 'ALL' && d.product !== productFilter) return false;
      if (repFilter !== 'ALL' && d.ownerRep !== repFilter) return false;
      if (!q) return true;
      const cmpName = companyById.get(d.companyId)?.name.toLowerCase() ?? '';
      return (
        d.title.toLowerCase().includes(q) ||
        cmpName.includes(q) ||
        d.product.toLowerCase().includes(q) ||
        d.ownerRep.toLowerCase().includes(q)
      );
    });
  }, [crm.deals, productFilter, repFilter, search, companyById]);

  const inspectedDeal = crm.deals.find((d) => d.id === inspectedDealId) ?? null;

  const forecastByMonth = useMemo(() => {
    const map = new Map<string, { month: string; raw: number; weighted: number; count: number }>();
    crm.deals
      .filter((d) => d.stage !== 'Closed Lost')
      .forEach((d) => {
        const month = d.expectedCloseDate.slice(0, 7);
        const cur = map.get(month) ?? { month, raw: 0, weighted: 0, count: 0 };
        cur.raw += d.amountUsd;
        cur.weighted += Math.round(d.amountUsd * (d.probability / 100));
        cur.count += 1;
        map.set(month, cur);
      });
    return Array.from(map.values()).sort((a, b) => a.month.localeCompare(b.month));
  }, [crm.deals]);

  const forecastByProduct = useMemo(() => {
    return CRM_PRODUCTS.map((product) => {
      const deals = crm.deals.filter((d) => d.product === product && d.stage !== 'Closed Lost');
      const raw = deals.reduce((s, d) => s + d.amountUsd, 0);
      const weighted = Math.round(deals.reduce((s, d) => s + d.amountUsd * (d.probability / 100), 0));
      const won = crm.deals
        .filter((d) => d.product === product && d.stage === 'Closed Won')
        .reduce((s, d) => s + d.amountUsd, 0);
      return { product, dealsCount: deals.length, raw, weighted, won };
    }).sort((a, b) => b.weighted - a.weighted);
  }, [crm.deals]);

  const leaderboard = useMemo(() => {
    const repNames = Array.from(new Set([...CRM_REPS, ...crm.deals.map((d) => d.ownerRep)]));
    return repNames
      .map((rep) => {
        const repDeals = crm.deals.filter((d) => d.ownerRep === rep);
        const won = repDeals.filter((d) => d.stage === 'Closed Won');
        const lost = repDeals.filter((d) => d.stage === 'Closed Lost');
        const open = repDeals.filter((d) => d.stage !== 'Closed Won' && d.stage !== 'Closed Lost');
        const wonUsd = won.reduce((s, d) => s + d.amountUsd, 0);
        const weightedOpenUsd = Math.round(
          open.reduce((s, d) => s + d.amountUsd * (d.probability / 100), 0)
        );
        const winRate =
          won.length + lost.length > 0
            ? Math.round((won.length / (won.length + lost.length)) * 100)
            : 0;
        return { rep, openCount: open.length, wonCount: won.length, wonUsd, weightedOpenUsd, winRate };
      })
      .sort((a, b) => b.wonUsd - a.wonUsd || b.weightedOpenUsd - a.weightedOpenUsd);
  }, [crm.deals]);

  const winLossData = useMemo(() => {
    const won = crm.deals.filter((d) => d.stage === 'Closed Won');
    const lost = crm.deals.filter((d) => d.stage === 'Closed Lost');
    const avgWon = won.length ? Math.round(won.reduce((s, d) => s + d.amountUsd, 0) / won.length) : 0;
    const avgLost = lost.length ? Math.round(lost.reduce((s, d) => s + d.amountUsd, 0) / lost.length) : 0;
    return { won, lost, avgWon, avgLost };
  }, [crm.deals]);

  function showToast(msg: string) {
    setNotice(msg);
    window.setTimeout(() => setNotice(null), 4000);
  }

  function handleMoveStage(dealId: string, nextStage: CrmDealStage) {
    if (nextStage === 'Closed Won' || nextStage === 'Closed Lost') {
      const target = crm.deals.find((d) => d.id === dealId);
      if (target) {
        setCloseOutcome(nextStage);
        setCloseReason(target.closeReason ?? '');
        setClosingDeal(target);
      }
      return;
    }
    setCrm((prev) => ({
      ...prev,
      deals: prev.deals.map((d) =>
        d.id === dealId
          ? { ...d, stage: nextStage, probability: STAGE_DEFAULT_PROBABILITY[nextStage] }
          : d
      ),
    }));
  }

  function handleCreateDeal(e: FormEvent) {
    e.preventDefault();
    if (!newTitle.trim() || !newCompanyId) return;
    const amt = Math.max(100, Math.round(Number(newAmount) || 0));
    const deal: CrmDeal = {
      id: `dl-${Date.now().toString(36)}`,
      title: newTitle.trim(),
      companyId: newCompanyId,
      product: newProduct,
      entityId: CRM_PRODUCT_ENTITY_MAP[newProduct],
      stage: newStage,
      amountUsd: amt,
      probability: STAGE_DEFAULT_PROBABILITY[newStage],
      expectedCloseDate: newCloseDate,
      ownerRep: newOwnerRep,
      createdAt: new Date().toISOString().slice(0, 10),
      nextStep: newNextStep.trim() || 'Schedule discovery call',
      notes: '',
    };
    const act: CrmActivity = {
      id: `act-${Date.now().toString(36)}`,
      dealId: deal.id,
      companyId: deal.companyId,
      type: 'Note',
      summary: `Created deal "${deal.title}" (${money(deal.amountUsd)}).`,
      actor: currentUserName,
      date: deal.createdAt,
    };
    setCrm((prev) => ({
      ...prev,
      deals: [deal, ...prev.deals],
      activities: [act, ...prev.activities],
    }));
    setNewTitle('');
    setNewNextStep('');
    setCreateOpen(false);
    setView('pipeline');
    showToast(`Created deal "${deal.title}" (saved locally in browser).`);
  }

  async function handleConfirmCloseDeal(e: FormEvent) {
    e.preventDefault();
    if (!closingDeal) return;
    const today = new Date().toISOString().slice(0, 10);
    setCrm((prev) => ({
      ...prev,
      deals: prev.deals.map((d) =>
        d.id === closingDeal.id
          ? {
              ...d,
              stage: closeOutcome,
              probability: closeOutcome === 'Closed Won' ? 100 : 0,
              closedAt: today,
              closeReason: closeReason.trim() || (closeOutcome === 'Closed Won' ? 'Approved contract' : 'Deferred'),
            }
          : d
      ),
      activities: [
        {
          id: `act-${Date.now().toString(36)}`,
          dealId: closingDeal.id,
          companyId: closingDeal.companyId,
          type: 'Note',
          summary: `Marked ${closeOutcome}: ${closeReason.trim() || 'No reason noted'}.`,
          actor: currentUserName,
          date: today,
        },
        ...prev.activities,
      ],
    }));

    if (
      closeOutcome === 'Closed Won' &&
      syncToFinancials &&
      canRecordSaleInFinancials &&
      onRecordSaleToFinancials
    ) {
      await onRecordSaleToFinancials({
        entityId: closingDeal.entityId,
        type: 'Sale',
        category: 'Subscription Revenue',
        period: today.slice(0, 7),
        amountUsd: closingDeal.amountUsd,
        description: `CRM Closed Won: ${closingDeal.title}`,
      });
      showToast(`Closed Won ${money(closingDeal.amountUsd)} & posted to Bills, Sales & P&L.`);
    } else {
      showToast(`Marked "${closingDeal.title}" as ${closeOutcome}.`);
    }
    setClosingDeal(null);
    setCloseReason('');
  }

  function handleLogActivity(e: FormEvent) {
    e.preventDefault();
    if (!actSummary.trim()) return;
    const deal = crm.deals.find((d) => d.id === actDealId) ?? crm.deals[0];
    if (!deal) return;
    const item: CrmActivity = {
      id: `act-${Date.now().toString(36)}`,
      dealId: deal.id,
      companyId: deal.companyId,
      type: actType,
      summary: actSummary.trim(),
      actor: currentUserName,
      date: new Date().toISOString().slice(0, 10),
    };
    setCrm((prev) => ({ ...prev, activities: [item, ...prev.activities] }));
    setActSummary('');
    showToast(`Logged ${actType} activity for ${deal.title}.`);
  }

  function handleAddStakeholder(e: FormEvent) {
    e.preventDefault();
    if (!cntName.trim() || !committeeCompanyId) return;
    setCrm((prev) => ({
      ...prev,
      contacts: [
        ...prev.contacts,
        {
          id: `cnt-${Date.now().toString(36)}`,
          companyId: committeeCompanyId,
          name: cntName.trim(),
          title: cntTitle.trim() || 'Stakeholder',
          email: cntEmail.trim() || 'contact@example.com',
          phone: '—',
          buyingRole: cntRole,
          sentiment: 'Neutral',
        },
      ],
    }));
    setCntName('');
    setCntTitle('');
    setCntEmail('');
    showToast('Added stakeholder to buying committee map.');
  }

  function togglePlaybookStep(key: string) {
    setCrm((prev) => ({
      ...prev,
      completedPlaybookSteps: {
        ...prev.completedPlaybookSteps,
        [key]: !prev.completedPlaybookSteps[key],
      },
    }));
  }

  const paletteMatches = useMemo(() => {
    const q = paletteQuery.trim().toLowerCase();
    const navItems = [
      { id: 'overview', label: 'Go to Sales Overview', action: () => setView('overview') },
      { id: 'pipeline', label: 'Go to Deals Pipeline (Kanban / Table)', action: () => setView('pipeline') },
      { id: 'forecast', label: 'Go to Weighted Forecast', action: () => setView('forecast') },
      { id: 'companies', label: 'Go to Companies Directory', action: () => setView('companies') },
      { id: 'contacts', label: 'Go to Contacts Directory', action: () => setView('contacts') },
      { id: 'committees', label: 'Go to Buying Committee Maps', action: () => setView('committees') },
      { id: 'activities', label: 'Go to Activity Timeline', action: () => setView('activities') },
      { id: 'leaderboard', label: 'Go to Rep Leaderboard', action: () => setView('leaderboard') },
      { id: 'winloss', label: 'Go to Win-Loss Analysis', action: () => setView('winloss') },
      { id: 'playbooks', label: 'Go to ROLLERO Playbooks', action: () => setView('playbooks') },
      { id: 'new-deal', label: 'Action: Create New Deal', action: () => setCreateOpen(true) },
    ];
    const dealItems = crm.deals.map((d) => ({
      id: d.id,
      label: `Deal: ${d.title} (${money(d.amountUsd)})`,
      action: () => {
        setInspectedDealId(d.id);
        setView('pipeline');
      },
    }));
    const all = [...navItems, ...dealItems];
    if (!q) return all.slice(0, 10);
    return all.filter((i) => i.label.toLowerCase().includes(q)).slice(0, 10);
  }, [paletteQuery, crm.deals]);

  const navMenu: { id: CrmView; label: string; icon: typeof LayoutDashboard }[] = [
    { id: 'overview', label: 'Overview', icon: LayoutDashboard },
    { id: 'pipeline', label: 'Deals Pipeline', icon: Kanban },
    { id: 'forecast', label: 'Forecasting', icon: TrendingUp },
    { id: 'companies', label: 'Companies', icon: Building2 },
    { id: 'contacts', label: 'Contacts', icon: Users },
    { id: 'committees', label: 'Buying Committees', icon: Users },
    { id: 'activities', label: 'Activity Timeline', icon: Activity },
    { id: 'leaderboard', label: 'Leaderboard', icon: Award },
    { id: 'winloss', label: 'Win-Loss', icon: BarChart3 },
    { id: 'playbooks', label: 'Playbooks', icon: BookOpen },
  ];

  return (
    <div className="space-y-5">
      {/* Header Bar */}
      <section className="bg-white border border-slate-200 rounded-lg p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <div className="text-xs font-medium text-blue-700">
            B2B Sales Pipeline CRM · Tailored for ROLLERO Projects · Saved Locally in Browser
          </div>
          <h2 className="font-display text-xl font-semibold text-slate-900 mt-1">
            ROLLERO Revenue &amp; Deal Pipeline Workspace
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Track deals across Davi Portfolio Ecosystem, OmniFlow, Relay Studio, and Rollero OS. Demo records are synthetic QA data stored in localStorage.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setPaletteOpen(true)}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-md cursor-pointer whitespace-nowrap"
          >
            <Command className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Search (Ctrl+K)</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setCrm(createInitialCrmState());
              showToast('Reset local CRM workspace to ROLLERO starter pipeline.');
            }}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-600 bg-white border border-slate-300 hover:bg-slate-50 rounded-md cursor-pointer whitespace-nowrap"
          >
            <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Reset</span>
          </button>
          <button
            type="button"
            onClick={() => setCreateOpen(true)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-white bg-blue-700 hover:bg-blue-800 rounded-md cursor-pointer whitespace-nowrap"
          >
            <Plus className="w-3.5 h-3.5" aria-hidden="true" />
            <span>New Deal</span>
          </button>
        </div>
      </section>

      {notice && (
        <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-md text-xs text-emerald-900 flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" aria-hidden="true" />
          <span>{notice}</span>
        </div>
      )}

      {/* Simple Sub-Navigation Menu */}
      <nav
        aria-label="CRM sections"
        className="flex flex-wrap gap-1 bg-white border border-slate-200 rounded-lg p-1.5"
      >
        {navMenu.map((item) => {
          const Icon = item.icon;
          const active = view === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setView(item.id)}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                active
                  ? 'bg-slate-900 text-white'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
              }`}
            >
              <Icon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>{item.label}</span>
            </button>
          );
        })}
      </nav>

      {/* VIEW: OVERVIEW */}
      {view === 'overview' && (
        <div className="space-y-6">
          <div className="grid grid-cols-2 lg:grid-cols-4 bg-white border border-slate-200 rounded-lg divide-y lg:divide-y-0 lg:divide-x divide-slate-200">
            <div className="p-5">
              <div className="text-xs text-slate-500 font-medium">Open Pipeline</div>
              <div className="font-mono text-2xl font-semibold text-slate-900 tabular-nums mt-1">
                {money(stats.openPipelineUsd)}
              </div>
              <div className="text-[11px] text-slate-500 mt-0.5">{stats.openCount} active deals</div>
            </div>
            <div className="p-5">
              <div className="text-xs text-slate-500 font-medium">Weighted Forecast</div>
              <div className="font-mono text-2xl font-semibold text-blue-700 tabular-nums mt-1">
                {money(stats.weightedPipelineUsd)}
              </div>
              <div className="text-[11px] text-slate-500 mt-0.5">Probability-adjusted</div>
            </div>
            <div className="p-5">
              <div className="text-xs text-slate-500 font-medium">Closed Won</div>
              <div className="font-mono text-2xl font-semibold text-emerald-700 tabular-nums mt-1">
                {money(stats.closedWonUsd)}
              </div>
              <div className="text-[11px] text-slate-500 mt-0.5">{stats.wonCount} won deals</div>
            </div>
            <div className="p-5">
              <div className="text-xs text-slate-500 font-medium">Win Rate</div>
              <div className="font-mono text-2xl font-semibold text-slate-900 tabular-nums mt-1">
                {stats.winRatePct}%
              </div>
              <div className="text-[11px] text-slate-500 mt-0.5">
                {stats.wonCount}W / {stats.lostCount}L
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-7 bg-white border border-slate-200 rounded-lg p-5 space-y-4">
              <div className="flex items-center justify-between gap-2 pb-3 border-b border-slate-200">
                <h3 className="font-display text-sm font-semibold text-slate-900">
                  Forecast by ROLLERO Product
                </h3>
                <button
                  type="button"
                  onClick={() => setView('forecast')}
                  className="text-xs font-medium text-blue-700 hover:text-blue-800 cursor-pointer"
                >
                  Full Forecast
                </button>
              </div>
              <div className="space-y-3">
                {forecastByProduct.map((row) => {
                  const maxW = Math.max(1, ...forecastByProduct.map((r) => r.weighted));
                  const pct = row.weighted > 0 ? Math.max(6, Math.round((row.weighted / maxW) * 100)) : 0;
                  return (
                    <div key={row.product} className="space-y-1">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-medium text-slate-800">
                          {row.product} <span className="text-slate-400 font-normal">({row.dealsCount} deals)</span>
                        </span>
                        <span className="font-mono font-semibold text-slate-900 tabular-nums">
                          {money(row.weighted)} weighted
                        </span>
                      </div>
                      <div className="w-full h-2 bg-slate-100 rounded-xs overflow-hidden">
                        <div className="h-full bg-blue-700" style={{ width: `${pct}%` }} />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="lg:col-span-5 bg-white border border-slate-200 rounded-lg p-5 space-y-3">
              <div className="flex items-center justify-between gap-2 pb-3 border-b border-slate-200">
                <h3 className="font-display text-sm font-semibold text-slate-900">Recent Activity</h3>
                <button
                  type="button"
                  onClick={() => setView('activities')}
                  className="text-xs font-medium text-blue-700 hover:text-blue-800 cursor-pointer"
                >
                  Log Activity
                </button>
              </div>
              <div className="divide-y divide-slate-200">
                {crm.activities.slice(0, 5).map((act) => (
                  <div key={act.id} className="py-2.5 text-xs space-y-0.5">
                    <div className="flex items-center justify-between text-[11px] text-slate-500">
                      <span className="font-medium text-slate-700">{act.type} · {act.actor}</span>
                      <span className="font-mono">{act.date}</span>
                    </div>
                    <p className="text-slate-700">{act.summary}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* VIEW: DEALS PIPELINE (KANBAN & TABLE) */}
      {view === 'pipeline' && (
        <div className="space-y-4">
          <div className="bg-white border border-slate-200 rounded-lg p-3.5 flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" aria-hidden="true" />
                <input
                  type="search"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search deals..."
                  aria-label="Search deals"
                  className="pl-8 pr-3 py-1.5 text-xs bg-white border border-slate-300 rounded-md w-48"
                />
              </div>
              <select
                aria-label="Filter deals by product"
                value={productFilter}
                onChange={(e) => setProductFilter(e.target.value)}
                className="px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded-md"
              >
                <option value="ALL">All Products</option>
                {CRM_PRODUCTS.map((p) => (
                  <option key={p} value={p}>{p}</option>
                ))}
              </select>
              <select
                aria-label="Filter deals by rep"
                value={repFilter}
                onChange={(e) => setRepFilter(e.target.value)}
                className="px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded-md"
              >
                <option value="ALL">All Reps</option>
                {CRM_REPS.map((r) => (
                  <option key={r} value={r}>{r}</option>
                ))}
              </select>
            </div>

            <div className="inline-flex border border-slate-300 rounded-md overflow-hidden text-xs font-medium">
              <button
                type="button"
                onClick={() => setPipelineMode('kanban')}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 cursor-pointer ${
                  pipelineMode === 'kanban' ? 'bg-slate-900 text-white' : 'bg-white text-slate-700 hover:bg-slate-50'
                }`}
              >
                <Kanban className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Kanban</span>
              </button>
              <button
                type="button"
                onClick={() => setPipelineMode('table')}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 cursor-pointer ${
                  pipelineMode === 'table' ? 'bg-slate-900 text-white' : 'bg-white text-slate-700 hover:bg-slate-50'
                }`}
              >
                <Table2 className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Table</span>
              </button>
            </div>
          </div>

          {pipelineMode === 'kanban' ? (
            <div className="grid grid-cols-1 md:grid-cols-3 xl:grid-cols-5 gap-3">
              {CRM_OPEN_STAGES.map((stage) => {
                const colDeals = filteredDeals.filter((d) => d.stage === stage);
                const colTotal = colDeals.reduce((s, d) => s + d.amountUsd, 0);
                return (
                  <div key={stage} className="bg-slate-100/80 border border-slate-200 rounded-lg p-3 space-y-2.5">
                    <div className="flex items-center justify-between gap-2 pb-2 border-b border-slate-200">
                      <div>
                        <div className="text-xs font-semibold text-slate-900">{stage}</div>
                        <div className="font-mono text-[11px] text-slate-500 tabular-nums">
                          {colDeals.length} · {money(colTotal)}
                        </div>
                      </div>
                    </div>
                    <div className="space-y-2">
                      {colDeals.length === 0 ? (
                        <div className="p-3 text-[11px] text-slate-400 text-center border border-dashed border-slate-300 rounded">
                          Empty stage
                        </div>
                      ) : (
                        colDeals.map((deal) => (
                          <div
                            key={deal.id}
                            className="p-3 bg-white border border-slate-200 rounded-md space-y-2 hover:border-blue-300 transition-colors"
                          >
                            <button
                              type="button"
                              onClick={() => setInspectedDealId(deal.id)}
                              className="text-left w-full cursor-pointer"
                            >
                              <div className="text-[11px] font-medium text-blue-700">{deal.product}</div>
                              <div className="text-xs font-semibold text-slate-900 mt-0.5 leading-snug">
                                {deal.title}
                              </div>
                              <div className="text-[11px] text-slate-500 mt-0.5">
                                {companyById.get(deal.companyId)?.name}
                              </div>
                            </button>
                            <div className="flex items-center justify-between text-xs pt-1 border-t border-slate-100">
                              <span className="font-mono font-semibold text-slate-900 tabular-nums">
                                {money(deal.amountUsd)}
                              </span>
                              <span className="text-[11px] text-slate-500">{deal.ownerRep}</span>
                            </div>
                            <select
                              aria-label={`Change stage for ${deal.title}`}
                              value={deal.stage}
                              onChange={(e) => handleMoveStage(deal.id, e.target.value as CrmDealStage)}
                              className="w-full px-2 py-1 text-[11px] bg-slate-50 border border-slate-200 rounded"
                            >
                              {CRM_STAGES.map((st) => (
                                <option key={st} value={st}>Move → {st}</option>
                              ))}
                            </select>
                          </div>
                        ))
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-200 text-slate-600">
                      <th className="py-2.5 px-4 font-medium">Deal</th>
                      <th className="py-2.5 px-4 font-medium">Product</th>
                      <th className="py-2.5 px-4 font-medium">Stage</th>
                      <th className="py-2.5 px-4 font-medium text-right">Amount</th>
                      <th className="py-2.5 px-4 font-medium text-right">Weighted</th>
                      <th className="py-2.5 px-4 font-medium">Rep</th>
                      <th className="py-2.5 px-4 font-medium text-right">Close Date</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200">
                    {filteredDeals.map((deal) => (
                      <tr key={deal.id} className="hover:bg-slate-50">
                        <td className="py-2.5 px-4">
                          <button
                            type="button"
                            onClick={() => setInspectedDealId(deal.id)}
                            className="text-left hover:text-blue-700 cursor-pointer"
                          >
                            <div className="font-medium text-slate-900">{deal.title}</div>
                            <div className="text-[11px] text-slate-500">
                              {companyById.get(deal.companyId)?.name}
                            </div>
                          </button>
                        </td>
                        <td className="py-2.5 px-4 text-slate-700 whitespace-nowrap">{deal.product}</td>
                        <td className="py-2.5 px-4 whitespace-nowrap">
                          <select
                            aria-label={`Stage for ${deal.title}`}
                            value={deal.stage}
                            onChange={(e) => handleMoveStage(deal.id, e.target.value as CrmDealStage)}
                            className="px-2 py-1 text-xs bg-white border border-slate-300 rounded"
                          >
                            {CRM_STAGES.map((st) => (
                              <option key={st} value={st}>{st}</option>
                            ))}
                          </select>
                        </td>
                        <td className="py-2.5 px-4 text-right font-mono tabular-nums text-slate-900 whitespace-nowrap">
                          {money(deal.amountUsd)}
                        </td>
                        <td className="py-2.5 px-4 text-right font-mono tabular-nums text-blue-700 whitespace-nowrap">
                          {money(deal.amountUsd * (deal.probability / 100))}
                        </td>
                        <td className="py-2.5 px-4 text-slate-600 whitespace-nowrap">{deal.ownerRep}</td>
                        <td className="py-2.5 px-4 text-right font-mono text-slate-500 whitespace-nowrap">
                          {deal.expectedCloseDate}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      )}

      {/* VIEW: WEIGHTED FORECASTING */}
      {view === 'forecast' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <section className="lg:col-span-6 bg-white border border-slate-200 rounded-lg overflow-hidden">
            <div className="p-5 border-b border-slate-200">
              <h3 className="font-display text-base font-semibold text-slate-900">
                Weighted Revenue Forecast by Month
              </h3>
            </div>
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-slate-600">
                  <th className="py-2.5 px-4 font-medium">Month</th>
                  <th className="py-2.5 px-4 font-medium text-right">Deals</th>
                  <th className="py-2.5 px-4 font-medium text-right">Raw Value</th>
                  <th className="py-2.5 px-4 font-medium text-right">Weighted Forecast</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {forecastByMonth.map((m) => (
                  <tr key={m.month}>
                    <td className="py-3 px-4 font-mono font-medium text-slate-900">{m.month}</td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums text-slate-600">{m.count}</td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums text-slate-700">{money(m.raw)}</td>
                    <td className="py-3 px-4 text-right font-mono font-semibold tabular-nums text-blue-700">{money(m.weighted)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </section>

          <section className="lg:col-span-6 bg-white border border-slate-200 rounded-lg overflow-hidden">
            <div className="p-5 border-b border-slate-200">
              <h3 className="font-display text-base font-semibold text-slate-900">
                Forecast Breakdown by Product
              </h3>
            </div>
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-slate-600">
                  <th className="py-2.5 px-4 font-medium">Product</th>
                  <th className="py-2.5 px-4 font-medium text-right">Won</th>
                  <th className="py-2.5 px-4 font-medium text-right">Raw Open</th>
                  <th className="py-2.5 px-4 font-medium text-right">Weighted</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {forecastByProduct.map((p) => (
                  <tr key={p.product}>
                    <td className="py-3 px-4 font-medium text-slate-900">{p.product}</td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums text-emerald-700">{money(p.won)}</td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums text-slate-600">{money(p.raw)}</td>
                    <td className="py-3 px-4 text-right font-mono font-semibold tabular-nums text-blue-700">{money(p.weighted)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </section>
        </div>
      )}

      {/* VIEW: COMPANIES DIRECTORY */}
      {view === 'companies' && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {crm.companies.map((cmp) => {
            const cmpDeals = crm.deals.filter((d) => d.companyId === cmp.id);
            const cmpContacts = crm.contacts.filter((c) => c.companyId === cmp.id);
            const totalVal = cmpDeals.filter((d) => d.stage !== 'Closed Lost').reduce((s, d) => s + d.amountUsd, 0);
            return (
              <article key={cmp.id} className="bg-white border border-slate-200 rounded-lg p-5 space-y-3">
                <div>
                  <div className="text-[11px] font-medium text-slate-500">{cmp.industry} · {cmp.location}</div>
                  <h4 className="font-display text-base font-semibold text-slate-900 mt-0.5">{cmp.name}</h4>
                  <p className="text-xs text-slate-600 mt-1">{cmp.notes}</p>
                </div>
                <div className="grid grid-cols-3 gap-2 pt-3 border-t border-slate-200 text-xs">
                  <div>
                    <div className="text-[11px] text-slate-500">Deals</div>
                    <div className="font-mono font-semibold text-slate-900">{cmpDeals.length}</div>
                  </div>
                  <div>
                    <div className="text-[11px] text-slate-500">Contacts</div>
                    <div className="font-mono font-semibold text-slate-900">{cmpContacts.length}</div>
                  </div>
                  <div>
                    <div className="text-[11px] text-slate-500">Value</div>
                    <div className="font-mono font-semibold text-blue-700">{money(totalVal)}</div>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* VIEW: CONTACTS DIRECTORY */}
      {view === 'contacts' && (
        <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-slate-600">
                  <th className="py-2.5 px-4 font-medium">Name &amp; Title</th>
                  <th className="py-2.5 px-4 font-medium">Company</th>
                  <th className="py-2.5 px-4 font-medium">Buying Role</th>
                  <th className="py-2.5 px-4 font-medium">Sentiment</th>
                  <th className="py-2.5 px-4 font-medium">Contact Info</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {crm.contacts.map((c) => (
                  <tr key={c.id} className="hover:bg-slate-50">
                    <td className="py-3 px-4">
                      <div className="font-medium text-slate-900">{c.name}</div>
                      <div className="text-[11px] text-slate-500">{c.title}</div>
                    </td>
                    <td className="py-3 px-4 text-slate-700">{companyById.get(c.companyId)?.name}</td>
                    <td className="py-3 px-4 font-medium text-slate-800">{c.buyingRole}</td>
                    <td className="py-3 px-4 text-slate-600">{c.sentiment}</td>
                    <td className="py-3 px-4 font-mono text-[11px] text-slate-600">
                      <div>{c.email}</div>
                      <div>{c.phone}</div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* VIEW: BUYING COMMITTEE MAPS */}
      {view === 'committees' && (
        <div className="space-y-5">
          <form onSubmit={handleAddStakeholder} className="bg-white border border-slate-200 rounded-lg p-4 flex flex-wrap items-end gap-2.5">
            <div>
              <label className="block text-[11px] font-medium text-slate-600 mb-1">Company</label>
              <select
                value={committeeCompanyId}
                onChange={(e) => setCommitteeCompanyId(e.target.value)}
                className="px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded-md"
              >
                {crm.companies.map((c) => (
                  <option key={c.id} value={c.id}>{c.name}</option>
                ))}
              </select>
            </div>
            <input type="text" required value={cntName} onChange={(e) => setCntName(e.target.value)} placeholder="Stakeholder name" className="px-3 py-1.5 text-xs border border-slate-300 rounded-md" />
            <input type="text" value={cntTitle} onChange={(e) => setCntTitle(e.target.value)} placeholder="Job title" className="px-3 py-1.5 text-xs border border-slate-300 rounded-md" />
            <select value={cntRole} onChange={(e) => setCntRole(e.target.value as BuyingRole)} className="px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded-md">
              {(['Economic Buyer', 'Champion', 'Technical Evaluator', 'Security / Compliance', 'End User', 'Blocker'] as BuyingRole[]).map((r) => (
                <option key={r} value={r}>{r}</option>
              ))}
            </select>
            <input type="email" value={cntEmail} onChange={(e) => setCntEmail(e.target.value)} placeholder="Email" className="px-3 py-1.5 text-xs border border-slate-300 rounded-md" />
            <button type="submit" className="px-3.5 py-1.5 text-xs font-medium text-white bg-blue-700 hover:bg-blue-800 rounded-md cursor-pointer">
              Add Stakeholder
            </button>
          </form>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {crm.companies.map((cmp) => {
              const members = crm.contacts.filter((c) => c.companyId === cmp.id);
              if (members.length === 0) return null;
              return (
                <section key={cmp.id} className="bg-white border border-slate-200 rounded-lg p-5 space-y-3">
                  <div className="pb-2.5 border-b border-slate-200">
                    <h4 className="font-display text-sm font-semibold text-slate-900">{cmp.name}</h4>
                    <p className="text-[11px] text-slate-500">{members.length} mapped decision-makers</p>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {members.map((m) => (
                      <div key={m.id} className="p-3 bg-slate-50 border border-slate-200 rounded-md text-xs space-y-1">
                        <div className="text-[11px] font-semibold text-blue-700">{m.buyingRole}</div>
                        <div className="font-semibold text-slate-900">{m.name}</div>
                        <div className="text-[11px] text-slate-600">{m.title}</div>
                        <div className="text-[11px] text-slate-500">Sentiment: {m.sentiment}</div>
                      </div>
                    ))}
                  </div>
                </section>
              );
            })}
          </div>
        </div>
      )}

      {/* VIEW: ACTIVITY TIMELINE */}
      {view === 'activities' && (
        <div className="space-y-4">
          <form onSubmit={handleLogActivity} className="bg-white border border-slate-200 rounded-lg p-4 flex flex-wrap items-center gap-2.5">
            <select
              aria-label="Deal for activity"
              value={actDealId || crm.deals[0]?.id || ''}
              onChange={(e) => setActDealId(e.target.value)}
              className="px-2.5 py-2 text-xs bg-white border border-slate-300 rounded-md max-w-xs"
            >
              {crm.deals.map((d) => (
                <option key={d.id} value={d.id}>{d.title}</option>
              ))}
            </select>
            <select
              aria-label="Activity type"
              value={actType}
              onChange={(e) => setActType(e.target.value as CrmActivityType)}
              className="px-2.5 py-2 text-xs bg-white border border-slate-300 rounded-md"
            >
              {(['Call', 'Email', 'Demo', 'Proposal', 'Note'] as CrmActivityType[]).map((t) => (
                <option key={t} value={t}>{t}</option>
              ))}
            </select>
            <input
              type="text"
              required
              value={actSummary}
              onChange={(e) => setActSummary(e.target.value)}
              placeholder="Summary of call, email, demo, or next step..."
              className="flex-1 min-w-[220px] px-3 py-2 text-xs border border-slate-300 rounded-md"
            />
            <button type="submit" className="px-4 py-2 text-xs font-medium text-white bg-blue-700 hover:bg-blue-800 rounded-md cursor-pointer">
              Log Activity
            </button>
          </form>

          <div className="bg-white border border-slate-200 rounded-lg divide-y divide-slate-200">
            {crm.activities.map((a) => (
              <div key={a.id} className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
                <div className="space-y-0.5">
                  <div className="font-semibold text-slate-900">
                    {a.type} · <span className="font-normal text-slate-600">{companyById.get(a.companyId)?.name}</span>
                  </div>
                  <p className="text-slate-700">{a.summary}</p>
                </div>
                <div className="text-[11px] font-mono text-slate-500 whitespace-nowrap">
                  {a.actor} · {a.date}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* VIEW: REP LEADERBOARD */}
      {view === 'leaderboard' && (
        <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-slate-600">
                <th className="py-3 px-4 font-medium">Rank</th>
                <th className="py-3 px-4 font-medium">Sales Rep</th>
                <th className="py-3 px-4 font-medium text-right">Closed Won ($)</th>
                <th className="py-3 px-4 font-medium text-right">Weighted Open ($)</th>
                <th className="py-3 px-4 font-medium text-right">Open Deals</th>
                <th className="py-3 px-4 font-medium text-right">Win Rate</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {leaderboard.map((row, idx) => (
                <tr key={row.rep} className="hover:bg-slate-50">
                  <td className="py-3 px-4 font-mono font-semibold text-slate-500">#{idx + 1}</td>
                  <td className="py-3 px-4 font-semibold text-slate-900">{row.rep}</td>
                  <td className="py-3 px-4 text-right font-mono font-semibold tabular-nums text-emerald-700">{money(row.wonUsd)}</td>
                  <td className="py-3 px-4 text-right font-mono tabular-nums text-blue-700">{money(row.weightedOpenUsd)}</td>
                  <td className="py-3 px-4 text-right font-mono tabular-nums text-slate-700">{row.openCount}</td>
                  <td className="py-3 px-4 text-right font-mono tabular-nums text-slate-700">{row.winRate}%</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* VIEW: WIN-LOSS ANALYSIS */}
      {view === 'winloss' && (
        <div className="space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-3 bg-white border border-slate-200 rounded-lg divide-y sm:divide-y-0 sm:divide-x divide-slate-200">
            <div className="p-5">
              <div className="text-xs text-slate-500">Overall Win Rate</div>
              <div className="font-mono text-2xl font-semibold text-slate-900 mt-1">{stats.winRatePct}%</div>
            </div>
            <div className="p-5">
              <div className="text-xs text-slate-500">Average Won Deal</div>
              <div className="font-mono text-2xl font-semibold text-emerald-700 mt-1">{money(winLossData.avgWon)}</div>
            </div>
            <div className="p-5">
              <div className="text-xs text-slate-500">Average Lost Deal</div>
              <div className="font-mono text-2xl font-semibold text-red-700 mt-1">{money(winLossData.avgLost)}</div>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            <section className="bg-white border border-slate-200 rounded-lg p-5 space-y-3">
              <h4 className="font-display text-sm font-semibold text-emerald-800">Closed Won ({winLossData.won.length})</h4>
              {winLossData.won.map((d) => (
                <div key={d.id} className="p-3 bg-emerald-50/50 border border-emerald-200 rounded-md text-xs space-y-1">
                  <div className="flex items-center justify-between font-semibold text-slate-900">
                    <span>{d.title}</span>
                    <span className="font-mono text-emerald-700">{money(d.amountUsd)}</span>
                  </div>
                  <p className="text-slate-600">{d.closeReason || 'Won contract'}</p>
                </div>
              ))}
            </section>

            <section className="bg-white border border-slate-200 rounded-lg p-5 space-y-3">
              <h4 className="font-display text-sm font-semibold text-red-800">Closed Lost ({winLossData.lost.length})</h4>
              {winLossData.lost.map((d) => (
                <div key={d.id} className="p-3 bg-red-50/50 border border-red-200 rounded-md text-xs space-y-1">
                  <div className="flex items-center justify-between font-semibold text-slate-900">
                    <span>{d.title}</span>
                    <span className="font-mono text-red-700">{money(d.amountUsd)}</span>
                  </div>
                  <p className="text-slate-600">{d.closeReason || 'Deferred / lost'}</p>
                </div>
              ))}
            </section>
          </div>
        </div>
      )}

      {/* VIEW: PLAYBOOKS */}
      {view === 'playbooks' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {CRM_PLAYBOOKS.map((pb) => (
            <article key={pb.id} className="bg-white border border-slate-200 rounded-lg p-5 space-y-4">
              <div className="pb-3 border-b border-slate-200">
                <div className="text-[11px] font-medium text-blue-700">{pb.product} · ~{pb.avgCycleDays}-day cycle</div>
                <h4 className="font-display text-base font-semibold text-slate-900 mt-0.5">{pb.title}</h4>
                <p className="text-xs text-slate-500 mt-0.5">{pb.targetPersona}</p>
              </div>
              <div className="space-y-1.5 text-xs">
                <div className="font-semibold text-slate-800">Key Discovery Questions</div>
                <ul className="list-disc pl-4 space-y-1 text-slate-600">
                  {pb.discoveryQuestions.map((q) => <li key={q}>{q}</li>)}
                </ul>
              </div>
              <div className="space-y-2 text-xs">
                <div className="font-semibold text-slate-800">Objection Handlers</div>
                {pb.objectionHandlers.map((oh) => (
                  <div key={oh.objection} className="p-2.5 bg-slate-50 border border-slate-200 rounded-md">
                    <div className="font-medium text-slate-900">“{oh.objection}”</div>
                    <div className="text-slate-600 mt-0.5">{oh.response}</div>
                  </div>
                ))}
              </div>
              <div className="space-y-1.5 text-xs pt-2 border-t border-slate-200">
                <div className="font-semibold text-slate-800">Deal Checklist</div>
                {pb.checklist.map((step) => {
                  const key = `${pb.id}:${step}`;
                  const done = Boolean(crm.completedPlaybookSteps[key]);
                  return (
                    <button
                      key={step}
                      type="button"
                      onClick={() => togglePlaybookStep(key)}
                      className="w-full flex items-center gap-2 text-left py-1 hover:text-slate-900 cursor-pointer"
                    >
                      <CheckCircle2 className={`w-3.5 h-3.5 shrink-0 ${done ? 'text-emerald-600' : 'text-slate-300'}`} aria-hidden="true" />
                      <span className={done ? 'line-through text-slate-400' : 'text-slate-700'}>{step}</span>
                    </button>
                  );
                })}
              </div>
            </article>
          ))}
        </div>
      )}

      {/* CREATE DEAL MODAL */}
      {createOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="bg-white border border-slate-200 rounded-lg max-w-lg w-full p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <h3 className="font-display text-base font-semibold text-slate-900">Create New B2B Deal</h3>
              <button type="button" onClick={() => setCreateOpen(false)} className="text-slate-400 hover:text-slate-900 cursor-pointer" aria-label="Close modal">
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleCreateDeal} className="space-y-3 text-xs">
              <div>
                <label className="block font-medium text-slate-700 mb-1">Deal Title</label>
                <input type="text" required value={newTitle} onChange={(e) => setNewTitle(e.target.value)} placeholder="Acme Clinic — OmniFlow Pilot" className="w-full px-3 py-2 border border-slate-300 rounded-md" />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-medium text-slate-700 mb-1">Company</label>
                  <select value={newCompanyId} onChange={(e) => setNewCompanyId(e.target.value)} className="w-full px-2.5 py-2 border border-slate-300 rounded-md bg-white">
                    {crm.companies.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block font-medium text-slate-700 mb-1">ROLLERO Product</label>
                  <select value={newProduct} onChange={(e) => setNewProduct(e.target.value as CrmProduct)} className="w-full px-2.5 py-2 border border-slate-300 rounded-md bg-white">
                    {CRM_PRODUCTS.map((p) => <option key={p} value={p}>{p}</option>)}
                  </select>
                </div>
              </div>
              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block font-medium text-slate-700 mb-1">Amount (USD)</label>
                  <input type="number" required min={100} value={newAmount} onChange={(e) => setNewAmount(e.target.value)} className="w-full px-2.5 py-2 border border-slate-300 rounded-md font-mono" />
                </div>
                <div>
                  <label className="block font-medium text-slate-700 mb-1">Stage</label>
                  <select value={newStage} onChange={(e) => setNewStage(e.target.value as CrmDealStage)} className="w-full px-2 py-2 border border-slate-300 rounded-md bg-white">
                    {CRM_OPEN_STAGES.map((st) => <option key={st} value={st}>{st}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block font-medium text-slate-700 mb-1">Rep</label>
                  <select value={newOwnerRep} onChange={(e) => setNewOwnerRep(e.target.value)} className="w-full px-2 py-2 border border-slate-300 rounded-md bg-white">
                    {CRM_REPS.map((r) => <option key={r} value={r}>{r}</option>)}
                  </select>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-medium text-slate-700 mb-1">Expected Close Date</label>
                  <input type="date" value={newCloseDate} onChange={(e) => setNewCloseDate(e.target.value)} className="w-full px-2.5 py-2 border border-slate-300 rounded-md font-mono" />
                </div>
                <div>
                  <label className="block font-medium text-slate-700 mb-1">Next Step</label>
                  <input type="text" value={newNextStep} onChange={(e) => setNewNextStep(e.target.value)} placeholder="Send demo invite" className="w-full px-2.5 py-2 border border-slate-300 rounded-md" />
                </div>
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setCreateOpen(false)} className="px-3.5 py-2 text-slate-600 cursor-pointer">Cancel</button>
                <button type="submit" className="px-4 py-2 font-medium text-white bg-blue-700 hover:bg-blue-800 rounded-md cursor-pointer">Create Deal</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* CLOSE DEAL MODAL */}
      {closingDeal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="bg-white border border-slate-200 rounded-lg max-w-md w-full p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <h3 className="font-display text-base font-semibold text-slate-900">Close Deal — {closeOutcome}</h3>
              <button type="button" onClick={() => setClosingDeal(null)} className="text-slate-400 hover:text-slate-900 cursor-pointer" aria-label="Close modal">
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleConfirmCloseDeal} className="space-y-3 text-xs">
              <div className="p-3 bg-slate-50 border border-slate-200 rounded-md">
                <div className="font-semibold text-slate-900">{closingDeal.title}</div>
                <div className="font-mono text-slate-600 mt-0.5">{money(closingDeal.amountUsd)} · {closingDeal.product}</div>
              </div>
              <div className="flex gap-2">
                {(['Closed Won', 'Closed Lost'] as const).map((out) => (
                  <button
                    key={out}
                    type="button"
                    onClick={() => setCloseOutcome(out)}
                    className={`flex-1 py-2 font-medium rounded-md border cursor-pointer ${
                      closeOutcome === out
                        ? out === 'Closed Won'
                          ? 'bg-emerald-700 border-emerald-700 text-white'
                          : 'bg-red-700 border-red-700 text-white'
                        : 'bg-white border-slate-300 text-slate-700'
                    }`}
                  >
                    {out}
                  </button>
                ))}
              </div>
              <div>
                <label className="block font-medium text-slate-700 mb-1">Win / Loss Reason</label>
                <textarea rows={2} required value={closeReason} onChange={(e) => setCloseReason(e.target.value)} placeholder="Why did this deal close won or lost?" className="w-full px-3 py-2 border border-slate-300 rounded-md" />
              </div>
              {closeOutcome === 'Closed Won' && canRecordSaleInFinancials && onRecordSaleToFinancials && (
                <label className="flex items-start gap-2 text-slate-700 cursor-pointer">
                  <input type="checkbox" checked={syncToFinancials} onChange={(e) => setSyncToFinancials(e.target.checked)} className="mt-0.5" />
                  <span>Also record this {money(closingDeal.amountUsd)} sale inside Bills, Sales &amp; P&amp;L</span>
                </label>
              )}
              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setClosingDeal(null)} className="px-3.5 py-2 text-slate-600 cursor-pointer">Cancel</button>
                <button type="submit" className="px-4 py-2 font-medium text-white bg-slate-900 hover:bg-slate-800 rounded-md cursor-pointer">Confirm Close</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* RECORD INSPECTOR DRAWER */}
      {inspectedDeal && (
        <div className="fixed inset-0 z-50 flex justify-end bg-slate-900/40">
          <div className="bg-white w-full max-w-md h-full border-l border-slate-200 p-6 overflow-y-auto space-y-5">
            <div className="flex items-start justify-between gap-3 border-b border-slate-200 pb-4">
              <div>
                <div className="text-[11px] font-medium text-blue-700">{inspectedDeal.product} · {inspectedDeal.stage}</div>
                <h3 className="font-display text-lg font-semibold text-slate-900 mt-0.5">{inspectedDeal.title}</h3>
                <p className="text-xs text-slate-500 mt-0.5">{companyById.get(inspectedDeal.companyId)?.name}</p>
              </div>
              <button type="button" onClick={() => setInspectedDealId(null)} className="text-slate-400 hover:text-slate-900 cursor-pointer" aria-label="Close inspector">
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="grid grid-cols-2 gap-3 text-xs">
              <div className="p-3 bg-slate-50 border border-slate-200 rounded-md">
                <div className="text-slate-500">Deal Value</div>
                <div className="font-mono text-lg font-semibold text-slate-900">{money(inspectedDeal.amountUsd)}</div>
              </div>
              <div className="p-3 bg-slate-50 border border-slate-200 rounded-md">
                <div className="text-slate-500">Weighted ({inspectedDeal.probability}%)</div>
                <div className="font-mono text-lg font-semibold text-blue-700">{money(inspectedDeal.amountUsd * (inspectedDeal.probability / 100))}</div>
              </div>
            </div>
            <div className="space-y-2 text-xs">
              <div><span className="text-slate-500">Next Step:</span> <span className="text-slate-900 font-medium">{inspectedDeal.nextStep}</span></div>
              <div><span className="text-slate-500">Owner Rep:</span> <span className="text-slate-900">{inspectedDeal.ownerRep}</span></div>
              <div><span className="text-slate-500">Close Target:</span> <span className="font-mono text-slate-900">{inspectedDeal.expectedCloseDate}</span></div>
            </div>
            <div className="flex flex-wrap gap-2 pt-2 border-t border-slate-200">
              <button
                type="button"
                onClick={() => {
                  setCloseOutcome('Closed Won');
                  setClosingDeal(inspectedDeal);
                  setInspectedDealId(null);
                }}
                className="px-3 py-1.5 text-xs font-medium text-white bg-emerald-700 hover:bg-emerald-800 rounded-md cursor-pointer"
              >
                Close Won
              </button>
              <button
                type="button"
                onClick={() => {
                  setCloseOutcome('Closed Lost');
                  setClosingDeal(inspectedDeal);
                  setInspectedDealId(null);
                }}
                className="px-3 py-1.5 text-xs font-medium text-red-700 border border-red-200 bg-red-50 hover:bg-red-100 rounded-md cursor-pointer"
              >
                Close Lost
              </button>
            </div>
            <div className="space-y-2 pt-3 border-t border-slate-200">
              <div className="text-xs font-semibold text-slate-900">Buying Committee</div>
              {crm.contacts.filter((c) => c.companyId === inspectedDeal.companyId).map((m) => (
                <div key={m.id} className="p-2.5 bg-slate-50 border border-slate-200 rounded-md text-xs flex justify-between">
                  <div>
                    <div className="font-medium text-slate-900">{m.name}</div>
                    <div className="text-[11px] text-slate-500">{m.title}</div>
                  </div>
                  <span className="text-[11px] font-medium text-blue-700">{m.buyingRole}</span>
                </div>
              ))}
            </div>
            <div className="space-y-2 pt-3 border-t border-slate-200">
              <div className="text-xs font-semibold text-slate-900">Activity Timeline</div>
              {crm.activities.filter((a) => a.dealId === inspectedDeal.id || a.companyId === inspectedDeal.companyId).map((a) => (
                <div key={a.id} className="text-xs border-b border-slate-100 pb-2">
                  <div className="text-[11px] text-slate-500 font-mono">{a.date} · {a.type} · {a.actor}</div>
                  <div className="text-slate-700 mt-0.5">{a.summary}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* COMMAND PALETTE */}
      {paletteOpen && (
        <div className="fixed inset-0 z-50 flex items-start justify-center bg-slate-900/50 pt-24 p-4" onClick={() => setPaletteOpen(false)}>
          <div className="bg-white border border-slate-200 rounded-lg max-w-lg w-full overflow-hidden shadow-lg" onClick={(e) => e.stopPropagation()}>
            <div className="p-3 border-b border-slate-200 flex items-center gap-2">
              <Search className="w-4 h-4 text-slate-400" aria-hidden="true" />
              <input
                autoFocus
                type="text"
                value={paletteQuery}
                onChange={(e) => setPaletteQuery(e.target.value)}
                placeholder="Jump to a CRM view, deal, or create a deal..."
                className="flex-1 text-xs outline-none"
              />
              <span className="text-[10px] font-mono text-slate-400">ESC</span>
            </div>
            <div className="max-h-72 overflow-y-auto divide-y divide-slate-100">
              {paletteMatches.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    item.action();
                    setPaletteOpen(false);
                    setPaletteQuery('');
                  }}
                  className="w-full px-4 py-2.5 text-left text-xs text-slate-800 hover:bg-blue-50 flex items-center justify-between cursor-pointer"
                >
                  <span>{item.label}</span>
                  <ChevronRight className="w-3.5 h-3.5 text-slate-400" aria-hidden="true" />
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
