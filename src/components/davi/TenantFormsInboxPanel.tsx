import React, { useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  FileSignature,
  ShieldCheck,
  X,
} from 'lucide-react';
import {
  submitTenantFormSignature,
  subscribeFormsLibraryStore,
  TRIGGER_LABELS,
} from '../../lib/formsLibraryStore';
import type { FormsLibrarySnapshot, TenantFormPacket } from '../../types/formsLibrary';

interface TenantFormsInboxPanelProps {
  tenantEmail: string;
  tenantName: string;
  onNotice?: (message: string) => void;
}

export function TenantFormsInboxPanel({
  tenantEmail,
  tenantName,
  onNotice,
}: TenantFormsInboxPanelProps) {
  const [snap, setSnap] = useState<FormsLibrarySnapshot | null>(null);
  const [activePacket, setActivePacket] = useState<TenantFormPacket | null>(null);
  const [fieldValues, setFieldValues] = useState<Record<string, string>>({});
  const [signatureName, setSignatureName] = useState(tenantName);
  const [consentAccepted, setConsentAccepted] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    return subscribeFormsLibraryStore(setSnap);
  }, []);

  const scopedEmail = tenantEmail.trim().toLowerCase();

  const myPackets = useMemo(() => {
    if (!snap) return [];
    // Show packets specifically addressed to this tenant (or fallback demo packets for testing)
    const exact = snap.packets.filter((p) => p.tenantEmail.toLowerCase() === scopedEmail);
    return exact.length > 0 ? exact : snap.packets;
  }, [snap, scopedEmail]);

  const activeTemplate = useMemo(() => {
    if (!snap || !activePacket) return null;
    return snap.templates.find((t) => t.id === activePacket.formId) ?? null;
  }, [snap, activePacket]);

  function openPacket(pkt: TenantFormPacket) {
    setActivePacket(pkt);
    setFieldValues({ ...pkt.fieldValues });
    setSignatureName(pkt.tenantSignatureName || tenantName);
    setConsentAccepted(pkt.tenantConsentAccepted);
    setErrorMsg(null);
  }

  async function handleSignSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!activePacket) return;
    if (!consentAccepted) {
      setErrorMsg('Please confirm the electronic signature consent box before submitting.');
      return;
    }
    if (!signatureName.trim()) {
      setErrorMsg('Enter your full legal name to sign electronically.');
      return;
    }

    setSubmitting(true);
    setErrorMsg(null);
    try {
      const updated = await submitTenantFormSignature({
        packetId: activePacket.packetId,
        fieldValues,
        signatureName: signatureName.trim(),
        consentAccepted,
      });
      if (updated) {
        onNotice?.(
          `Signed and submitted ${updated.formCode} — ${updated.formTitle}. Property management has been notified.`
        );
        setActivePacket(null);
      }
    } finally {
      setSubmitting(false);
    }
  }

  if (!snap) return null;

  const pendingCount = myPackets.filter((p) => p.status === 'SENT_TO_TENANT').length;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="font-display text-lg font-semibold text-slate-900">
            Forms &amp; Electronic Signatures
          </h2>
          <p className="text-xs text-slate-600 mt-0.5">
            Forms sent by the Davi Portfolio Ecosystem AI compliance agent appear here for completion and
            electronic signature—including your Annual &amp; Interim <strong>Recert</strong>{' '}
            application.
          </p>
        </div>
        <span className="px-2.5 py-1 text-xs font-mono font-semibold bg-blue-50 text-blue-800 border border-blue-200 rounded-md">
          {pendingCount} Pending Signature
        </span>
      </div>

      {myPackets.length === 0 ? (
        <div className="border border-slate-200 rounded-lg p-8 text-center text-xs text-slate-500">
          No forms are currently awaiting your signature.
        </div>
      ) : (
        <div className="space-y-3">
          {myPackets.map((pkt) => {
            const needsSign = pkt.status === 'SENT_TO_TENANT';
            return (
              <div
                key={pkt.packetId}
                className={`border rounded-lg p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                  needsSign ? 'border-blue-300 bg-blue-50/40' : 'border-slate-200 bg-white'
                }`}
              >
                <div className="space-y-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-[11px] font-bold px-2 py-0.5 bg-blue-900 text-white rounded">
                      {pkt.formCode}
                    </span>
                    <span
                      className={`px-2 py-0.5 text-[10px] font-semibold uppercase rounded ${
                        pkt.status === 'COUNTERSIGNED'
                          ? 'bg-emerald-100 text-emerald-800'
                          : pkt.status === 'TENANT_SIGNED'
                            ? 'bg-amber-100 text-amber-800'
                            : 'bg-blue-100 text-blue-800'
                      }`}
                    >
                      {pkt.status === 'COUNTERSIGNED'
                        ? 'Completed'
                        : pkt.status === 'TENANT_SIGNED'
                          ? 'Signed — Pending Manager'
                          : 'Action Required'}
                    </span>
                    <span className="text-[11px] text-slate-500">
                      {TRIGGER_LABELS[pkt.trigger]} · Due {pkt.dueDate}
                    </span>
                  </div>
                  <div className="text-sm font-semibold text-slate-900">{pkt.formTitle}</div>
                  <p className="text-xs text-slate-600">{pkt.agentReason}</p>
                  {pkt.tenantSignatureName && (
                    <div className="inline-flex items-center gap-1 text-[11px] font-medium text-emerald-700 pt-0.5">
                      <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>
                        Signed by {pkt.tenantSignatureName}
                        {pkt.tenantSignedAt
                          ? ` on ${new Date(pkt.tenantSignedAt).toLocaleDateString()}`
                          : ''}
                      </span>
                    </div>
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => openPacket(pkt)}
                  className={`inline-flex items-center justify-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-md whitespace-nowrap shrink-0 cursor-pointer ${
                    needsSign
                      ? 'bg-blue-700 hover:bg-blue-600 text-white'
                      : 'bg-white border border-slate-300 text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  <FileSignature className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{needsSign ? 'Fill & E-Sign' : 'View Signed Copy'}</span>
                </button>
              </div>
            );
          })}
        </div>
      )}

      {/* Fill & E-Sign Modal */}
      {activePacket && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 flex items-center justify-center p-4">
          <form
            onSubmit={(e) => void handleSignSubmit(e)}
            className="bg-white rounded-xl border border-slate-200 max-w-xl w-full max-h-[88vh] flex flex-col overflow-hidden shadow-xl"
          >
            <div className="px-5 py-4 bg-blue-900 text-white flex items-start justify-between gap-3">
              <div>
                <div className="font-mono text-[11px] text-blue-200">
                  {activePacket.formCode} · Due {activePacket.dueDate}
                </div>
                <h3 className="font-display text-base font-bold">{activePacket.formTitle}</h3>
              </div>
              <button
                type="button"
                onClick={() => setActivePacket(null)}
                className="p-1 text-blue-200 hover:text-white cursor-pointer"
                aria-label="Close form"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-5 overflow-y-auto space-y-4 text-xs">
              <div className="bg-blue-50 border border-blue-200 rounded-md p-3 text-blue-900">
                {activePacket.agentReason}
              </div>

              {activeTemplate?.status === 'PLACEHOLDER_MONDAY' && (
                <div className="bg-amber-50 border border-amber-200 rounded-md p-3 text-amber-900">
                  <strong>Preview Form:</strong> Official <strong>Recert</strong> document will be
                  attached on Monday; you may test completing and signing this packet now.
                </div>
              )}

              {errorMsg && (
                <div className="bg-rose-50 border border-rose-200 text-rose-800 p-3 rounded-md">
                  {errorMsg}
                </div>
              )}

              {/* Dynamic Fillable Fields */}
              {activeTemplate?.fields.map((field) => {
                const disabled = activePacket.status !== 'SENT_TO_TENANT';
                const val = fieldValues[field.key] ?? '';
                if (field.type === 'checkbox') {
                  return (
                    <label
                      key={field.key}
                      className="flex items-start gap-2.5 p-2.5 bg-slate-50 border border-slate-200 rounded-md cursor-pointer"
                    >
                      <input
                        type="checkbox"
                        required={field.required}
                        disabled={disabled}
                        checked={val === 'Yes'}
                        onChange={(e) =>
                          setFieldValues((prev) => ({
                            ...prev,
                            [field.key]: e.target.checked ? 'Yes' : '',
                          }))
                        }
                        className="mt-0.5 w-4 h-4 accent-blue-700"
                      />
                      <span className="text-slate-800 font-medium">{field.label}</span>
                    </label>
                  );
                }

                return (
                  <div key={field.key}>
                    <label className="block font-semibold text-slate-700 mb-1">
                      {field.label} {field.required && <span className="text-rose-600">*</span>}
                    </label>
                    {field.type === 'textarea' ? (
                      <textarea
                        rows={2}
                        required={field.required}
                        disabled={disabled}
                        value={val}
                        placeholder={field.placeholder}
                        onChange={(e) =>
                          setFieldValues((prev) => ({ ...prev, [field.key]: e.target.value }))
                        }
                        className="w-full px-3 py-2 border border-slate-300 rounded-md disabled:bg-slate-50"
                      />
                    ) : field.type === 'select' ? (
                      <select
                        required={field.required}
                        disabled={disabled}
                        value={val}
                        onChange={(e) =>
                          setFieldValues((prev) => ({ ...prev, [field.key]: e.target.value }))
                        }
                        className="w-full px-3 py-2 border border-slate-300 rounded-md bg-white disabled:bg-slate-50"
                      >
                        <option value="">Select an option...</option>
                        {field.options?.map((opt) => (
                          <option key={opt} value={opt}>
                            {opt}
                          </option>
                        ))}
                      </select>
                    ) : (
                      <input
                        type={field.type}
                        required={field.required}
                        disabled={disabled}
                        value={val}
                        placeholder={field.placeholder}
                        onChange={(e) =>
                          setFieldValues((prev) => ({ ...prev, [field.key]: e.target.value }))
                        }
                        className="w-full px-3 py-2 border border-slate-300 rounded-md disabled:bg-slate-50"
                      />
                    )}
                  </div>
                );
              })}

              {/* Electronic Signature Block */}
              <div className="border-t border-slate-200 pt-4 space-y-3">
                <div className="inline-flex items-center gap-1.5 font-semibold text-slate-900">
                  <ShieldCheck className="w-4 h-4 text-blue-700" aria-hidden="true" />
                  <span>Electronic Signature (ESIGN Act)</span>
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Type Full Legal Name as Signature
                  </label>
                  <input
                    required
                    disabled={activePacket.status !== 'SENT_TO_TENANT'}
                    type="text"
                    value={signatureName}
                    onChange={(e) => setSignatureName(e.target.value)}
                    placeholder="Full Legal Name"
                    className="w-full px-3 py-2 border border-slate-300 rounded-md font-serif text-base italic text-blue-950 disabled:bg-slate-50"
                  />
                </div>

                <label className="flex items-start gap-2.5 text-slate-700 cursor-pointer">
                  <input
                    required
                    disabled={activePacket.status !== 'SENT_TO_TENANT'}
                    type="checkbox"
                    checked={consentAccepted}
                    onChange={(e) => setConsentAccepted(e.target.checked)}
                    className="mt-0.5 w-4 h-4 accent-blue-700"
                  />
                  <span>
                    I certify that the information above is true and complete, and I agree to sign
                    this form electronically with the same legal effect as a handwritten signature.
                  </span>
                </label>

                <div className="text-[10px] font-mono text-slate-400 break-all">
                  Integrity Hash: {activePacket.sha256Hash}
                </div>
              </div>
            </div>

            <div className="px-5 py-3 border-t border-slate-200 bg-slate-50 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setActivePacket(null)}
                className="px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded cursor-pointer"
              >
                {activePacket.status === 'SENT_TO_TENANT' ? 'Cancel' : 'Close'}
              </button>
              {activePacket.status === 'SENT_TO_TENANT' && (
                <button
                  type="submit"
                  disabled={submitting}
                  className="inline-flex items-center gap-1.5 px-4 py-1.5 text-xs font-semibold text-white bg-blue-700 hover:bg-blue-600 disabled:opacity-50 rounded cursor-pointer"
                >
                  <FileSignature className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{submitting ? 'Submitting...' : 'Sign & Submit Form'}</span>
                </button>
              )}
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
