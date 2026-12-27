import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Bot,
  CalendarClock,
  CheckCircle2,
  Eye,
  FileSignature,
  FileText,
  FolderOpen,
  RotateCcw,
  Search,
  Send,
  ShieldCheck,
  Upload,
  X,
} from 'lucide-react';
import {
  attachTemplateSourceFile,
  countersignFormPacket,
  dispatchFormsPacketToTenant,
  FORM_CATEGORIES,
  resetFormsLibraryStore,
  selectFormsForTrigger,
  subscribeFormsLibraryStore,
  TRIGGER_LABELS,
} from '../../lib/formsLibraryStore';
import { formatBytes, isReadableTextFile } from '../../lib/masterRagLibrary';
import type {
  FormCategory,
  FormDispatchTrigger,
  FormsLibrarySnapshot,
  FormTemplate,
  TenantFormPacket,
} from '../../types/formsLibrary';

type SubTab = 'library' | 'dispatch' | 'packets';

interface FormsLibraryViewProps {
  managerName: string;
  activePropertyName?: string;
}

export function FormsLibraryView({ managerName, activePropertyName }: FormsLibraryViewProps) {
  const [subTab, setSubTab] = useState<SubTab>('library');
  const [snap, setSnap] = useState<FormsLibrarySnapshot | null>(null);
  const [search, setSearch] = useState('');
  const [filterCategory, setFilterCategory] = useState<'ALL' | FormCategory>('ALL');
  const [previewTemplate, setPreviewTemplate] = useState<FormTemplate | null>(null);
  const [uploadTargetId, setUploadTargetId] = useState<string | null>(null);
  const [noticeBanner, setNoticeBanner] = useState<string | null>(null);

  // AI Agent Dispatch State
  const [trigger, setTrigger] = useState<FormDispatchTrigger>('annual_recert');
  const [selectedFormIds, setSelectedFormIds] = useState<string[]>([]);
  const [tenantName, setTenantName] = useState('Pedro Guerrero');
  const [tenantEmail, setTenantEmail] = useState('hustonpedro76@gmail.com');
  const [unitNumber, setUnitNumber] = useState('204B');
  const [propertyName, setPropertyName] = useState(activePropertyName || 'Harborview Apartments');
  const [dueDate, setDueDate] = useState('2027-01-25');
  const [agentReason, setAgentReason] = useState(
    'Annual recertification cycle opened. Please complete and electronically sign the required forms (including the Recert application) in your Tenant Portal.'
  );
  const [sending, setSending] = useState(false);

  // Packet viewer state
  const [viewingPacket, setViewingPacket] = useState<TenantFormPacket | null>(null);

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    return subscribeFormsLibraryStore(setSnap);
  }, []);

  useEffect(() => {
    if (!snap) return;
    const autoIds = selectFormsForTrigger(trigger, snap.templates).map((t) => t.id);
    setSelectedFormIds(autoIds);
  }, [trigger, snap?.templates.length]);

  const filteredTemplates = useMemo(() => {
    if (!snap) return [];
    const q = search.trim().toLowerCase();
    return snap.templates.filter((t) => {
      if (filterCategory !== 'ALL' && t.category !== filterCategory) return false;
      if (!q) return true;
      return (
        t.code.toLowerCase().includes(q) ||
        t.title.toLowerCase().includes(q) ||
        t.description.toLowerCase().includes(q) ||
        t.sourceModule.toLowerCase().includes(q) ||
        t.programs.some((p) => p.toLowerCase().includes(q))
      );
    });
  }, [snap, search, filterCategory]);

  const mondayPlaceholder = snap?.templates.find((t) => t.id === 'FORM-RECERT');
  const awaitTenantCount =
    snap?.packets.filter((p) => p.status === 'SENT_TO_TENANT').length ?? 0;
  const awaitCountersignCount =
    snap?.packets.filter((p) => p.status === 'TENANT_SIGNED').length ?? 0;
  const completedCount =
    snap?.packets.filter((p) => p.status === 'COUNTERSIGNED').length ?? 0;

  async function handleFileSelected(file: File | undefined) {
    if (!file || !uploadTargetId) return;
    let preview =
      'Binary form file stored in the Forms Library metadata registry. Replace anytime with an updated revision.';
    if (isReadableTextFile(file)) {
      try {
        preview = (await file.text()).slice(0, 60_000);
      } catch {
        preview = '[Unable to read text content from uploaded file]';
      }
    }
    attachTemplateSourceFile({
      formId: uploadTargetId,
      fileName: file.name,
      sizeBytes: file.size,
      contentPreview: preview,
    });
    const tpl = snap?.templates.find((t) => t.id === uploadTargetId);
    setNoticeBanner(
      `Uploaded "${file.name}" for ${tpl?.code ?? 'form'}. Status updated to Active.`
    );
    setUploadTargetId(null);
  }

  function triggerFileUpload(formId: string) {
    setUploadTargetId(formId);
    fileInputRef.current?.click();
  }

  function toggleDispatchForm(id: string) {
    setSelectedFormIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  }

  async function handleDispatchPacket(e: React.FormEvent) {
    e.preventDefault();
    if (selectedFormIds.length === 0) return;
    setSending(true);
    try {
      const sent = await dispatchFormsPacketToTenant({
        formIds: selectedFormIds,
        trigger,
        tenantEmail,
        tenantName,
        unitNumber,
        propertyName,
        dueDate,
        sentByAgent: `Davi Portfolio Ecosystem AI (${TRIGGER_LABELS[trigger]})`,
        agentReason,
      });
      setNoticeBanner(
        `Sent ${sent.length} form${sent.length === 1 ? '' : 's'} to ${tenantName} (${tenantEmail}) in the Tenant Portal for electronic signature.`
      );
      setSubTab('packets');
    } finally {
      setSending(false);
    }
  }

  async function handleCountersign(packet: TenantFormPacket) {
    await countersignFormPacket({ packetId: packet.packetId, managerName });
    setNoticeBanner(`Countersigned ${packet.formCode} for ${packet.tenantName}.`);
    setViewingPacket(null);
  }

  if (!snap) return null;

  return (
    <div className="space-y-6">
      <input
        ref={fileInputRef}
        type="file"
        accept=".pdf,.doc,.docx,.txt,.md,.json,.csv"
        className="hidden"
        onChange={(e) => {
          void handleFileSelected(e.target.files?.[0]);
          e.target.value = '';
        }}
      />

      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 border-b border-slate-200 pb-5">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-wider text-blue-700">
            All-Inclusive Forms Registry · AI Agent E-Signature Dispatch
          </p>
          <h1 className="font-display text-xl font-bold text-slate-900 mt-0.5">
            Forms Library &amp; Tenant E-Signatures
          </h1>
          <p className="text-xs text-slate-600 mt-1 max-w-2xl">
            Every form referenced across Leasing, Screening, HUD 50059 &amp; TRACS, Compliance,
            VAWA, Notices, and Maintenance in one library. The AI agent automatically sends required
            forms to the Tenant Portal for electronic signature.
          </p>
        </div>

        <div className="inline-flex bg-slate-200/80 p-1 rounded-md self-start lg:self-auto shrink-0">
          {(
            [
              { key: 'library', label: `Library (${snap.templates.length})`, icon: FolderOpen },
              { key: 'dispatch', label: 'AI Send to Tenant', icon: Bot },
              { key: 'packets', label: `E-Sign Packets (${snap.packets.length})`, icon: FileSignature },
            ] as const
          ).map((t) => {
            const Icon = t.icon;
            return (
              <button
                key={t.key}
                type="button"
                onClick={() => setSubTab(t.key)}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded cursor-pointer whitespace-nowrap ${
                  subTab === t.key ? 'bg-blue-800 text-white shadow-sm' : 'text-slate-700'
                }`}
              >
                <Icon className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{t.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {noticeBanner && (
        <div className="flex items-center justify-between gap-3 px-4 py-2.5 text-xs font-medium bg-blue-50 border border-blue-200 text-blue-900 rounded-md">
          <span className="inline-flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-blue-700 shrink-0" aria-hidden="true" />
            {noticeBanner}
          </span>
          <button
            type="button"
            onClick={() => setNoticeBanner(null)}
            className="text-blue-700 hover:text-blue-950 cursor-pointer"
            aria-label="Dismiss message"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Monday Recert Upload Banner */}
      {mondayPlaceholder?.status === 'PLACEHOLDER_MONDAY' && (
        <div className="bg-amber-50 border border-amber-300 rounded-lg p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start gap-2.5">
            <CalendarClock className="w-5 h-5 text-amber-700 shrink-0 mt-0.5" aria-hidden="true" />
            <div className="text-xs">
              <div className="font-bold text-amber-950">
                Annual &amp; Interim Application (“Recert”) — Ready for Monday Upload
              </div>
              <p className="text-amber-900 mt-0.5">
                A placeholder <strong>Recert</strong> form is already wired to Annual and Interim
                Recertifications so tenants can refill and e-sign it right away. Upload your
                official file here on Monday to replace it.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => triggerFileUpload('FORM-RECERT')}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-amber-700 hover:bg-amber-600 rounded-md whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Upload className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Upload Recert File</span>
          </button>
        </div>
      )}

      {/* KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 bg-white border border-slate-200 rounded-md divide-y sm:divide-y-0 sm:divide-x divide-slate-200">
        <div className="px-4 py-3">
          <div className="text-[11px] font-medium text-slate-500">Total Library Forms</div>
          <div className="font-mono text-xl font-bold text-slate-900 tabular-nums mt-0.5">
            {snap.templates.length}
          </div>
        </div>
        <div className="px-4 py-3">
          <div className="text-[11px] font-medium text-slate-500">Awaiting Tenant E-Sign</div>
          <div className="font-mono text-xl font-bold text-blue-700 tabular-nums mt-0.5">
            {awaitTenantCount}
          </div>
        </div>
        <div className="px-4 py-3">
          <div className="text-[11px] font-medium text-slate-500">Ready for Countersign</div>
          <div className="font-mono text-xl font-bold text-amber-700 tabular-nums mt-0.5">
            {awaitCountersignCount}
          </div>
        </div>
        <div className="px-4 py-3">
          <div className="text-[11px] font-medium text-slate-500">Fully Executed</div>
          <div className="font-mono text-xl font-bold text-emerald-700 tabular-nums mt-0.5">
            {completedCount}
          </div>
        </div>
      </div>

      {/* LIBRARY TAB */}
      {subTab === 'library' && (
        <div className="space-y-4">
          <div className="bg-white border border-slate-200 rounded-lg p-3.5 flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2 flex-1">
              <div className="relative flex-1 min-w-[210px] max-w-sm">
                <Search
                  className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2"
                  aria-hidden="true"
                />
                <input
                  type="search"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search forms, codes (e.g. Recert, 50059, TIC)..."
                  className="w-full pl-8 pr-3 py-1.5 text-xs border border-slate-300 rounded-md"
                />
              </div>

              <select
                aria-label="Filter forms by category"
                value={filterCategory}
                onChange={(e) => setFilterCategory(e.target.value as 'ALL' | FormCategory)}
                className="px-2.5 py-1.5 text-xs border border-slate-300 rounded-md bg-white"
              >
                <option value="ALL">All Categories</option>
                {FORM_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>

            <button
              type="button"
              onClick={() => {
                resetFormsLibraryStore();
                setNoticeBanner('Reset Forms Library to default templates and sample packets.');
              }}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs text-slate-600 hover:text-slate-900 border border-slate-200 rounded-md cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Reset</span>
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {filteredTemplates.map((tpl) => (
              <div
                key={tpl.id}
                className={`bg-white border rounded-lg p-4 flex flex-col justify-between gap-3 ${
                  tpl.status === 'PLACEHOLDER_MONDAY'
                    ? 'border-amber-300 ring-1 ring-amber-200'
                    : 'border-slate-200'
                }`}
              >
                <div className="space-y-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-[11px] font-bold px-2 py-0.5 bg-blue-900 text-white rounded">
                      {tpl.code}
                    </span>
                    <span
                      className={`px-2 py-0.5 text-[10px] font-semibold uppercase rounded ${
                        tpl.status === 'PLACEHOLDER_MONDAY'
                          ? 'bg-amber-100 text-amber-900'
                          : 'bg-emerald-100 text-emerald-800'
                      }`}
                    >
                      {tpl.status === 'PLACEHOLDER_MONDAY' ? 'Upload Monday' : tpl.versionTag}
                    </span>
                    <span className="text-[11px] text-slate-500">{tpl.category}</span>
                  </div>

                  <h3 className="text-sm font-bold text-slate-900 leading-snug">{tpl.title}</h3>
                  <p className="text-xs text-slate-600 leading-relaxed">{tpl.description}</p>

                  <div className="flex flex-wrap items-center gap-1.5 text-[10px] text-slate-600">
                    <span className="px-1.5 py-0.5 bg-slate-100 rounded">
                      From: {tpl.sourceModule}
                    </span>
                    {tpl.requiresTenantSignature && (
                      <span className="px-1.5 py-0.5 bg-blue-50 text-blue-800 font-medium rounded">
                        Tenant E-Sign
                      </span>
                    )}
                    {tpl.requiresManagerSignature && (
                      <span className="px-1.5 py-0.5 bg-slate-100 text-slate-700 font-medium rounded">
                        Manager Sign-Off
                      </span>
                    )}
                    {tpl.fileName && (
                      <span className="font-mono text-emerald-700">
                        {tpl.fileName} ({formatBytes(tpl.sizeBytes)})
                      </span>
                    )}
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-end gap-2 pt-2 border-t border-slate-100">
                  <button
                    type="button"
                    onClick={() => setPreviewTemplate(tpl)}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded cursor-pointer"
                  >
                    <Eye className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Preview</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => triggerFileUpload(tpl.id)}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded cursor-pointer"
                  >
                    <Upload className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>{tpl.fileName ? 'Replace File' : 'Upload File'}</span>
                  </button>

                  {tpl.requiresTenantSignature && (
                    <button
                      type="button"
                      onClick={() => {
                        setTrigger(tpl.triggers[0] || 'manual');
                        setSelectedFormIds([tpl.id]);
                        setSubTab('dispatch');
                      }}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold text-white bg-blue-700 hover:bg-blue-600 rounded cursor-pointer"
                    >
                      <Send className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Send to Tenant</span>
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* AI DISPATCH TAB */}
      {subTab === 'dispatch' && (
        <form
          onSubmit={(e) => void handleDispatchPacket(e)}
          className="grid grid-cols-1 xl:grid-cols-12 gap-5"
        >
          <div className="xl:col-span-5 bg-white border border-slate-200 rounded-lg p-5 space-y-4">
            <div className="flex items-center gap-2">
              <Bot className="w-4 h-4 text-blue-700" aria-hidden="true" />
              <h2 className="font-display text-sm font-bold text-slate-900">
                AI Agent Dispatch Configuration
              </h2>
            </div>

            <div className="space-y-3 text-xs">
              <div>
                <label htmlFor="disp-trigger" className="block font-semibold text-slate-700 mb-1">
                  Workflow Event (auto-selects required forms)
                </label>
                <select
                  id="disp-trigger"
                  value={trigger}
                  onChange={(e) => {
                    const next = e.target.value as FormDispatchTrigger;
                    setTrigger(next);
                    if (next === 'annual_recert') {
                      setAgentReason(
                        'Annual recertification cycle opened. Please refill and electronically sign the Recert application and consent forms in your Tenant Portal.'
                      );
                    } else if (next === 'interim_recert') {
                      setAgentReason(
                        'Interim recertification requested. Please refill and sign the Recert application and income verification form.'
                      );
                    } else if (next === 'move_in') {
                      setAgentReason(
                        'Welcome! Please complete and electronically sign your Move-In leasing and compliance packet.'
                      );
                    }
                  }}
                  className="w-full px-3 py-2 border border-slate-300 rounded-md bg-white"
                >
                  {(Object.keys(TRIGGER_LABELS) as FormDispatchTrigger[]).map((key) => (
                    <option key={key} value={key}>
                      {TRIGGER_LABELS[key]}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label htmlFor="disp-name" className="block font-semibold text-slate-700 mb-1">
                    Tenant Name
                  </label>
                  <input
                    id="disp-name"
                    required
                    type="text"
                    value={tenantName}
                    onChange={(e) => setTenantName(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-300 rounded-md"
                  />
                </div>
                <div>
                  <label htmlFor="disp-email" className="block font-semibold text-slate-700 mb-1">
                    Tenant Portal Email
                  </label>
                  <input
                    id="disp-email"
                    required
                    type="email"
                    value={tenantEmail}
                    onChange={(e) => setTenantEmail(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-300 rounded-md font-mono"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label htmlFor="disp-prop" className="block font-semibold text-slate-700 mb-1">
                    Property
                  </label>
                  <input
                    id="disp-prop"
                    required
                    type="text"
                    value={propertyName}
                    onChange={(e) => setPropertyName(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-300 rounded-md"
                  />
                </div>
                <div>
                  <label htmlFor="disp-unit" className="block font-semibold text-slate-700 mb-1">
                    Unit
                  </label>
                  <input
                    id="disp-unit"
                    required
                    type="text"
                    value={unitNumber}
                    onChange={(e) => setUnitNumber(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-300 rounded-md"
                  />
                </div>
                <div>
                  <label htmlFor="disp-due" className="block font-semibold text-slate-700 mb-1">
                    Due Date
                  </label>
                  <input
                    id="disp-due"
                    required
                    type="date"
                    value={dueDate}
                    onChange={(e) => setDueDate(e.target.value)}
                    className="w-full px-2.5 py-2 border border-slate-300 rounded-md"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="disp-msg" className="block font-semibold text-slate-700 mb-1">
                  Message Shown in Tenant Portal
                </label>
                <textarea
                  id="disp-msg"
                  rows={3}
                  value={agentReason}
                  onChange={(e) => setAgentReason(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-md"
                />
              </div>

              <button
                type="submit"
                disabled={sending || selectedFormIds.length === 0}
                className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-semibold text-white bg-blue-700 hover:bg-blue-600 disabled:opacity-50 rounded-md cursor-pointer"
              >
                <Send className="w-4 h-4" aria-hidden="true" />
                <span>
                  Send {selectedFormIds.length} Form{selectedFormIds.length === 1 ? '' : 's'} for
                  Electronic Signature
                </span>
              </button>
            </div>
          </div>

          <div className="xl:col-span-7 bg-white border border-slate-200 rounded-lg p-5 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-display text-sm font-bold text-slate-900">
                Forms Selected by Agent ({selectedFormIds.length})
              </h2>
              <span className="text-[11px] text-slate-500">
                Tenant-fillable &amp; e-signable forms
              </span>
            </div>
            <div className="divide-y divide-slate-200 border-t border-b border-slate-200 max-h-[430px] overflow-y-auto">
              {snap.templates
                .filter((t) => t.requiresTenantSignature)
                .map((tpl) => {
                  const checked = selectedFormIds.includes(tpl.id);
                  return (
                    <label
                      key={tpl.id}
                      className="flex items-start gap-3 py-3 px-2 hover:bg-slate-50 cursor-pointer"
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => toggleDispatchForm(tpl.id)}
                        className="mt-1 w-4 h-4 accent-blue-700 cursor-pointer"
                      />
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-mono text-[11px] font-bold text-blue-900">
                            {tpl.code}
                          </span>
                          <span className="text-xs font-semibold text-slate-900">{tpl.title}</span>
                          {tpl.status === 'PLACEHOLDER_MONDAY' && (
                            <span className="px-1.5 py-0.5 text-[10px] font-semibold bg-amber-100 text-amber-800 rounded">
                              Upload Monday
                            </span>
                          )}
                        </div>
                        <p className="text-[11px] text-slate-500 mt-0.5">{tpl.description}</p>
                      </div>
                    </label>
                  );
                })}
            </div>
          </div>
        </form>
      )}

      {/* SENT PACKETS TAB */}
      {subTab === 'packets' && (
        <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead className="bg-slate-50 border-b border-slate-200 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-4 py-2.5">Form</th>
                  <th className="px-4 py-2.5">Tenant</th>
                  <th className="px-4 py-2.5">Trigger</th>
                  <th className="px-4 py-2.5">Due</th>
                  <th className="px-4 py-2.5">Status</th>
                  <th className="px-4 py-2.5 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 text-xs">
                {snap.packets.map((pkt) => (
                  <tr key={pkt.packetId} className="hover:bg-slate-50">
                    <td className="px-4 py-3">
                      <div className="font-mono text-[11px] font-bold text-blue-900">
                        {pkt.formCode}
                      </div>
                      <div className="text-slate-700">{pkt.formTitle}</div>
                    </td>
                    <td className="px-4 py-3">
                      <div className="font-medium text-slate-900">
                        {pkt.tenantName} ({pkt.unitNumber})
                      </div>
                      <div className="text-[11px] font-mono text-slate-500">{pkt.tenantEmail}</div>
                    </td>
                    <td className="px-4 py-3 text-slate-600">{TRIGGER_LABELS[pkt.trigger]}</td>
                    <td className="px-4 py-3 font-mono text-slate-600">{pkt.dueDate}</td>
                    <td className="px-4 py-3">
                      <span
                        className={`px-2 py-0.5 text-[10px] font-semibold rounded whitespace-nowrap ${
                          pkt.status === 'COUNTERSIGNED'
                            ? 'bg-emerald-100 text-emerald-800'
                            : pkt.status === 'TENANT_SIGNED'
                              ? 'bg-amber-100 text-amber-800'
                              : 'bg-blue-100 text-blue-800'
                        }`}
                      >
                        {pkt.status === 'COUNTERSIGNED'
                          ? 'Countersigned'
                          : pkt.status === 'TENANT_SIGNED'
                            ? 'Tenant Signed'
                            : 'Sent to Tenant'}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <button
                        type="button"
                        onClick={() => setViewingPacket(pkt)}
                        className="text-blue-700 hover:text-blue-900 font-semibold cursor-pointer"
                      >
                        {pkt.status === 'TENANT_SIGNED' ? 'Review & Countersign' : 'View'}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Template Preview Modal */}
      {previewTemplate && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl border border-slate-200 max-w-2xl w-full max-h-[85vh] flex flex-col overflow-hidden shadow-xl">
            <div className="px-5 py-4 border-b border-slate-200 flex items-start justify-between gap-3">
              <div>
                <div className="font-mono text-xs font-bold text-blue-800">
                  {previewTemplate.code} · {previewTemplate.versionTag}
                </div>
                <h3 className="font-display text-base font-bold text-slate-900">
                  {previewTemplate.title}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setPreviewTemplate(null)}
                className="p-1 text-slate-400 hover:text-slate-900 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-5 overflow-y-auto space-y-4 text-xs">
              <p className="text-slate-700">{previewTemplate.description}</p>
              {previewTemplate.notes && (
                <div className="bg-amber-50 border border-amber-200 text-amber-900 p-3 rounded-md">
                  {previewTemplate.notes}
                </div>
              )}
              <div>
                <div className="font-semibold text-slate-800 mb-1.5">Template Content</div>
                <pre className="bg-slate-950 text-slate-100 p-4 rounded-lg font-mono whitespace-pre-wrap break-words max-h-[260px] overflow-y-auto">
                  {previewTemplate.contentPreview}
                </pre>
              </div>
              {previewTemplate.fields.length > 0 && (
                <div>
                  <div className="font-semibold text-slate-800 mb-1.5">
                    Tenant Portal Fillable Fields ({previewTemplate.fields.length})
                  </div>
                  <ul className="space-y-1 list-disc pl-5 text-slate-600">
                    {previewTemplate.fields.map((f) => (
                      <li key={f.key}>
                        {f.label} {f.required ? '(required)' : '(optional)'}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
            <div className="px-5 py-3 border-t border-slate-200 bg-slate-50 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => {
                  const id = previewTemplate.id;
                  setPreviewTemplate(null);
                  triggerFileUpload(id);
                }}
                className="px-3 py-1.5 text-xs font-semibold text-white bg-blue-700 hover:bg-blue-600 rounded cursor-pointer"
              >
                Upload / Replace File
              </button>
              <button
                type="button"
                onClick={() => setPreviewTemplate(null)}
                className="px-3 py-1.5 text-xs border border-slate-300 bg-white rounded cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Packet Review & Countersign Modal */}
      {viewingPacket && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl border border-slate-200 max-w-xl w-full max-h-[85vh] flex flex-col overflow-hidden shadow-xl">
            <div className="px-5 py-4 border-b border-slate-200 flex items-start justify-between gap-3">
              <div>
                <div className="font-mono text-xs text-blue-800 font-bold">
                  {viewingPacket.packetId} · {viewingPacket.formCode}
                </div>
                <h3 className="font-display text-base font-bold text-slate-900">
                  {viewingPacket.formTitle}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setViewingPacket(null)}
                className="p-1 text-slate-400 hover:text-slate-900 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-5 overflow-y-auto space-y-4 text-xs">
              <div className="grid grid-cols-2 gap-3 bg-slate-50 border border-slate-200 rounded-md p-3">
                <div>
                  <span className="text-slate-500 block">Tenant</span>
                  <span className="font-semibold text-slate-900">{viewingPacket.tenantName}</span>
                </div>
                <div>
                  <span className="text-slate-500 block">Unit / Property</span>
                  <span className="font-semibold text-slate-900">
                    {viewingPacket.propertyName} #{viewingPacket.unitNumber}
                  </span>
                </div>
                <div>
                  <span className="text-slate-500 block">Sent By</span>
                  <span className="text-slate-800">{viewingPacket.sentByAgent}</span>
                </div>
                <div>
                  <span className="text-slate-500 block">Due Date</span>
                  <span className="font-mono text-slate-800">{viewingPacket.dueDate}</span>
                </div>
              </div>

              <div className="space-y-2">
                <div className="font-semibold text-slate-800">Submitted Responses</div>
                {Object.keys(viewingPacket.fieldValues).length === 0 ? (
                  <p className="text-slate-500">Waiting for tenant to complete and sign.</p>
                ) : (
                  <dl className="divide-y divide-slate-200 border border-slate-200 rounded-md">
                    {Object.entries(viewingPacket.fieldValues).map(([k, v]) => (
                      <div key={k} className="px-3 py-2 flex justify-between gap-3">
                        <dt className="text-slate-500">{k}</dt>
                        <dd className="font-medium text-slate-900 text-right">{v || '—'}</dd>
                      </div>
                    ))}
                  </dl>
                )}
              </div>

              {viewingPacket.tenantSignatureName && (
                <div className="bg-emerald-50 border border-emerald-200 rounded-md p-3 space-y-1">
                  <div className="inline-flex items-center gap-1.5 font-semibold text-emerald-900">
                    <ShieldCheck className="w-4 h-4" aria-hidden="true" />
                    <span>Electronically Signed by {viewingPacket.tenantSignatureName}</span>
                  </div>
                  <div className="text-[11px] font-mono text-emerald-800">
                    {viewingPacket.tenantSignedAt
                      ? new Date(viewingPacket.tenantSignedAt).toLocaleString()
                      : ''}
                  </div>
                </div>
              )}

              {viewingPacket.managerSignatureName && (
                <div className="bg-blue-50 border border-blue-200 rounded-md p-3 text-blue-900">
                  Countersigned by <strong>{viewingPacket.managerSignatureName}</strong>
                </div>
              )}

              <div className="text-[10px] font-mono text-slate-400 break-all">
                SHA-256: {viewingPacket.sha256Hash}
              </div>
            </div>
            <div className="px-5 py-3 border-t border-slate-200 bg-slate-50 flex justify-end gap-2">
              {viewingPacket.status === 'TENANT_SIGNED' && (
                <button
                  type="button"
                  onClick={() => void handleCountersign(viewingPacket)}
                  className="inline-flex items-center gap-1.5 px-4 py-1.5 text-xs font-semibold text-white bg-emerald-700 hover:bg-emerald-600 rounded cursor-pointer"
                >
                  <FileText className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Countersign as {managerName}</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => setViewingPacket(null)}
                className="px-3 py-1.5 text-xs border border-slate-300 bg-white rounded cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
