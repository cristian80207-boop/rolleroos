import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  BookOpen,
  CheckCircle2,
  Download,
  Eye,
  FileText,
  FolderUp,
  History,
  Plus,
  RotateCcw,
  Search,
  ShieldAlert,
  ShieldCheck,
  Trash2,
  Upload,
  X,
  XCircle,
} from 'lucide-react';
import {
  addRagDocument,
  clearGateEvaluationHistory,
  deleteRagDocument,
  evaluateComplianceGateSubmission,
  formatBytes,
  GATE_CERTIFICATIONS,
  GATE_DOCUMENT_LABELS,
  GATE_PROGRAMS,
  GATE_RULE_DEFINITIONS,
  importMasterRagSnapshot,
  inferRuleCodesFromFilename,
  isReadableTextFile,
  RAG_AGENT_SCOPES,
  RAG_PROGRAMS,
  recordGateEvaluation,
  resetMasterRagPlaceholders,
  subscribeMasterRagStore,
  updateRagDocument,
} from '../../lib/masterRagLibrary';
import type {
  ComplianceGateEvaluation,
  ComplianceGateSubmission,
  GateCertificationType,
  GateCheckStatus,
  GateDocumentKey,
  GateProgram,
  MasterRagStoreSnapshot,
  RagDocumentRecord,
  RagDocumentStatus,
  RagProgram,
  RagRuleCode,
} from '../../types/ragLibrary';

type SubTab = 'gate' | 'library' | 'history';

const CORE_DOC_KEYS: GateDocumentKey[] = ['paystub', 'consent', 'application', 'tic'];
const EXTRA_DOC_KEYS: GateDocumentKey[] = ['vawa_5380', 'vawa_5382', 'lease', 'bank_statement'];

function statusBadgeClass(status: GateCheckStatus): string {
  if (status === 'PASS') {
    return 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/30';
  }
  if (status === 'WARNING') {
    return 'bg-amber-500/15 text-amber-300 border border-amber-500/30';
  }
  return 'bg-rose-500/15 text-rose-300 border border-rose-500/30';
}

function StatusIcon({ status, className = 'w-4 h-4' }: { status: GateCheckStatus; className?: string }) {
  if (status === 'PASS') return <CheckCircle2 className={`${className} text-emerald-400`} aria-hidden="true" />;
  if (status === 'WARNING') return <AlertTriangle className={`${className} text-amber-400`} aria-hidden="true" />;
  return <XCircle className={`${className} text-rose-400`} aria-hidden="true" />;
}

function defaultDueDateIso(): string {
  return '2027-01-25';
}

function todayIso(): string {
  return new Date().toISOString().slice(0, 10);
}

interface MasterRagGateViewProps {
  initialSubTab?: SubTab;
  activePropertyName?: string;
}

