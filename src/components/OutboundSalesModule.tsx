import {
  ArrowRight,
  BookOpen,
  Check,
  CheckCircle2,
  Copy,
  Download,
  ExternalLink,
  Mail,
  Phone,
  Plus,
  RotateCcw,
  Search,
  Send,
  Sparkles,
  Trash2,
  Upload,
  UserPlus,
  X,
} from 'lucide-react';
import { ChangeEvent, FormEvent, useEffect, useMemo, useState } from 'react';
import {
  computeIcpTier,
  createInitialOutboundState,
  enrichProspectRecord,
  HOUSING_PROGRAM_OPTIONS,
  loadOutboundState,
  OutboundLogEntry,
  OutboundProspect,
  OutboundSequence,
  OutboundSequenceStep,
  OutboundWorkspaceState,
  parseProspectsCsv,
  ProspectStatus,
  pushProspectToCrm,
  renderSequenceTemplate,
  saveOutboundState,
  SequenceChannel,
  TECH_STACK_BATTLECARDS,
} from '../data/outboundSalesStore';
import { CRM_PRODUCTS, CRM_REPS, CrmProduct } from '../data/rolleroCrmData';
import { GovernanceModuleId } from '../types/governance';

interface OutboundSalesModuleProps {
  currentUserName?: string;
  onNavigateModule: (module: GovernanceModuleId) => void;
  onExportCsv: (filename: string, headers: string[], rows: string[][]) => void;
}

type OutboundTab = 'prospects' | 'queue' | 'sequences' | 'playbook';

const STATUS_OPTIONS: ProspectStatus[] = [
  'New',
  'In Sequence',
  'Replied',
  'Meeting Booked',
  'Pushed to CRM',
  'Disqualified',
];

function todayIso(): string {
  return new Date().toISOString().slice(0, 10);
}

function tierClass(tier: OutboundProspect['icpTier']): string {
  if (tier === 'Tier A') return 'text-emerald-700 font-semibold';
  if (tier === 'Tier B') return 'text-blue-700 font-medium';
  return 'text-slate-500';
}

function verifyClass(status: OutboundProspect['enrichmentStatus']): string {
  if (status === 'Verified') return 'text-emerald-700';
  if (status === 'Enriched') return 'text-blue-700';
  return 'text-amber-700';
}

