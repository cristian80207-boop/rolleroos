import { useMemo, useState } from 'react';
import {
  BarChart3,
  Briefcase,
  Check,
  Copy,
  Download,
  ExternalLink,
  Megaphone,
  Play,
  Search,
  Sparkles,
  Target,
  Trash2,
  Users,
} from 'lucide-react';
import { ingestLeadIntoOutbound, ingestManyLeadsIntoOutbound } from '../data/outboundSalesStore';
import {
  formatProductInterestLabel,
  LEAD_FUNNEL_STAGES,
  LEAD_PRODUCT_OPTIONS,
  MARKET_RESEARCH_BRIEFS,
} from '../data/roleFeatureAccess';
import {
  ClientAccount,
  FinancialCategory,
  FinancialEntryType,
  GovernanceModuleId,
  LeadFunnelStage,
  MarketingLead,
  PortfolioEntity,
} from '../types/governance';

interface SalesMarketingModuleProps {
  entities: PortfolioEntity[];
  clientAccounts: ClientAccount[];
  marketingLeads: MarketingLead[];
  canLaunchTesterSeats: boolean;
  canManageLeadsFunnel: boolean;
  canUseMarketingStudio: boolean;
  canViewWebsiteAnalytics: boolean;
  canRecordSaleInFinancials: boolean;
  onPreviewClient: (client: ClientAccount) => void;
  onLaunchStandalone: (product: 'davi-ecosystem' | 'omni-flow' | 'relay-studio' | 'rollero-news') => void;
  onNavigateModule: (module: GovernanceModuleId) => void;
  onUpdateLead: (
    leadId: string,
    patch: Partial<Pick<MarketingLead, 'stage' | 'estimatedDealUsd' | 'notes' | 'assignedTo'>>
  ) => Promise<void>;
  onDeleteLead: (leadId: string) => Promise<void>;
  onRecordSaleFromLead: (params: {
    entityId: string;
    type: FinancialEntryType;
    category: FinancialCategory;
    period: string;
    amountUsd: number;
    description: string;
  }) => Promise<void>;
  onExportLeadsCsv: (filename: string, headers: string[], rows: string[][]) => void;
}

type SalesTab = 'funnel' | 'testers' | 'analytics' | 'studio';

function mapProductToEntityId(product: string, entities: PortfolioEntity[]): string {
  const lower = product.toLowerCase();
  if (lower.includes('davi') || lower.includes('housing')) {
    return entities.find((e) => e.id === 'ENT-001')?.id ?? 'ENT-001';
  }
  if (lower.includes('omni')) return entities.find((e) => e.id === 'ENT-004')?.id ?? 'ENT-004';
  if (lower.includes('relay') || lower.includes('hive')) {
    return entities.find((e) => e.id === 'ENT-003')?.id ?? 'ENT-003';
  }
  return entities[0]?.id ?? 'ENT-001';
}

