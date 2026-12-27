import { ChangeEvent, FormEvent, useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Bot,
  CheckCircle2,
  Database,
  Download,
  ExternalLink,
  Eye,
  EyeOff,
  FilePlus2,
  FileText,
  Layers,
  Lock,
  Play,
  Plus,
  RotateCcw,
  Search,
  ShieldCheck,
  Sparkles,
  Upload,
  Workflow,
} from 'lucide-react';
import { OMNIFLOW_APP_URL, OMNIFLOW_REPO_URL } from '../../data/rolleroPortfolio';
import {
  buildTestClientCsv,
  buildTestClientJson,
  OMNIFLOW_TEST_CLIENTS,
  OmniFlowTestClient,
} from '../../data/omniFlowTestClients';
import {
  AgentQueryResult,
  buildAnalysisSummary,
  generateInjectedWorkflows,
  getCompliancePackDocuments,
  INDUSTRY_PROFILES,
  inferSchema,
  InjectedWorkflow,
  maskSensitiveValue,
  MigratedRecord,
  OmniFlowAuditEvent,
  OmniFlowIndustryId,
  parseCsvText,
  parseJsonRecords,
  RagDocument,
  recordsToCsv,
  runOmniFlowAgentQuery,
} from '../../utils/omniFlowEngine';

export interface OmniFlowStudioWorkspaceProps {
  accessLevel: 'level-1-staff' | 'level-2-client' | 'public-preview';
  userEmail: string;
  roleLabel: string;
  organizationName?: string;
  connectionStatus?: string;
  canApproveCompliance?: boolean;
  onOpenOnboarding?: () => void;
}

type StudioTab = 'connect' | 'mirror' | 'workflows' | 'rag' | 'audit';

interface PersistedStudioState {
  industry: OmniFlowIndustryId;
  sourceName: string;
  headers: string[];
  rows: MigratedRecord[];
  customRagDocs: RagDocument[];
  disabledDocIds: string[];
  workflows: InjectedWorkflow[];
  auditLog: OmniFlowAuditEvent[];
  maskPii: boolean;
}

const STORAGE_KEY = 'rollero_omniflow_studio_v1';

function makeEventId(): string {
  return `EVT-${Date.now().toString(36).toUpperCase()}-${Math.random().toString(36).slice(2, 5).toUpperCase()}`;
}

