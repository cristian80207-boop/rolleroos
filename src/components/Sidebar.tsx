import {
  Activity,
  BarChart3,
  Briefcase,
  Building2,
  Code2,
  FileCheck2,
  GitBranch,
  HelpCircle,
  History,
  Layers,
  Megaphone,
  Newspaper,
  Radio,
  Scale,
  SlidersHorizontal,
  Sparkles,
  Target,
  Users,
  X,
} from 'lucide-react';
import { isModuleEnabledForRole } from '../data/roleFeatureAccess';
import { STAFF_ROLE_PROFILES } from '../data/rolleroPortfolio';
import { BELINDA_BETA_EMAIL } from '../firebase';
import { GovernanceModuleId, RoleAccessPolicy, StaffRoleKey } from '../types/governance';

interface SidebarProps {
  activeModule: GovernanceModuleId;
  onSelectModule: (id: GovernanceModuleId) => void;
  activeStaffRole: StaffRoleKey;
  onChangeStaffRole: (role: StaffRoleKey) => void;
  roleAccessPolicies: RoleAccessPolicy[];
  betaTestingAsBelinda: boolean;
  userEmail: string;
  onSignOut: () => void;
  onOpenPublicSite?: () => void;
  pendingGateCount: number;
  flaggedEntityCount: number;
  clientCount: number;
  newLeadCount?: number;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

const NAV_GROUPS: {
  heading: string;
  items: {
    id: GovernanceModuleId;
    label: string;
    icon: typeof Activity;
  }[];
}[] = [
  {
    heading: 'My Workspace',
    items: [
      { id: 'overview', label: 'My Role Dashboard', icon: Activity },
      { id: 'portfolio', label: 'All Projects', icon: Building2 },
      { id: 'client-onboarding', label: 'Clients & Test Accounts', icon: Users },
    ],
  },
  {
    heading: 'Developer Tools',
    items: [{ id: 'developer-hub', label: 'Developer Hub', icon: Code2 }],
  },
  {
    heading: 'Sales Tools',
    items: [
      { id: 'sales-marketing', label: 'Sales & Leads Funnel', icon: Megaphone },
      { id: 'sales-crm', label: 'B2B Sales CRM', icon: Briefcase },
      { id: 'outbound-sales', label: 'Outbound & Enrichment', icon: Target },
    ],
  },
  {
    heading: 'Products & Tech',
    items: [
      { id: 'stage-gates', label: 'Release Approvals', icon: GitBranch },
      { id: 'shared-platforms', label: 'Shared Tech & Davi Portfolio Ecosystem', icon: Layers },
      { id: 'omni-flow', label: 'OmniFlow AI Studio', icon: Radio },
      { id: 'relay-studio', label: 'Relay Studio', icon: Sparkles },
      { id: 'rollero-news', label: 'Rollero Magazine', icon: Newspaper },
      { id: 'ip-compliance', label: 'IP & Security', icon: FileCheck2 },
    ],
  },
  {
    heading: 'Billing, Finance & Admin',
    items: [
      { id: 'financials', label: 'Bills, Sales & P&L', icon: BarChart3 },
      { id: 'capital-partners', label: 'Budgets & Decisions', icon: Scale },
      { id: 'audit-trail', label: 'Activity Log', icon: History },
      { id: 'feature-access', label: 'Access & Toggles', icon: SlidersHorizontal },
      { id: 'help', label: 'Help & Instructions', icon: HelpCircle },
    ],
  },
];

export function Sidebar({
  activeModule,
  onSelectModule,
  activeStaffRole,
  onChangeStaffRole,
  roleAccessPolicies,
  betaTestingAsBelinda,
  userEmail,
  onSignOut,
  onOpenPublicSite,
  pendingGateCount,
  flaggedEntityCount,
  clientCount,
  newLeadCount = 0,
  mobileOpen,
  onCloseMobile,
}: SidebarProps) {
  const currentRoleProfile = STAFF_ROLE_PROFILES[activeStaffRole];
  const displayEmail = betaTestingAsBelinda ? BELINDA_BETA_EMAIL : userEmail;

  const visibleGroups = NAV_GROUPS.map((group) => ({
    ...group,
    items: group.items.filter(
      (item) =>
        activeStaffRole === 'managing-partner' ||
        item.id === 'help' ||
        isModuleEnabledForRole(activeStaffRole, item.id, roleAccessPolicies)
    ),
  })).filter((group) => group.items.length > 0);

  const navContent = (
    <div className="flex flex-col h-full bg-blue-900 text-white border-r border-blue-800 w-[264px]">
      <div className="px-6 h-16 border-b border-blue-800 flex items-center justify-between shrink-0">
        <div>
          <span className="font-display text-base font-bold tracking-tight text-white block whitespace-nowrap">
            ROLLERO OS
          </span>
          <span className="text-[11px] text-blue-200 block whitespace-nowrap">
            Staff Portal
          </span>
        </div>
        <button
          type="button"
          onClick={onCloseMobile}
          className="lg:hidden p-2 text-blue-200 hover:text-white rounded-md focus-visible:outline-2 focus-visible:outline-white"
          aria-label="Close navigation menu"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      <nav className="flex-1 px-3 py-5 space-y-5 overflow-y-auto" aria-label="Workspace Modules">
        {visibleGroups.map((group) => (
          <div key={group.heading}>
            <div className="px-3 mb-1.5 text-[11px] font-semibold uppercase tracking-wider text-blue-300">
              {group.heading}
            </div>
            <div className="space-y-0.5">
              {group.items.map((item) => {
                const Icon = item.icon;
                const isActive = activeModule === item.id;
                const isRolePrimary = currentRoleProfile.primaryModules.includes(item.id);
                const badgeCount =
                  item.id === 'stage-gates'
                    ? pendingGateCount
                    : item.id === 'ip-compliance'
                      ? flaggedEntityCount
                      : item.id === 'client-onboarding'
                        ? clientCount
                        : item.id === 'sales-marketing'
                          ? newLeadCount
                          : 0;

                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      onSelectModule(item.id);
                      onCloseMobile();
                    }}
                    className={`w-full flex items-center justify-between px-3 py-2 text-sm rounded-md transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-white whitespace-nowrap cursor-pointer ${
                      isActive
                        ? 'bg-blue-600 text-white font-medium shadow-sm'
                        : isRolePrimary
                          ? 'text-white hover:bg-blue-800/80 font-medium'
                          : 'text-blue-100 hover:bg-blue-800/80 hover:text-white font-normal'
                    }`}
                  >
                    <span className="flex items-center gap-2.5 truncate">
                      <Icon
                        className={`w-4 h-4 shrink-0 ${
                          isActive
                            ? 'text-white'
                            : isRolePrimary
                              ? 'text-blue-200'
                              : 'text-blue-300'
                        }`}
                      />
                      <span className="truncate">{item.label}</span>
                    </span>
                    {badgeCount > 0 && (
                      <span
                        className={`font-mono text-xs tabular-nums shrink-0 ml-2 ${
                          isActive
                            ? 'text-white'
                            : item.id === 'sales-marketing'
                              ? 'text-amber-300 font-semibold'
                              : 'text-blue-200'
                        }`}
                      >
                        {badgeCount}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        ))}
      </nav>

      <div className="p-4 border-t border-blue-800 bg-blue-950/60 space-y-3 shrink-0">
        <div>
          <label
            htmlFor="sidebar-staff-role"
            className="block text-[11px] font-medium text-blue-200 mb-1"
          >
            Role View
          </label>
          <select
            id="sidebar-staff-role"
            value={activeStaffRole}
            onChange={(e) => onChangeStaffRole(e.target.value as StaffRoleKey)}
            className="w-full px-2.5 py-2 text-xs font-medium bg-blue-950 border border-blue-700 rounded-md text-white focus:outline-2 focus:outline-blue-400"
          >
            {Object.values(STAFF_ROLE_PROFILES).map((profile) => (
              <option key={profile.key} value={profile.key}>
                {profile.shortLabel}
              </option>
            ))}
          </select>
        </div>

        <div className="pt-2 border-t border-blue-800 flex items-center justify-between gap-2">
          <span className="text-[11px] text-blue-200 truncate" title={displayEmail}>
            {displayEmail}
          </span>
          <div className="flex items-center gap-3 shrink-0">
            {onOpenPublicSite && (
              <button
                type="button"
                onClick={onOpenPublicSite}
                className="text-[11px] font-medium text-blue-100 hover:text-white whitespace-nowrap focus-visible:outline-2 focus-visible:outline-white cursor-pointer"
              >
                Website
              </button>
            )}
            <button
              type="button"
              onClick={onSignOut}
              className="text-[11px] font-medium text-white hover:text-blue-200 underline underline-offset-2 whitespace-nowrap focus-visible:outline-2 focus-visible:outline-white cursor-pointer"
            >
              Sign Out
            </button>
          </div>
        </div>
      </div>
    </div>
  );

  return (
    <>
      <aside className="hidden lg:block shrink-0">{navContent}</aside>
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-blue-950/60"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <div className="relative z-10 h-full">{navContent}</div>
        </div>
      )}
    </>
  );
}
