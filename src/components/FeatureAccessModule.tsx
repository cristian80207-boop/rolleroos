import { useState } from 'react';
import { RotateCcw, SlidersHorizontal } from 'lucide-react';
import {
  DEFAULT_ROLE_POLICIES,
  FEATURE_CAPABILITIES,
  resolveEffectiveRolePolicy,
  TOGGLEABLE_MODULES,
} from '../data/roleFeatureAccess';
import { STAFF_ROLE_PROFILES } from '../data/rolleroPortfolio';
import {
  FeatureCapabilityKey,
  GovernanceModuleId,
  RoleAccessPolicy,
  StaffRoleKey,
} from '../types/governance';

interface FeatureAccessModuleProps {
  roleAccessPolicies: RoleAccessPolicy[];
  activeStaffRole: StaffRoleKey;
  onSaveRolePolicy: (
    roleKey: StaffRoleKey,
    enabledModules: GovernanceModuleId[],
    capabilities: Record<FeatureCapabilityKey, boolean>
  ) => Promise<void>;
  onSwitchPreviewRole: (roleKey: StaffRoleKey) => void;
}

const ORDERED_ROLES: StaffRoleKey[] = [
  'developer',
  'sales',
  'project-manager',
  'managing-partner',
  'onboarding-lead',
  'engineering-ops',
  'finance-compliance',
];