function nowLabel(): string {
  return new Date().toLocaleString('en-US', {
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}

function triggerDownload(filename: string, content: string, mime: string) {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

function createInitialState(industry: OmniFlowIndustryId): PersistedStudioState {
  const profile = INDUSTRY_PROFILES[industry];
  const parsed = parseCsvText(profile.sampleCsv);
  const schema = inferSchema(parsed.headers, parsed.rows, profile.piiPatterns);
  const packDocs = getCompliancePackDocuments(industry);
  const workflows = generateInjectedWorkflows(industry, schema, packDocs);
  return {
    industry,
    sourceName: profile.sampleAppName,
    headers: parsed.headers,
    rows: parsed.rows,
    customRagDocs: [],
    disabledDocIds: [],
    workflows,
    maskPii: true,
    auditLog: [
      {
        id: makeEventId(),
        timestamp: nowLabel(),
        kind: 'MIGRATION',
        actor: 'OmniFlow Analyzer',
        summary: `Loaded ${profile.sampleAppName} (${parsed.rows.length} records, ${parsed.headers.length} fields) with ${packDocs.length} ${profile.shortLabel} compliance RAG rules.`,
        verdict: 'PASS',
      },
    ],
  };
}

function loadSavedState(): PersistedStudioState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return createInitialState('healthcare');
    const parsed = JSON.parse(raw) as PersistedStudioState;
    if (
      !parsed ||
      !INDUSTRY_PROFILES[parsed.industry] ||
      !Array.isArray(parsed.headers) ||
      !Array.isArray(parsed.rows) ||
      parsed.rows.length === 0
    ) {
      return createInitialState('healthcare');
    }
    return parsed;
  } catch {
    return createInitialState('healthcare');
  }
}

export function OmniFlowStudioWorkspace({
  accessLevel,
  userEmail,
  roleLabel,
  organizationName,
  connectionStatus = 'Preview Ready',
  canApproveCompliance = true,
  onOpenOnboarding,
}: OmniFlowStudioWorkspaceProps) {
  const [state, setState] = useState<PersistedStudioState>(() => loadSavedState());
  const [activeTab, setActiveTab] = useState<StudioTab>('mirror');
  const [importError, setImportError] = useState<string | null>(null);
  const [importNotice, setImportNotice] = useState<string | null>(null);
  const [pasteMode, setPasteMode] = useState(false);
  const [pasteText, setPasteText] = useState('');
  const [pasteName, setPasteName] = useState('Imported Legacy Export');

  // Mirrored GUI state
  const [mirrorViewMode, setMirrorViewMode] = useState<'automated' | 'legacy'>('automated');
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [categoryFilter, setCategoryFilter] = useState<string>('ALL');
  const [selectedRowId, setSelectedRowId] = useState<string | null>(null);
  const [rowAgentResult, setRowAgentResult] = useState<AgentQueryResult | null>(null);

  // RAG Vault query + upload state
  const [ragQuery, setRagQuery] = useState('');
  const [ragResult, setRagResult] = useState<AgentQueryResult | null>(null);
  const [newDocTitle, setNewDocTitle] = useState('');
  const [newDocRuleCode, setNewDocRuleCode] = useState('');
  const [newDocKeywords, setNewDocKeywords] = useState('');
  const [newDocContent, setNewDocContent] = useState('');
  const [ragNotice, setRagNotice] = useState<string | null>(null);

  // Custom workflow form
  const [wfName, setWfName] = useState('');
  const [wfTriggerMatch, setWfTriggerMatch] = useState('');
  const [wfAction, setWfAction] = useState('');
  const [wfNeedsApproval, setWfNeedsApproval] = useState(true);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore quota errors
    }
  }, [state]);

  const profile = INDUSTRY_PROFILES[state.industry];

  const schema = useMemo(
    () => inferSchema(state.headers, state.rows, profile.piiPatterns),
    [state.headers, state.rows, profile.piiPatterns]
  );

  const allRagDocs = useMemo<RagDocument[]>(() => {
    const pack = getCompliancePackDocuments(state.industry).map((doc) => ({
      ...doc,
      enabled: !state.disabledDocIds.includes(doc.id),
    }));
    const custom = state.customRagDocs.map((doc) => ({
      ...doc,
      enabled: !state.disabledDocIds.includes(doc.id),
    }));
    return [...pack, ...custom];
  }, [state.industry, state.customRagDocs, state.disabledDocIds]);

  const summary = useMemo(
    () => buildAnalysisSummary(state.sourceName, schema, state.rows, state.workflows),
    [state.sourceName, schema, state.rows, state.workflows]
  );

  const statusOptions = useMemo(() => {
    if (!summary.statusField) return [];
    return Array.from(new Set(state.rows.map((r) => r[summary.statusField!] || '').filter(Boolean)));
  }, [state.rows, summary.statusField]);

  const categoryOptions = useMemo(() => {
    if (!summary.categoryField) return [];
    return Array.from(
      new Set(state.rows.map((r) => r[summary.categoryField!] || '').filter(Boolean))
    );
  }, [state.rows, summary.categoryField]);

  const filteredRows = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return state.rows.filter((row) => {
      if (summary.statusField && statusFilter !== 'ALL' && row[summary.statusField] !== statusFilter) {
        return false;
      }
      if (
        summary.categoryField &&
        categoryFilter !== 'ALL' &&
        row[summary.categoryField] !== categoryFilter
      ) {
        return false;
      }
      if (!q) return true;
      return state.headers.some((h) => (row[h] ?? '').toLowerCase().includes(q));
    });
  }, [state.rows, state.headers, summary.statusField, summary.categoryField, statusFilter, categoryFilter, searchQuery]);

  const selectedRow = useMemo(
    () => state.rows.find((r) => r.__rowId === selectedRowId) ?? null,
    [state.rows, selectedRowId]
  );

  function appendAudit(entry: Omit<OmniFlowAuditEvent, 'id' | 'timestamp'>) {
    const full: OmniFlowAuditEvent = {
      ...entry,
      id: makeEventId(),
      timestamp: nowLabel(),
    };
    setState((prev) => ({
      ...prev,
      auditLog: [full, ...prev.auditLog].slice(0, 60),
    }));
  }

  function applyImportedDataset(
    sourceName: string,
    headers: string[],
    rows: MigratedRecord[],
    nextIndustry: OmniFlowIndustryId = state.industry
  ) {
    const nextProfile = INDUSTRY_PROFILES[nextIndustry];
    const nextSchema = inferSchema(headers, rows, nextProfile.piiPatterns);
    const packDocs = getCompliancePackDocuments(nextIndustry);
    const nextWorkflows = generateInjectedWorkflows(nextIndustry, nextSchema, packDocs);
    const piiCount = nextSchema.filter((f) => f.piiSensitive).length;

    setState((prev) => ({
      ...prev,
      industry: nextIndustry,
      sourceName,
      headers,
      rows,
      workflows: nextWorkflows,
      auditLog: [
        {
          id: makeEventId(),
          timestamp: nowLabel(),
          kind: 'MIGRATION' as const,
          actor: userEmail || 'Workspace User',
          summary: `Analyzed "${sourceName}": imported ${rows.length} rows, inferred ${headers.length} fields (${piiCount} sensitive), injected ${nextWorkflows.length} workflows for ${nextProfile.shortLabel}.`,
          verdict: 'PASS' as const,
        },
        ...prev.auditLog,
      ].slice(0, 60),
    }));
    setStatusFilter('ALL');
    setCategoryFilter('ALL');
    setSelectedRowId(rows[0]?.__rowId ?? null);
    setRowAgentResult(null);
    setImportError(null);
    setImportNotice(
      `Mirrored GUI built from "${sourceName}" (${rows.length} records, ${piiCount} sensitive fields flagged).`
    );
  }

  function handleIndustrySwitch(nextIndustry: OmniFlowIndustryId) {
    const nextProfile = INDUSTRY_PROFILES[nextIndustry];
    const parsed = parseCsvText(nextProfile.sampleCsv);
    applyImportedDataset(nextProfile.sampleAppName, parsed.headers, parsed.rows, nextIndustry);
  }

  function applyTestClientState(client: OmniFlowTestClient) {
    const nextProfile = INDUSTRY_PROFILES[client.industry];
    const nextSchema = inferSchema(client.headers, client.rows, nextProfile.piiPatterns);
    const piiCount = nextSchema.filter((f) => f.piiSensitive).length;
    const customIds = new Set(client.customRagDocs.map((d) => d.id));
    const sourceLabel = `${client.name} (${client.yearsInBusiness}-Yr Archive)`;

    setState((prev) => ({
      ...prev,
      industry: client.industry,
      sourceName: sourceLabel,
      headers: client.headers,
      rows: client.rows,
      customRagDocs: [
        ...client.customRagDocs,
        ...prev.customRagDocs.filter((d) => !customIds.has(d.id)),
      ],
      disabledDocIds: prev.disabledDocIds.filter((id) => !customIds.has(id)),
      workflows: client.workflows,
      auditLog: [
        {
          id: makeEventId(),
          timestamp: nowLabel(),
          kind: 'MIGRATION' as const,
          actor: userEmail || 'Workspace User',
          summary: `Loaded synthetic test client "${client.name}" (${client.rows.length} rows, ${client.recordSpan}, ${piiCount} sensitive fields), injected ${client.workflows.length} workflows and ${client.customRagDocs.length} client RAG policies.`,
          verdict: 'PASS' as const,
        },
        ...prev.auditLog,
      ].slice(0, 60),
    }));

    setSearchQuery('');
    setStatusFilter('ALL');
    setCategoryFilter('ALL');
    setSelectedRowId(client.rows[0]?.__rowId ?? null);
    setRowAgentResult(null);
    setImportError(null);
    setImportNotice(
      `Loaded synthetic test client "${client.name}" (${client.rows.length} records, ${piiCount} sensitive fields, ${client.customRagDocs.length} custom policy RAG docs).`
    );

    return { nextProfile, nextSchema };
  }

  function handleLoadTestClient(client: OmniFlowTestClient) {
    applyTestClientState(client);
    setActiveTab('mirror');
  }

  function handleRunSuggestedPrompt(client: OmniFlowTestClient, prompt: string) {
    const { nextSchema } = applyTestClientState(client);
    const docs = [...getCompliancePackDocuments(client.industry), ...client.customRagDocs];
    const result = runOmniFlowAgentQuery({
      query: prompt,
      docs,
      rows: client.rows,
      schema: nextSchema,
      workflows: client.workflows,
      maskPii: state.maskPii,
    });
    setRagQuery(prompt);
    setRagResult(result);
    appendAudit({
      kind: result.compliance.verdict === 'HUMAN_REVIEW_REQUIRED' ? 'COMPLIANCE_GATE' : 'AGENT_QUERY',
      actor: userEmail || 'Workspace User',
      summary: `Test client prompt (${client.shortName}): "${prompt.slice(0, 60)}" → ${result.compliance.verdict}.`,
      verdict: result.compliance.verdict,
    });
    setActiveTab('rag');
  }

  function handleDownloadTestClient(client: OmniFlowTestClient, format: 'csv' | 'json') {
    if (format === 'csv') {
      triggerDownload(client.csvFilename, buildTestClientCsv(client), 'text/csv;charset=utf-8;');
    } else {
      triggerDownload(client.jsonFilename, buildTestClientJson(client), 'application/json');
    }
    appendAudit({
      kind: 'EXPORT',
      actor: userEmail || 'Workspace User',
      summary: `Downloaded synthetic test dataset "${client.name}" (${format.toUpperCase()}, ${client.rows.length} rows).`,
      verdict: 'PASS',
    });
  }

  async function handleDataFileUpload(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setImportError(null);
    setImportNotice(null);

    try {
      const text = await file.text();
      const parsed = file.name.toLowerCase().endsWith('.json')
        ? parseJsonRecords(text)
        : parseCsvText(text);
      if (parsed.headers.length === 0 || parsed.rows.length === 0) {
        setImportError('File did not contain header columns and data rows.');
        return;
      }
      applyImportedDataset(file.name, parsed.headers, parsed.rows);
      setActiveTab('mirror');
    } catch (err) {
      setImportError(
        err instanceof Error ? `Could not parse file: ${err.message}` : 'Unable to read uploaded file.'
      );
    } finally {
      e.target.value = '';
    }
  }

  function handlePasteImport(e: FormEvent) {
    e.preventDefault();
    setImportError(null);
    setImportNotice(null);
    const trimmed = pasteText.trim();
    if (!trimmed) {
      setImportError('Paste CSV rows (with header row) or a JSON array first.');
      return;
    }
    try {
      const parsed =
        trimmed.startsWith('[') || trimmed.startsWith('{')
          ? parseJsonRecords(trimmed)
          : parseCsvText(trimmed);
      if (parsed.headers.length === 0 || parsed.rows.length === 0) {
        setImportError('Could not find valid columns and records in pasted data.');
        return;
      }
      applyImportedDataset(pasteName.trim() || 'Pasted Legacy Export', parsed.headers, parsed.rows);
      setPasteMode(false);
      setPasteText('');
      setActiveTab('mirror');
    } catch (err) {
      setImportError(err instanceof Error ? `Parse error: ${err.message}` : 'Invalid CSV or JSON.');
    }
  }

  async function handleRagFileUpload(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const cleanContent = text.trim().slice(0, 6000);
      if (!cleanContent) return;
      const newDoc: RagDocument = {
        id: `rag-user-${Date.now().toString(36)}`,
        title: file.name,
        sourceType: 'uploaded-policy',
        industry: state.industry,
        ruleCode: `SOP-${Math.floor(100 + Math.random() * 899)}`,
        severity: 'INFO',
        content: cleanContent,
        enabled: true,
        addedAt: 'Today',
      };
      setState((prev) => ({
        ...prev,
        customRagDocs: [newDoc, ...prev.customRagDocs],
      }));
      appendAudit({
        kind: 'RAG_UPLOAD',
        actor: userEmail || 'Workspace User',
        summary: `Uploaded policy RAG file "${file.name}" (${cleanContent.length} chars) into ${profile.shortLabel} vault.`,
        verdict: 'PASS',
      });
      setRagNotice(`Added "${file.name}" to your active RAG vault.`);
    } finally {
      e.target.value = '';
    }
  }

  function handleAddCustomRagDoc(e: FormEvent) {
    e.preventDefault();
    if (!newDocTitle.trim() || !newDocContent.trim()) return;
    const kw = newDocKeywords
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    const doc: RagDocument = {
      id: `rag-user-${Date.now().toString(36)}`,
      title: newDocTitle.trim(),
      sourceType: 'uploaded-policy',
      industry: state.industry,
      ruleCode: newDocRuleCode.trim().toUpperCase() || `POL-${Math.floor(100 + Math.random() * 899)}`,
      severity: kw.length > 0 ? 'ESCALATE' : 'INFO',
      guardKeywords: kw.length > 0 ? kw : undefined,
      content: newDocContent.trim().slice(0, 4000),
      enabled: true,
      addedAt: 'Today',
    };
    setState((prev) => ({
      ...prev,
      customRagDocs: [doc, ...prev.customRagDocs],
    }));
    appendAudit({
      kind: 'RAG_UPLOAD',
      actor: userEmail || 'Workspace User',
      summary: `Created custom compliance RAG rule "${doc.title}" (${doc.ruleCode}).`,
      verdict: 'PASS',
    });
    setNewDocTitle('');
    setNewDocRuleCode('');
    setNewDocKeywords('');
    setNewDocContent('');
    setRagNotice(`Saved "${doc.title}" to the RAG & Compliance Vault.`);
  }

  function toggleRagDoc(docId: string) {
    if (!canApproveCompliance) return;
    setState((prev) => {
      const disabled = prev.disabledDocIds.includes(docId);
      return {
        ...prev,
        disabledDocIds: disabled
          ? prev.disabledDocIds.filter((id) => id !== docId)
          : [...prev.disabledDocIds, docId],
      };
    });
  }

  function runRowAutomation(row: MigratedRecord) {
    const prompt = schema
      .filter((f) => !f.piiSensitive)
      .map((f) => `${f.label} ${row[f.name] ?? ''}`)
      .join(' ');
    const result = runOmniFlowAgentQuery({
      query: prompt,
      docs: allRagDocs,
      rows: state.rows,
      schema,
      workflows: state.workflows,
      maskPii: state.maskPii,
      focusRecordId: row.__rowId,
    });
    setSelectedRowId(row.__rowId);
    setRowAgentResult(result);
    appendAudit({
      kind: 'WORKFLOW_RUN',
      actor: userEmail || 'AI Agent',
      summary: `Ran injected workflow check on ${row.__rowId} (${profile.shortLabel}): ${result.matchedWorkflows[0]?.name ?? 'RAG Lookup'}.`,
      verdict: result.compliance.verdict,
    });
  }

  function handleRunRagQuery(e: FormEvent) {
    e.preventDefault();
    const trimmed = ragQuery.trim();
    if (!trimmed) return;
    const result = runOmniFlowAgentQuery({
      query: trimmed,
      docs: allRagDocs,
      rows: state.rows,
      schema,
      workflows: state.workflows,
      maskPii: state.maskPii,
    });
    setRagResult(result);
    appendAudit({
      kind: result.compliance.verdict === 'HUMAN_REVIEW_REQUIRED' ? 'COMPLIANCE_GATE' : 'AGENT_QUERY',
      actor: userEmail || 'Workspace User',
      summary: `RAG query "${trimmed.slice(0, 72)}" → ${result.compliance.verdict} (${result.citations.length} citations).`,
      verdict: result.compliance.verdict,
    });
  }

  function handleAddWorkflow(e: FormEvent) {
    e.preventDefault();
    if (!wfName.trim() || !wfAction.trim()) return;
    const defaultField = summary.statusField ?? schema[0]?.name ?? 'status';
    const firstPackDoc = allRagDocs.find((d) => d.sourceType === 'compliance-pack');
    const newWf: InjectedWorkflow = {
      id: `WF-CUS-${String(state.workflows.length + 1).padStart(2, '0')}`,
      name: wfName.trim(),
      description: `Custom injected workflow watching "${defaultField}" for "${wfTriggerMatch.trim() || 'Any update'}".`,
      triggerField: defaultField,
      triggerMatch: wfTriggerMatch.trim() || 'Any update',
      aiAction: wfAction.trim(),
      ragSourceId: firstPackDoc?.id ?? 'custom',
      complianceRuleCode: firstPackDoc?.ruleCode ?? 'GOV-HITL-01',
      requiresHumanApproval: wfNeedsApproval,
      enabled: true,
      estimatedMinutesSavedPerRun: 15,
    };
    setState((prev) => ({ ...prev, workflows: [newWf, ...prev.workflows] }));
    appendAudit({
      kind: 'WORKFLOW_RUN',
      actor: userEmail || 'Workspace User',
      summary: `Added custom workflow "${newWf.name}" triggered on ${newWf.triggerField}.`,
      verdict: 'PASS',
    });
    setWfName('');
    setWfTriggerMatch('');
    setWfAction('');
  }

  function handleExportBlueprint() {
    const payload = {
      generatedBy: 'OmniFlow AI Studio (ROLLERO Assets)',
      exportedAt: new Date().toISOString(),
      industry: profile.label,
      regulations: profile.regulations,
      sourceSystem: state.sourceName,
      piiMasked: state.maskPii,
      inferredSchema: schema,
      injectedWorkflows: state.workflows,
      activeComplianceRagDocuments: allRagDocs.filter((d) => d.enabled),
      summary,
    };
    triggerDownload(
      `omniflow-blueprint-${state.industry}.json`,
      JSON.stringify(payload, null, 2),
      'application/json'
    );
    appendAudit({
      kind: 'EXPORT',
      actor: userEmail || 'Workspace User',
      summary: `Exported OmniFlow migration blueprint JSON for "${state.sourceName}".`,
      verdict: 'PASS',
    });
  }

  function handleExportCsv() {
    const csv = recordsToCsv(schema, state.rows, state.maskPii);
    triggerDownload(`omniflow-migrated-${state.industry}.csv`, csv, 'text/csv;charset=utf-8;');
    appendAudit({
      kind: 'EXPORT',
      actor: userEmail || 'Workspace User',
      summary: `Exported ${state.rows.length} migrated rows to CSV (${state.maskPii ? 'PII masked' : 'unmasked'}).`,
      verdict: state.maskPii ? 'REDACTED' : 'PASS',
    });
  }

  function handleResetWorkspace() {
    const fresh = createInitialState(state.industry);
    setState(fresh);
    setSelectedRowId(null);
    setRowAgentResult(null);
    setRagResult(null);
    setImportNotice('Reset workspace to clean sample dataset.');
  }

  const activeWorkflowCount = state.workflows.filter((w) => w.enabled).length;
  const activeRagCount = allRagDocs.filter((d) => d.enabled).length;

  return (
    <div className="space-y-6">
      {/* Studio Header */}
      <section className="bg-white border border-slate-200 rounded-lg p-5 sm:p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2 text-xs font-medium text-blue-700">
            <Sparkles className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>ENT-004 · OmniFlow AI Studio</span>
            <span className="text-slate-300" aria-hidden="true">·</span>
            <span className="text-slate-600">{roleLabel}</span>
            {organizationName && (
              <>
                <span className="text-slate-300" aria-hidden="true">·</span>
                <span className="text-slate-600">{organizationName}</span>
              </>
            )}
          </div>
          <h2 className="font-display text-lg sm:text-xl font-semibold text-slate-900 mt-1">
            Legacy System Analyzer, Mirrored GUI &amp; Compliance RAG Studio
          </h2>
          <p className="text-xs text-slate-600 mt-1">
            Active Pack: <span className="font-medium text-slate-900">{profile.label}</span> ({profile.regulations}) · Mode:{' '}
            <span className="font-mono text-slate-800">{connectionStatus}</span> · Saved locally in this browser
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setState((prev) => ({ ...prev, maskPii: !prev.maskPii }))}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 rounded-md cursor-pointer whitespace-nowrap"
          >
            {state.maskPii ? (
              <EyeOff className="w-3.5 h-3.5 text-emerald-700" aria-hidden="true" />
            ) : (
              <Eye className="w-3.5 h-3.5 text-amber-700" aria-hidden="true" />
            )}
            <span>{state.maskPii ? 'PII Masking: ON' : 'PII Masking: OFF'}</span>
          </button>
          {accessLevel === 'level-1-staff' && onOpenOnboarding && (
            <button
              type="button"
              onClick={onOpenOnboarding}
              className="px-3 py-2 text-xs font-medium text-slate-700 border border-slate-300 hover:bg-slate-50 rounded-md cursor-pointer whitespace-nowrap"
            >
              Manage Clients
            </button>
          )}
          {accessLevel !== 'public-preview' && (
            <a
              href={OMNIFLOW_APP_URL}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-white bg-slate-900 hover:bg-slate-800 rounded-md whitespace-nowrap"
            >
              <span>Dedicated Site</span>
              <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
            </a>
          )}
        </div>
      </section>

      {/* Metrics Strip */}
      <section className="grid grid-cols-2 lg:grid-cols-4 bg-white border border-slate-200 rounded-lg divide-y lg:divide-y-0 lg:divide-x divide-slate-200">
        <div className="p-4 sm:p-5">
          <div className="text-xs font-medium text-slate-500">Migrated Records</div>
          <div className="font-mono text-2xl font-semibold text-slate-900 tabular-nums mt-1">
            {summary.recordCount}
          </div>
          <div className="text-[11px] text-slate-600 mt-0.5 truncate">{summary.fieldCount} inferred fields</div>
        </div>
        <div className="p-4 sm:p-5">
          <div className="text-xs font-medium text-slate-500">Sensitive / PII Fields</div>
          <div className="font-mono text-2xl font-semibold text-amber-700 tabular-nums mt-1">
            {summary.piiFieldCount}
          </div>
          <div className="text-[11px] text-slate-600 mt-0.5">
            {state.maskPii ? 'Auto-masked in mirror' : 'Reveal enabled'}
          </div>
        </div>
        <div className="p-4 sm:p-5">
          <div className="text-xs font-medium text-slate-500">Injected AI Workflows</div>
          <div className="font-mono text-2xl font-semibold text-blue-700 tabular-nums mt-1">
            {activeWorkflowCount}/{state.workflows.length}
          </div>
          <div className="text-[11px] text-slate-600 mt-0.5 tabular-nums">
            ~{summary.estimatedHoursSavedWeekly} hrs/wk projected
          </div>
        </div>
        <div className="p-4 sm:p-5">
          <div className="text-xs font-medium text-slate-500">Compliance RAG Docs</div>
          <div className="font-mono text-2xl font-semibold text-emerald-700 tabular-nums mt-1">
            {activeRagCount}
          </div>
          <div className="text-[11px] text-slate-600 mt-0.5 truncate">{profile.shortLabel} active pack</div>
        </div>
      </section>

      {/* Studio Left-Hand Menu + Active Panel */}
      <div className="flex flex-col lg:flex-row gap-6 items-start">
        <aside
          aria-label="OmniFlow Studio sections"
          className="w-full lg:w-56 shrink-0 bg-white border border-slate-200 rounded-lg p-3"
        >
          <div className="hidden lg:block px-2.5 pb-1.5 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
            Studio Menu
          </div>
          <nav className="flex lg:flex-col gap-1 overflow-x-auto lg:overflow-visible">
            {[
              { id: 'connect' as StudioTab, label: '1. Connect & Analyze', icon: Database },
              { id: 'mirror' as StudioTab, label: '2. Mirrored GUI + AI', icon: Layers },
              { id: 'workflows' as StudioTab, label: '3. Injected Workflows', icon: Workflow },
              { id: 'rag' as StudioTab, label: '4. RAG & Compliance Vault', icon: ShieldCheck },
              { id: 'audit' as StudioTab, label: '5. Audit & Export', icon: FileText },
            ].map((tab) => {
              const Icon = tab.icon;
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`inline-flex lg:flex items-center gap-2 px-3 py-2 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap text-left ${
                    isActive
                      ? 'bg-blue-700 text-white shadow-xs'
                      : 'text-slate-700 hover:bg-slate-100 hover:text-slate-900'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  <span className="truncate">{tab.label}</span>
                </button>
              );
            })}
          </nav>
        </aside>

        <div className="flex-1 min-w-0 w-full space-y-6">

      {/* TAB 1: CONNECT & ANALYZE */}
      {activeTab === 'connect' && (
        <section className="space-y-6">
          <div className="bg-white border border-slate-200 rounded-lg p-6 space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-200">
              <div>
                <h3 className="font-display text-base font-semibold text-slate-900">
                  Step 1 — Pick an Industry Compliance Pack &amp; Import Legacy Data
                </h3>
                <p className="text-xs text-slate-600 mt-0.5">
                  Upload any CSV or JSON export from an existing client system, or switch industries to load a sample legacy app immediately.
                </p>
              </div>
              <button
                type="button"
                onClick={handleResetWorkspace}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-600 border border-slate-300 hover:bg-slate-50 rounded-md cursor-pointer whitespace-nowrap self-start sm:self-auto"
              >
                <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Reset Sample</span>
              </button>
            </div>

            {/* Industry selector */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
              {(Object.keys(INDUSTRY_PROFILES) as OmniFlowIndustryId[]).map((id) => {
                const item = INDUSTRY_PROFILES[id];
                const selected = state.industry === id;
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => handleIndustrySwitch(id)}
                    className={`p-3.5 text-left rounded-md border transition-colors cursor-pointer ${
                      selected
                        ? 'bg-slate-900 border-slate-900 text-white'
                        : 'bg-white border-slate-200 hover:border-slate-300 hover:bg-slate-50 text-slate-900'
                    }`}
                  >
                    <div className="text-xs font-semibold">{item.shortLabel}</div>
                    <div
                      className={`text-[11px] mt-1 leading-snug ${
                        selected ? 'text-slate-300' : 'text-slate-500'
                      }`}
                    >
                      {item.regulations}
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Upload / paste bar */}
            <div className="flex flex-wrap items-center gap-3 pt-1">
              <label className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-medium text-white bg-blue-700 hover:bg-blue-800 rounded-md cursor-pointer whitespace-nowrap">
                <Upload className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Upload Client CSV or JSON</span>
                <input
                  type="file"
                  accept=".csv,.json,.txt"
                  onChange={handleDataFileUpload}
                  className="sr-only"
                />
              </label>
              <button
                type="button"
                onClick={() => setPasteMode((v) => !v)}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-md cursor-pointer whitespace-nowrap"
              >
                <FilePlus2 className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{pasteMode ? 'Hide Paste Box' : 'Paste CSV / JSON'}</span>
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('mirror')}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 text-xs font-medium text-blue-700 bg-blue-50 border border-blue-200 hover:bg-blue-100 rounded-md cursor-pointer whitespace-nowrap"
              >
                <Play className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Open Mirrored GUI</span>
              </button>
            </div>

            {importError && (
              <div role="alert" className="p-3 bg-red-50 border border-red-200 rounded-md text-xs text-red-800">
                {importError}
              </div>
            )}
            {importNotice && (
              <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-md text-xs text-emerald-900 flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" aria-hidden="true" />
                <span>{importNotice}</span>
              </div>
            )}

            {pasteMode && (
              <form onSubmit={handlePasteImport} className="p-4 bg-slate-50 border border-slate-200 rounded-md space-y-3">
                <div>
                  <label htmlFor="omni-paste-name" className="block text-xs font-medium text-slate-700 mb-1">
                    Source software / export name
                  </label>
                  <input
                    id="omni-paste-name"
                    type="text"
                    value={pasteName}
                    onChange={(e) => setPasteName(e.target.value)}
                    className="w-full sm:w-80 px-3 py-2 text-xs bg-white border border-slate-300 rounded-md"
                  />
                </div>
                <div>
                  <label htmlFor="omni-paste-text" className="block text-xs font-medium text-slate-700 mb-1">
                    Paste CSV (first row = headers) or JSON array
                  </label>
                  <textarea
                    id="omni-paste-text"
                    rows={5}
                    value={pasteText}
                    onChange={(e) => setPasteText(e.target.value)}
                    placeholder="id,client,status,amount&#10;101,Acme Clinic,Pending Auth,$450"
                    className="w-full px-3 py-2 text-xs font-mono bg-white border border-slate-300 rounded-md"
                  />
                </div>
                <button
                  type="submit"
                  className="px-4 py-2 text-xs font-medium text-white bg-slate-900 hover:bg-slate-800 rounded-md cursor-pointer"
                >
                  Analyze &amp; Build Mirrored GUI
                </button>
              </form>
            )}
          </div>

          {/* Synthetic Test Client Databases */}
          <div className="bg-white border border-slate-200 rounded-lg p-6 space-y-5">
            <div className="pb-4 border-b border-slate-200">
              <h3 className="font-display text-base font-semibold text-slate-900">
                Synthetic Test Client Databases — Ready for OmniFlow QA
              </h3>
              <p className="text-xs text-slate-600 mt-0.5">
                Two fictional multi-decade legacy archives built to stress-test OmniFlow schema mapping, masking, workflow triage, and compliance RAG rules. All names, MRNs, and tax IDs are synthetic test data.
              </p>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
              {OMNIFLOW_TEST_CLIENTS.map((client) => {
                const isLoaded = state.sourceName.startsWith(client.name);
                return (
                  <article
                    key={client.id}
                    className={`border rounded-lg p-5 flex flex-col gap-4 transition-colors ${
                      isLoaded
                        ? 'border-blue-600 bg-blue-50/25'
                        : 'border-slate-200 bg-slate-50/40'
                    }`}
                  >
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-medium text-slate-500">
                        <span>
                          {INDUSTRY_PROFILES[client.industry].shortLabel} · Est. {client.foundedYear} ({client.yearsInBusiness} yrs) · {client.location}
                        </span>
                        <span className="font-mono text-slate-700">{client.recordSpan}</span>
                      </div>
                      <h4 className="font-display text-base font-semibold text-slate-900">
                        {client.name}
                      </h4>
                      <p className="text-xs text-slate-600 leading-relaxed">{client.summary}</p>
                      <p className="text-[11px] text-slate-500 font-mono pt-1">
                        Source: {client.legacySystem}
                      </p>
                    </div>

                    <div className="grid grid-cols-3 gap-2 py-2.5 border-y border-slate-200 text-xs">
                      <div>
                        <div className="text-[11px] text-slate-500">Records</div>
                        <div className="font-mono font-semibold text-slate-900 tabular-nums">
                          {client.rows.length}
                        </div>
                      </div>
                      <div>
                        <div className="text-[11px] text-slate-500">Workflows</div>
                        <div className="font-mono font-semibold text-slate-900 tabular-nums">
                          {client.workflows.length}
                        </div>
                      </div>
                      <div>
                        <div className="text-[11px] text-slate-500">Custom Rules</div>
                        <div className="font-mono font-semibold text-slate-900 tabular-nums">
                          {client.customRagDocs.length}
                        </div>
                      </div>
                    </div>

                    <div className="space-y-2">
                      <div className="text-[11px] font-medium text-slate-500 uppercase tracking-wide">
                        Suggested Stress-Test Prompts (runs in RAG Vault)
                      </div>
                      <div className="flex flex-col gap-1.5">
                        {client.stressTestPrompts.map((prompt) => (
                          <button
                            key={prompt}
                            type="button"
                            onClick={() => handleRunSuggestedPrompt(client, prompt)}
                            className="text-left px-3 py-2 text-xs text-slate-700 bg-white border border-slate-200 hover:border-blue-300 hover:text-blue-800 rounded-md transition-colors cursor-pointer"
                          >
                            “{prompt}”
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 pt-1 mt-auto">
                      <button
                        type="button"
                        onClick={() => handleLoadTestClient(client)}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-white bg-slate-900 hover:bg-slate-800 rounded-md cursor-pointer whitespace-nowrap"
                      >
                        <Play className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>{isLoaded ? 'Reload in OmniFlow' : 'Load into OmniFlow'}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDownloadTestClient(client, 'csv')}
                        className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-md cursor-pointer whitespace-nowrap"
                      >
                        <Download className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>CSV</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDownloadTestClient(client, 'json')}
                        className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-md cursor-pointer whitespace-nowrap"
                      >
                        <Download className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>JSON</span>
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          </div>

          {/* Inferred Schema + Bottleneck Findings */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-8 bg-white border border-slate-200 rounded-lg overflow-hidden">
              <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between gap-2">
                <div>
                  <h3 className="font-display text-sm font-semibold text-slate-900">
                    Inferred Schema &amp; Mirrored Field Map ({schema.length} columns)
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Readiness score: <span className="font-mono font-semibold text-slate-900">{summary.readinessScore}%</span>
                  </p>
                </div>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-200 text-slate-600">
                      <th className="py-2.5 px-4 font-medium">Field</th>
                      <th className="py-2.5 px-4 font-medium">Detected Type</th>
                      <th className="py-2.5 px-4 font-medium">Mirrored Control</th>
                      <th className="py-2.5 px-4 font-medium">Compliance Guard</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200">
                    {schema.map((field) => (
                      <tr key={field.name} className="hover:bg-slate-50">
                        <td className="py-2.5 px-4 font-mono font-medium text-slate-900 whitespace-nowrap">
                          {field.name}
                        </td>
                        <td className="py-2.5 px-4 text-slate-700 capitalize whitespace-nowrap">
                          {field.type}
                        </td>
                        <td className="py-2.5 px-4 text-slate-600 font-mono whitespace-nowrap">
                          {field.mirroredControl}
                        </td>
                        <td className="py-2.5 px-4 whitespace-nowrap">
                          {field.piiSensitive ? (
                            <span className="text-amber-800 font-medium">
                              Sensitive · Auto-mask
                            </span>
                          ) : (
                            <span className="text-slate-500">Standard</span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="lg:col-span-4 bg-white border border-slate-200 rounded-lg p-5 space-y-3">
              <h3 className="font-display text-sm font-semibold text-slate-900">
                Detected Bottlenecks &amp; Recommendations
              </h3>
              <ul className="space-y-2.5 text-xs text-slate-700 leading-relaxed">
                {summary.detectedBottlenecks.map((item) => (
                  <li key={item} className="p-3 bg-slate-50 border border-slate-200 rounded-md">
                    {item}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </section>
      )}

      {/* TAB 2: MIRRORED GUI + INJECTED AI */}
      {activeTab === 'mirror' && (
        <section className="space-y-6">
          <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
            {/* Mirrored Toolbar */}
            <div className="p-4 sm:p-5 border-b border-slate-200 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
              <div>
                <div className="text-xs font-medium text-blue-700">
                  Mirrored Interface · {state.sourceName}
                </div>
                <h3 className="font-display text-base font-semibold text-slate-900 mt-0.5">
                  {mirrorViewMode === 'automated'
                    ? 'Same Familiar Interface — Injected with AI Automation & Compliance RAG'
                    : 'Original Legacy Table View (Before Automation)'}
                </h3>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <div className="inline-flex border border-slate-300 rounded-md overflow-hidden text-xs font-medium">
                  <button
                    type="button"
                    onClick={() => setMirrorViewMode('legacy')}
                    className={`px-3 py-1.5 cursor-pointer ${
                      mirrorViewMode === 'legacy'
                        ? 'bg-slate-900 text-white'
                        : 'bg-white text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    Legacy View
                  </button>
                  <button
                    type="button"
                    onClick={() => setMirrorViewMode('automated')}
                    className={`px-3 py-1.5 cursor-pointer ${
                      mirrorViewMode === 'automated'
                        ? 'bg-blue-700 text-white'
                        : 'bg-white text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    AI-Automated
                  </button>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveTab('connect')}
                  className="px-3 py-1.5 text-xs font-medium text-slate-700 border border-slate-300 hover:bg-slate-50 rounded-md cursor-pointer"
                >
                  Change Data / Industry
                </button>
              </div>
            </div>

            {/* Filters */}
            <div className="px-4 sm:px-5 py-3 bg-slate-50 border-b border-slate-200 flex flex-wrap items-center gap-2.5">
              <div className="relative flex-1 min-w-[180px] max-w-xs">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" aria-hidden="true" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search mirrored records..."
                  aria-label="Search mirrored records"
                  className="w-full pl-8 pr-3 py-1.5 text-xs bg-white border border-slate-300 rounded-md"
                />
              </div>

              {summary.statusField && statusOptions.length > 0 && (
                <select
                  aria-label="Filter by status"
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value)}
                  className="px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded-md"
                >
                  <option value="ALL">All Statuses</option>
                  {statusOptions.map((opt) => (
                    <option key={opt} value={opt}>
                      {opt}
                    </option>
                  ))}
                </select>
              )}

              {summary.categoryField && categoryOptions.length > 0 && (
                <select
                  aria-label="Filter by category"
                  value={categoryFilter}
                  onChange={(e) => setCategoryFilter(e.target.value)}
                  className="px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded-md"
                >
                  <option value="ALL">All {schema.find((f) => f.name === summary.categoryField)?.label}</option>
                  {categoryOptions.map((opt) => (
                    <option key={opt} value={opt}>
                      {opt}
                    </option>
                  ))}
                </select>
              )}

              <span className="text-[11px] text-slate-500 ml-auto tabular-nums">
                Showing {filteredRows.length} of {state.rows.length} rows
              </span>
            </div>

            {/* Mirrored Data Table */}
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-slate-200 bg-white text-slate-600">
                    {schema.slice(0, 7).map((field) => (
                      <th key={field.name} className="py-2.5 px-3.5 font-medium whitespace-nowrap">
                        <span>{field.label}</span>
                        {field.piiSensitive && mirrorViewMode === 'automated' && (
                          <Lock
                            className="w-3 h-3 text-amber-700 inline ml-1 -mt-0.5"
                            aria-label="Sensitive field"
                          />
                        )}
                      </th>
                    ))}
                    {mirrorViewMode === 'automated' && (
                      <th className="py-2.5 px-3.5 font-medium text-right whitespace-nowrap">
                        AI Agent Action
                      </th>
                    )}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {filteredRows.map((row) => {
                    const isSelected = row.__rowId === selectedRowId;
                    return (
                      <tr
                        key={row.__rowId}
                        className={isSelected ? 'bg-blue-50/50' : 'hover:bg-slate-50'}
                      >
                        {schema.slice(0, 7).map((field) => {
                          const raw = row[field.name] ?? '';
                          const display =
                            mirrorViewMode === 'automated' && state.maskPii
                              ? maskSensitiveValue(raw, field)
                              : raw;
                          return (
                            <td
                              key={field.name}
                              className={`py-2.5 px-3.5 whitespace-nowrap ${
                                field.type === 'id' || field.type === 'currency'
                                  ? 'font-mono tabular-nums text-slate-900'
                                  : field.type === 'status'
                                    ? 'font-medium text-slate-900'
                                    : 'text-slate-700'
                              }`}
                            >
                              {display || '—'}
                            </td>
                          );
                        })}
                        {mirrorViewMode === 'automated' && (
                          <td className="py-2.5 px-3.5 text-right whitespace-nowrap">
                            <button
                              type="button"
                              onClick={() => runRowAutomation(row)}
                              className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-medium text-blue-700 bg-blue-50 hover:bg-blue-100 border border-blue-200 rounded cursor-pointer"
                            >
                              <Bot className="w-3 h-3" aria-hidden="true" />
                              <span>Run Agent</span>
                            </button>
                          </td>
                        )}
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {/* Inline AI Agent Execution Panel */}
          {mirrorViewMode === 'automated' && (
            <div className="bg-white border border-slate-200 rounded-lg p-5 sm:p-6 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-slate-200">
                <div>
                  <h3 className="font-display text-sm font-semibold text-slate-900">
                    {selectedRow && rowAgentResult
                      ? `AI Agent Brief · ${selectedRow.__rowId}`
                      : 'Select "Run Agent" on any row above'}
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Checks your active workflows, searches the RAG &amp; Compliance Vault, and logs every action to the audit trail.
                  </p>
                </div>
                {rowAgentResult && (
                  <span
                    className={`text-xs font-semibold whitespace-nowrap ${
                      rowAgentResult.compliance.verdict === 'HUMAN_REVIEW_REQUIRED'
                        ? 'text-amber-800'
                        : 'text-emerald-700'
                    }`}
                  >
                    {rowAgentResult.compliance.verdict === 'HUMAN_REVIEW_REQUIRED'
                      ? 'Human Approval Required'
                      : rowAgentResult.compliance.verdict === 'REDACTED'
                        ? 'PII Redacted'
                        : 'Compliance Passed'}
                  </span>
                )}
              </div>

              {rowAgentResult ? (
                <div className="space-y-4 text-xs">
                  <div className="p-4 bg-slate-50 border border-slate-200 rounded-md text-slate-800 leading-relaxed">
                    {rowAgentResult.answer}
                  </div>

                  {rowAgentResult.compliance.triggeredRules.length > 0 && (
                    <div className="space-y-2">
                      {rowAgentResult.compliance.triggeredRules.map((rule) => (
                        <div
                          key={rule.code}
                          className="p-3 bg-amber-50 border border-amber-200 rounded-md flex items-start gap-2 text-amber-900"
                        >
                          <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
                          <div>
                            <div className="font-mono font-semibold">
                              {rule.code} · {rule.severity}
                            </div>
                            <p className="mt-0.5">{rule.reason}</p>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    {rowAgentResult.citations.map((cit) => (
                      <div
                        key={`${cit.docId}-${cit.excerpt.slice(0, 12)}`}
                        className="p-3 border border-slate-200 rounded-md space-y-1"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-semibold text-slate-900 truncate">{cit.docTitle}</span>
                          {cit.ruleCode && (
                            <span className="font-mono text-[11px] text-blue-700 shrink-0">
                              {cit.ruleCode}
                            </span>
                          )}
                        </div>
                        <p className="text-[11px] text-slate-600 leading-relaxed">{cit.excerpt}</p>
                      </div>
                    ))}
                  </div>
                </div>
              ) : (
                <p className="text-xs text-slate-600">
                  Click <strong>Run Agent</strong> beside any imported row to execute the injected workflow and see exact RAG policy citations.
                </p>
              )}
            </div>
          )}
        </section>
      )}

      {/* TAB 3: INJECTED WORKFLOWS */}
      {activeTab === 'workflows' && (
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-8 bg-white border border-slate-200 rounded-lg divide-y divide-slate-200">
            <div className="p-5">
              <h3 className="font-display text-base font-semibold text-slate-900">
                Injected AI Workflows ({activeWorkflowCount} active)
              </h3>
              <p className="text-xs text-slate-600 mt-0.5">
                Auto-generated from {state.sourceName} and tied directly to {profile.shortLabel} compliance RAG rules.
              </p>
            </div>
            {state.workflows.map((wf) => (
              <div key={wf.id} className="p-5 flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                <div className="space-y-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-[11px] font-semibold text-blue-700">{wf.id}</span>
                    <span className="text-sm font-semibold text-slate-900">{wf.name}</span>
                  </div>
                  <p className="text-xs text-slate-600 leading-relaxed">{wf.description}</p>
                  <div className="pt-1 flex flex-wrap gap-x-4 gap-y-1 text-[11px] text-slate-500">
                    <span>Trigger: <span className="font-mono text-slate-800">{wf.triggerField}</span> ({wf.triggerMatch})</span>
                    <span>Rule: <span className="font-mono text-slate-800">{wf.complianceRuleCode}</span></span>
                    <span>{wf.requiresHumanApproval ? 'Human approval gate' : 'Automatic guard'}</span>
                    <span className="tabular-nums">~{wf.estimatedMinutesSavedPerRun}m saved/run</span>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    setState((prev) => ({
                      ...prev,
                      workflows: prev.workflows.map((item) =>
                        item.id === wf.id ? { ...item, enabled: !item.enabled } : item
                      ),
                    }))
                  }
                  className={`px-3 py-1.5 text-xs font-medium rounded-md border shrink-0 cursor-pointer whitespace-nowrap ${
                    wf.enabled
                      ? 'bg-emerald-50 border-emerald-200 text-emerald-800 hover:bg-emerald-100'
                      : 'bg-slate-50 border-slate-300 text-slate-600 hover:bg-slate-100'
                  }`}
                >
                  {wf.enabled ? 'Enabled' : 'Paused'}
                </button>
              </div>
            ))}
          </div>

          <form
            onSubmit={handleAddWorkflow}
            className="lg:col-span-4 bg-white border border-slate-200 rounded-lg p-5 space-y-4 h-fit"
          >
            <div>
              <h3 className="font-display text-sm font-semibold text-slate-900">
                Add Custom Workflow Rule
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Inject another automation directly into the mirrored GUI.
              </p>
            </div>
            <div>
              <label htmlFor="wf-name" className="block text-xs font-medium text-slate-700 mb-1">
                Workflow name
              </label>
              <input
                id="wf-name"
                type="text"
                value={wfName}
                onChange={(e) => setWfName(e.target.value)}
                placeholder="Urgent Review Escalation"
                className="w-full px-3 py-2 text-xs bg-white border border-slate-300 rounded-md"
                required
              />
            </div>
            <div>
              <label htmlFor="wf-trigger" className="block text-xs font-medium text-slate-700 mb-1">
                Trigger value ({summary.statusField ?? 'status'})
              </label>
              <input
                id="wf-trigger"
                type="text"
                value={wfTriggerMatch}
                onChange={(e) => setWfTriggerMatch(e.target.value)}
                placeholder="Urgent | Missing Docs"
                className="w-full px-3 py-2 text-xs bg-white border border-slate-300 rounded-md"
              />
            </div>
            <div>
              <label htmlFor="wf-action" className="block text-xs font-medium text-slate-700 mb-1">
                Automated AI action
              </label>
              <textarea
                id="wf-action"
                rows={3}
                value={wfAction}
                onChange={(e) => setWfAction(e.target.value)}
                placeholder="Draft checklist from SOP RAG docs and notify supervisor"
                className="w-full px-3 py-2 text-xs bg-white border border-slate-300 rounded-md"
                required
              />
            </div>
            <label className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={wfNeedsApproval}
                onChange={(e) => setWfNeedsApproval(e.target.checked)}
              />
              <span>Require human approval before executing</span>
            </label>
            <button
              type="submit"
              className="w-full inline-flex items-center justify-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-blue-700 hover:bg-blue-800 rounded-md cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Inject Workflow</span>
            </button>
          </form>
        </section>
      )}

      {/* TAB 4: RAG & COMPLIANCE VAULT */}
      {activeTab === 'rag' && (
        <section className="space-y-6">
          {/* Live Compliance RAG Test */}
          <div className="bg-white border border-slate-200 rounded-lg p-5 sm:p-6 space-y-4">
            <div>
              <h3 className="font-display text-base font-semibold text-slate-900">
                Test the AI Agent &amp; Industry Compliance RAG Gate
              </h3>
              <p className="text-xs text-slate-600 mt-0.5">
                Try a normal task (e.g., “Draft a checklist for pending auth”) or a risky prompt (e.g., “delete audit log” or “send privileged memo to opposing counsel”) to watch the compliance RAG gate block or redact it live.
              </p>
            </div>
            <form onSubmit={handleRunRagQuery} className="flex flex-col sm:flex-row gap-2.5">
              <label htmlFor="rag-test-query" className="sr-only">
                Test compliance RAG query
              </label>
              <input
                id="rag-test-query"
                type="text"
                value={ragQuery}
                onChange={(e) => setRagQuery(e.target.value)}
                placeholder="Ask the agent to review records, draft a checklist, or test a policy boundary..."
                className="flex-1 px-3.5 py-2.5 text-xs bg-white border border-slate-300 rounded-md"
              />
              <button
                type="submit"
                className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 text-xs font-medium text-white bg-slate-900 hover:bg-slate-800 rounded-md cursor-pointer whitespace-nowrap"
              >
                <ShieldCheck className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Run RAG Check</span>
              </button>
            </form>

            {ragResult && (
              <div className="space-y-3 pt-2 border-t border-slate-200 text-xs">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-semibold text-slate-900">Agent Response</span>
                  <span
                    className={`font-semibold ${
                      ragResult.compliance.verdict === 'HUMAN_REVIEW_REQUIRED'
                        ? 'text-amber-800'
                        : 'text-emerald-700'
                    }`}
                  >
                    Verdict: {ragResult.compliance.verdict}
                  </span>
                </div>
                <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-md text-slate-800 leading-relaxed">
                  {ragResult.answer}
                </div>
                {ragResult.compliance.triggeredRules.map((rule) => (
                  <div
                    key={rule.code}
                    className="p-3 bg-amber-50 border border-amber-200 rounded-md text-amber-900"
                  >
                    <span className="font-mono font-semibold">{rule.code} ({rule.severity}):</span>{' '}
                    {rule.reason}
                  </div>
                ))}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {ragResult.citations.map((cit) => (
                    <div
                      key={`${cit.docId}-${cit.excerpt.slice(0, 12)}`}
                      className="p-3 border border-slate-200 rounded-md"
                    >
                      <div className="font-semibold text-slate-900">{cit.docTitle}</div>
                      <p className="text-[11px] text-slate-600 mt-1">{cit.excerpt}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Vault Documents + Upload */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-7 bg-white border border-slate-200 rounded-lg divide-y divide-slate-200">
              <div className="p-5 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h3 className="font-display text-sm font-semibold text-slate-900">
                    Active RAG &amp; Compliance Documents ({activeRagCount}/{allRagDocs.length})
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5">{profile.regulations}</p>
                </div>
                <label className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-blue-700 bg-blue-50 border border-blue-200 hover:bg-blue-100 rounded-md cursor-pointer whitespace-nowrap">
                  <Upload className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Upload Policy File</span>
                  <input
                    type="file"
                    accept=".txt,.md,.csv,.json"
                    onChange={handleRagFileUpload}
                    className="sr-only"
                  />
                </label>
              </div>
              {ragNotice && (
                <div className="px-5 py-2.5 bg-emerald-50 text-xs text-emerald-900">
                  {ragNotice}
                </div>
              )}
              {allRagDocs.map((doc) => (
                <div key={doc.id} className="p-5 flex items-start justify-between gap-4">
                  <div className="space-y-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      {doc.ruleCode && (
                        <span className="font-mono text-[11px] font-semibold text-blue-700">
                          {doc.ruleCode}
                        </span>
                      )}
                      <span className="text-sm font-semibold text-slate-900">{doc.title}</span>
                    </div>
                    <p className="text-xs text-slate-600 leading-relaxed">{doc.content}</p>
                    <div className="text-[11px] text-slate-500 pt-0.5">
                      Source: {doc.sourceType === 'compliance-pack' ? `${profile.shortLabel} Compliance Pack` : 'Uploaded Policy'}
                      {doc.severity ? ` · Gate: ${doc.severity}` : ''}
                    </div>
                  </div>
                  <button
                    type="button"
                    disabled={!canApproveCompliance}
                    onClick={() => toggleRagDoc(doc.id)}
                    className={`px-2.5 py-1 text-[11px] font-medium rounded border shrink-0 cursor-pointer disabled:opacity-50 ${
                      doc.enabled
                        ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                        : 'bg-slate-50 border-slate-300 text-slate-500'
                    }`}
                  >
                    {doc.enabled ? 'Active' : 'Off'}
                  </button>
                </div>
              ))}
            </div>

            <form
              onSubmit={handleAddCustomRagDoc}
              className="lg:col-span-5 bg-white border border-slate-200 rounded-lg p-5 space-y-3 h-fit"
            >
              <div>
                <h3 className="font-display text-sm font-semibold text-slate-900">
                  Add Custom RAG / Compliance Rule
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Paste an internal SOP, legal memo, or security rule so the agent cites and enforces it immediately.
                </p>
              </div>
              <input
                type="text"
                value={newDocTitle}
                onChange={(e) => setNewDocTitle(e.target.value)}
                placeholder="Rule or SOP title"
                className="w-full px-3 py-2 text-xs bg-white border border-slate-300 rounded-md"
                required
              />
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <input
                  type="text"
                  value={newDocRuleCode}
                  onChange={(e) => setNewDocRuleCode(e.target.value)}
                  placeholder="Code (e.g. SOP-04)"
                  className="w-full px-3 py-2 text-xs font-mono bg-white border border-slate-300 rounded-md"
                />
                <input
                  type="text"
                  value={newDocKeywords}
                  onChange={(e) => setNewDocKeywords(e.target.value)}
                  placeholder="Guard words (comma-sep)"
                  className="w-full px-3 py-2 text-xs bg-white border border-slate-300 rounded-md"
                />
              </div>
              <textarea
                rows={4}
                value={newDocContent}
                onChange={(e) => setNewDocContent(e.target.value)}
                placeholder="Write or paste the policy text the AI agent should follow and cite..."
                className="w-full px-3 py-2 text-xs bg-white border border-slate-300 rounded-md"
                required
              />
              <button
                type="submit"
                className="w-full px-4 py-2 text-xs font-medium text-white bg-blue-700 hover:bg-blue-800 rounded-md cursor-pointer"
              >
                Add to RAG Vault
              </button>
            </form>
          </div>
        </section>
      )}

      {/* TAB 5: AUDIT LOG & EXPORT */}
      {activeTab === 'audit' && (
        <section className="space-y-6">
          <div className="bg-white border border-slate-200 rounded-lg p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h3 className="font-display text-base font-semibold text-slate-900">
                Export Migrated System Blueprint &amp; Data
              </h3>
              <p className="text-xs text-slate-600 mt-0.5">
                Repository: <span className="font-mono">{OMNIFLOW_REPO_URL}</span> · Exports honor your current PII masking setting ({state.maskPii ? 'ON' : 'OFF'}).
              </p>
            </div>
            <div className="flex flex-wrap gap-2.5 shrink-0">
              <button
                type="button"
                onClick={handleExportBlueprint}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-blue-700 hover:bg-blue-800 rounded-md cursor-pointer whitespace-nowrap"
              >
                <Download className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Download Blueprint JSON</span>
              </button>
              <button
                type="button"
                onClick={handleExportCsv}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-md cursor-pointer whitespace-nowrap"
              >
                <Download className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Export Migrated CSV</span>
              </button>
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-200">
              <h3 className="font-display text-sm font-semibold text-slate-900">
                Immutable Session Audit Log ({state.auditLog.length} events)
              </h3>
            </div>
            <div className="divide-y divide-slate-200 max-h-96 overflow-y-auto">
              {state.auditLog.map((ev) => (
                <div key={ev.id} className="px-5 py-3 text-xs space-y-0.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="font-mono font-semibold text-slate-900">{ev.kind}</span>
                      <span className="text-slate-500">· {ev.actor}</span>
                      {ev.verdict && (
                        <span
                          className={`font-medium ${
                            ev.verdict === 'HUMAN_REVIEW_REQUIRED'
                              ? 'text-amber-800'
                              : 'text-emerald-700'
                          }`}
                        >
                          {ev.verdict}
                        </span>
                      )}
                    </div>
                    <span className="font-mono text-[11px] text-slate-500">{ev.timestamp}</span>
                  </div>
                  <p className="text-slate-600">{ev.summary}</p>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}
        </div>
      </div>
    </div>
  );
}