export function SalesMarketingModule({
  entities,
  clientAccounts,
  marketingLeads,
  canLaunchTesterSeats,
  canManageLeadsFunnel,
  canUseMarketingStudio,
  canViewWebsiteAnalytics,
  canRecordSaleInFinancials,
  onPreviewClient,
  onLaunchStandalone,
  onNavigateModule,
  onUpdateLead,
  onDeleteLead,
  onRecordSaleFromLead,
  onExportLeadsCsv,
}: SalesMarketingModuleProps) {
  const defaultTab: SalesTab = canManageLeadsFunnel
    ? 'funnel'
    : canLaunchTesterSeats
      ? 'testers'
      : canViewWebsiteAnalytics
        ? 'analytics'
        : 'studio';
  const [activeTab, setActiveTab] = useState<SalesTab>(defaultTab);
  const [stageFilter, setStageFilter] = useState<LeadFunnelStage | 'ALL'>('ALL');
  const [productFilter, setProductFilter] = useState<string>('ALL');
  const [search, setSearch] = useState('');
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const filteredLeads = useMemo(() => {
    const q = search.trim().toLowerCase();
    return marketingLeads.filter((lead) => {
      if (stageFilter !== 'ALL' && lead.stage !== stageFilter) return false;
      if (productFilter !== 'ALL' && lead.productInterest !== productFilter) return false;
      if (!q) return true;
      return (
        lead.fullName.toLowerCase().includes(q) ||
        lead.email.toLowerCase().includes(q) ||
        lead.company.toLowerCase().includes(q) ||
        lead.productInterest.toLowerCase().includes(q)
      );
    });
  }, [marketingLeads, stageFilter, productFilter, search]);

  const funnelStats = useMemo(() => {
    const byStage = LEAD_FUNNEL_STAGES.map((stage) => ({
      stage,
      count: marketingLeads.filter((l) => l.stage === stage).length,
      valueUsd: marketingLeads
        .filter((l) => l.stage === stage)
        .reduce((sum, l) => sum + (l.estimatedDealUsd || 0), 0),
    }));
    const total = marketingLeads.length;
    const won = marketingLeads.filter((l) => l.stage === 'Closed Won').length;
    const pipelineValue = marketingLeads
      .filter((l) => l.stage !== 'Closed Lost')
      .reduce((sum, l) => sum + (l.estimatedDealUsd || 0), 0);
    const conversionPct = total > 0 ? Math.round((won / total) * 100) : 0;

    const byProduct = LEAD_PRODUCT_OPTIONS.map((product) => ({
      product,
      count: marketingLeads.filter((l) => l.productInterest === product).length,
    })).filter((p) => p.count > 0);

    return { byStage, total, won, pipelineValue, conversionPct, byProduct };
  }, [marketingLeads]);

  function handleCopy(id: string, text: string) {
    navigator.clipboard?.writeText(text).catch(() => {});
    setCopiedId(id);
    window.setTimeout(() => setCopiedId(null), 1600);
  }

  function handleExportCsv() {
    const headers = [
      'Lead ID',
      'Name',
      'Email',
      'Company',
      'Product Interest',
      'Source Page',
      'Funnel Stage',
      'Estimated Value USD',
      'Consent Given',
      'Created',
      'Message',
      'Notes',
    ];
    const rows = filteredLeads.map((l) => [
      l.id,
      l.fullName,
      l.email,
      l.company,
      l.productInterest,
      l.sourcePage,
      l.stage,
      String(l.estimatedDealUsd || 0),
      String(l.consentGiven),
      l.createdAtLabel,
      l.message,
      l.notes,
    ]);
    onExportLeadsCsv('ROLLERO_Sales_Leads_Funnel.csv', headers, rows);
  }

  async function handleLogWonDeal(lead: MarketingLead) {
    const amount = lead.estimatedDealUsd > 0 ? lead.estimatedDealUsd : 1500;
    const entityId = mapProductToEntityId(lead.productInterest, entities);
    const period = new Date().toISOString().slice(0, 7);
    await onRecordSaleFromLead({
      entityId,
      type: 'Sale',
      category: 'Subscription Revenue',
      period,
      amountUsd: amount,
      description: `Won deal from lead funnel: ${lead.company || lead.fullName} (${lead.productInterest})`,
    });
    await onUpdateLead(lead.id, {
      stage: 'Closed Won',
      estimatedDealUsd: amount,
      notes: `${lead.notes ? `${lead.notes} · ` : ''}Sale logged to Financials ($${amount.toLocaleString()}).`,
    });
    setNotice(
      `Recorded $${amount.toLocaleString()} sale for ${lead.company || lead.fullName} inside Bills, Sales & P&L.`
    );
    window.setTimeout(() => setNotice(null), 5000);
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <section className="bg-white border border-slate-200 rounded-lg p-5 sm:p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-xs font-medium text-blue-700">
            <Megaphone className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>Sales &amp; Marketing Hub · Voluntary Lead Funnel</span>
          </div>
          <h2 className="font-display text-xl font-semibold text-slate-900 mt-1">
            Sales Rep Workspace, Tester Seats &amp; Product-Page Funnel
          </h2>
          <p className="text-xs text-slate-600 mt-1 max-w-2xl">
            Every voluntary inquiry submitted on a ROLLERO product page lands right here. Demo any
            product using live tester seats, track deals through the funnel, and send closed sales
            straight into Financials.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0 self-start lg:self-auto">
          <button
            type="button"
            onClick={() => onNavigateModule('outbound-sales')}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-blue-700 bg-blue-50 border border-blue-200 hover:bg-blue-100 rounded-md cursor-pointer whitespace-nowrap"
          >
            <Target className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Open Outbound &amp; Enrichment</span>
          </button>
          <button
            type="button"
            onClick={() => onNavigateModule('sales-crm')}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-slate-900 hover:bg-slate-800 rounded-md cursor-pointer whitespace-nowrap"
          >
            <Briefcase className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Open Full B2B CRM</span>
          </button>
        </div>
      </section>

      {/* Metrics Strip */}
      <section className="grid grid-cols-2 lg:grid-cols-4 bg-white border border-slate-200 rounded-lg divide-y lg:divide-y-0 lg:divide-x divide-slate-200">
        <div className="p-4 sm:p-5">
          <div className="text-xs font-medium text-slate-500">Captured Leads</div>
          <div className="font-mono text-2xl font-semibold text-slate-900 tabular-nums mt-1">
            {funnelStats.total}
          </div>
          <div className="text-[11px] text-slate-500 mt-0.5">Opt-in from product pages</div>
        </div>
        <div className="p-4 sm:p-5">
          <div className="text-xs font-medium text-slate-500">Open Pipeline Value</div>
          <div className="font-mono text-2xl font-semibold text-blue-700 tabular-nums mt-1">
            ${funnelStats.pipelineValue.toLocaleString()}
          </div>
          <div className="text-[11px] text-slate-500 mt-0.5">Estimated active deals</div>
        </div>
        <div className="p-4 sm:p-5">
          <div className="text-xs font-medium text-slate-500">Closed Won</div>
          <div className="font-mono text-2xl font-semibold text-emerald-700 tabular-nums mt-1">
            {funnelStats.won}
          </div>
          <div className="text-[11px] text-slate-500 mt-0.5">{funnelStats.conversionPct}% win rate</div>
        </div>
        <div className="p-4 sm:p-5">
          <div className="text-xs font-medium text-slate-500">Tester Seats Ready</div>
          <div className="font-mono text-2xl font-semibold text-slate-900 tabular-nums mt-1">
            {clientAccounts.length + 4}
          </div>
          <div className="text-[11px] text-slate-500 mt-0.5">Demo accounts + 4 live studios</div>
        </div>
      </section>

      {notice && (
        <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-md text-xs text-emerald-900">
          {notice}
        </div>
      )}

      {/* Simple Navigation Tabs */}
      <nav
        aria-label="Sales and Marketing sections"
        className="flex flex-wrap gap-1 border border-slate-200 bg-white px-2 pt-2 rounded-t-lg"
      >
        {[
          { id: 'funnel' as SalesTab, label: 'Lead Funnel', show: canManageLeadsFunnel, icon: Users },
          { id: 'testers' as SalesTab, label: 'Tester Accounts & Demos', show: canLaunchTesterSeats, icon: Play },
          { id: 'analytics' as SalesTab, label: 'Website Traffic & Analytics', show: canViewWebsiteAnalytics, icon: BarChart3 },
          { id: 'studio' as SalesTab, label: 'Market Research & Pitch Studio', show: canUseMarketingStudio, icon: Sparkles },
        ]
          .filter((t) => t.show)
          .map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`inline-flex items-center gap-1.5 px-3.5 py-2.5 text-xs font-medium border-b-2 transition-colors cursor-pointer whitespace-nowrap ${
                  active
                    ? 'border-blue-700 text-blue-700 bg-blue-50/40'
                    : 'border-transparent text-slate-600 hover:text-slate-900 hover:bg-slate-50'
                }`}
              >
                <Icon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>{tab.label}</span>
              </button>
            );
          })}
      </nav>

      {/* TAB: LEAD FUNNEL */}
      {activeTab === 'funnel' && canManageLeadsFunnel && (
        <section className="space-y-4">
          {/* Funnel stage breakdown */}
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
            {funnelStats.byStage.map((s) => (
              <button
                key={s.stage}
                type="button"
                onClick={() => setStageFilter(stageFilter === s.stage ? 'ALL' : s.stage)}
                className={`p-3 rounded-lg border text-left transition-colors cursor-pointer ${
                  stageFilter === s.stage
                    ? 'bg-slate-900 border-slate-900 text-white'
                    : 'bg-white border-slate-200 hover:bg-slate-50 text-slate-900'
                }`}
              >
                <div className={`text-[11px] font-medium ${stageFilter === s.stage ? 'text-slate-300' : 'text-slate-500'}`}>
                  {s.stage}
                </div>
                <div className="font-mono text-xl font-semibold tabular-nums mt-0.5">{s.count}</div>
                <div className={`font-mono text-[11px] tabular-nums ${stageFilter === s.stage ? 'text-slate-300' : 'text-slate-500'}`}>
                  ${s.valueUsd.toLocaleString()}
                </div>
              </button>
            ))}
          </div>

          <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
            <div className="p-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2">
                <div className="relative">
                  <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" aria-hidden="true" />
                  <input
                    type="search"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Search leads..."
                    aria-label="Search leads"
                    className="pl-8 pr-3 py-1.5 text-xs bg-white border border-slate-300 rounded-md w-52"
                  />
                </div>
                <select
                  aria-label="Filter leads by product"
                  value={productFilter}
                  onChange={(e) => setProductFilter(e.target.value)}
                  className="px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded-md"
                >
                  <option value="ALL">All Products</option>
                  {LEAD_PRODUCT_OPTIONS.map((p) => (
                    <option key={p} value={p}>
                      {formatProductInterestLabel(p)}
                    </option>
                  ))}
                </select>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                {filteredLeads.length > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      const res = ingestManyLeadsIntoOutbound(
                        filteredLeads.map((l) => ({
                          fullName: l.fullName,
                          email: l.email,
                          company: l.company,
                          productInterest: l.productInterest,
                          sourcePage: l.sourcePage,
                          message: l.message,
                          estimatedDealUsd: l.estimatedDealUsd,
                        })),
                        'Funnel Bulk Sync'
                      );
                      setNotice(
                        `Synced funnel leads into Outbound & Enrichment: ${res.added} added, ${res.updated} updated.`
                      );
                      window.setTimeout(() => setNotice(null), 5000);
                    }}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-blue-700 bg-blue-50 border border-blue-200 hover:bg-blue-100 rounded-md cursor-pointer whitespace-nowrap"
                  >
                    <Target className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Sync to Outbound ({filteredLeads.length})</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={handleExportCsv}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 border border-slate-300 hover:bg-slate-50 rounded-md cursor-pointer whitespace-nowrap"
                >
                  <Download className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Export Leads CSV</span>
                </button>
              </div>
            </div>

            {filteredLeads.length === 0 ? (
              <div className="p-10 text-center space-y-1">
                <div className="text-sm font-medium text-slate-900">No voluntary leads yet</div>
                <p className="text-xs text-slate-500 max-w-md mx-auto">
                  When visitors submit the optional inquiry form at the bottom of any ROLLERO product page, they appear here automatically in real time.
                </p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-200 text-slate-600">
                      <th className="py-2.5 px-4 font-medium">Contact</th>
                      <th className="py-2.5 px-4 font-medium">Product / Page</th>
                      <th className="py-2.5 px-4 font-medium">Stage</th>
                      <th className="py-2.5 px-4 font-medium">Est. Value</th>
                      <th className="py-2.5 px-4 font-medium">Notes</th>
                      <th className="py-2.5 px-4 font-medium text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200">
                    {filteredLeads.map((lead) => (
                      <tr key={lead.id} className="hover:bg-slate-50">
                        <td className="py-3 px-4 align-top">
                          <div className="font-medium text-slate-900">{lead.fullName}</div>
                          <div className="text-[11px] text-slate-600">{lead.email}</div>
                          {lead.company && (
                            <div className="text-[11px] text-slate-500">{lead.company}</div>
                          )}
                        </td>
                        <td className="py-3 px-4 align-top whitespace-nowrap">
                          <div className="font-medium text-slate-800">
                            {formatProductInterestLabel(lead.productInterest)}
                          </div>
                          <div className="text-[11px] text-slate-500">via /{lead.sourcePage} · {lead.createdAtLabel}</div>
                        </td>
                        <td className="py-3 px-4 align-top">
                          <select
                            aria-label={`Funnel stage for ${lead.fullName}`}
                            value={lead.stage}
                            onChange={(e) =>
                              void onUpdateLead(lead.id, { stage: e.target.value as LeadFunnelStage })
                            }
                            className="px-2 py-1 text-xs bg-white border border-slate-300 rounded"
                          >
                            {LEAD_FUNNEL_STAGES.map((st) => (
                              <option key={st} value={st}>
                                {st}
                              </option>
                            ))}
                          </select>
                        </td>
                        <td className="py-3 px-4 align-top whitespace-nowrap">
                          <input
                            type="number"
                            min={0}
                            step={100}
                            aria-label={`Estimated value for ${lead.fullName}`}
                            defaultValue={lead.estimatedDealUsd || 0}
                            onBlur={(e) => {
                              const val = Math.max(0, Math.round(Number(e.target.value) || 0));
                              if (val !== (lead.estimatedDealUsd || 0)) {
                                void onUpdateLead(lead.id, { estimatedDealUsd: val });
                              }
                            }}
                            className="w-24 px-2 py-1 text-xs font-mono tabular-nums bg-white border border-slate-300 rounded"
                          />
                        </td>
                        <td className="py-3 px-4 align-top max-w-xs">
                          {lead.message && (
                            <p className="text-[11px] text-slate-700 mb-1">“{lead.message}”</p>
                          )}
                          <input
                            type="text"
                            defaultValue={lead.notes}
                            placeholder="Add follow-up note..."
                            onBlur={(e) => {
                              if (e.target.value !== lead.notes) {
                                void onUpdateLead(lead.id, { notes: e.target.value.slice(0, 400) });
                              }
                            }}
                            className="w-full px-2 py-1 text-[11px] bg-white border border-slate-200 rounded"
                          />
                        </td>
                        <td className="py-3 px-4 align-top text-right whitespace-nowrap">
                          <div className="inline-flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => {
                                const res = ingestLeadIntoOutbound({
                                  fullName: lead.fullName,
                                  email: lead.email,
                                  company: lead.company,
                                  productInterest: lead.productInterest,
                                  sourcePage: lead.sourcePage,
                                  message: lead.message,
                                  estimatedDealUsd: lead.estimatedDealUsd,
                                  actorName: 'Funnel Lead Action',
                                });
                                setNotice(
                                  `${res.created ? 'Sent' : 'Updated'} ${lead.fullName} in Outbound & Enrichment (${res.prospect.icpTier}).`
                                );
                                window.setTimeout(() => setNotice(null), 4500);
                              }}
                              className="px-2.5 py-1 text-[11px] font-medium text-blue-700 bg-blue-50 border border-blue-200 hover:bg-blue-100 rounded cursor-pointer"
                            >
                              Enrich
                            </button>
                            {canRecordSaleInFinancials && lead.stage !== 'Closed Lost' && (
                              <button
                                type="button"
                                onClick={() => void handleLogWonDeal(lead)}
                                className="px-2.5 py-1 text-[11px] font-medium text-emerald-800 bg-emerald-50 border border-emerald-200 hover:bg-emerald-100 rounded cursor-pointer"
                              >
                                Log Sale
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => void onDeleteLead(lead.id)}
                              className="p-1 text-slate-400 hover:text-red-700 cursor-pointer"
                              aria-label={`Delete lead ${lead.fullName}`}
                            >
                              <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </section>
      )}

      {/* TAB: TESTER ACCOUNTS & DEMOS */}
      {activeTab === 'testers' && canLaunchTesterSeats && (
        <section className="space-y-5">
          <div className="bg-white border border-slate-200 rounded-lg p-5 space-y-4">
            <div className="pb-3 border-b border-slate-200">
              <h3 className="font-display text-base font-semibold text-slate-900">
                Live Product Studios (1-Click Sales Demos)
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Launch any live ROLLERO product immediately to walk prospective customers through real workflows.
              </p>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              {[
                { key: 'davi-ecosystem' as const, title: 'Davi Portfolio Ecosystem', sub: 'Harborview 20-Yr Property Demo' },
                { key: 'omni-flow' as const, title: 'OmniFlow AI Studio', sub: '15-Yr Law Firm & 20-Yr Hospital QA' },
                { key: 'relay-studio' as const, title: 'Relay Studio', sub: 'Social Media Studio Preview' },
                { key: 'rollero-news' as const, title: 'Rollero Magazine', sub: 'Weekly AI Publication' },
              ].map((prod) => (
                <button
                  key={prod.key}
                  type="button"
                  onClick={() => onLaunchStandalone(prod.key)}
                  className="p-4 text-left border border-slate-200 rounded-md hover:border-blue-400 hover:bg-blue-50/30 transition-colors cursor-pointer"
                >
                  <div className="text-sm font-semibold text-slate-900">{prod.title}</div>
                  <div className="text-xs text-slate-500 mt-1">{prod.sub}</div>
                  <div className="inline-flex items-center gap-1 text-xs font-medium text-blue-700 mt-3">
                    <Play className="w-3 h-3" aria-hidden="true" />
                    <span>Launch Demo</span>
                  </div>
                </button>
              ))}
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-lg p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-200">
              <div>
                <h3 className="font-display text-base font-semibold text-slate-900">
                  Provisioned Tester &amp; Client Accounts ({clientAccounts.length})
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Preview the exact dashboard each client role sees when signing in.
                </p>
              </div>
              <button
                type="button"
                onClick={() => onNavigateModule('client-onboarding')}
                className="text-xs font-medium text-blue-700 hover:text-blue-800 cursor-pointer"
              >
                Add / Manage Seats
              </button>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
              {clientAccounts.map((client) => (
                <div key={client.id} className="p-4 border border-slate-200 rounded-md bg-slate-50/40 flex flex-col gap-2">
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="font-medium text-slate-500">{client.assetName}</span>
                    <span className="text-slate-600">{client.status}</span>
                  </div>
                  <div className="font-semibold text-sm text-slate-900">{client.clientName}</div>
                  <div className="text-xs text-slate-600 truncate">{client.organizationName}</div>
                  <div className="font-mono text-[11px] text-slate-500 truncate">{client.clientEmail}</div>
                  <button
                    type="button"
                    onClick={() => onPreviewClient(client)}
                    className="mt-auto pt-2 inline-flex items-center gap-1.5 text-xs font-medium text-blue-700 hover:text-blue-800 cursor-pointer"
                  >
                    <Play className="w-3 h-3" aria-hidden="true" />
                    <span>Preview Exact Workspace</span>
                  </button>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* TAB: WEBSITE TRAFFIC & ANALYTICS */}
      {activeTab === 'analytics' && canViewWebsiteAnalytics && (
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-6 bg-white border border-slate-200 rounded-lg p-5 space-y-4">
            <div className="pb-3 border-b border-slate-200">
              <h3 className="font-display text-base font-semibold text-slate-900">
                Verified Traffic &amp; Search Console Links
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Live click, impression, and indexing metrics come directly from your verified Google Search Console &amp; Firebase Hosting properties.
              </p>
            </div>
            <div className="space-y-2.5 text-xs">
              {[
                {
                  label: 'Google Search Console — rolleroassets.com',
                  detail: 'Live search clicks, impressions, queries & sitemaps for www.rolleroassets.com.',
                  url: 'https://search.google.com/search-console',
                },
                {
                  label: 'Firebase Analytics / Hosting Console (rolleroos)',
                  detail: 'Bandwidth, deployment history, and optional GA4 measurement stream setup.',
                  url: 'https://console.firebase.google.com/project/rolleroos/analytics',
                },
                {
                  label: 'Rollero Magazine Live Edition',
                  detail: 'Check public weekly issue landing page & SEO rendering.',
                  url: 'https://www.rolleroassets.com/rollero-magazine',
                },
              ].map((link) => (
                <a
                  key={link.label}
                  href={link.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="block p-3.5 border border-slate-200 rounded-md hover:border-blue-300 hover:bg-slate-50 transition-colors"
                >
                  <div className="flex items-center justify-between gap-2 font-medium text-slate-900">
                    <span>{link.label}</span>
                    <ExternalLink className="w-3.5 h-3.5 text-slate-400 shrink-0" aria-hidden="true" />
                  </div>
                  <p className="text-[11px] text-slate-500 mt-1">{link.detail}</p>
                </a>
              ))}
            </div>
          </div>

          <div className="lg:col-span-6 bg-white border border-slate-200 rounded-lg p-5 space-y-4">
            <div className="pb-3 border-b border-slate-200">
              <h3 className="font-display text-base font-semibold text-slate-900">
                Real Lead Interest by Product
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Computed directly from opt-in submissions stored in Firestore.
              </p>
            </div>
            {funnelStats.byProduct.length === 0 ? (
              <p className="text-xs text-slate-500 py-8 text-center">
                No opt-in product inquiries captured yet—bars will populate as visitors submit the form on each product page.
              </p>
            ) : (
              <div className="space-y-3">
                {funnelStats.byProduct.map((row) => {
                  const pct = Math.max(8, Math.round((row.count / Math.max(1, funnelStats.total)) * 100));
                  return (
                    <div key={row.product} className="space-y-1">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-medium text-slate-800">{row.product}</span>
                        <span className="font-mono text-slate-600 tabular-nums">{row.count} leads</span>
                      </div>
                      <div className="w-full h-2 bg-slate-100 rounded-xs overflow-hidden">
                        <div className="h-full bg-blue-700" style={{ width: `${pct}%` }} />
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </section>
      )}

      {/* TAB: MARKET RESEARCH & PITCH STUDIO */}
      {activeTab === 'studio' && canUseMarketingStudio && (
        <section className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 bg-white border border-slate-200 rounded-lg p-4">
            <div className="text-xs text-slate-600">
              Copy-ready positioning briefs, outreach emails, and social drafts tailored to each ROLLERO product.
            </div>
            <button
              type="button"
              onClick={() => onNavigateModule('relay-studio')}
              className="px-3 py-1.5 text-xs font-medium text-blue-700 bg-blue-50 border border-blue-200 hover:bg-blue-100 rounded-md cursor-pointer whitespace-nowrap"
            >
              Schedule in Relay Studio
            </button>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            {MARKET_RESEARCH_BRIEFS.map((brief) => (
              <article key={brief.product} className="bg-white border border-slate-200 rounded-lg p-5 space-y-4">
                <div className="pb-3 border-b border-slate-200">
                  <h4 className="font-display text-base font-semibold text-slate-900">
                    {formatProductInterestLabel(brief.product)}
                  </h4>
                  <p className="text-xs text-slate-500 mt-0.5">{brief.pricingNote}</p>
                </div>

                <dl className="space-y-2 text-xs">
                  <div>
                    <dt className="font-medium text-slate-500">Ideal Customer</dt>
                    <dd className="text-slate-800 mt-0.5">{brief.idealCustomer}</dd>
                  </div>
                  <div>
                    <dt className="font-medium text-slate-500">Pain Point Solved</dt>
                    <dd className="text-slate-800 mt-0.5">{brief.corePainPoint}</dd>
                  </div>
                  <div>
                    <dt className="font-medium text-slate-500">Positioning Angle</dt>
                    <dd className="text-slate-800 mt-0.5">{brief.positioningAngle}</dd>
                  </div>
                  <div>
                    <dt className="font-medium text-slate-500">Alternatives / Competitors</dt>
                    <dd className="text-slate-700 mt-0.5">{brief.competitors.join(' · ')}</dd>
                  </div>
                </dl>

                <div className="space-y-2 pt-2 border-t border-slate-200">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-medium text-slate-500 uppercase tracking-wide">
                      Outreach Email Template
                    </span>
                    <button
                      type="button"
                      onClick={() => handleCopy(`${brief.product}-email`, brief.pitchEmailTemplate)}
                      className="inline-flex items-center gap-1 text-xs font-medium text-blue-700 hover:text-blue-800 cursor-pointer"
                    >
                      {copiedId === `${brief.product}-email` ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                      <span>{copiedId === `${brief.product}-email` ? 'Copied' : 'Copy Email'}</span>
                    </button>
                  </div>
                  <pre className="p-3 bg-slate-50 border border-slate-200 rounded-md text-[11px] text-slate-700 whitespace-pre-wrap font-sans leading-relaxed">
                    {brief.pitchEmailTemplate}
                  </pre>

                  <div className="flex items-center justify-between gap-2 pt-1">
                    <span className="text-[11px] font-medium text-slate-500 uppercase tracking-wide">
                      Social Post Draft
                    </span>
                    <button
                      type="button"
                      onClick={() => handleCopy(`${brief.product}-social`, brief.socialPostTemplate)}
                      className="inline-flex items-center gap-1 text-xs font-medium text-blue-700 hover:text-blue-800 cursor-pointer"
                    >
                      {copiedId === `${brief.product}-social` ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                      <span>{copiedId === `${brief.product}-social` ? 'Copied' : 'Copy Post'}</span>
                    </button>
                  </div>
                  <pre className="p-3 bg-slate-50 border border-slate-200 rounded-md text-[11px] text-slate-700 whitespace-pre-wrap font-sans leading-relaxed">
                    {brief.socialPostTemplate}
                  </pre>
                </div>
              </article>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