export function MasterRagGateView({
  initialSubTab = 'gate',
  activePropertyName,
}: MasterRagGateViewProps) {
  const [subTab, setSubTab] = useState<SubTab>(initialSubTab);
  const [store, setStore] = useState<MasterRagStoreSnapshot>({
    documents: [],
    evaluations: [],
    updatedAt: '',
  });

  // Compliance Gate Form State
  const [fileId, setFileId] = useState('');
  const [program, setProgram] = useState<GateProgram>('Section 8 (S8)');
  const [certification, setCertification] = useState<GateCertificationType>('annual');
  const [dueDate, setDueDate] = useState(defaultDueDateIso);
  const [submittedDate, setSubmittedDate] = useState(todayIso);
  const [documentsPresent, setDocumentsPresent] = useState<Record<GateDocumentKey, boolean>>({
    paystub: true,
    consent: true,
    application: false,
    tic: false,
    vawa_5380: false,
    vawa_5382: false,
    lease: false,
    bank_statement: false,
  });
  const [signatures, setSignatures] = useState({
    head_of_household: true,
    manager: true,
    co_applicant: false,
    dates_present: true,
  });
  const [showAdvancedGateFields, setShowAdvancedGateFields] = useState(false);
  const [householdSize, setHouseholdSize] = useState(2);
  const [enteredIncome, setEnteredIncome] = useState('');
  const [sourceDocIncome, setSourceDocIncome] = useState('');
  const [extractionConfidence, setExtractionConfidence] = useState('94');
  const [formVersion, setFormVersion] = useState('HUD-50059 (Rev. 2025)');
  const [latestEvaluation, setLatestEvaluation] = useState<ComplianceGateEvaluation | null>(null);

  // Master RAG Library State
  const [searchQuery, setSearchQuery] = useState('');
  const [filterProgram, setFilterProgram] = useState<'ALL' | RagProgram>('ALL');
  const [filterStatus, setFilterStatus] = useState<'ALL' | RagDocumentStatus>('ALL');
  const [filterRule, setFilterRule] = useState<'ALL' | RagRuleCode>('ALL');
  const [uploadProgram, setUploadProgram] = useState<RagProgram>('All Programs');
  const [uploadStatusMessage, setUploadStatusMessage] = useState<string | null>(null);
  const [previewDoc, setPreviewDoc] = useState<RagDocumentRecord | null>(null);
  const [fullTextCache, setFullTextCache] = useState<Record<string, string>>({});
  const [fullTextLoading, setFullTextLoading] = useState(false);
  const [fullTextError, setFullTextError] = useState<string | null>(null);
  const [fullTextQuery, setFullTextQuery] = useState('');
  const [showManualModal, setShowManualModal] = useState(false);
  const [manualTitle, setManualTitle] = useState('');
  const [manualProgram, setManualProgram] = useState<RagProgram>('All Programs');
  const [manualCategory, setManualCategory] = useState('Program Handbook');
  const [manualRuleCodes, setManualRuleCodes] = useState<RagRuleCode[]>(['DOCS-REQ']);
  const [manualNotes, setManualNotes] = useState('');
  const [manualContent, setManualContent] = useState('');
  const [manualVersionTag, setManualVersionTag] = useState('v1.0');
  const [confirmResetPlaceholders, setConfirmResetPlaceholders] = useState(false);
  const [isDragging, setIsDragging] = useState(false);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const importJsonRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    return subscribeMasterRagStore(setStore);
  }, []);

  const ruleCoverage = useMemo(() => {
    return GATE_RULE_DEFINITIONS.map((def) => {
      const activeDocs = store.documents.filter((d) => d.active && d.ruleCodes.includes(def.code));
      const verifiedDocs = activeDocs.filter((d) => d.status === 'verified');
      const uploadedDocs = activeDocs.filter((d) => d.status === 'uploaded');
      const hasRealSource = verifiedDocs.length > 0 || uploadedDocs.length > 0;
      return {
        ...def,
        activeCount: activeDocs.length,
        verifiedCount: verifiedDocs.length,
        uploadedCount: uploadedDocs.length,
        hasRealSource,
      };
    });
  }, [store.documents]);

  const placeholderCount = store.documents.filter((d) => d.status === 'placeholder').length;
  const uploadedCount = store.documents.filter((d) => d.status === 'uploaded').length;
  const verifiedCount = store.documents.filter((d) => d.status === 'verified').length;
  const activeCount = store.documents.filter((d) => d.active).length;

  const filteredDocs = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return store.documents.filter((doc) => {
      if (filterProgram !== 'ALL' && doc.program !== filterProgram) return false;
      if (filterStatus !== 'ALL' && doc.status !== filterStatus) return false;
      if (filterRule !== 'ALL' && !doc.ruleCodes.includes(filterRule)) return false;
      if (!q) return true;
      return (
        doc.title.toLowerCase().includes(q) ||
        (doc.fileName ?? '').toLowerCase().includes(q) ||
        doc.category.toLowerCase().includes(q) ||
        doc.notes.toLowerCase().includes(q) ||
        doc.ruleCodes.some((c) => c.toLowerCase().includes(q))
      );
    });
  }, [store.documents, searchQuery, filterProgram, filterStatus, filterRule]);

  async function loadFullSourceText(doc: RagDocumentRecord) {
    if (!doc.assetPath || fullTextCache[doc.id]) return;
    setFullTextLoading(true);
    setFullTextError(null);
    try {
      const resp = await fetch(doc.assetPath);
      if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
      const text = await resp.text();
      setFullTextCache((prev) => ({ ...prev, [doc.id]: text }));
    } catch {
      setFullTextError('Unable to load the stored source text file in this session.');
    } finally {
      setFullTextLoading(false);
    }
  }

  const fullTextMatches = useMemo(() => {
    if (!previewDoc) return [];
    const raw = fullTextCache[previewDoc.id];
    if (!raw) return [];
    const q = fullTextQuery.trim().toLowerCase();
    const lines = raw.split(/\r?\n/);
    if (!q) {
      return lines.slice(0, 120).map((line, idx) => ({ lineNum: idx + 1, line }));
    }
    const hits: { lineNum: number; line: string }[] = [];
    for (let i = 0; i < lines.length; i += 1) {
      if (lines[i].toLowerCase().includes(q)) {
        hits.push({ lineNum: i + 1, line: lines[i] });
        if (hits.length >= 80) break;
      }
    }
    return hits;
  }, [previewDoc, fullTextCache, fullTextQuery]);

  function handleRunComplianceGate(e: React.FormEvent) {
    e.preventDefault();
    const parseOptNum = (val: string): number | null => {
      const cleaned = val.replace(/[$,%\s,]/g, '');
      if (!cleaned) return null;
      const n = Number(cleaned);
      return Number.isFinite(n) ? n : null;
    };

    const submission: ComplianceGateSubmission = {
      fileId,
      program,
      certification,
      dueDate,
      submittedDate,
      documentsPresent,
      signatures,
      householdSize,
      enteredIncome: parseOptNum(enteredIncome),
      sourceDocIncome: parseOptNum(sourceDocIncome),
      extractionConfidence: parseOptNum(extractionConfidence),
      formVersion,
    };

    const evaluation = evaluateComplianceGateSubmission(submission, store.documents);
    setLatestEvaluation(evaluation);
    recordGateEvaluation(evaluation);
  }

  async function ingestFiles(files: FileList | File[]) {
    const list = Array.from(files);
    if (list.length === 0) return;

    let added = 0;
    for (const file of list) {
      let contentPreview = '';
      let contentTruncated = false;

      if (isReadableTextFile(file)) {
        try {
          const text = await file.text();
          if (text.length > 120_000) {
            contentPreview = text.slice(0, 120_000);
            contentTruncated = true;
          } else {
            contentPreview = text;
          }
        } catch {
          contentPreview = '[Unable to read text content from file]';
        }
      } else {
        contentPreview =
          'Binary document metadata indexed in the Master RAG Library. Add summary notes or rule excerpts below so AI agents can reference its contents immediately.';
      }

      const now = new Date().toISOString();
      const baseTitle = file.name.replace(/\.[^/.]+$/, '').replace(/[_-]+/g, ' ').trim();
      const record: RagDocumentRecord = {
        id: `RAG-${Date.now().toString(36).toUpperCase()}-${Math.random().toString(36).slice(2, 6).toUpperCase()}`,
        title: baseTitle || file.name,
        fileName: file.name,
        mimeType: file.type || 'application/octet-stream',
        sizeBytes: file.size,
        program: uploadProgram,
        category: 'Uploaded Rule Source',
        ruleCodes: inferRuleCodesFromFilename(file.name),
        status: 'uploaded',
        active: true,
        uploadedAt: now,
        updatedAt: now,
        notes: 'Uploaded to the shared Master RAG Library. Tag rule codes and mark Verified once reviewed.',
        contentPreview,
        contentTruncated,
        agentScope: ['Compliance Gate Agent', 'Audit Readiness Agent'],
        versionTag: 'Uploaded',
      };
      addRagDocument(record);
      added += 1;
    }

    setUploadStatusMessage(
      `Added ${added} file${added === 1 ? '' : 's'} to the Master RAG Library. Review rule tags and mark Verified when ready.`
    );
  }

  function handleSaveManualDoc(e: React.FormEvent) {
    e.preventDefault();
    if (!manualTitle.trim()) return;
    const now = new Date().toISOString();
    addRagDocument({
      id: `RAG-${Date.now().toString(36).toUpperCase()}-${Math.random().toString(36).slice(2, 6).toUpperCase()}`,
      title: manualTitle.trim(),
      fileName: null,
      mimeType: 'text/markdown',
      sizeBytes: new Blob([manualContent]).size,
      program: manualProgram,
      category: manualCategory.trim() || 'Manual Rule Entry',
      ruleCodes: manualRuleCodes.length > 0 ? manualRuleCodes : ['DOCS-REQ'],
      status: 'uploaded',
      active: true,
      uploadedAt: now,
      updatedAt: now,
      notes: manualNotes.trim(),
      contentPreview: manualContent.trim(),
      agentScope: RAG_AGENT_SCOPES.slice(0, 3),
      versionTag: manualVersionTag.trim() || 'v1.0',
    });
    setManualTitle('');
    setManualNotes('');
    setManualContent('');
    setManualRuleCodes(['DOCS-REQ']);
    setShowManualModal(false);
    setUploadStatusMessage('Added manual rule entry to the Master RAG Library.');
  }

  function handleExportLibraryJson() {
    const payload = JSON.stringify(
      {
        exportedAt: new Date().toISOString(),
        source: 'Davi Master RAG Library',
        documents: store.documents,
        evaluationsCount: store.evaluations.length,
      },
      null,
      2
    );
    const blob = new Blob([payload], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `rollero-master-rag-library-${todayIso()}.json`;
    a.click();
    URL.revokeObjectURL(url);
  }

  async function handleImportLibraryJson(file: File | undefined) {
    if (!file) return;
    const text = await file.text();
    const res = importMasterRagSnapshot(text);
    setUploadStatusMessage(res.message);
  }

  function toggleManualRuleCode(code: RagRuleCode) {
    setManualRuleCodes((prev) =>
      prev.includes(code) ? prev.filter((c) => c !== code) : [...prev, code]
    );
  }

  function toggleDocRuleCode(doc: RagDocumentRecord, code: RagRuleCode) {
    const exists = doc.ruleCodes.includes(code);
    const next = exists ? doc.ruleCodes.filter((c) => c !== code) : [...doc.ruleCodes, code];
    updateRagDocument(doc.id, { ruleCodes: next });
  }

  return (
    <div className="space-y-5">
      {/* Section Header & Sub-Navigation */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <div className="text-[11px] font-semibold uppercase tracking-wider text-blue-700">
            Shared AI Knowledge Base · {activePropertyName ?? 'All Davi Portfolio Ecosystem Properties'}
          </div>
          <h1 className="font-display text-xl font-bold text-slate-900 mt-0.5">
            Master RAG Library &amp; Compliance Gate
          </h1>
          <p className="text-xs text-slate-600 mt-1 max-w-2xl">
            Central rule-source library referenced by all Davi Portfolio Ecosystem AI agents. Includes 9
            verified Master RAG sources (HUD 4350.3 REV-1 CHG-4, 4050.5 REV-1 Ch. 1 &amp; 10,
            4410.1 REV-2, Principles of Financial Accounting, CHFA Pre-HOTMA, plus HUD.gov
            Multifamily/PBRA, Public Housing/PIH, and Indian Housing/ONAP guidance). Upload more
            files anytime.
          </p>
        </div>

        <div className="inline-flex bg-slate-200/80 p-1 rounded-md self-start md:self-auto shrink-0">
          {(
            [
              { key: 'gate', label: 'Compliance Gate', icon: ShieldCheck },
              { key: 'library', label: `Master RAG Library (${store.documents.length})`, icon: BookOpen },
              { key: 'history', label: `Run History (${store.evaluations.length})`, icon: History },
            ] as const
          ).map((tab) => {
            const Icon = tab.icon;
            const isActive = subTab === tab.key;
            return (
              <button
                key={tab.key}
                type="button"
                onClick={() => setSubTab(tab.key)}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded transition-colors whitespace-nowrap cursor-pointer ${
                  isActive
                    ? 'bg-slate-900 text-white shadow-sm'
                    : 'text-slate-700 hover:text-slate-900'
                }`}
              >
                <Icon className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Compact Library Readiness Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 bg-white border border-slate-200 rounded-md divide-y sm:divide-y-0 sm:divide-x divide-slate-200">
        <div className="px-4 py-3">
          <div className="text-[11px] font-medium text-slate-500">Active RAG Sources</div>
          <div className="font-mono text-lg font-bold text-slate-900 tabular-nums mt-0.5">
            {activeCount}
          </div>
        </div>
        <div className="px-4 py-3">
          <div className="text-[11px] font-medium text-slate-500">Verified Rule Files</div>
          <div className="font-mono text-lg font-bold text-emerald-700 tabular-nums mt-0.5">
            {verifiedCount}
          </div>
        </div>
        <div className="px-4 py-3">
          <div className="text-[11px] font-medium text-slate-500">Uploaded (Pending Review)</div>
          <div className="font-mono text-lg font-bold text-blue-700 tabular-nums mt-0.5">
            {uploadedCount}
          </div>
        </div>
        <div className="px-4 py-3">
          <div className="text-[11px] font-medium text-slate-500">Placeholders to Verify</div>
          <div className="font-mono text-lg font-bold text-amber-700 tabular-nums mt-0.5">
            {placeholderCount}
          </div>
        </div>
      </div>

      {/* COMPLIANCE GATE (matches user's dark two-column screenshot) */}
      {subTab === 'gate' && (
        <div className="bg-[#0b1120] text-slate-100 rounded-xl border border-slate-800 p-5 sm:p-6 shadow-sm">
          <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
            {/* Left Column: Submit a file to the compliance gate */}
            <form
              onSubmit={handleRunComplianceGate}
              className="xl:col-span-6 space-y-5"
            >
              <div className="flex items-center justify-between gap-2">
                <h2 className="font-display text-lg font-bold text-white">
                  Submit a file to the compliance gate
                </h2>
                <button
                  type="button"
                  onClick={() => setSubTab('library')}
                  className="text-[11px] font-medium text-blue-400 hover:text-blue-300 underline cursor-pointer whitespace-nowrap"
                >
                  Upload rule files
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label htmlFor="gate-file-id" className="block text-xs font-semibold text-slate-200 mb-1.5">
                    File ID
                  </label>
                  <input
                    id="gate-file-id"
                    type="text"
                    value={fileId}
                    onChange={(e) => setFileId(e.target.value)}
                    placeholder="auto"
                    className="w-full px-3 py-2 text-sm bg-[#0f172a] text-white placeholder-slate-500 border border-slate-700 rounded-lg focus:outline-none focus:border-blue-500"
                  />
                </div>

                <div>
                  <label htmlFor="gate-program" className="block text-xs font-semibold text-slate-200 mb-1.5">
                    Program
                  </label>
                  <select
                    id="gate-program"
                    value={program}
                    onChange={(e) => setProgram(e.target.value as GateProgram)}
                    className="w-full px-3 py-2 text-sm bg-[#0f172a] text-white border border-slate-700 rounded-lg focus:outline-none focus:border-blue-500"
                  >
                    {GATE_PROGRAMS.map((p) => (
                      <option key={p} value={p}>
                        {p}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label htmlFor="gate-cert" className="block text-xs font-semibold text-slate-200 mb-1.5">
                    Certification
                  </label>
                  <select
                    id="gate-cert"
                    value={certification}
                    onChange={(e) => setCertification(e.target.value as GateCertificationType)}
                    className="w-full px-3 py-2 text-sm bg-[#0f172a] text-white border border-slate-700 rounded-lg focus:outline-none focus:border-blue-500"
                  >
                    {GATE_CERTIFICATIONS.map((c) => (
                      <option key={c.value} value={c.value}>
                        {c.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label htmlFor="gate-due-date" className="block text-xs font-semibold text-slate-200 mb-1.5">
                  Due date
                </label>
                <input
                  id="gate-due-date"
                  type="date"
                  value={dueDate}
                  onChange={(e) => setDueDate(e.target.value)}
                  className="w-full px-3 py-2 text-sm bg-[#0f172a] text-white border border-slate-700 rounded-lg focus:outline-none focus:border-blue-500 [color-scheme:dark]"
                />
              </div>

              <div className="space-y-2.5">
                <div className="text-xs font-semibold text-slate-200">Documents present</div>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-x-4 gap-y-2.5">
                  {CORE_DOC_KEYS.map((key) => (
                    <label
                      key={key}
                      className="inline-flex items-center gap-2 text-sm text-slate-200 cursor-pointer select-none"
                    >
                      <input
                        type="checkbox"
                        checked={documentsPresent[key]}
                        onChange={(e) =>
                          setDocumentsPresent((prev) => ({ ...prev, [key]: e.target.checked }))
                        }
                        className="w-4 h-4 rounded accent-blue-600 bg-slate-900 border-slate-600 cursor-pointer"
                      />
                      <span>{GATE_DOCUMENT_LABELS[key]}</span>
                    </label>
                  ))}
                </div>
              </div>

              <div className="space-y-2.5">
                <div className="text-xs font-semibold text-slate-200">Signatures</div>
                <div className="grid grid-cols-2 gap-x-4 gap-y-2.5">
                  <label className="inline-flex items-center gap-2 text-sm text-slate-200 cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={signatures.head_of_household}
                      onChange={(e) =>
                        setSignatures((prev) => ({ ...prev, head_of_household: e.target.checked }))
                      }
                      className="w-4 h-4 rounded accent-blue-600 cursor-pointer"
                    />
                    <span>head of household</span>
                  </label>
                  <label className="inline-flex items-center gap-2 text-sm text-slate-200 cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={signatures.manager}
                      onChange={(e) =>
                        setSignatures((prev) => ({ ...prev, manager: e.target.checked }))
                      }
                      className="w-4 h-4 rounded accent-blue-600 cursor-pointer"
                    />
                    <span>manager</span>
                  </label>
                </div>
              </div>

              {/* Optional expandable checks for full 7-rule evaluation */}
              <div className="border-t border-slate-800 pt-4">
                <button
                  type="button"
                  onClick={() => setShowAdvancedGateFields((v) => !v)}
                  className="text-xs font-medium text-slate-400 hover:text-slate-200 cursor-pointer"
                >
                  {showAdvancedGateFields
                    ? 'Hide AI & income verification inputs'
                    : 'Show AI, income & additional document inputs'}
                </button>

                {showAdvancedGateFields && (
                  <div className="mt-4 space-y-4">
                    <div className="grid grid-cols-2 gap-2.5">
                      {EXTRA_DOC_KEYS.map((key) => (
                        <label
                          key={key}
                          className="inline-flex items-center gap-2 text-xs text-slate-300 cursor-pointer select-none"
                        >
                          <input
                            type="checkbox"
                            checked={documentsPresent[key]}
                            onChange={(e) =>
                              setDocumentsPresent((prev) => ({ ...prev, [key]: e.target.checked }))
                            }
                            className="w-3.5 h-3.5 rounded accent-blue-600 cursor-pointer"
                          />
                          <span>{GATE_DOCUMENT_LABELS[key]}</span>
                        </label>
                      ))}
                      <label className="inline-flex items-center gap-2 text-xs text-slate-300 cursor-pointer select-none">
                        <input
                          type="checkbox"
                          checked={signatures.co_applicant}
                          onChange={(e) =>
                            setSignatures((prev) => ({ ...prev, co_applicant: e.target.checked }))
                          }
                          className="w-3.5 h-3.5 rounded accent-blue-600 cursor-pointer"
                        />
                        <span>co-applicant signature</span>
                      </label>
                      <label className="inline-flex items-center gap-2 text-xs text-slate-300 cursor-pointer select-none">
                        <input
                          type="checkbox"
                          checked={signatures.dates_present}
                          onChange={(e) =>
                            setSignatures((prev) => ({ ...prev, dates_present: e.target.checked }))
                          }
                          className="w-3.5 h-3.5 rounded accent-blue-600 cursor-pointer"
                        />
                        <span>all signatures dated</span>
                      </label>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <div>
                        <label htmlFor="gate-submitted-date" className="block text-[11px] font-medium text-slate-300 mb-1">
                          Submitted date
                        </label>
                        <input
                          id="gate-submitted-date"
                          type="date"
                          value={submittedDate}
                          onChange={(e) => setSubmittedDate(e.target.value)}
                          className="w-full px-2.5 py-1.5 text-xs bg-[#0f172a] text-white border border-slate-700 rounded-md [color-scheme:dark]"
                        />
                      </div>
                      <div>
                        <label htmlFor="gate-hh-size" className="block text-[11px] font-medium text-slate-300 mb-1">
                          Household size
                        </label>
                        <input
                          id="gate-hh-size"
                          type="number"
                          min={1}
                          max={8}
                          value={householdSize}
                          onChange={(e) => setHouseholdSize(Number(e.target.value) || 1)}
                          className="w-full px-2.5 py-1.5 text-xs bg-[#0f172a] text-white border border-slate-700 rounded-md"
                        />
                      </div>
                      <div>
                        <label htmlFor="gate-form-ver" className="block text-[11px] font-medium text-slate-300 mb-1">
                          Form version
                        </label>
                        <input
                          id="gate-form-ver"
                          type="text"
                          value={formVersion}
                          onChange={(e) => setFormVersion(e.target.value)}
                          className="w-full px-2.5 py-1.5 text-xs bg-[#0f172a] text-white border border-slate-700 rounded-md"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <div>
                        <label htmlFor="gate-entered-inc" className="block text-[11px] font-medium text-slate-300 mb-1">
                          Entered income ($)
                        </label>
                        <input
                          id="gate-entered-inc"
                          type="text"
                          inputMode="decimal"
                          value={enteredIncome}
                          onChange={(e) => setEnteredIncome(e.target.value)}
                          placeholder="e.g. 42500"
                          className="w-full px-2.5 py-1.5 text-xs bg-[#0f172a] text-white placeholder-slate-500 border border-slate-700 rounded-md"
                        />
                      </div>
                      <div>
                        <label htmlFor="gate-source-inc" className="block text-[11px] font-medium text-slate-300 mb-1">
                          Source-doc income ($)
                        </label>
                        <input
                          id="gate-source-inc"
                          type="text"
                          inputMode="decimal"
                          value={sourceDocIncome}
                          onChange={(e) => setSourceDocIncome(e.target.value)}
                          placeholder="e.g. 42480"
                          className="w-full px-2.5 py-1.5 text-xs bg-[#0f172a] text-white placeholder-slate-500 border border-slate-700 rounded-md"
                        />
                      </div>
                      <div>
                        <label htmlFor="gate-ai-conf" className="block text-[11px] font-medium text-slate-300 mb-1">
                          AI confidence (%)
                        </label>
                        <input
                          id="gate-ai-conf"
                          type="text"
                          inputMode="decimal"
                          value={extractionConfidence}
                          onChange={(e) => setExtractionConfidence(e.target.value)}
                          placeholder="0 - 100"
                          className="w-full px-2.5 py-1.5 text-xs bg-[#0f172a] text-white placeholder-slate-500 border border-slate-700 rounded-md"
                        />
                      </div>
                    </div>
                  </div>
                )}
              </div>

              <div className="pt-2 flex flex-wrap items-center gap-3">
                <button
                  type="submit"
                  className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-500 rounded-lg cursor-pointer transition-colors"
                >
                  <ShieldCheck className="w-4 h-4" aria-hidden="true" />
                  <span>Submit to Compliance Gate</span>
                </button>
                <span className="text-[11px] text-slate-400">
                  Evaluates all 7 rules against active Master RAG Library sources.
                </span>
              </div>
            </form>

            {/* Right Column: Result + Rules applied (placeholders) */}
            <div className="xl:col-span-6 space-y-4">
              {/* Gate Result Card */}
              <div className="bg-[#11192c] border border-slate-800 rounded-xl p-5">
                {!latestEvaluation ? (
                  <p className="text-sm text-slate-400">Submit a file to see the result.</p>
                ) : (
                  <div className="space-y-4">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div>
                        <div className="flex items-center gap-2">
                          <StatusIcon status={latestEvaluation.overallStatus} className="w-5 h-5" />
                          <span className="font-display text-base font-bold text-white">
                            {latestEvaluation.overallStatus === 'PASS'
                              ? 'Gate Passed'
                              : latestEvaluation.overallStatus === 'WARNING'
                                ? 'Review Required (Warnings)'
                                : 'Hold — Gate Failed'}
                          </span>
                        </div>
                        <div className="mt-1 text-xs text-slate-400 font-mono">
                          {latestEvaluation.fileId} · {latestEvaluation.program} ·{' '}
                          {latestEvaluation.certification}
                        </div>
                      </div>
                      <span
                        className={`px-2.5 py-1 text-[11px] font-semibold rounded-md ${statusBadgeClass(latestEvaluation.overallStatus)}`}
                      >
                        {latestEvaluation.passCount} Pass · {latestEvaluation.warningCount} Warn ·{' '}
                        {latestEvaluation.failCount} Fail
                      </span>
                    </div>

                    <div className="divide-y divide-slate-800 border-t border-slate-800">
                      {latestEvaluation.results.map((res) => (
                        <div key={res.code} className="py-2.5 flex items-start gap-2.5">
                          <StatusIcon status={res.status} className="w-4 h-4 mt-0.5 shrink-0" />
                          <div className="min-w-0 flex-1 space-y-0.5">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="font-mono text-xs font-bold text-white">
                                {res.code}
                              </span>
                              <span className="text-xs text-slate-300">{res.title}</span>
                              <span
                                className={`px-1.5 py-0.5 text-[10px] font-semibold rounded ${statusBadgeClass(res.status)}`}
                              >
                                {res.status}
                              </span>
                              {res.usesPlaceholderRule && (
                                <span className="text-[10px] text-amber-300 font-medium">
                                  Placeholder · VERIFY
                                </span>
                              )}
                            </div>
                            <p className="text-xs text-slate-300 leading-relaxed">{res.finding}</p>
                            {res.remediation && (
                              <p className="text-[11px] text-slate-400">
                                Next step: {res.remediation}
                              </p>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {/* Rules applied (placeholders) Card */}
              <div className="bg-[#11192c] border border-slate-800 rounded-xl p-5">
                <div className="flex items-center justify-between gap-2 mb-3">
                  <h3 className="font-display text-base font-bold text-white">
                    {ruleCoverage.every((r) => r.hasRealSource)
                      ? 'Rules applied (library verified)'
                      : 'Rules applied (placeholders)'}
                  </h3>
                  <span className="text-[11px] text-slate-400 font-mono">
                    {ruleCoverage.filter((r) => r.hasRealSource).length}/{ruleCoverage.length} sourced
                  </span>
                </div>

                <ul className="space-y-2 text-sm text-slate-200 list-disc pl-5">
                  {ruleCoverage.map((rule) => (
                    <li key={rule.code} className="leading-snug">
                      <span className="font-bold text-white">{rule.code}:</span>{' '}
                      <span className="text-slate-200">{rule.description}</span>{' '}
                      <span className={rule.hasRealSource ? 'text-emerald-400' : 'text-slate-300'}>
                        (
                        {rule.hasRealSource
                          ? `${rule.verifiedCount > 0 ? 'Verified' : 'Uploaded'} · ${rule.activeCount} file${rule.activeCount === 1 ? '' : 's'}`
                          : rule.sourceLabel}
                        )
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* MASTER RAG LIBRARY */}
      {subTab === 'library' && (
        <div className="space-y-4">
          {/* Upload Dropzone */}
          <div
            onDragOver={(e) => {
              e.preventDefault();
              setIsDragging(true);
            }}
            onDragLeave={() => setIsDragging(false)}
            onDrop={(e) => {
              e.preventDefault();
              setIsDragging(false);
              if (e.dataTransfer.files?.length) {
                void ingestFiles(e.dataTransfer.files);
              }
            }}
            className={`border-2 border-dashed rounded-lg p-6 text-center transition-colors ${
              isDragging
                ? 'border-blue-600 bg-blue-50'
                : 'border-slate-300 bg-white hover:border-slate-400'
            }`}
          >
            <FolderUp className="w-8 h-8 text-blue-700 mx-auto" aria-hidden="true" />
            <h2 className="font-display text-sm font-semibold text-slate-900 mt-2">
              Upload source files to the Master RAG Library
            </h2>
            <p className="text-xs text-slate-600 mt-1 max-w-xl mx-auto">
              Accepts <span className="font-mono">.txt, .md, .json, .csv, .pdf, .doc, .docx</span>.
              Text-based files are indexed directly for AI inspection; binary PDFs/Word docs store
              metadata, notes, and rule tags. Saved locally in this browser until cloud sync is connected.
            </p>

            <div className="mt-4 flex flex-wrap items-center justify-center gap-2.5">
              <select
                aria-label="Default program tag for uploaded files"
                value={uploadProgram}
                onChange={(e) => setUploadProgram(e.target.value as RagProgram)}
                className="px-2.5 py-2 text-xs bg-slate-50 border border-slate-300 rounded-md text-slate-800"
              >
                {RAG_PROGRAMS.map((p) => (
                  <option key={p} value={p}>
                    Tag: {p}
                  </option>
                ))}
              </select>

              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-md cursor-pointer"
              >
                <Upload className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Choose Files</span>
              </button>

              <button
                type="button"
                onClick={() => setShowManualModal(true)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-md cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Add Manual Rule</span>
              </button>

              <input
                ref={fileInputRef}
                type="file"
                multiple
                accept=".txt,.md,.json,.csv,.yaml,.yml,.pdf,.doc,.docx"
                className="hidden"
                onChange={(e) => {
                  if (e.target.files?.length) {
                    void ingestFiles(e.target.files);
                    e.target.value = '';
                  }
                }}
              />
            </div>

            {uploadStatusMessage && (
              <div className="mt-3 inline-flex items-center gap-1.5 text-xs font-medium text-blue-800 bg-blue-50 border border-blue-200 px-3 py-1.5 rounded-md">
                <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{uploadStatusMessage}</span>
                <button
                  type="button"
                  onClick={() => setUploadStatusMessage(null)}
                  className="ml-1 text-blue-600 hover:text-blue-900 cursor-pointer"
                  aria-label="Dismiss status message"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            )}
          </div>

          {/* Search, Filters & Library Tools */}
          <div className="bg-white border border-slate-200 rounded-lg p-3.5 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2 flex-1">
              <div className="relative flex-1 min-w-[200px] max-w-xs">
                <Search
                  className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2"
                  aria-hidden="true"
                />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search library, filenames, rules..."
                  className="w-full pl-8 pr-3 py-1.5 text-xs border border-slate-300 rounded-md focus:outline-none focus:border-blue-500"
                />
              </div>

              <select
                aria-label="Filter by program"
                value={filterProgram}
                onChange={(e) => setFilterProgram(e.target.value as 'ALL' | RagProgram)}
                className="px-2.5 py-1.5 text-xs border border-slate-300 rounded-md bg-white"
              >
                <option value="ALL">All Programs</option>
                {RAG_PROGRAMS.map((p) => (
                  <option key={p} value={p}>
                    {p}
                  </option>
                ))}
              </select>

              <select
                aria-label="Filter by status"
                value={filterStatus}
                onChange={(e) => setFilterStatus(e.target.value as 'ALL' | RagDocumentStatus)}
                className="px-2.5 py-1.5 text-xs border border-slate-300 rounded-md bg-white"
              >
                <option value="ALL">All Statuses</option>
                <option value="placeholder">Placeholder (VERIFY)</option>
                <option value="uploaded">Uploaded</option>
                <option value="verified">Verified</option>
              </select>

              <select
                aria-label="Filter by rule code"
                value={filterRule}
                onChange={(e) => setFilterRule(e.target.value as 'ALL' | RagRuleCode)}
                className="px-2.5 py-1.5 text-xs border border-slate-300 rounded-md bg-white"
              >
                <option value="ALL">All Rule Codes</option>
                {GATE_RULE_DEFINITIONS.map((r) => (
                  <option key={r.code} value={r.code}>
                    {r.code}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={handleExportLibraryJson}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-md cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Export JSON</span>
              </button>
              <button
                type="button"
                onClick={() => importJsonRef.current?.click()}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-md cursor-pointer"
              >
                <Upload className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Import JSON</span>
              </button>
              <input
                ref={importJsonRef}
                type="file"
                accept=".json"
                className="hidden"
                onChange={(e) => {
                  void handleImportLibraryJson(e.target.files?.[0]);
                  e.target.value = '';
                }}
              />
              {!confirmResetPlaceholders ? (
                <button
                  type="button"
                  onClick={() => setConfirmResetPlaceholders(true)}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-slate-600 hover:text-rose-700 border border-slate-200 rounded-md cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Reset</span>
                </button>
              ) : (
                <div className="inline-flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      resetMasterRagPlaceholders();
                      setConfirmResetPlaceholders(false);
                      setUploadStatusMessage(
                        'Reset Master RAG Library to the 9 verified master sources and 7 placeholder templates.'
                      );
                    }}
                    className="px-2.5 py-1.5 text-xs font-semibold text-white bg-rose-600 hover:bg-rose-700 rounded-md cursor-pointer"
                  >
                    Confirm Reset
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmResetPlaceholders(false)}
                    className="px-2 py-1.5 text-xs text-slate-600 hover:text-slate-900 cursor-pointer"
                  >
                    Cancel
                  </button>
                </div>
              )}
            </div>
          </div>

          {/* Document Cards */}
          {filteredDocs.length === 0 ? (
            <div className="bg-white border border-slate-200 rounded-lg p-8 text-center text-xs text-slate-500">
              No Master RAG Library documents match your current filters.
            </div>
          ) : (
            <div className="space-y-3">
              {filteredDocs.map((doc) => (
                <div
                  key={doc.id}
                  className={`bg-white border rounded-lg p-4 transition-colors ${
                    doc.active ? 'border-slate-200' : 'border-slate-200 opacity-65 bg-slate-50'
                  }`}
                >
                  <div className="flex flex-col md:flex-row md:items-start justify-between gap-3">
                    <div className="min-w-0 flex-1 space-y-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <FileText className="w-4 h-4 text-slate-500 shrink-0" aria-hidden="true" />
                        <h3 className="text-sm font-semibold text-slate-900 truncate">{doc.title}</h3>
                        <span
                          className={`px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide rounded ${
                            doc.status === 'verified'
                              ? 'bg-emerald-100 text-emerald-800'
                              : doc.status === 'uploaded'
                                ? 'bg-blue-100 text-blue-800'
                                : 'bg-amber-100 text-amber-800'
                          }`}
                        >
                          {doc.status === 'placeholder' ? 'Placeholder · VERIFY' : doc.status}
                        </span>
                        <span className="px-2 py-0.5 text-[10px] font-medium bg-slate-100 text-slate-700 rounded">
                          {doc.program}
                        </span>
                        {doc.isBundledMaster && (
                          <span className="px-2 py-0.5 text-[10px] font-semibold bg-blue-100 text-blue-800 rounded">
                            Master Source
                          </span>
                        )}
                        {doc.sizeBytes > 0 && (
                          <span className="text-[11px] font-mono text-slate-500">
                            {formatBytes(doc.sizeBytes)}
                            {doc.lineCount ? ` · ${doc.lineCount.toLocaleString()} lines` : ''}
                          </span>
                        )}
                      </div>

                      {doc.fileName && (
                        <div className="text-[11px] font-mono text-slate-500">{doc.fileName}</div>
                      )}
                      {doc.externalUrl && (
                        <div className="text-[11px] font-mono text-blue-700 break-all">
                          Source: {doc.externalUrl}
                        </div>
                      )}

                      {doc.notes && (
                        <p className="text-xs text-slate-600 leading-relaxed">{doc.notes}</p>
                      )}

                      {/* Rule Code Toggles */}
                      <div className="flex flex-wrap items-center gap-1.5 pt-1">
                        <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-400 mr-1">
                          Rules:
                        </span>
                        {GATE_RULE_DEFINITIONS.map((def) => {
                          const tagged = doc.ruleCodes.includes(def.code);
                          return (
                            <button
                              key={def.code}
                              type="button"
                              onClick={() => toggleDocRuleCode(doc, def.code)}
                              className={`px-1.5 py-0.5 text-[10px] font-mono font-semibold rounded border cursor-pointer transition-colors ${
                                tagged
                                  ? 'bg-slate-900 text-white border-slate-900'
                                  : 'bg-white text-slate-400 border-slate-200 hover:border-slate-400 hover:text-slate-700'
                              }`}
                              title={tagged ? `Remove ${def.code}` : `Tag ${def.code}`}
                            >
                              {def.code}
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => {
                          setPreviewDoc(doc);
                          setFullTextQuery('');
                          setFullTextError(null);
                        }}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded cursor-pointer"
                      >
                        <Eye className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Preview</span>
                      </button>

                      {doc.assetPath && (
                        <a
                          href={doc.assetPath}
                          download={doc.fileName ?? undefined}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-blue-700 bg-blue-50 border border-blue-200 hover:bg-blue-100 rounded"
                        >
                          <Download className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>Download</span>
                        </a>
                      )}

                      <button
                        type="button"
                        onClick={() =>
                          updateRagDocument(doc.id, {
                            status: doc.status === 'verified' ? 'uploaded' : 'verified',
                          })
                        }
                        className={`inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium rounded border cursor-pointer ${
                          doc.status === 'verified'
                            ? 'text-emerald-800 bg-emerald-50 border-emerald-200 hover:bg-emerald-100'
                            : 'text-slate-700 bg-white border-slate-300 hover:bg-slate-50'
                        }`}
                      >
                        <ShieldCheck className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>{doc.status === 'verified' ? 'Verified' : 'Mark Verified'}</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => updateRagDocument(doc.id, { active: !doc.active })}
                        className="px-2.5 py-1.5 text-xs font-medium text-slate-600 bg-white border border-slate-200 hover:bg-slate-50 rounded cursor-pointer"
                      >
                        {doc.active ? 'Disable' : 'Enable'}
                      </button>

                      <button
                        type="button"
                        onClick={() => deleteRagDocument(doc.id)}
                        aria-label={`Remove ${doc.title}`}
                        className="p-1.5 text-slate-400 hover:text-rose-600 rounded hover:bg-rose-50 cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* RUN HISTORY */}
      {subTab === 'history' && (
        <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
          <div className="px-4 py-3 border-b border-slate-200 flex items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-sm font-semibold text-slate-900">
                Compliance Gate Run History
              </h2>
              <p className="text-xs text-slate-500">
                Recent file submissions checked against the Master RAG Library.
              </p>
            </div>
            {store.evaluations.length > 0 && (
              <button
                type="button"
                onClick={clearGateEvaluationHistory}
                className="text-xs font-medium text-slate-600 hover:text-rose-700 cursor-pointer"
              >
                Clear history
              </button>
            )}
          </div>

          {store.evaluations.length === 0 ? (
            <div className="p-8 text-center text-xs text-slate-500">
              No compliance gate submissions yet. Run your first check from the Compliance Gate tab.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead className="bg-slate-50 border-b border-slate-200 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                  <tr>
                    <th className="px-4 py-2.5">File ID</th>
                    <th className="px-4 py-2.5">Program</th>
                    <th className="px-4 py-2.5">Certification</th>
                    <th className="px-4 py-2.5">Result</th>
                    <th className="px-4 py-2.5">Score</th>
                    <th className="px-4 py-2.5">Evaluated</th>
                    <th className="px-4 py-2.5 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 text-xs">
                  {store.evaluations.map((ev) => (
                    <tr key={ev.id} className="hover:bg-slate-50">
                      <td className="px-4 py-2.5 font-mono font-semibold text-slate-900">
                        {ev.fileId}
                      </td>
                      <td className="px-4 py-2.5 text-slate-700">{ev.program}</td>
                      <td className="px-4 py-2.5 text-slate-600">{ev.certification}</td>
                      <td className="px-4 py-2.5">
                        <span
                          className={`inline-flex items-center gap-1 px-2 py-0.5 text-[10px] font-semibold rounded ${
                            ev.overallStatus === 'PASS'
                              ? 'bg-emerald-100 text-emerald-800'
                              : ev.overallStatus === 'WARNING'
                                ? 'bg-amber-100 text-amber-800'
                                : 'bg-rose-100 text-rose-800'
                          }`}
                        >
                          {ev.overallStatus}
                        </span>
                      </td>
                      <td className="px-4 py-2.5 font-mono text-slate-600 tabular-nums">
                        {ev.passCount}P / {ev.warningCount}W / {ev.failCount}F
                      </td>
                      <td className="px-4 py-2.5 text-slate-500 whitespace-nowrap">
                        {new Date(ev.evaluatedAt).toLocaleString()}
                      </td>
                      <td className="px-4 py-2.5 text-right">
                        <button
                          type="button"
                          onClick={() => {
                            setLatestEvaluation(ev);
                            setSubTab('gate');
                          }}
                          className="text-blue-700 hover:text-blue-900 font-medium cursor-pointer"
                        >
                          Open
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* Preview Modal */}
      {previewDoc && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl border border-slate-200 max-w-2xl w-full max-h-[85vh] flex flex-col overflow-hidden shadow-xl">
            <div className="px-5 py-4 border-b border-slate-200 flex items-start justify-between gap-3">
              <div className="min-w-0">
                <div className="text-[11px] font-mono text-slate-500">{previewDoc.id}</div>
                <h3 className="font-display text-base font-bold text-slate-900 truncate">
                  {previewDoc.title}
                </h3>
                <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-slate-600">
                  <span>{previewDoc.program}</span>
                  <span>·</span>
                  <span>{previewDoc.category}</span>
                  {previewDoc.fileName && (
                    <>
                      <span>·</span>
                      <span className="font-mono text-[11px]">{previewDoc.fileName}</span>
                    </>
                  )}
                </div>
              </div>
              <button
                type="button"
                onClick={() => setPreviewDoc(null)}
                className="p-1 text-slate-400 hover:text-slate-900 rounded cursor-pointer"
                aria-label="Close preview"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-5 overflow-y-auto space-y-4">
              {previewDoc.notes && (
                <div className="bg-amber-50 border border-amber-200 rounded-md p-3 text-xs text-amber-900 flex items-start gap-2">
                  <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5 text-amber-700" aria-hidden="true" />
                  <span>{previewDoc.notes}</span>
                </div>
              )}

              <div>
                <div className="flex flex-wrap items-center justify-between gap-2 mb-1.5">
                  <div className="text-xs font-semibold text-slate-700">Indexed Summary</div>
                  {previewDoc.assetPath && (
                    <div className="flex items-center gap-2">
                      {!fullTextCache[previewDoc.id] && (
                        <button
                          type="button"
                          onClick={() => void loadFullSourceText(previewDoc)}
                          disabled={fullTextLoading}
                          className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-semibold text-white bg-blue-700 hover:bg-blue-600 rounded cursor-pointer disabled:opacity-50"
                        >
                          <Search className="w-3 h-3" aria-hidden="true" />
                          <span>
                            {fullTextLoading ? 'Loading file...' : 'Load Full Text & Search'}
                          </span>
                        </button>
                      )}
                      <a
                        href={previewDoc.assetPath}
                        download={previewDoc.fileName ?? undefined}
                        className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-medium text-blue-700 bg-blue-50 border border-blue-200 hover:bg-blue-100 rounded"
                      >
                        <Download className="w-3 h-3" aria-hidden="true" />
                        <span>Download Full File</span>
                      </a>
                    </div>
                  )}
                </div>

                {!fullTextCache[previewDoc.id] ? (
                  <pre className="bg-slate-950 text-slate-100 text-xs font-mono p-4 rounded-lg whitespace-pre-wrap break-words max-h-[360px] overflow-y-auto leading-relaxed">
                    {previewDoc.contentPreview || 'No text content stored yet.'}
                  </pre>
                ) : (
                  <div className="space-y-2">
                    <div className="relative">
                      <Search
                        className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2"
                        aria-hidden="true"
                      />
                      <input
                        type="search"
                        value={fullTextQuery}
                        onChange={(e) => setFullTextQuery(e.target.value)}
                        placeholder={`Search ${previewDoc.lineCount?.toLocaleString() ?? 'all'} lines (e.g. 9887, 120 days, passbook, repayment)...`}
                        className="w-full pl-8 pr-3 py-1.5 text-xs border border-slate-300 rounded-md focus:outline-none focus:border-blue-500"
                      />
                    </div>
                    <div className="text-[11px] text-slate-500">
                      {fullTextQuery.trim()
                        ? `Showing ${fullTextMatches.length} matching line${fullTextMatches.length === 1 ? '' : 's'} (max 80 shown).`
                        : 'Showing first 120 lines — type a keyword above to search the entire file.'}
                    </div>
                    <pre className="bg-slate-950 text-slate-100 text-[11px] font-mono p-4 rounded-lg whitespace-pre-wrap break-words max-h-[340px] overflow-y-auto leading-relaxed">
                      {fullTextMatches.length === 0
                        ? 'No matching lines found.'
                        : fullTextMatches
                            .map((m) => `L${m.lineNum}: ${m.line}`)
                            .join('\n')}
                    </pre>
                  </div>
                )}

                {fullTextError && (
                  <p className="mt-1.5 text-[11px] text-rose-700">{fullTextError}</p>
                )}
                {previewDoc.contentTruncated && (
                  <p className="mt-1.5 text-[11px] text-amber-700">
                    Preview truncated to fit browser storage limits. Original full document should be archived separately.
                  </p>
                )}
              </div>

              <div className="text-[11px] text-slate-500">
                Agent scope: {previewDoc.agentScope.join(', ') || 'All agents'}
              </div>
            </div>

            <div className="px-5 py-3 border-t border-slate-200 bg-slate-50 flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => {
                  updateRagDocument(previewDoc.id, {
                    status: previewDoc.status === 'verified' ? 'uploaded' : 'verified',
                  });
                  setPreviewDoc(null);
                }}
                className="px-3 py-1.5 text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded cursor-pointer"
              >
                {previewDoc.status === 'verified' ? 'Mark Unverified' : 'Mark Verified'}
              </button>
              <button
                type="button"
                onClick={() => setPreviewDoc(null)}
                className="px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Manual Rule Entry Modal */}
      {showManualModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 flex items-center justify-center p-4">
          <form
            onSubmit={handleSaveManualDoc}
            className="bg-white rounded-xl border border-slate-200 max-w-xl w-full max-h-[85vh] flex flex-col overflow-hidden shadow-xl"
          >
            <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
              <h3 className="font-display text-base font-bold text-slate-900">
                Add Manual Rule Source Entry
              </h3>
              <button
                type="button"
                onClick={() => setShowManualModal(false)}
                className="p-1 text-slate-400 hover:text-slate-900 cursor-pointer"
                aria-label="Close modal"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-5 overflow-y-auto space-y-3.5 text-xs">
              <div>
                <label htmlFor="rag-manual-title" className="block font-semibold text-slate-700 mb-1">
                  Title
                </label>
                <input
                  id="rag-manual-title"
                  required
                  type="text"
                  value={manualTitle}
                  onChange={(e) => setManualTitle(e.target.value)}
                  placeholder="e.g. HUD Handbook 4350.3 Rev-1 Ch. 7 Recertifications"
                  className="w-full px-3 py-2 border border-slate-300 rounded-md focus:outline-none focus:border-blue-500"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label htmlFor="rag-manual-prog" className="block font-semibold text-slate-700 mb-1">
                    Program
                  </label>
                  <select
                    id="rag-manual-prog"
                    value={manualProgram}
                    onChange={(e) => setManualProgram(e.target.value as RagProgram)}
                    className="w-full px-2.5 py-2 border border-slate-300 rounded-md bg-white"
                  >
                    {RAG_PROGRAMS.map((p) => (
                      <option key={p} value={p}>
                        {p}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label htmlFor="rag-manual-cat" className="block font-semibold text-slate-700 mb-1">
                    Category
                  </label>
                  <input
                    id="rag-manual-cat"
                    type="text"
                    value={manualCategory}
                    onChange={(e) => setManualCategory(e.target.value)}
                    className="w-full px-2.5 py-2 border border-slate-300 rounded-md"
                  />
                </div>
                <div>
                  <label htmlFor="rag-manual-ver" className="block font-semibold text-slate-700 mb-1">
                    Version tag
                  </label>
                  <input
                    id="rag-manual-ver"
                    type="text"
                    value={manualVersionTag}
                    onChange={(e) => setManualVersionTag(e.target.value)}
                    className="w-full px-2.5 py-2 border border-slate-300 rounded-md"
                  />
                </div>
              </div>

              <div>
                <div className="font-semibold text-slate-700 mb-1.5">Applies to Rule Codes</div>
                <div className="flex flex-wrap gap-1.5">
                  {GATE_RULE_DEFINITIONS.map((def) => {
                    const active = manualRuleCodes.includes(def.code);
                    return (
                      <button
                        key={def.code}
                        type="button"
                        onClick={() => toggleManualRuleCode(def.code)}
                        className={`px-2 py-1 text-[11px] font-mono font-semibold rounded border cursor-pointer ${
                          active
                            ? 'bg-slate-900 text-white border-slate-900'
                            : 'bg-white text-slate-600 border-slate-300'
                        }`}
                      >
                        {def.code}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <label htmlFor="rag-manual-notes" className="block font-semibold text-slate-700 mb-1">
                  Citation / Reviewer Notes
                </label>
                <input
                  id="rag-manual-notes"
                  type="text"
                  value={manualNotes}
                  onChange={(e) => setManualNotes(e.target.value)}
                  placeholder="Optional handbook URL, section citation, or effective date"
                  className="w-full px-3 py-2 border border-slate-300 rounded-md"
                />
              </div>

              <div>
                <label htmlFor="rag-manual-content" className="block font-semibold text-slate-700 mb-1">
                  Rule Text / Excerpt
                </label>
                <textarea
                  id="rag-manual-content"
                  rows={5}
                  value={manualContent}
                  onChange={(e) => setManualContent(e.target.value)}
                  placeholder="Paste rule instructions, income table rows, or compliance checklist text..."
                  className="w-full px-3 py-2 border border-slate-300 rounded-md font-mono"
                />
              </div>
            </div>

            <div className="px-5 py-3 border-t border-slate-200 bg-slate-50 flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowManualModal(false)}
                className="px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-1.5 text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded cursor-pointer"
              >
                Save to Library
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