export function OutboundSalesModule({
  currentUserName = 'Belinda N.',
  onNavigateModule,
  onExportCsv,
}: OutboundSalesModuleProps) {
  const [state, setState] = useState<OutboundWorkspaceState>(() => loadOutboundState());
  const [activeTab, setActiveTab] = useState<OutboundTab>('prospects');
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<ProspectStatus | 'ALL'>('ALL');
  const [tierFilter, setTierFilter] = useState<'ALL' | 'Tier A' | 'Tier B' | 'Tier C'>('ALL');
  const [productFilter, setProductFilter] = useState<string>('ALL');
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [inspectedId, setInspectedId] = useState<string | null>(null);
  const [selectedSequenceId, setSelectedSequenceId] = useState<string>(
    () => loadOutboundState().sequences[0]?.id ?? 'seq-davi-affordable'
  );
  const [enrollSeqId, setEnrollSeqId] = useState<string>(
    () => loadOutboundState().sequences[0]?.id ?? 'seq-davi-affordable'
  );
  const [notice, setNotice] = useState<string | null>(null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  // Modals
  const [addModalOpen, setAddModalOpen] = useState(false);
  const [csvModalOpen, setCsvModalOpen] = useState(false);
  const [csvText, setCsvText] = useState('');
  const [csvProduct, setCsvProduct] = useState<CrmProduct>('Davi Portfolio Ecosystem');
  const [newSeqOpen, setNewSeqOpen] = useState(false);

  // New Prospect form
  const [pName, setPName] = useState('');
  const [pTitle, setPTitle] = useState('');
  const [pCompany, setPCompany] = useState('');
  const [pDomain, setPDomain] = useState('');
  const [pEmail, setPEmail] = useState('');
  const [pPhone, setPPhone] = useState('');
  const [pState, setPState] = useState('CO');
  const [pUnits, setPUnits] = useState('350');
  const [pStack, setPStack] = useState('Yardi Voyager');
  const [pProgram, setPProgram] = useState('HUD 4350.3');
  const [pSignal, setPSignal] = useState('');
  const [pProduct, setPProduct] = useState<CrmProduct>('Davi Portfolio Ecosystem');
  const [pAutoEnrich, setPAutoEnrich] = useState(true);

  // New Sequence form
  const [seqName, setSeqName] = useState('');
  const [seqProduct, setSeqProduct] = useState<CrmProduct>('Davi Portfolio Ecosystem');
  const [seqDesc, setSeqDesc] = useState('');

  // Add step form
  const [stepDay, setStepDay] = useState('5');
  const [stepChannel, setStepChannel] = useState<SequenceChannel>('Email');
  const [stepLabel, setStepLabel] = useState('');
  const [stepSubject, setStepSubject] = useState('');
  const [stepBody, setStepBody] = useState('');

  useEffect(() => {
    saveOutboundState(state);
  }, [state]);

  function flash(msg: string) {
    setNotice(msg);
    window.setTimeout(() => setNotice((cur) => (cur === msg ? null : cur)), 3600);
  }

  function addLog(entry: Omit<OutboundLogEntry, 'id' | 'date' | 'actor'>): OutboundLogEntry {
    return {
      ...entry,
      id: `ol-${Date.now()}-${Math.floor(Math.random() * 999)}`,
      actor: currentUserName,
      date: todayIso(),
    };
  }

  const filteredProspects = useMemo(() => {
    const q = search.trim().toLowerCase();
    return state.prospects.filter((p) => {
      if (statusFilter !== 'ALL' && p.status !== statusFilter) return false;
      if (tierFilter !== 'ALL' && p.icpTier !== tierFilter) return false;
      if (productFilter !== 'ALL' && p.targetProduct !== productFilter) return false;
      if (!q) return true;
      return (
        p.fullName.toLowerCase().includes(q) ||
        p.company.toLowerCase().includes(q) ||
        p.email.toLowerCase().includes(q) ||
        p.currentTechStack.toLowerCase().includes(q) ||
        p.programs.some((pg) => pg.toLowerCase().includes(q)) ||
        p.buyingSignal.toLowerCase().includes(q)
      );
    });
  }, [state.prospects, search, statusFilter, tierFilter, productFilter]);

  const queueItems = useMemo(() => {
    return state.prospects
      .filter((p) => p.status === 'In Sequence' && p.sequenceId)
      .map((p) => {
        const seq = state.sequences.find((s) => s.id === p.sequenceId);
        const step = seq?.steps[p.sequenceStepIndex];
        return seq && step ? { prospect: p, sequence: seq, step } : null;
      })
      .filter((item): item is NonNullable<typeof item> => item !== null)
      .sort((a, b) => a.step.dayOffset - b.step.dayOffset);
  }, [state.prospects, state.sequences]);

  const kpis = useMemo(() => {
    const total = state.prospects.length;
    const enriched = state.prospects.filter((p) => p.enrichmentStatus !== 'Raw').length;
    const verified = state.prospects.filter((p) => p.enrichmentStatus === 'Verified').length;
    const inSeq = state.prospects.filter((p) => p.status === 'In Sequence').length;
    const pushed = state.prospects.filter((p) => p.status === 'Pushed to CRM').length;
    return { total, enriched, verified, inSeq, pushed };
  }, [state.prospects]);

  const inspectedProspect = state.prospects.find((p) => p.id === inspectedId) ?? null;
  const activeSequence =
    state.sequences.find((s) => s.id === selectedSequenceId) ?? state.sequences[0];

  function toggleSelect(id: string) {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  }

  function toggleSelectAllFiltered() {
    const filteredIds = filteredProspects.map((p) => p.id);
    const allSelected =
      filteredIds.length > 0 && filteredIds.every((id) => selectedIds.includes(id));
    setSelectedIds(allSelected ? [] : filteredIds);
  }

  function handleEnrichIds(ids: string[]) {
    if (ids.length === 0) return;
    const idSet = new Set(ids);
    const newLogs: OutboundLogEntry[] = [];
    setState((prev) => ({
      ...prev,
      prospects: prev.prospects.map((p) => {
        if (!idSet.has(p.id)) return p;
        const enriched = enrichProspectRecord(p);
        newLogs.push(
          addLog({
            prospectId: p.id,
            prospectName: p.fullName,
            company: p.company,
            action: `Enriched profile (${enriched.enrichmentStatus} · ${enriched.icpTier})`,
            channel: 'Enrichment',
          })
        );
        return enriched;
      }),
      logs: [...newLogs, ...prev.logs].slice(0, 60),
    }));
    flash(`Enriched ${ids.length} prospect${ids.length === 1 ? '' : 's'} with domain, email pattern, ICP tier & switch angle.`);
  }

  function handleEnrollIds(ids: string[], seqId: string) {
    const seq = state.sequences.find((s) => s.id === seqId);
    if (!seq || ids.length === 0) return;
    const idSet = new Set(ids);
    const newLogs: OutboundLogEntry[] = [];
    setState((prev) => ({
      ...prev,
      prospects: prev.prospects.map((p) => {
        if (!idSet.has(p.id)) return p;
        newLogs.push(
          addLog({
            prospectId: p.id,
            prospectName: p.fullName,
            company: p.company,
            action: `Enrolled in "${seq.name}"`,
            channel: seq.steps[0]?.channel ?? 'Email',
          })
        );
        return {
          ...p,
          sequenceId: seq.id,
          sequenceStepIndex: 0,
          status: p.status === 'Pushed to CRM' ? p.status : 'In Sequence',
        };
      }),
      logs: [...newLogs, ...prev.logs].slice(0, 60),
    }));
    setSelectedIds([]);
    flash(`Enrolled ${ids.length} prospect${ids.length === 1 ? '' : 's'} in ${seq.name}.`);
  }

  function handlePushToCrm(prospect: OutboundProspect) {
    const enriched =
      prospect.enrichmentStatus === 'Raw' ? enrichProspectRecord(prospect) : prospect;
    const result = pushProspectToCrm(enriched, currentUserName);
    setState((prev) => ({
      ...prev,
      prospects: prev.prospects.map((p) =>
        p.id === prospect.id
          ? {
              ...enriched,
              status: 'Pushed to CRM',
              crmDealId: result.dealId,
              lastTouchedAt: todayIso(),
            }
          : p
      ),
      logs: [
        addLog({
          prospectId: prospect.id,
          prospectName: prospect.fullName,
          company: prospect.company,
          action: `Pushed to B2B Sales CRM (${result.companyCreated ? 'new company' : 'matched company'} · deal ${result.dealId})`,
          channel: 'CRM',
        }),
        ...prev.logs,
      ].slice(0, 60),
    }));
    flash(`Pushed ${prospect.company} (${prospect.fullName}) into B2B Sales CRM.`);
  }

  function handleUpdateProspect(id: string, patch: Partial<OutboundProspect>) {
    setState((prev) => ({
      ...prev,
      prospects: prev.prospects.map((p) => {
        if (p.id !== id) return p;
        const next = { ...p, ...patch };
        next.icpTier = computeIcpTier(next);
        return next;
      }),
    }));
  }

  function handleDeleteProspect(id: string) {
    setState((prev) => ({
      ...prev,
      prospects: prev.prospects.filter((p) => p.id !== id),
    }));
    setSelectedIds((prev) => prev.filter((item) => item !== id));
    if (inspectedId === id) setInspectedId(null);
    flash('Removed prospect from outbound list.');
  }

  function handleAdvanceStep(prospect: OutboundProspect, seq: OutboundSequence, step: OutboundSequenceStep) {
    const nextIdx = prospect.sequenceStepIndex + 1;
    const finished = nextIdx >= seq.steps.length;
    setState((prev) => ({
      ...prev,
      prospects: prev.prospects.map((p) =>
        p.id === prospect.id
          ? {
              ...p,
              sequenceStepIndex: finished ? p.sequenceStepIndex : nextIdx,
              status: finished ? 'New' : 'In Sequence',
              sequenceId: finished ? undefined : p.sequenceId,
              lastTouchedAt: todayIso(),
            }
          : p
      ),
      logs: [
        addLog({
          prospectId: prospect.id,
          prospectName: prospect.fullName,
          company: prospect.company,
          action: finished
            ? `Completed final step (${step.label}) of "${seq.name}"`
            : `Logged step ${prospect.sequenceStepIndex + 1} (${step.channel}: ${step.label})`,
          channel: step.channel,
        }),
        ...prev.logs,
      ].slice(0, 60),
    }));
    flash(
      finished
        ? `${prospect.fullName} completed all steps in ${seq.name}.`
        : `Logged ${step.channel} touch for ${prospect.fullName} & queued next step.`
    );
  }

  async function handleCopyText(key: string, text: string) {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      window.setTimeout(() => setCopiedKey(null), 2000);
    } catch {
      // Clipboard blocked in restricted contexts
    }
  }

  function handleAddProspect(e: FormEvent) {
    e.preventDefault();
    if (!pCompany.trim() || !pName.trim()) return;
    const unitsNum = Number.parseInt(pUnits.replace(/[^0-9]/g, ''), 10) || 0;
    let draft: OutboundProspect = {
      id: `ob-${Date.now()}`,
      fullName: pName.trim(),
      title: pTitle.trim() || 'Operations Director',
      company: pCompany.trim(),
      domain: pDomain.trim(),
      email: pEmail.trim(),
      phone: pPhone.trim(),
      state: pState.trim().toUpperCase().slice(0, 2),
      linkedinUrl: '',
      estimatedUnits: unitsNum,
      employeeRange: '',
      programs: [pProgram],
      currentTechStack: pStack,
      buyingSignal: pSignal.trim(),
      targetProduct: pProduct,
      enrichmentStatus: 'Raw',
      emailVerified: pEmail.includes('@') ? 'Verified' : 'Missing',
      icpTier: 'Tier B',
      status: 'New',
      sequenceStepIndex: 0,
      ownerRep: currentUserName,
      estimatedDealUsd: unitsNum > 0 ? Math.max(12000, unitsNum * 32) : 20000,
      notes: '',
    };
    if (pAutoEnrich) draft = enrichProspectRecord(draft);

    setState((prev) => ({
      ...prev,
      prospects: [draft, ...prev.prospects],
      logs: [
        addLog({
          prospectId: draft.id,
          prospectName: draft.fullName,
          company: draft.company,
          action: pAutoEnrich
            ? `Added & auto-enriched (${draft.icpTier})`
            : 'Added raw prospect',
          channel: 'Enrichment',
        }),
        ...prev.logs,
      ].slice(0, 60),
    }));
    setPName('');
    setPTitle('');
    setPCompany('');
    setPDomain('');
    setPEmail('');
    setPPhone('');
    setPSignal('');
    setAddModalOpen(false);
    flash(`Added ${draft.company}${pAutoEnrich ? ' (enriched automatically)' : ''}.`);
  }

  function handleCsvFileUpload(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') setCsvText(reader.result);
    };
    reader.readAsText(file);
  }

  function handleImportCsv(e: FormEvent) {
    e.preventDefault();
    const imported = parseProspectsCsv(csvText, currentUserName, csvProduct);
    if (imported.length === 0) {
      flash('No valid prospect rows found. Include at least Name and Company columns.');
      return;
    }
    setState((prev) => ({
      ...prev,
      prospects: [...imported, ...prev.prospects],
      logs: [
        addLog({
          prospectId: imported[0].id,
          prospectName: `${imported.length} contacts`,
          company: 'CSV Import',
          action: `Imported ${imported.length} raw prospects ready for enrichment`,
          channel: 'Enrichment',
        }),
        ...prev.logs,
      ].slice(0, 60),
    }));
    setCsvText('');
    setCsvModalOpen(false);
    flash(`Imported ${imported.length} prospects. Click "Enrich All Raw" to enrich them.`);
  }

  function handleCreateSequence(e: FormEvent) {
    e.preventDefault();
    if (!seqName.trim()) return;
    const newSeq: OutboundSequence = {
      id: `seq-${Date.now()}`,
      name: seqName.trim(),
      targetProduct: seqProduct,
      description: seqDesc.trim() || 'Custom outbound sales sequence.',
      steps: [
        {
          id: `st-${Date.now()}-1`,
          dayOffset: 1,
          channel: 'Email',
          label: 'Opening Touch',
          subject: 'Quick idea for {{Company}}',
          body: 'Hi {{FirstName}},\n\nNoticed {{BuyingSignal}} at {{Company}}. Happy to walk through how {{Sender}} helps teams replace {{TechStack}} add-ons.\n\nOpen to a quick chat?\n\nBest,\n{{Sender}}',
        },
      ],
    };
    setState((prev) => ({
      ...prev,
      sequences: [...prev.sequences, newSeq],
    }));
    setSelectedSequenceId(newSeq.id);
    setEnrollSeqId(newSeq.id);
    setSeqName('');
    setSeqDesc('');
    setNewSeqOpen(false);
    flash(`Created sequence "${newSeq.name}".`);
  }

  function handleAddStep(e: FormEvent) {
    e.preventDefault();
    if (!activeSequence || !stepLabel.trim() || !stepBody.trim()) return;
    const dayOffset = Math.max(1, Number.parseInt(stepDay, 10) || 1);
    const step: OutboundSequenceStep = {
      id: `st-${Date.now()}`,
      dayOffset,
      channel: stepChannel,
      label: stepLabel.trim(),
      subject: stepChannel === 'Email' ? stepSubject.trim() || `Follow-up for {{Company}}` : undefined,
      body: stepBody.trim(),
    };
    setState((prev) => ({
      ...prev,
      sequences: prev.sequences.map((seq) =>
        seq.id === activeSequence.id
          ? { ...seq, steps: [...seq.steps, step].sort((a, b) => a.dayOffset - b.dayOffset) }
          : seq
      ),
    }));
    setStepLabel('');
    setStepSubject('');
    setStepBody('');
    flash(`Added Day ${dayOffset} ${stepChannel} step to ${activeSequence.name}.`);
  }

  function handleRemoveStep(seqId: string, stepId: string) {
    setState((prev) => ({
      ...prev,
      sequences: prev.sequences.map((seq) =>
        seq.id === seqId
          ? { ...seq, steps: seq.steps.filter((st) => st.id !== stepId) }
          : seq
      ),
    }));
  }

  function handleExportEnrichedCsv() {
    const headers = [
      'Full Name',
      'Title',
      'Company',
      'Domain',
      'Email',
      'Email Status',
      'Phone',
      'State',
      'Est. Units',
      'Employee Range',
      'Programs',
      'Current Tech Stack',
      'Buying Signal',
      'Target Product',
      'Enrichment Status',
      'ICP Tier',
      'Status',
      'Owner Rep',
      'CRM Deal ID',
      'Notes',
    ];
    const rows = filteredProspects.map((p) => [
      p.fullName,
      p.title,
      p.company,
      p.domain,
      p.email,
      p.emailVerified,
      p.phone,
      p.state,
      String(p.estimatedUnits),
      p.employeeRange,
      p.programs.join('; '),
      p.currentTechStack,
      p.buyingSignal,
      p.targetProduct,
      p.enrichmentStatus,
      p.icpTier,
      p.status,
      p.ownerRep,
      p.crmDealId ?? '',
      p.notes,
    ]);
    onExportCsv('Rollero_Outbound_Enriched_Prospects.csv', headers, rows);
    flash(`Exported ${rows.length} enriched prospect records.`);
  }

  const rawCount = state.prospects.filter((p) => p.enrichmentStatus === 'Raw').length;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div>
          <h2 className="font-display text-xl sm:text-2xl font-bold tracking-tight text-slate-900">
            Outbound Sales &amp; Lead Enrichment
          </h2>
          <p className="text-xs text-slate-500 mt-1 max-w-2xl">
            Build target lists, run rule-based firmographic enrichment &amp; ICP scoring, execute
            multi-step outreach sequences, and push qualified leads straight into B2B Sales CRM.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setCsvModalOpen(true)}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-md whitespace-nowrap cursor-pointer"
          >
            <Upload className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Import CSV</span>
          </button>
          <button
            type="button"
            onClick={handleExportEnrichedCsv}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-md whitespace-nowrap cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Export CSV</span>
          </button>
          <button
            type="button"
            onClick={() => setAddModalOpen(true)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-white bg-blue-700 hover:bg-blue-800 rounded-md whitespace-nowrap cursor-pointer"
          >
            <UserPlus className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Add Prospect</span>
          </button>
        </div>
      </div>

      {notice && (
        <div className="px-4 py-2.5 bg-blue-50 border border-blue-200 rounded-md flex items-center justify-between gap-2 text-xs text-blue-900">
          <span>{notice}</span>
          <button
            type="button"
            onClick={() => setNotice(null)}
            className="text-blue-700 hover:text-blue-900 cursor-pointer"
            aria-label="Dismiss message"
          >
            <X className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
        </div>
      )}

      {/* KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 bg-white border border-slate-200 rounded-lg divide-y lg:divide-y-0 sm:divide-x divide-slate-200">
        <div className="p-4">
          <div className="text-[11px] font-medium text-slate-500">Total Outbound Prospects</div>
          <div className="font-mono text-2xl font-semibold text-slate-900 mt-1 tabular-nums">
            {kpis.total}
          </div>
          <div className="text-[11px] text-slate-500 mt-0.5 tabular-nums">
            {rawCount} raw needing enrichment
          </div>
        </div>
        <div className="p-4">
          <div className="text-[11px] font-medium text-slate-500">Enriched / Verified</div>
          <div className="font-mono text-2xl font-semibold text-emerald-700 mt-1 tabular-nums">
            {kpis.enriched} / {kpis.total}
          </div>
          <div className="text-[11px] text-slate-500 mt-0.5 tabular-nums">
            {kpis.verified} verified corporate emails
          </div>
        </div>
        <div className="p-4">
          <div className="text-[11px] font-medium text-slate-500">Active in Sequences</div>
          <div className="font-mono text-2xl font-semibold text-blue-700 mt-1 tabular-nums">
            {kpis.inSeq}
          </div>
          <div className="text-[11px] text-slate-500 mt-0.5 tabular-nums">
            {queueItems.length} due outreach touches
          </div>
        </div>
        <div className="p-4">
          <div className="text-[11px] font-medium text-slate-500">Pushed to B2B CRM</div>
          <div className="font-mono text-2xl font-semibold text-slate-900 mt-1 tabular-nums">
            {kpis.pushed}
          </div>
          <button
            type="button"
            onClick={() => onNavigateModule('sales-crm')}
            className="text-[11px] font-medium text-blue-700 hover:text-blue-800 mt-0.5 cursor-pointer"
          >
            Open B2B Sales CRM →
          </button>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-3">
        <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-md overflow-x-auto">
          {(
            [
              { id: 'prospects', label: `Prospects & Enrichment (${kpis.total})` },
              { id: 'queue', label: `Outreach Queue (${queueItems.length})` },
              { id: 'sequences', label: `Sequences (${state.sequences.length})` },
              { id: 'playbook', label: 'Enrichment Playbook' },
            ] as const
          ).map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setActiveTab(t.id)}
              className={`px-3 py-1.5 text-xs font-medium rounded-sm transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                activeTab === t.id
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={() => {
            setState(createInitialOutboundState());
            setSelectedIds([]);
            setInspectedId(null);
            flash('Restored initial demo prospects & sequences.');
          }}
          className="inline-flex items-center gap-1.5 text-xs text-slate-500 hover:text-slate-800 whitespace-nowrap cursor-pointer"
        >
          <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Reset Demo Data</span>
        </button>
      </div>

      {/* TAB 1: Prospects & Enrichment */}
      {activeTab === 'prospects' && (
        <div className="space-y-4">
          {/* Filter + Bulk Action bar */}
          <div className="bg-white border border-slate-200 rounded-lg p-3.5 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2 flex-1">
              <div className="relative min-w-[200px] flex-1 max-w-xs">
                <Search
                  className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2"
                  aria-hidden="true"
                />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search company, name, stack, signal..."
                  className="w-full pl-8 pr-3 py-1.5 text-xs bg-white border border-slate-300 rounded-md"
                />
              </div>

              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value as ProspectStatus | 'ALL')}
                className="px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded-md"
                aria-label="Filter by status"
              >
                <option value="ALL">All Statuses</option>
                {STATUS_OPTIONS.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>

              <select
                value={tierFilter}
                onChange={(e) =>
                  setTierFilter(e.target.value as 'ALL' | 'Tier A' | 'Tier B' | 'Tier C')
                }
                className="px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded-md"
                aria-label="Filter by ICP tier"
              >
                <option value="ALL">All Tiers</option>
                <option value="Tier A">Tier A</option>
                <option value="Tier B">Tier B</option>
                <option value="Tier C">Tier C</option>
              </select>

              <select
                value={productFilter}
                onChange={(e) => setProductFilter(e.target.value)}
                className="px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded-md"
                aria-label="Filter by product"
              >
                <option value="ALL">All Products</option>
                {CRM_PRODUCTS.map((p) => (
                  <option key={p} value={p}>
                    {p}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              {rawCount > 0 && (
                <button
                  type="button"
                  onClick={() =>
                    handleEnrichIds(
                      state.prospects
                        .filter((p) => p.enrichmentStatus === 'Raw')
                        .map((p) => p.id)
                    )
                  }
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-white bg-emerald-700 hover:bg-emerald-800 rounded-md whitespace-nowrap cursor-pointer"
                >
                  <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Enrich All Raw ({rawCount})</span>
                </button>
              )}

              {selectedIds.length > 0 && (
                <>
                  <button
                    type="button"
                    onClick={() => handleEnrichIds(selectedIds)}
                    className="px-2.5 py-1.5 text-xs font-medium text-slate-800 bg-slate-100 hover:bg-slate-200 rounded-md whitespace-nowrap cursor-pointer"
                  >
                    Enrich ({selectedIds.length})
                  </button>
                  <div className="inline-flex items-center gap-1">
                    <select
                      value={enrollSeqId}
                      onChange={(e) => setEnrollSeqId(e.target.value)}
                      className="px-2 py-1.5 text-xs bg-white border border-slate-300 rounded-md max-w-[170px]"
                      aria-label="Sequence to enroll selected prospects"
                    >
                      {state.sequences.map((seq) => (
                        <option key={seq.id} value={seq.id}>
                          {seq.name}
                        </option>
                      ))}
                    </select>
                    <button
                      type="button"
                      onClick={() => handleEnrollIds(selectedIds, enrollSeqId)}
                      className="px-2.5 py-1.5 text-xs font-medium text-white bg-blue-700 hover:bg-blue-800 rounded-md whitespace-nowrap cursor-pointer"
                    >
                      Enroll
                    </button>
                  </div>
                </>
              )}
            </div>
          </div>

          {/* High-Density Prospect Table */}
          <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-semibold text-slate-600">
                    <th className="py-3 px-3 w-8">
                      <input
                        type="checkbox"
                        checked={
                          filteredProspects.length > 0 &&
                          filteredProspects.every((p) => selectedIds.includes(p.id))
                        }
                        onChange={toggleSelectAllFiltered}
                        aria-label="Select all filtered prospects"
                      />
                    </th>
                    <th className="py-3 px-3">Contact &amp; Account</th>
                    <th className="py-3 px-3">Email &amp; Domain</th>
                    <th className="py-3 px-3 text-right">Units</th>
                    <th className="py-3 px-3">Current Stack</th>
                    <th className="py-3 px-3">Enrichment</th>
                    <th className="py-3 px-3">ICP</th>
                    <th className="py-3 px-3">Status</th>
                    <th className="py-3 px-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 text-xs">
                  {filteredProspects.length === 0 ? (
                    <tr>
                      <td colSpan={9} className="py-10 text-center text-slate-500">
                        No prospects match your current filters. Adjust filters or click{' '}
                        <button
                          type="button"
                          onClick={() => setAddModalOpen(true)}
                          className="text-blue-700 font-medium hover:underline cursor-pointer"
                        >
                          Add Prospect
                        </button>{' '}
                        or Import CSV.
                      </td>
                    </tr>
                  ) : (
                    filteredProspects.map((p) => (
                      <tr key={p.id} className="hover:bg-slate-50/80 transition-colors">
                        <td className="py-3 px-3">
                          <input
                            type="checkbox"
                            checked={selectedIds.includes(p.id)}
                            onChange={() => toggleSelect(p.id)}
                            aria-label={`Select ${p.fullName}`}
                          />
                        </td>
                        <td className="py-3 px-3">
                          <button
                            type="button"
                            onClick={() => setInspectedId(p.id)}
                            className="text-left group cursor-pointer"
                          >
                            <div className="font-semibold text-slate-900 group-hover:text-blue-700">
                              {p.fullName}
                            </div>
                            <div className="text-[11px] text-slate-500 truncate max-w-[230px]">
                              {p.title} · {p.company}
                            </div>
                          </button>
                        </td>
                        <td className="py-3 px-3">
                          <div className="font-mono text-[11px] text-slate-800 truncate max-w-[210px]">
                            {p.email || <span className="text-amber-700">Missing — click Enrich</span>}
                          </div>
                          <div className="text-[10px] text-slate-500">
                            {p.domain || 'No domain'} · {p.emailVerified}
                          </div>
                        </td>
                        <td className="py-3 px-3 text-right font-mono tabular-nums text-slate-800 whitespace-nowrap">
                          {p.estimatedUnits > 0 ? p.estimatedUnits.toLocaleString('en-US') : '—'}
                        </td>
                        <td className="py-3 px-3 text-slate-700 whitespace-nowrap">
                          {p.currentTechStack}
                        </td>
                        <td className="py-3 px-3 whitespace-nowrap">
                          <span className={`font-medium ${verifyClass(p.enrichmentStatus)}`}>
                            {p.enrichmentStatus}
                          </span>
                        </td>
                        <td className={`py-3 px-3 whitespace-nowrap ${tierClass(p.icpTier)}`}>
                          {p.icpTier}
                        </td>
                        <td className="py-3 px-3 whitespace-nowrap text-slate-700">{p.status}</td>
                        <td className="py-3 px-3 text-right whitespace-nowrap">
                          <div className="inline-flex items-center gap-1.5">
                            {p.enrichmentStatus === 'Raw' && (
                              <button
                                type="button"
                                onClick={() => handleEnrichIds([p.id])}
                                className="px-2 py-1 text-[11px] font-medium text-emerald-700 border border-emerald-200 bg-emerald-50 hover:bg-emerald-100 rounded-sm cursor-pointer"
                              >
                                Enrich
                              </button>
                            )}
                            {p.status === 'Pushed to CRM' ? (
                              <button
                                type="button"
                                onClick={() => onNavigateModule('sales-crm')}
                                className="px-2 py-1 text-[11px] font-medium text-blue-700 hover:underline cursor-pointer"
                              >
                                View CRM
                              </button>
                            ) : (
                              <button
                                type="button"
                                onClick={() => handlePushToCrm(p)}
                                className="px-2 py-1 text-[11px] font-medium text-blue-700 border border-blue-200 bg-blue-50 hover:bg-blue-100 rounded-sm cursor-pointer"
                              >
                                Push CRM
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: Outreach Queue */}
      {activeTab === 'queue' && (
        <div className="space-y-4">
          {queueItems.length === 0 ? (
            <div className="bg-white border border-slate-200 rounded-lg p-10 text-center space-y-2">
              <div className="text-sm font-semibold text-slate-900">Your outreach queue is clear</div>
              <p className="text-xs text-slate-500">
                Select prospects in the Prospects &amp; Enrichment tab and click Enroll to queue
                multi-step email, call, and LinkedIn touches.
              </p>
              <button
                type="button"
                onClick={() => setActiveTab('prospects')}
                className="mt-2 px-4 py-2 text-xs font-medium text-white bg-blue-700 hover:bg-blue-800 rounded-md cursor-pointer"
              >
                Browse Prospects
              </button>
            </div>
          ) : (
            queueItems.map(({ prospect, sequence, step }) => {
              const renderedSubject = step.subject
                ? renderSequenceTemplate(step.subject, prospect, currentUserName)
                : '';
              const renderedBody = renderSequenceTemplate(step.body, prospect, currentUserName);
              const copyId = `${prospect.id}-${step.id}`;
              const mailHref =
                prospect.email && step.channel === 'Email'
                  ? `mailto:${encodeURIComponent(prospect.email)}?subject=${encodeURIComponent(
                      renderedSubject
                    )}&body=${encodeURIComponent(renderedBody)}`
                  : null;

              return (
                <div
                  key={copyId}
                  className="bg-white border border-slate-200 rounded-lg p-5 space-y-4"
                >
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-200">
                    <div>
                      <div className="text-xs text-slate-500">
                        {sequence.name} · Day {step.dayOffset} · Step{' '}
                        {prospect.sequenceStepIndex + 1} of {sequence.steps.length} ·{' '}
                        <span className="font-semibold text-slate-900">{step.channel}</span>
                      </div>
                      <div className="text-sm font-bold text-slate-900 mt-0.5">
                        {prospect.fullName} — {prospect.company}{' '}
                        <span className={`text-xs ml-1.5 ${tierClass(prospect.icpTier)}`}>
                          {prospect.icpTier}
                        </span>
                      </div>
                      <div className="text-xs text-slate-500 mt-0.5">
                        {prospect.email || 'No email on file'} · {prospect.currentTechStack} ·{' '}
                        {prospect.buyingSignal || 'No buying signal recorded'}
                      </div>
                    </div>
                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() =>
                          void handleCopyText(
                            copyId,
                            renderedSubject ? `Subject: ${renderedSubject}\n\n${renderedBody}` : renderedBody
                          )
                        }
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-md cursor-pointer"
                      >
                        {copiedKey === copyId ? (
                          <Check className="w-3.5 h-3.5 text-emerald-700" aria-hidden="true" />
                        ) : (
                          <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                        )}
                        <span>{copiedKey === copyId ? 'Copied' : 'Copy Draft'}</span>
                      </button>

                      {mailHref && (
                        <a
                          href={mailHref}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-md"
                        >
                          <Mail className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>Open Email</span>
                        </a>
                      )}

                      <button
                        type="button"
                        onClick={() => handleAdvanceStep(prospect, sequence, step)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-white bg-slate-900 hover:bg-slate-800 rounded-md cursor-pointer"
                      >
                        <Send className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Log Done &amp; Advance</span>
                      </button>
                    </div>
                  </div>

                  <div className="bg-slate-50 border border-slate-200 rounded-md p-3.5 space-y-1.5 text-xs">
                    {renderedSubject && (
                      <div className="font-semibold text-slate-900">
                        Subject: {renderedSubject}
                      </div>
                    )}
                    <pre className="whitespace-pre-wrap font-sans text-slate-700 leading-relaxed">
                      {renderedBody}
                    </pre>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <div className="flex items-center gap-3">
                      <button
                        type="button"
                        onClick={() => {
                          handleUpdateProspect(prospect.id, { status: 'Replied' });
                          flash(`Marked ${prospect.fullName} as Replied.`);
                        }}
                        className="font-medium text-emerald-700 hover:underline cursor-pointer"
                      >
                        Mark Replied
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          handleUpdateProspect(prospect.id, { status: 'Meeting Booked' });
                          handlePushToCrm({ ...prospect, status: 'Meeting Booked' });
                        }}
                        className="font-medium text-blue-700 hover:underline cursor-pointer"
                      >
                        Book Meeting &amp; Push to CRM →
                      </button>
                    </div>
                    <span className="text-slate-500">
                      Assigned: {prospect.ownerRep}
                    </span>
                  </div>
                </div>
              );
            })
          )}
        </div>
      )}

      {/* TAB 3: Sequences Builder */}
      {activeTab === 'sequences' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-4 space-y-3">
            <button
              type="button"
              onClick={() => setNewSeqOpen(true)}
              className="w-full inline-flex items-center justify-center gap-1.5 px-3.5 py-2 text-xs font-medium text-white bg-blue-700 hover:bg-blue-800 rounded-md cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" aria-hidden="true" />
              <span>New Sequence</span>
            </button>

            <div className="bg-white border border-slate-200 rounded-lg divide-y divide-slate-200 overflow-hidden">
              {state.sequences.map((seq) => {
                const selected = seq.id === activeSequence?.id;
                const enrolledCount = state.prospects.filter(
                  (p) => p.sequenceId === seq.id && p.status === 'In Sequence'
                ).length;
                return (
                  <button
                    key={seq.id}
                    type="button"
                    onClick={() => setSelectedSequenceId(seq.id)}
                    className={`w-full text-left p-4 transition-colors cursor-pointer ${
                      selected ? 'bg-slate-900 text-white' : 'bg-white hover:bg-slate-50'
                    }`}
                  >
                    <div className="text-xs font-semibold">{seq.name}</div>
                    <div
                      className={`text-[11px] mt-1 ${
                        selected ? 'text-slate-300' : 'text-slate-500'
                      }`}
                    >
                      {seq.targetProduct} · {seq.steps.length} steps · {enrolledCount} active
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="lg:col-span-8 space-y-4">
            {activeSequence && (
              <div className="bg-white border border-slate-200 rounded-lg p-5 space-y-5">
                <div className="border-b border-slate-200 pb-4">
                  <div className="text-xs text-blue-700 font-medium">
                    {activeSequence.targetProduct}
                  </div>
                  <h3 className="font-display text-lg font-bold text-slate-900 mt-0.5">
                    {activeSequence.name}
                  </h3>
                  <p className="text-xs text-slate-600 mt-1">{activeSequence.description}</p>
                  <div className="text-[11px] text-slate-500 mt-2">
                    Merge tags supported: <code className="font-mono">{'{{FirstName}}'}</code> ·{' '}
                    <code className="font-mono">{'{{Company}}'}</code> ·{' '}
                    <code className="font-mono">{'{{Units}}'}</code> ·{' '}
                    <code className="font-mono">{'{{TechStack}}'}</code> ·{' '}
                    <code className="font-mono">{'{{Programs}}'}</code> ·{' '}
                    <code className="font-mono">{'{{BuyingSignal}}'}</code> ·{' '}
                    <code className="font-mono">{'{{SwitchAngle}}'}</code>
                  </div>
                </div>

                <div className="space-y-3">
                  {activeSequence.steps.map((st, idx) => (
                    <div
                      key={st.id}
                      className="border border-slate-200 rounded-md p-4 bg-slate-50/70 space-y-2"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="text-xs font-semibold text-slate-900">
                          Step {idx + 1} · Day {st.dayOffset} · {st.channel} — {st.label}
                        </div>
                        <button
                          type="button"
                          onClick={() => handleRemoveStep(activeSequence.id, st.id)}
                          className="text-slate-400 hover:text-red-600 cursor-pointer"
                          aria-label={`Remove ${st.label}`}
                        >
                          <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                        </button>
                      </div>
                      {st.subject && (
                        <div className="text-[11px] font-medium text-slate-700">
                          Subject: {st.subject}
                        </div>
                      )}
                      <pre className="whitespace-pre-wrap font-sans text-xs text-slate-600 leading-relaxed">
                        {st.body}
                      </pre>
                    </div>
                  ))}
                </div>

                <form
                  onSubmit={handleAddStep}
                  className="border-t border-slate-200 pt-4 space-y-3"
                >
                  <div className="text-xs font-semibold text-slate-900">Add Sequence Step</div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                    <input
                      type="number"
                      min="1"
                      value={stepDay}
                      onChange={(e) => setStepDay(e.target.value)}
                      placeholder="Day offset"
                      className="px-3 py-1.5 text-xs bg-white border border-slate-300 rounded-md"
                    />
                    <select
                      value={stepChannel}
                      onChange={(e) => setStepChannel(e.target.value as SequenceChannel)}
                      className="px-3 py-1.5 text-xs bg-white border border-slate-300 rounded-md"
                    >
                      <option value="Email">Email</option>
                      <option value="Call">Call</option>
                      <option value="LinkedIn">LinkedIn</option>
                    </select>
                    <input
                      type="text"
                      required
                      value={stepLabel}
                      onChange={(e) => setStepLabel(e.target.value)}
                      placeholder="Step label"
                      className="px-3 py-1.5 text-xs bg-white border border-slate-300 rounded-md"
                    />
                  </div>
                  {stepChannel === 'Email' && (
                    <input
                      type="text"
                      value={stepSubject}
                      onChange={(e) => setStepSubject(e.target.value)}
                      placeholder="Subject line (supports {{Company}}, {{TechStack}})"
                      className="w-full px-3 py-1.5 text-xs bg-white border border-slate-300 rounded-md"
                    />
                  )}
                  <textarea
                    required
                    rows={3}
                    value={stepBody}
                    onChange={(e) => setStepBody(e.target.value)}
                    placeholder="Message or call script..."
                    className="w-full px-3 py-2 text-xs bg-white border border-slate-300 rounded-md"
                  />
                  <button
                    type="submit"
                    className="px-4 py-2 text-xs font-medium text-white bg-slate-900 hover:bg-slate-800 rounded-md cursor-pointer"
                  >
                    Add Step
                  </button>
                </form>
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 4: Enrichment Playbook & Logs */}
      {activeTab === 'playbook' && (
        <div className="space-y-6">
          <div className="bg-white border border-slate-200 rounded-lg p-5 space-y-3">
            <div className="flex items-center gap-2 text-sm font-bold text-slate-900">
              <BookOpen className="w-4 h-4 text-blue-700" aria-hidden="true" />
              <span>How Rule-Based Lead Enrichment &amp; ICP Scoring Work</span>
            </div>
            <p className="text-xs text-slate-600 leading-relaxed max-w-3xl">
              Clicking <strong>Enrich</strong> runs deterministic in-app rules directly inside
              Rollero OS (no external paid data subscription required): infers missing corporate
              domains and email patterns, flags personal webmail addresses as unverified, estimates
              team size from unit count, attaches the matched competitor switching angle, and scores
              each lead into <strong>Tier A</strong>, <strong>Tier B</strong>, or{' '}
              <strong>Tier C</strong> based on units, verified email, program fit, and active buying
              signals.
            </p>
          </div>

          <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
            <div className="px-5 py-3.5 border-b border-slate-200 font-semibold text-sm text-slate-900">
              Competitor Switching Battlecards (Injected Automatically Into Sequences)
            </div>
            <div className="divide-y divide-slate-200">
              {TECH_STACK_BATTLECARDS.map((b) => (
                <div
                  key={b.stack}
                  className="p-4 grid grid-cols-1 md:grid-cols-12 gap-3 text-xs items-start"
                >
                  <div className="md:col-span-3 font-semibold text-slate-900">{b.stack}</div>
                  <div className="md:col-span-4 text-slate-600">{b.painAngle}</div>
                  <div className="md:col-span-5 text-blue-800 font-medium">{b.switchingHook}</div>
                </div>
              ))}
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
            <div className="px-5 py-3.5 border-b border-slate-200 font-semibold text-sm text-slate-900">
              Recent Outbound Activity Log
            </div>
            <div className="divide-y divide-slate-200 text-xs">
              {state.logs.length === 0 ? (
                <div className="p-6 text-slate-500 text-center">No outbound activity logged yet.</div>
              ) : (
                state.logs.slice(0, 15).map((log) => (
                  <div
                    key={log.id}
                    className="px-5 py-3 flex flex-wrap items-center justify-between gap-2"
                  >
                    <div>
                      <span className="font-semibold text-slate-900">{log.prospectName}</span>{' '}
                      <span className="text-slate-500">({log.company})</span> — {log.action}
                    </div>
                    <div className="text-[11px] font-mono text-slate-500 tabular-nums">
                      {log.channel} · {log.actor} · {log.date}
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* Slide-over Prospect Inspector Drawer */}
      {inspectedProspect && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/40 flex justify-end"
          role="dialog"
          aria-modal="true"
          aria-label="Inspect and enrich prospect"
        >
          <div className="bg-white w-full max-w-lg h-full shadow-2xl flex flex-col border-l border-slate-200">
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between gap-3">
              <div>
                <div className="text-xs text-slate-500">
                  {inspectedProspect.enrichmentStatus} · {inspectedProspect.icpTier}
                </div>
                <h3 className="font-display text-lg font-bold text-slate-900">
                  {inspectedProspect.fullName}
                </h3>
                <div className="text-xs text-slate-600">{inspectedProspect.company}</div>
              </div>
              <button
                type="button"
                onClick={() => setInspectedId(null)}
                className="p-1.5 text-slate-500 hover:text-slate-900 cursor-pointer"
                aria-label="Close drawer"
              >
                <X className="w-5 h-5" aria-hidden="true" />
              </button>
            </div>

            <div className="p-6 space-y-4 overflow-y-auto flex-1 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-medium text-slate-700 mb-1">Domain</label>
                  <input
                    type="text"
                    value={inspectedProspect.domain}
                    onChange={(e) =>
                      handleUpdateProspect(inspectedProspect.id, { domain: e.target.value })
                    }
                    className="w-full px-2.5 py-1.5 border border-slate-300 rounded-md"
                  />
                </div>
                <div>
                  <label className="block font-medium text-slate-700 mb-1">Email</label>
                  <input
                    type="text"
                    value={inspectedProspect.email}
                    onChange={(e) =>
                      handleUpdateProspect(inspectedProspect.id, {
                        email: e.target.value,
                        emailVerified: e.target.value.includes('@') ? 'Verified' : 'Missing',
                      })
                    }
                    className="w-full px-2.5 py-1.5 border border-slate-300 rounded-md"
                  />
                </div>
                <div>
                  <label className="block font-medium text-slate-700 mb-1">Phone</label>
                  <input
                    type="text"
                    value={inspectedProspect.phone}
                    onChange={(e) =>
                      handleUpdateProspect(inspectedProspect.id, { phone: e.target.value })
                    }
                    className="w-full px-2.5 py-1.5 border border-slate-300 rounded-md"
                  />
                </div>
                <div>
                  <label className="block font-medium text-slate-700 mb-1">Est. Units</label>
                  <input
                    type="number"
                    value={inspectedProspect.estimatedUnits}
                    onChange={(e) =>
                      handleUpdateProspect(inspectedProspect.id, {
                        estimatedUnits: Number.parseInt(e.target.value, 10) || 0,
                      })
                    }
                    className="w-full px-2.5 py-1.5 border border-slate-300 rounded-md font-mono"
                  />
                </div>
                <div>
                  <label className="block font-medium text-slate-700 mb-1">Tech Stack</label>
                  <select
                    value={inspectedProspect.currentTechStack}
                    onChange={(e) =>
                      handleUpdateProspect(inspectedProspect.id, {
                        currentTechStack: e.target.value,
                      })
                    }
                    className="w-full px-2.5 py-1.5 border border-slate-300 rounded-md bg-white"
                  >
                    {TECH_STACK_BATTLECARDS.map((b) => (
                      <option key={b.stack} value={b.stack}>
                        {b.stack}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block font-medium text-slate-700 mb-1">Owner Rep</label>
                  <select
                    value={inspectedProspect.ownerRep}
                    onChange={(e) =>
                      handleUpdateProspect(inspectedProspect.id, { ownerRep: e.target.value })
                    }
                    className="w-full px-2.5 py-1.5 border border-slate-300 rounded-md bg-white"
                  >
                    {CRM_REPS.map((r) => (
                      <option key={r} value={r}>
                        {r}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block font-medium text-slate-700 mb-1">Buying Signal</label>
                <input
                  type="text"
                  value={inspectedProspect.buyingSignal}
                  onChange={(e) =>
                    handleUpdateProspect(inspectedProspect.id, { buyingSignal: e.target.value })
                  }
                  className="w-full px-2.5 py-1.5 border border-slate-300 rounded-md"
                />
              </div>

              <div>
                <label className="block font-medium text-slate-700 mb-1">Status</label>
                <select
                  value={inspectedProspect.status}
                  onChange={(e) =>
                    handleUpdateProspect(inspectedProspect.id, {
                      status: e.target.value as ProspectStatus,
                    })
                  }
                  className="w-full px-2.5 py-1.5 border border-slate-300 rounded-md bg-white"
                >
                  {STATUS_OPTIONS.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block font-medium text-slate-700 mb-1">
                  Enrichment &amp; Outreach Notes
                </label>
                <textarea
                  rows={3}
                  value={inspectedProspect.notes}
                  onChange={(e) =>
                    handleUpdateProspect(inspectedProspect.id, { notes: e.target.value })
                  }
                  className="w-full px-2.5 py-2 border border-slate-300 rounded-md"
                />
              </div>

              {inspectedProspect.phone && (
                <a
                  href={`tel:${inspectedProspect.phone}`}
                  className="inline-flex items-center gap-1.5 text-blue-700 font-medium hover:underline"
                >
                  <Phone className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Call {inspectedProspect.phone}</span>
                </a>
              )}

              {inspectedProspect.crmDealId && (
                <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-md flex items-center justify-between gap-2 text-emerald-900">
                  <div className="flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <span>Synced to B2B CRM ({inspectedProspect.crmDealId})</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => onNavigateModule('sales-crm')}
                    className="inline-flex items-center gap-1 font-semibold hover:underline cursor-pointer"
                  >
                    <span>Open</span>
                    <ExternalLink className="w-3 h-3" aria-hidden="true" />
                  </button>
                </div>
              )}
            </div>

            <div className="px-6 py-4 border-t border-slate-200 bg-slate-50 flex flex-wrap items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => handleDeleteProspect(inspectedProspect.id)}
                className="text-xs font-medium text-red-600 hover:underline cursor-pointer"
              >
                Delete Prospect
              </button>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => handleEnrichIds([inspectedProspect.id])}
                  className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-800 bg-white border border-slate-300 hover:bg-slate-100 rounded-md cursor-pointer"
                >
                  <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Re-Enrich</span>
                </button>
                <button
                  type="button"
                  onClick={() => handlePushToCrm(inspectedProspect)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-white bg-blue-700 hover:bg-blue-800 rounded-md cursor-pointer"
                >
                  <span>Push to B2B CRM</span>
                  <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Add Prospect Modal */}
      {addModalOpen && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/40 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
        >
          <form
            onSubmit={handleAddProspect}
            className="bg-white w-full max-w-lg rounded-lg border border-slate-200 shadow-2xl overflow-hidden"
          >
            <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
              <h3 className="font-display text-base font-bold text-slate-900">
                Add Outbound Prospect
              </h3>
              <button
                type="button"
                onClick={() => setAddModalOpen(false)}
                className="text-slate-500 hover:text-slate-900 cursor-pointer"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
            <div className="p-5 grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <input
                type="text"
                required
                value={pName}
                onChange={(e) => setPName(e.target.value)}
                placeholder="Full name *"
                className="px-3 py-2 border border-slate-300 rounded-md"
              />
              <input
                type="text"
                value={pTitle}
                onChange={(e) => setPTitle(e.target.value)}
                placeholder="Title"
                className="px-3 py-2 border border-slate-300 rounded-md"
              />
              <input
                type="text"
                required
                value={pCompany}
                onChange={(e) => setPCompany(e.target.value)}
                placeholder="Company / Housing Authority *"
                className="px-3 py-2 border border-slate-300 rounded-md"
              />
              <input
                type="text"
                value={pDomain}
                onChange={(e) => setPDomain(e.target.value)}
                placeholder="Domain (optional)"
                className="px-3 py-2 border border-slate-300 rounded-md"
              />
              <input
                type="email"
                value={pEmail}
                onChange={(e) => setPEmail(e.target.value)}
                placeholder="Email (optional — auto-inferred)"
                className="px-3 py-2 border border-slate-300 rounded-md"
              />
              <input
                type="text"
                value={pPhone}
                onChange={(e) => setPPhone(e.target.value)}
                placeholder="Phone"
                className="px-3 py-2 border border-slate-300 rounded-md"
              />
              <input
                type="number"
                value={pUnits}
                onChange={(e) => setPUnits(e.target.value)}
                placeholder="Estimated units"
                className="px-3 py-2 border border-slate-300 rounded-md"
              />
              <input
                type="text"
                value={pState}
                onChange={(e) => setPState(e.target.value)}
                placeholder="State (e.g. CO)"
                className="px-3 py-2 border border-slate-300 rounded-md"
              />
              <select
                value={pStack}
                onChange={(e) => setPStack(e.target.value)}
                className="px-3 py-2 border border-slate-300 rounded-md bg-white"
              >
                {TECH_STACK_BATTLECARDS.map((b) => (
                  <option key={b.stack} value={b.stack}>
                    {b.stack}
                  </option>
                ))}
              </select>
              <select
                value={pProgram}
                onChange={(e) => setPProgram(e.target.value)}
                className="px-3 py-2 border border-slate-300 rounded-md bg-white"
              >
                {HOUSING_PROGRAM_OPTIONS.map((pg) => (
                  <option key={pg} value={pg}>
                    {pg}
                  </option>
                ))}
              </select>
              <select
                value={pProduct}
                onChange={(e) => setPProduct(e.target.value as CrmProduct)}
                className="px-3 py-2 border border-slate-300 rounded-md bg-white sm:col-span-2"
              >
                {CRM_PRODUCTS.map((pr) => (
                  <option key={pr} value={pr}>
                    Target: {pr}
                  </option>
                ))}
              </select>
              <input
                type="text"
                value={pSignal}
                onChange={(e) => setPSignal(e.target.value)}
                placeholder="Buying signal (e.g. MOR audit Q1, RFP open)"
                className="px-3 py-2 border border-slate-300 rounded-md sm:col-span-2"
              />
              <label className="sm:col-span-2 flex items-center gap-2 text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={pAutoEnrich}
                  onChange={(e) => setPAutoEnrich(e.target.checked)}
                />
                <span>Run rule-based enrichment &amp; ICP scoring immediately on save</span>
              </label>
            </div>
            <div className="px-5 py-3.5 bg-slate-50 border-t border-slate-200 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setAddModalOpen(false)}
                className="px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-200 rounded-md cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-2 text-xs font-medium text-white bg-blue-700 hover:bg-blue-800 rounded-md cursor-pointer"
              >
                Save Prospect
              </button>
            </div>
          </form>
        </div>
      )}

      {/* CSV Import Modal */}
      {csvModalOpen && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/40 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
        >
          <form
            onSubmit={handleImportCsv}
            className="bg-white w-full max-w-xl rounded-lg border border-slate-200 shadow-2xl overflow-hidden"
          >
            <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
              <h3 className="font-display text-base font-bold text-slate-900">
                Import Prospect List (CSV)
              </h3>
              <button
                type="button"
                onClick={() => setCsvModalOpen(false)}
                className="text-slate-500 hover:text-slate-900 cursor-pointer"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
            <div className="p-5 space-y-3 text-xs">
              <p className="text-slate-600">
                Expected columns:{' '}
                <code className="font-mono text-[11px]">
                  Full Name, Title, Company, Domain, Email, Units, Tech Stack, State, Signal
                </code>
              </p>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <input type="file" accept=".csv,text/csv" onChange={handleCsvFileUpload} />
                <select
                  value={csvProduct}
                  onChange={(e) => setCsvProduct(e.target.value as CrmProduct)}
                  className="px-2.5 py-1.5 border border-slate-300 rounded-md bg-white"
                >
                  {CRM_PRODUCTS.map((pr) => (
                    <option key={pr} value={pr}>
                      {pr}
                    </option>
                  ))}
                </select>
              </div>
              <textarea
                rows={6}
                required
                value={csvText}
                onChange={(e) => setCsvText(e.target.value)}
                placeholder={'Full Name,Title,Company,Domain,Email,Units,Tech Stack,State,Signal\n"Jordan Lee","VP Ops","Front Range Housing",frontrangehousing.org,,650,Yardi Voyager,CO,"RFP opening Q2"'}
                className="w-full px-3 py-2 border border-slate-300 rounded-md font-mono text-[11px]"
              />
            </div>
            <div className="px-5 py-3.5 bg-slate-50 border-t border-slate-200 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setCsvModalOpen(false)}
                className="px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-200 rounded-md cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-2 text-xs font-medium text-white bg-blue-700 hover:bg-blue-800 rounded-md cursor-pointer"
              >
                Import Prospects
              </button>
            </div>
          </form>
        </div>
      )}

      {/* New Sequence Modal */}
      {newSeqOpen && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/40 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
        >
          <form
            onSubmit={handleCreateSequence}
            className="bg-white w-full max-w-md rounded-lg border border-slate-200 shadow-2xl overflow-hidden"
          >
            <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
              <h3 className="font-display text-base font-bold text-slate-900">
                Create Outbound Sequence
              </h3>
              <button
                type="button"
                onClick={() => setNewSeqOpen(false)}
                className="text-slate-500 hover:text-slate-900 cursor-pointer"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
            <div className="p-5 space-y-3 text-xs">
              <input
                type="text"
                required
                value={seqName}
                onChange={(e) => setSeqName(e.target.value)}
                placeholder="Sequence name *"
                className="w-full px-3 py-2 border border-slate-300 rounded-md"
              />
              <select
                value={seqProduct}
                onChange={(e) => setSeqProduct(e.target.value as CrmProduct)}
                className="w-full px-3 py-2 border border-slate-300 rounded-md bg-white"
              >
                {CRM_PRODUCTS.map((pr) => (
                  <option key={pr} value={pr}>
                    {pr}
                  </option>
                ))}
              </select>
              <textarea
                rows={3}
                value={seqDesc}
                onChange={(e) => setSeqDesc(e.target.value)}
                placeholder="Target audience & goal..."
                className="w-full px-3 py-2 border border-slate-300 rounded-md"
              />
            </div>
            <div className="px-5 py-3.5 bg-slate-50 border-t border-slate-200 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setNewSeqOpen(false)}
                className="px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-200 rounded-md cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-2 text-xs font-medium text-white bg-blue-700 hover:bg-blue-800 rounded-md cursor-pointer"
              >
                Create Sequence
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