export function FeatureAccessModule({
  roleAccessPolicies,
  activeStaffRole,
  onSaveRolePolicy,
  onSwitchPreviewRole,
}: FeatureAccessModuleProps) {
  const [selectedRole, setSelectedRole] = useState<StaffRoleKey>('developer');
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  const policy = resolveEffectiveRolePolicy(selectedRole, roleAccessPolicies);
  const profile = STAFF_ROLE_PROFILES[selectedRole];

  async function toggleModule(moduleId: GovernanceModuleId) {
    if (selectedRole === 'managing-partner' && (moduleId === 'feature-access' || moduleId === 'overview')) {
      return;
    }
    const exists = policy.enabledModules.includes(moduleId);
    const nextModules = exists
      ? policy.enabledModules.filter((id) => id !== moduleId)
      : [...policy.enabledModules, moduleId];
    setSaving(true);
    try {
      await onSaveRolePolicy(selectedRole, nextModules, policy.capabilities);
      setNotice(`Saved ${profile.shortLabel} menu access to Firebase.`);
    } finally {
      setSaving(false);
    }
  }

  async function toggleCapability(capKey: FeatureCapabilityKey) {
    if (selectedRole === 'managing-partner' && capKey === 'canManageFeatureToggles') {
      return;
    }
    const nextCaps = {
      ...policy.capabilities,
      [capKey]: !policy.capabilities[capKey],
    };
    setSaving(true);
    try {
      await onSaveRolePolicy(selectedRole, policy.enabledModules, nextCaps);
      setNotice(`Saved ${profile.shortLabel} feature permissions to Firebase.`);
    } finally {
      setSaving(false);
    }
  }

  async function handleResetRole() {
    const def = DEFAULT_ROLE_POLICIES[selectedRole];
    setSaving(true);
    try {
      await onSaveRolePolicy(selectedRole, def.enabledModules, def.capabilities);
      setNotice(`Restored default toggles for ${profile.shortLabel}.`);
    } finally {
      setSaving(false);
    }
  }

  const moduleGroups = Array.from(new Set(TOGGLEABLE_MODULES.map((m) => m.group)));
  const capGroups = Array.from(new Set(FEATURE_CAPABILITIES.map((c) => c.group)));

  return (
    <div className="space-y-6">
      {/* Header */}
      <section className="bg-white border border-slate-200 rounded-lg p-5 sm:p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-xs font-medium text-blue-700">
            <SlidersHorizontal className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>Rollero OS Admin Controls · Live Feature Toggles</span>
          </div>
          <h2 className="font-display text-xl font-semibold text-slate-900 mt-1">
            Role Access &amp; Easy Feature Switches
          </h2>
          <p className="text-xs text-slate-600 mt-1 max-w-2xl">
            Pick any role below and flip individual menu items or capabilities ON or OFF. Changes save
            immediately to Firebase and update that role’s left-hand menu and dashboards right away.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => onSwitchPreviewRole(selectedRole)}
            className="px-3.5 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-md cursor-pointer whitespace-nowrap"
          >
            {activeStaffRole === selectedRole ? `Viewing ${profile.shortLabel}` : `Preview as ${profile.shortLabel}`}
          </button>
          <button
            type="button"
            disabled={saving}
            onClick={() => void handleResetRole()}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-md cursor-pointer whitespace-nowrap disabled:opacity-50"
          >
            <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Reset Defaults</span>
          </button>
        </div>
      </section>

      {/* Role Picker */}
      <div className="flex flex-wrap gap-2">
        {ORDERED_ROLES.map((roleKey) => {
          const item = STAFF_ROLE_PROFILES[roleKey];
          const active = roleKey === selectedRole;
          const p = resolveEffectiveRolePolicy(roleKey, roleAccessPolicies);
          return (
            <button
              key={roleKey}
              type="button"
              onClick={() => {
                setSelectedRole(roleKey);
                setNotice(null);
              }}
              className={`px-3.5 py-2 text-xs font-medium rounded-md border transition-colors cursor-pointer whitespace-nowrap ${
                active
                  ? 'bg-slate-900 border-slate-900 text-white'
                  : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
              }`}
            >
              <span>{item.shortLabel}</span>
              <span className={`ml-2 font-mono text-[11px] ${active ? 'text-slate-300' : 'text-slate-400'}`}>
                {p.enabledModules.length}/{TOGGLEABLE_MODULES.length}
              </span>
            </button>
          );
        })}
      </div>

      {notice && (
        <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-md text-xs text-emerald-900">
          {notice}
        </div>
      )}

      {/* Side-by-side Menu Modules & Fine-Grained Capabilities */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left-Hand Menu Switches */}
        <section className="lg:col-span-6 bg-white border border-slate-200 rounded-lg p-5 space-y-5">
          <div className="pb-3 border-b border-slate-200">
            <h3 className="font-display text-base font-semibold text-slate-900">
              Left-Hand Menu Items for {profile.shortLabel}
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Turn each dashboard or tool on/off in this role’s sidebar.
            </p>
          </div>

          {moduleGroups.map((group) => (
            <div key={group} className="space-y-2">
              <div className="text-[11px] font-medium text-slate-400 uppercase tracking-wide">
                {group}
              </div>
              <div className="divide-y divide-slate-200 border border-slate-200 rounded-md">
                {TOGGLEABLE_MODULES.filter((m) => m.group === group).map((mod) => {
                  const enabled = policy.enabledModules.includes(mod.id);
                  const locked =
                    selectedRole === 'managing-partner' &&
                    (mod.id === 'feature-access' || mod.id === 'overview');
                  return (
                    <div
                      key={mod.id}
                      className="px-3.5 py-3 flex items-center justify-between gap-4 hover:bg-slate-50/70"
                    >
                      <div className="min-w-0">
                        <div className="text-xs font-semibold text-slate-900">
                          {mod.label}
                          {locked && (
                            <span className="ml-2 text-[11px] font-normal text-slate-400">
                              (always on for admin)
                            </span>
                          )}
                        </div>
                        <div className="text-[11px] text-slate-500 mt-0.5">{mod.description}</div>
                      </div>
                      <button
                        type="button"
                        role="switch"
                        aria-checked={enabled}
                        aria-label={`Toggle ${mod.label} for ${profile.shortLabel}`}
                        disabled={locked || saving}
                        onClick={() => void toggleModule(mod.id)}
                        className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full border transition-colors cursor-pointer disabled:opacity-50 ${
                          enabled
                            ? 'bg-blue-700 border-blue-700'
                            : 'bg-slate-200 border-slate-300'
                        }`}
                      >
                        <span
                          className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                            enabled ? 'translate-x-5' : 'translate-x-1'
                          }`}
                        />
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          ))}
        </section>

        {/* Fine-Grained Feature Switches */}
        <section className="lg:col-span-6 bg-white border border-slate-200 rounded-lg p-5 space-y-5">
          <div className="pb-3 border-b border-slate-200">
            <h3 className="font-display text-base font-semibold text-slate-900">
              Individual Feature Permissions
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Control specific tools inside Developer, Sales, CRM, and Billing screens.
            </p>
          </div>

          {capGroups.map((group) => (
            <div key={group} className="space-y-2">
              <div className="text-[11px] font-medium text-slate-400 uppercase tracking-wide">
                {group}
              </div>
              <div className="divide-y divide-slate-200 border border-slate-200 rounded-md">
                {FEATURE_CAPABILITIES.filter((c) => c.group === group).map((cap) => {
                  const enabled = Boolean(policy.capabilities[cap.key]);
                  const locked =
                    selectedRole === 'managing-partner' && cap.key === 'canManageFeatureToggles';
                  return (
                    <div
                      key={cap.key}
                      className="px-3.5 py-3 flex items-center justify-between gap-4 hover:bg-slate-50/70"
                    >
                      <div className="min-w-0">
                        <div className="text-xs font-semibold text-slate-900">
                          {cap.label}
                          {locked && (
                            <span className="ml-2 text-[11px] font-normal text-slate-400">
                              (always on for admin)
                            </span>
                          )}
                        </div>
                        <div className="text-[11px] text-slate-500 mt-0.5">{cap.description}</div>
                      </div>
                      <button
                        type="button"
                        role="switch"
                        aria-checked={enabled}
                        aria-label={`Toggle ${cap.label} for ${profile.shortLabel}`}
                        disabled={locked || saving}
                        onClick={() => void toggleCapability(cap.key)}
                        className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full border transition-colors cursor-pointer disabled:opacity-50 ${
                          enabled
                            ? 'bg-emerald-600 border-emerald-600'
                            : 'bg-slate-200 border-slate-300'
                        }`}
                      >
                        <span
                          className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                            enabled ? 'translate-x-5' : 'translate-x-1'
                          }`}
                        />
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          ))}
        </section>
      </div>
    </div>
  );
}
