import { User } from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  Unsubscribe,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import {
  CLIENT_ROLE_PROFILES,
  DAVI_APP_URL,
  DAVI_REPO_URL,
  INITIAL_AUDIT_EVENTS,
  INITIAL_DAVI_SUBMODULES,
  INITIAL_ENTITIES,
  INITIAL_FINANCIAL_ENTRIES,
  INITIAL_RESOLUTIONS,
  INITIAL_STAGE_GATE_REQUESTS,
  OMNIFLOW_APP_URL,
  OMNIFLOW_ASSET_ID,
  OMNIFLOW_ASSET_NAME,
  OMNIFLOW_REPO_URL,
  OMNIFLOW_SUBMODULES,
  RELAY_STUDIO_APP_URL,
  RELAY_STUDIO_ASSET_ID,
  RELAY_STUDIO_ASSET_NAME,
  RELAY_STUDIO_REPO_URL,
  RELAY_STUDIO_SUBMODULES,
  ROLLERO_NEWS_ASSET_ID,
  ROLLERO_NEWS_ASSET_NAME,
  ROLLERO_NEWS_REPO_URL,
  ROLLERO_NEWS_SUBMODULES,
  STAFF_ROLE_PROFILES,
} from '../data/rolleroPortfolio';
import {
  DAVI_ALANI_PM_CLIENT_ID,
  DAVI_ALANI_PM_EMAIL,
  DAVI_ALANI_PM_NAME,
  DAVI_DEMO_CLIENT_ID,
  DAVI_DEMO_HISTORY_EMAIL,
  DAVI_DEMO_ORG_NAME,
  DAVI_LEASING_AGENT_CLIENT_ID,
  DAVI_LEASING_AGENT_EMAIL,
  DAVI_LEASING_AGENT_NAME,
  DAVI_PROPERTY_MANAGER_CLIENT_ID,
  DAVI_PROPERTY_MANAGER_EMAIL,
  DAVI_PROPERTY_MANAGER_NAME,
  DAVI_TENANT_DEMO_CLIENT_ID,
  DAVI_TENANT_DEMO_EMAIL,
  DAVI_TENANT_DEMO_LEASE_ID,
  DAVI_TENANT_DEMO_NAME,
  DAVI_TENANT_DEMO_UNIT,
} from '../data/daviHistoricalData';
import {
  BELINDA_BETA_EMAIL,
  db,
  handleFirestoreError,
  normalizeEmail,
  OperationType,
} from '../firebase';
import {
  AuditEvent,
  ClientAccount,
  ClientRoleKey,
  DaviSubmodule,
  FeatureCapabilityKey,
  FinancialCategory,
  FinancialEntry,
  FinancialEntryType,
  GovernanceModuleId,
  LeadProductInterest,
  LifecycleStage,
  MarketingLead,
  OverseenAsset,
  PartnerName,
  PartnerResolution,
  PortfolioEntity,
  RoleAccessPolicy,
  StaffAccount,
  StaffRoleKey,
  StageGateRequest,
} from '../types/governance';

export interface GovernanceWorkspace {
  id: string;
  name: string;
  ownerUid: string;
  ownerEmail: string;
  allowedEmails: string[];
  seeded: boolean;
}

function clampString(value: string, maxLength: number): string {
  return value.trim().slice(0, maxLength);
}

function clampNullableString(value: string | null, maxLength: number): string | null {
  if (value === null) return null;
  const trimmed = value.trim();
  return trimmed.length === 0 ? null : trimmed.slice(0, maxLength);
}

function clampBudget(value: number): number {
  if (!Number.isFinite(value) || value < 0) return 0;
  return Math.min(Math.round(value), 10_000_000);
}

function clampUnitAllocation(value: number): number {
  if (!Number.isFinite(value) || value < 1) return 1;
  return Math.min(Math.round(value), 1_000_000);
}

function formatDateNow(): string {
  const now = new Date();
  return now.toISOString().slice(0, 10);
}

function formatTimestampNow(): string {
  const now = new Date();
  return `${now.toISOString().slice(0, 10)} ${now.toISOString().slice(11, 16)}`;
}

function makeEventId(): string {
  return `AUD-${Date.now().toString(36).toUpperCase()}-${Math.random().toString(36).slice(2, 6).toUpperCase()}`;
}

function mergeAllowedEmails(ownerEmail: string, emails: string[]): string[] {
  return Array.from(
    new Set(
      [ownerEmail, BELINDA_BETA_EMAIL, ...emails]
        .map((e) => normalizeEmail(e))
        .filter(Boolean)
    )
  ).slice(0, 10);
}

function buildInitialStaffAccounts(workspace: GovernanceWorkspace): StaffAccount[] {
  const onboardingProfile = STAFF_ROLE_PROFILES['onboarding-lead'];
  const partnerProfile = STAFF_ROLE_PROFILES['managing-partner'];

  return [
    {
      id: 'STAFF-BELINDA',
      workspaceId: workspace.id,
      ownerUid: workspace.ownerUid,
      allowedEmails: workspace.allowedEmails,
      email: BELINDA_BETA_EMAIL,
      displayName: 'Belinda Nanez',
      role: 'Managing Partner & Client Onboarding Lead',
      staffRoleKey: 'onboarding-lead',
      assignedDuties: onboardingProfile.defaultDuties,
      accessLevel: 'Level 1 — Rollero OS Governance',
      isBetaTestAccount: true,
      status: 'Active',
      notes:
        'Primary beta testing seat for Level 1 Rollero OS oversight, Davi Portfolio Ecosystem onboarding, and Level 2 client setup.',
    },
    {
      id: 'STAFF-PEDRO',
      workspaceId: workspace.id,
      ownerUid: workspace.ownerUid,
      allowedEmails: workspace.allowedEmails,
      email: normalizeEmail(workspace.ownerEmail) || 'pedro@rolleroassets.com',
      displayName: 'Pedro Guerrero-Davidson',
      role: 'Managing Partner & CEO',
      staffRoleKey: 'managing-partner',
      assignedDuties: partnerProfile.defaultDuties,
      accessLevel: 'Level 1 — Rollero OS Governance',
      isBetaTestAccount: false,
      status: 'Active',
      notes: 'Executive portfolio command, stage-gate sign-off, and architecture oversight.',
    },
  ];
}

function buildInitialOverseenAssets(workspace: GovernanceWorkspace): OverseenAsset[] {
  return [
    {
      id: 'AST-ENT-001',
      workspaceId: workspace.id,
      ownerUid: workspace.ownerUid,
      allowedEmails: workspace.allowedEmails,
      entityId: 'ENT-001',
      name: 'Davi Portfolio Ecosystem',
      connectionStatus: 'Connected',
      environment: 'Production',
      repositoryUrl: DAVI_REPO_URL,
      productionUrl: DAVI_APP_URL,
      firebaseProjectId: 'rolleroos',
      overseenModules: INITIAL_DAVI_SUBMODULES.map((m) => m.id),
      clientOnboardingEnabled: true,
      leadOperatorEmail: BELINDA_BETA_EMAIL,
      notes:
        'Commercial HUD/LIHTC property ecosystem governed under Rollero OS and Level 2 client onboarding.',
      lastSyncedAt: formatTimestampNow(),
    },
    {
      id: 'AST-ENT-004',
      workspaceId: workspace.id,
      ownerUid: workspace.ownerUid,
      allowedEmails: workspace.allowedEmails,
      entityId: OMNIFLOW_ASSET_ID,
      name: OMNIFLOW_ASSET_NAME,
      connectionStatus: 'Connected',
      environment: 'Production',
      repositoryUrl: OMNIFLOW_REPO_URL,
      productionUrl: OMNIFLOW_APP_URL,
      firebaseProjectId: 'rolleroos',
      overseenModules: OMNIFLOW_SUBMODULES.map((m) => m.id),
      clientOnboardingEnabled: true,
      leadOperatorEmail: BELINDA_BETA_EMAIL,
      notes:
        'Autonomous multi-agent dispatch control console with deterministic safety barriers under Rollero OS.',
      lastSyncedAt: formatTimestampNow(),
    },
    {
      id: 'AST-ENT-003',
      workspaceId: workspace.id,
      ownerUid: workspace.ownerUid,
      allowedEmails: workspace.allowedEmails,
      entityId: RELAY_STUDIO_ASSET_ID,
      name: RELAY_STUDIO_ASSET_NAME,
      connectionStatus: 'Connected',
      environment: 'Sandbox / Beta',
      repositoryUrl: RELAY_STUDIO_REPO_URL,
      productionUrl: RELAY_STUDIO_APP_URL,
      firebaseProjectId: 'rolleroos',
      overseenModules: RELAY_STUDIO_SUBMODULES.map((m) => m.id),
      clientOnboardingEnabled: true,
      leadOperatorEmail: BELINDA_BETA_EMAIL,
      notes:
        'Autonomous AI social media agent & publishing studio governed under Rollero OS.',
      lastSyncedAt: formatTimestampNow(),
    },
    {
      id: 'AST-NEWS-001',
      workspaceId: workspace.id,
      ownerUid: workspace.ownerUid,
      allowedEmails: workspace.allowedEmails,
      entityId: ROLLERO_NEWS_ASSET_ID,
      name: ROLLERO_NEWS_ASSET_NAME,
      connectionStatus: 'Connected',
      environment: 'Production',
      repositoryUrl: ROLLERO_NEWS_REPO_URL,
      productionUrl: 'https://www.rolleroassets.com/rollero-magazine',
      firebaseProjectId: 'rolleroos',
      overseenModules: ROLLERO_NEWS_SUBMODULES.map((m) => m.id),
      clientOnboardingEnabled: true,
      leadOperatorEmail: BELINDA_BETA_EMAIL,
      notes:
        'Rollero Magazine publication governed by Rollero OS authentication, reader roles, and editorial permissions.',
      lastSyncedAt: formatTimestampNow(),
    },
  ];
}

function buildSampleBetaClient(workspace: GovernanceWorkspace): ClientAccount {
  const roleProfile = CLIENT_ROLE_PROFILES['property-manager'];
  return {
    id: 'CLI-DAVI-BETA-01',
    workspaceId: workspace.id,
    ownerUid: workspace.ownerUid,
    allowedEmails: workspace.allowedEmails,
    clientEmail: 'beta-client@davi-preview.example',
    clientName: 'Jordan Reyes',
    organizationName: 'Harborview Residential Group',
    clientRoleKey: 'property-manager',
    assignedDuties: roleProfile.defaultDuties,
    assetId: 'ENT-001',
    assetName: 'Davi Portfolio Ecosystem',
    enabledModules: roleProfile.defaultModules,
    unitAllocation: 240,
    status: 'Beta Testing',
    onboardedBy: BELINDA_BETA_EMAIL,
    notes: 'Sample Level 2 beta preview workspace provisioned for Davi Portfolio Ecosystem walkthroughs.',
  };
}

export function buildDemoHistoryClientAccount(workspace?: Pick<GovernanceWorkspace, 'id' | 'ownerUid' | 'allowedEmails'>): ClientAccount {
  const roleProfile = CLIENT_ROLE_PROFILES['portfolio-owner'];
  return {
    id: DAVI_DEMO_CLIENT_ID,
    workspaceId: workspace?.id ?? 'sandbox-demo-20y',
    ownerUid: workspace?.ownerUid ?? 'sandbox',
    allowedEmails: workspace?.allowedEmails ?? [BELINDA_BETA_EMAIL],
    clientEmail: DAVI_DEMO_HISTORY_EMAIL,
    clientName: 'Harborview Portfolio Team',
    organizationName: DAVI_DEMO_ORG_NAME,
    clientRoleKey: 'portfolio-owner',
    assignedDuties: roleProfile.defaultDuties,
    assetId: 'ENT-001',
    assetName: 'Davi Portfolio Ecosystem',
    enabledModules: roleProfile.defaultModules,
    unitAllocation: 240,
    status: 'Active',
    onboardedBy: BELINDA_BETA_EMAIL,
    notes: '20-year historical demo portfolio (2006–2026) attached for Davi Portfolio Ecosystem testing.',
  };
}

export function buildDemoTenantClientAccount(workspace?: Pick<GovernanceWorkspace, 'id' | 'ownerUid' | 'allowedEmails'>): ClientAccount {
  const roleProfile = CLIENT_ROLE_PROFILES['tenant-resident'];
  return {
    id: DAVI_TENANT_DEMO_CLIENT_ID,
    workspaceId: workspace?.id ?? 'sandbox-demo-20y',
    ownerUid: workspace?.ownerUid ?? 'sandbox',
    allowedEmails: workspace?.allowedEmails ?? [BELINDA_BETA_EMAIL],
    clientEmail: DAVI_TENANT_DEMO_EMAIL,
    clientName: DAVI_TENANT_DEMO_NAME,
    organizationName: DAVI_DEMO_ORG_NAME,
    clientRoleKey: 'tenant-resident',
    assignedDuties: roleProfile.defaultDuties,
    assetId: 'ENT-001',
    assetName: 'Davi Portfolio Ecosystem',
    enabledModules: roleProfile.defaultModules,
    unitAllocation: 1,
    status: 'Active',
    onboardedBy: BELINDA_BETA_EMAIL,
    notes: `Resident Tenant Portal seat — Harborview Commons Unit ${DAVI_TENANT_DEMO_UNIT} (Lease ${DAVI_TENANT_DEMO_LEASE_ID}).`,
  };
}

export function buildDemoLeasingClientAccount(workspace?: Pick<GovernanceWorkspace, 'id' | 'ownerUid' | 'allowedEmails'>): ClientAccount {
  const roleProfile = CLIENT_ROLE_PROFILES['property-manager'];
  return {
    id: DAVI_LEASING_AGENT_CLIENT_ID,
    workspaceId: workspace?.id ?? 'sandbox-demo-20y',
    ownerUid: workspace?.ownerUid ?? 'sandbox',
    allowedEmails: workspace?.allowedEmails ?? [BELINDA_BETA_EMAIL],
    clientEmail: DAVI_LEASING_AGENT_EMAIL,
    clientName: `${DAVI_LEASING_AGENT_NAME} (Leasing Agent)`,
    organizationName: DAVI_DEMO_ORG_NAME,
    clientRoleKey: 'property-manager',
    assignedDuties: roleProfile.defaultDuties,
    assetId: 'ENT-001',
    assetName: 'Davi Portfolio Ecosystem',
    enabledModules: roleProfile.defaultModules,
    unitAllocation: 240,
    status: 'Active',
    onboardedBy: BELINDA_BETA_EMAIL,
    notes: 'Leasing Agent seat overseeing Harborview Residential Group leases, renewals, and tenant messaging.',
  };
}

export function buildDemoPropertyManagerClientAccount(workspace?: Pick<GovernanceWorkspace, 'id' | 'ownerUid' | 'allowedEmails'>): ClientAccount {
  const roleProfile = CLIENT_ROLE_PROFILES['property-manager'];
  const ownerProfile = CLIENT_ROLE_PROFILES['portfolio-owner'];
  return {
    id: DAVI_PROPERTY_MANAGER_CLIENT_ID,
    workspaceId: workspace?.id ?? 'sandbox-demo-20y',
    ownerUid: workspace?.ownerUid ?? 'sandbox',
    allowedEmails: workspace?.allowedEmails ?? [BELINDA_BETA_EMAIL],
    clientEmail: DAVI_PROPERTY_MANAGER_EMAIL,
    clientName: `${DAVI_PROPERTY_MANAGER_NAME} (Property Manager)`,
    organizationName: DAVI_DEMO_ORG_NAME,
    clientRoleKey: 'property-manager',
    assignedDuties: roleProfile.defaultDuties,
    assetId: 'ENT-001',
    assetName: 'Davi Portfolio Ecosystem',
    enabledModules: ownerProfile.defaultModules,
    unitAllocation: 240,
    status: 'Active',
    onboardedBy: BELINDA_BETA_EMAIL,
    notes: 'Property Manager seat overseeing Harborview Residential Group live tenant queue, maintenance, rent verification, and messaging.',
  };
}

export function buildAlaniPropertyManagerClientAccount(
  workspace?: Pick<GovernanceWorkspace, 'id' | 'ownerUid' | 'allowedEmails'>
): ClientAccount {
  const roleProfile = CLIENT_ROLE_PROFILES['property-manager'];
  const ownerProfile = CLIENT_ROLE_PROFILES['portfolio-owner'];
  return {
    id: DAVI_ALANI_PM_CLIENT_ID,
    workspaceId: workspace?.id ?? 'sandbox-demo-20y',
    ownerUid: workspace?.ownerUid ?? 'sandbox',
    allowedEmails: workspace?.allowedEmails ?? [BELINDA_BETA_EMAIL],
    clientEmail: DAVI_ALANI_PM_EMAIL,
    clientName: `${DAVI_ALANI_PM_NAME} (Property Manager)`,
    organizationName: DAVI_DEMO_ORG_NAME,
    clientRoleKey: 'property-manager',
    assignedDuties: roleProfile.defaultDuties,
    assetId: 'ENT-001',
    assetName: 'Davi Portfolio Ecosystem',
    enabledModules: ownerProfile.defaultModules,
    unitAllocation: 240,
    status: 'Active',
    onboardedBy: BELINDA_BETA_EMAIL,
    notes: 'Property Manager seat for Alani overseeing Harborview Residential Group live tenant queue, work orders, applications, waitlist, and rent verification.',
  };
}

export async function ensureUserProfile(user: User): Promise<PartnerName> {
  const profilePath = `users/${user.uid}`;
  const profileRef = doc(db, 'users', user.uid);
  const normalized = normalizeEmail(user.email);
  const inferredPersona: PartnerName =
    normalized === BELINDA_BETA_EMAIL || normalized.startsWith('belinda@')
      ? 'Belinda Nanez'
      : 'Pedro Guerrero-Davidson';

  try {
    const snap = await getDoc(profileRef);
    if (snap.exists()) {
      const data = snap.data();
      if (data.partnerPersona === 'Belinda Nanez') return 'Belinda Nanez';
      return 'Pedro Guerrero-Davidson';
    }
    const displayName = clampString(user.displayName || normalized || 'Managing Partner', 120);
    await setDoc(profileRef, {
      uid: user.uid,
      displayName,
      email: clampString(normalized, 160),
      partnerPersona: inferredPersona,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return inferredPersona;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, profilePath);
  }
}

export async function updateUserPartnerPersona(
  user: User,
  partnerPersona: PartnerName
): Promise<void> {
  const profilePath = `users/${user.uid}`;
  try {
    await updateDoc(doc(db, 'users', user.uid), {
      displayName: clampString(user.displayName || user.email || 'Managing Partner', 120),
      partnerPersona,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, profilePath);
  }
}

export async function resolveOrProvisionWorkspace(user: User): Promise<GovernanceWorkspace> {
  const email = clampString(normalizeEmail(user.email), 160);
  const workspacesCol = collection(db, 'workspaces');

  let workspace: GovernanceWorkspace | null = null;

  try {
    const ownedSnap = await getDocs(query(workspacesCol, where('ownerUid', '==', user.uid), limit(1)));
    if (!ownedSnap.empty) {
      const d = ownedSnap.docs[0].data();
      workspace = {
        id: String(d.id),
        name: String(d.name),
        ownerUid: String(d.ownerUid),
        ownerEmail: normalizeEmail(String(d.ownerEmail)),
        allowedEmails: Array.isArray(d.allowedEmails)
          ? d.allowedEmails.map((item) => normalizeEmail(String(item)))
          : [email],
        seeded: Boolean(d.seeded),
      };
    } else if (email) {
      const sharedSnap = await getDocs(
        query(workspacesCol, where('allowedEmails', 'array-contains', email), limit(1))
      );
      if (!sharedSnap.empty) {
        const d = sharedSnap.docs[0].data();
        workspace = {
          id: String(d.id),
          name: String(d.name),
          ownerUid: String(d.ownerUid),
          ownerEmail: normalizeEmail(String(d.ownerEmail)),
          allowedEmails: Array.isArray(d.allowedEmails)
            ? d.allowedEmails.map((item) => normalizeEmail(String(item)))
            : [email],
          seeded: Boolean(d.seeded),
        };
      }
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'workspaces');
  }

  if (!workspace) {
    const wsId = user.uid;
    const wsPath = `workspaces/${wsId}`;
    const initialEmails = mergeAllowedEmails(email, [BELINDA_BETA_EMAIL]);
    const newWs: GovernanceWorkspace = {
      id: wsId,
      name: 'ROLLERO Assets LLC',
      ownerUid: user.uid,
      ownerEmail: email,
      allowedEmails: initialEmails,
      seeded: false,
    };
    try {
      await setDoc(doc(db, 'workspaces', wsId), {
        ...newWs,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      workspace = newWs;
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, wsPath);
    }
  }

  if (!workspace.seeded) {
    await seedWorkspaceCollections(workspace);
    workspace = { ...workspace, seeded: true };
  } else {
    const isOwner = workspace.ownerUid === user.uid;
    const accessFilter = isOwner
      ? where('ownerUid', '==', workspace.ownerUid)
      : where('allowedEmails', 'array-contains', email);

    // Ensure belinda@rolleroassets.com beta test account is included on legacy workspaces
    if (!workspace.allowedEmails.includes(BELINDA_BETA_EMAIL)) {
      workspace = await updateWorkspaceAllowedEmails(
        workspace,
        mergeAllowedEmails(workspace.ownerEmail, workspace.allowedEmails),
        'Pedro Guerrero-Davidson'
      );
    }

    const safeAllowedEmails = mergeAllowedEmails(workspace.ownerEmail, workspace.allowedEmails);

    try {
      const [entitiesSnap, daviSnap, sgrSnap, resSnap, finSnap, staffSnap, assetsSnap, clientsSnap] =
        await Promise.all([
          getDocs(query(collection(db, 'workspaces', workspace.id, 'entities'), accessFilter, limit(50))),
          getDocs(query(collection(db, 'workspaces', workspace.id, 'daviModules'), accessFilter, limit(20))),
          getDocs(query(collection(db, 'workspaces', workspace.id, 'stageGateRequests'), accessFilter, limit(50))),
          getDocs(query(collection(db, 'workspaces', workspace.id, 'partnerResolutions'), accessFilter, limit(50))),
          getDocs(query(collection(db, 'workspaces', workspace.id, 'financialEntries'), accessFilter, limit(100))),
          getDocs(query(collection(db, 'workspaces', workspace.id, 'staffAccounts'), accessFilter, limit(1))),
          getDocs(query(collection(db, 'workspaces', workspace.id, 'overseenAssets'), accessFilter, limit(10))),
          getDocs(query(collection(db, 'clientAccounts'), accessFilter, limit(50))),
        ]);

      const canonicalEntityIds = new Set(INITIAL_ENTITIES.map((e) => e.id));
      const existingEntityIds = new Set(entitiesSnap.docs.map((d) => d.id));
      const existingDaviIds = new Set(daviSnap.docs.map((d) => d.id));
      const existingSgrIds = new Set(sgrSnap.docs.map((d) => d.id));
      const existingResIds = new Set(resSnap.docs.map((d) => d.id));

      const hasLegacyEntities =
        entitiesSnap.docs.some((d) => !canonicalEntityIds.has(d.id)) ||
        INITIAL_ENTITIES.some((canonical) => {
          const found = entitiesSnap.docs.find((d) => d.id === canonical.id);
          return !found || found.data()?.name !== canonical.name;
        });

      const canonicalFinIds = new Set(INITIAL_FINANCIAL_ENTRIES.map((f) => f.id));
      const staleFinancialDocs = finSnap.docs.filter((d) => {
        const data = d.data() as FinancialEntry;
        if (!canonicalEntityIds.has(data.entityId)) return true;
        if (hasLegacyEntities && !canonicalFinIds.has(d.id) && (d.id === 'FIN-1025' || d.id === 'FIN-1026')) {
          return true;
        }
        return false;
      });

      // Always ensure missing canonical software products and Davi Portfolio Ecosystem sub-modules exist in an isolated batch
      // so a separate collection error or non-owner delete restriction can never leave the directory empty.
      const missingCanonicalEntities = INITIAL_ENTITIES.filter(
        (canonical) => !existingEntityIds.has(canonical.id)
      );
      const missingDaviModules = INITIAL_DAVI_SUBMODULES.filter(
        (mod) => !existingDaviIds.has(mod.id)
      );
      if (missingCanonicalEntities.length > 0 || missingDaviModules.length > 0) {
        try {
          const entitySeedBatch = writeBatch(db);
          for (const entity of missingCanonicalEntities) {
            entitySeedBatch.set(doc(db, 'workspaces', workspace.id, 'entities', entity.id), {
              ...entity,
              ownerUid: workspace.ownerUid,
              allowedEmails: safeAllowedEmails,
              createdAt: serverTimestamp(),
              updatedAt: serverTimestamp(),
            });
          }
          for (const mod of missingDaviModules) {
            entitySeedBatch.set(doc(db, 'workspaces', workspace.id, 'daviModules', mod.id), {
              ...mod,
              ownerUid: workspace.ownerUid,
              allowedEmails: safeAllowedEmails,
              createdAt: serverTimestamp(),
              updatedAt: serverTimestamp(),
            });
          }
          await entitySeedBatch.commit();
        } catch (entitySeedError) {
          console.error('Unable to seed missing software products:', entitySeedError);
        }
      }

      if (isOwner) {
        const canonicalEnt1 = INITIAL_ENTITIES.find((e) => e.id === 'ENT-001');
        const existingEnt1 = entitiesSnap.docs.find((d) => d.id === 'ENT-001');
        const needsEntityRename =
          canonicalEnt1 && existingEnt1 && existingEnt1.data()?.name === 'Rollero Housing';
        const renamedDaviModules = INITIAL_DAVI_SUBMODULES.filter((mod) => {
          const found = daviSnap.docs.find((d) => d.id === mod.id);
          return found && found.data()?.name !== mod.name;
        });
        if (needsEntityRename || renamedDaviModules.length > 0) {
          try {
            const renameBatch = writeBatch(db);
            if (needsEntityRename && canonicalEnt1) {
              renameBatch.update(doc(db, 'workspaces', workspace.id, 'entities', 'ENT-001'), {
                name: canonicalEnt1.name,
                updatedAt: serverTimestamp(),
              });
            }
            for (const mod of renamedDaviModules) {
              renameBatch.update(doc(db, 'workspaces', workspace.id, 'daviModules', mod.id), {
                name: mod.name,
                scope: mod.scope,
                updatedAt: serverTimestamp(),
              });
            }
            await renameBatch.commit();
          } catch (renameError) {
            console.warn('Unable to update Davi Portfolio Ecosystem labels:', renameError);
          }
        }
      }

      if (hasLegacyEntities || staleFinancialDocs.length > 0) {
        try {
          const deletedSgrIds = new Set<string>();
          const deletedResIds = new Set<string>();
          const deletedFinIds = new Set<string>();

          if (isOwner) {
            const deleteBatch = writeBatch(db);
            let hasDeletes = false;

            if (hasLegacyEntities) {
              for (const d of entitiesSnap.docs) {
                if (!canonicalEntityIds.has(d.id)) {
                  deleteBatch.delete(d.ref);
                  hasDeletes = true;
                }
              }
              for (const d of sgrSnap.docs) {
                const sgr = d.data() as StageGateRequest;
                if (
                  !canonicalEntityIds.has(sgr.entityId) ||
                  ['SGR-104', 'SGR-105', 'SGR-106', 'SGR-107'].includes(d.id)
                ) {
                  deleteBatch.delete(d.ref);
                  deletedSgrIds.add(d.id);
                  hasDeletes = true;
                }
              }
              for (const d of resSnap.docs) {
                if (d.id === 'RES-2026-09') {
                  deleteBatch.delete(d.ref);
                  deletedResIds.add(d.id);
                  hasDeletes = true;
                }
              }
            }

            for (const d of staleFinancialDocs) {
              deleteBatch.delete(d.ref);
              deletedFinIds.add(d.id);
              hasDeletes = true;
            }

            if (hasDeletes) {
              await deleteBatch.commit();
            }
          }

          const seedBatch = writeBatch(db);
          let hasMigrationWrites = false;

          if (hasLegacyEntities) {
            for (const entity of INITIAL_ENTITIES) {
              const found = entitiesSnap.docs.find((d) => d.id === entity.id);
              if (found && found.data()?.name !== entity.name && isOwner) {
                seedBatch.update(doc(db, 'workspaces', workspace.id, 'entities', entity.id), {
                  name: entity.name,
                  productDescription: entity.productDescription,
                  platform: entity.platform,
                  stagingEnvironment: entity.stagingEnvironment,
                  externalPlatforms: entity.externalPlatforms,
                  stage: entity.stage,
                  standing: entity.standing,
                  leadPartner: entity.leadPartner,
                  monthlyBudgetUsd: entity.monthlyBudgetUsd,
                  omniFlowRole: entity.omniFlowRole,
                  sharedDependencies: entity.sharedDependencies,
                  ipAssigned: entity.ipAssigned,
                  domainCustodyVerified: entity.domainCustodyVerified,
                  ossLicenseAudited: entity.ossLicenseAudited,
                  targetMilestone: entity.targetMilestone,
                  blockerSummary: entity.blockerSummary,
                  lastReviewed: entity.lastReviewed,
                  gateCriteria: entity.gateCriteria,
                  allowedEmails: safeAllowedEmails,
                  updatedAt: serverTimestamp(),
                });
                hasMigrationWrites = true;
              }
            }
            for (const req of INITIAL_STAGE_GATE_REQUESTS) {
              if (!existingSgrIds.has(req.id) || deletedSgrIds.has(req.id)) {
                seedBatch.set(doc(db, 'workspaces', workspace.id, 'stageGateRequests', req.id), {
                  ...req,
                  ownerUid: workspace.ownerUid,
                  allowedEmails: safeAllowedEmails,
                  createdAt: serverTimestamp(),
                  updatedAt: serverTimestamp(),
                });
                hasMigrationWrites = true;
              }
            }
            if (isOwner) {
              for (const res of INITIAL_RESOLUTIONS) {
                if (!existingResIds.has(res.id) || deletedResIds.has(res.id)) {
                  seedBatch.set(doc(db, 'workspaces', workspace.id, 'partnerResolutions', res.id), {
                    ...res,
                    ownerUid: workspace.ownerUid,
                    allowedEmails: safeAllowedEmails,
                    createdAt: serverTimestamp(),
                    updatedAt: serverTimestamp(),
                  });
                  hasMigrationWrites = true;
                }
              }
            }
          }

          const existingFinIds = new Set(
            finSnap.docs
              .filter((d) => !deletedFinIds.has(d.id) && !staleFinancialDocs.some((s) => s.id === d.id))
              .map((d) => d.id)
          );
          if (finSnap.empty || hasLegacyEntities) {
            for (const entry of INITIAL_FINANCIAL_ENTRIES) {
              if (!existingFinIds.has(entry.id)) {
                seedBatch.set(doc(db, 'workspaces', workspace.id, 'financialEntries', entry.id), {
                  ...entry,
                  ownerUid: workspace.ownerUid,
                  allowedEmails: safeAllowedEmails,
                  createdAt: serverTimestamp(),
                  updatedAt: serverTimestamp(),
                });
                hasMigrationWrites = true;
              }
            }
          }

          if (hasMigrationWrites) {
            await seedBatch.commit();
          }
        } catch (migrationError) {
          console.warn('Legacy portfolio migration deferred to workspace owner/admin:', migrationError);
        }
      }

      const safeWorkspace: GovernanceWorkspace = {
        ...workspace,
        allowedEmails: safeAllowedEmails,
      };

      if (finSnap.empty && !hasLegacyEntities) {
        try {
          const finBatch = writeBatch(db);
          for (const entry of INITIAL_FINANCIAL_ENTRIES) {
            finBatch.set(doc(db, 'workspaces', workspace.id, 'financialEntries', entry.id), {
              ...entry,
              ownerUid: workspace.ownerUid,
              allowedEmails: safeAllowedEmails,
              createdAt: serverTimestamp(),
              updatedAt: serverTimestamp(),
            });
          }
          await finBatch.commit();
        } catch (finError) {
          console.warn('Unable to seed financial entries:', finError);
        }
      }

      if (staffSnap.empty) {
        try {
          const staffBatch = writeBatch(db);
          for (const staff of buildInitialStaffAccounts(safeWorkspace)) {
            staffBatch.set(doc(db, 'workspaces', workspace.id, 'staffAccounts', staff.id), {
              ...staff,
              createdAt: serverTimestamp(),
              updatedAt: serverTimestamp(),
            });
          }
          await staffBatch.commit();
        } catch (staffError) {
          console.warn('Unable to seed staff accounts:', staffError);
        }
      }

      try {
        const assetBatch = writeBatch(db);
        let hasAssetWrites = false;
        if (assetsSnap.empty) {
          for (const asset of buildInitialOverseenAssets(safeWorkspace)) {
            assetBatch.set(doc(db, 'workspaces', workspace.id, 'overseenAssets', asset.id), {
              ...asset,
              createdAt: serverTimestamp(),
              updatedAt: serverTimestamp(),
            });
          }
          hasAssetWrites = true;
        } else {
          const existingAssetMap = new Map(
            assetsSnap.docs.map((d) => [d.id, d.data() as OverseenAsset])
          );
          for (const asset of buildInitialOverseenAssets(safeWorkspace)) {
            const existing = existingAssetMap.get(asset.id);
            if (!existing) {
              assetBatch.set(doc(db, 'workspaces', workspace.id, 'overseenAssets', asset.id), {
                ...asset,
                createdAt: serverTimestamp(),
                updatedAt: serverTimestamp(),
              });
              hasAssetWrites = true;
            } else if (
              !existing.productionUrl ||
              !existing.repositoryUrl ||
              existing.firebaseProjectId !== 'rolleroos' ||
              (existing.entityId === 'ENT-001' && existing.name.includes('Davi'))
            ) {
              assetBatch.update(doc(db, 'workspaces', workspace.id, 'overseenAssets', asset.id), {
                name: existing.entityId === 'ENT-001' ? asset.name : existing.name,
                productionUrl: existing.productionUrl || asset.productionUrl,
                repositoryUrl: existing.repositoryUrl || asset.repositoryUrl,
                firebaseProjectId: 'rolleroos',
                connectionStatus:
                  existing.connectionStatus === 'Awaiting Project Access'
                    ? 'Connected'
                    : existing.connectionStatus,
                lastSyncedAt: formatTimestampNow(),
                updatedAt: serverTimestamp(),
              });
              hasAssetWrites = true;
            }
          }
        }
        if (hasAssetWrites) {
          await assetBatch.commit();
        }
      } catch (assetError) {
        console.warn('Unable to seed or update overseen assets:', assetError);
      }

      // Seed top-level demo clientAccounts individually so a pre-existing global ID
      // owned by another workspace can never fail the entire workspace login batch.
      const existingClientIds = new Set(clientsSnap.docs.map((d) => d.id));
      const existingClientEmails = new Set(
        clientsSnap.docs.map((d) => normalizeEmail((d.data() as ClientAccount).clientEmail))
      );

      const candidateClients: ClientAccount[] = [];
      if (clientsSnap.empty) {
        candidateClients.push(buildSampleBetaClient(safeWorkspace));
      }
      if (
        !existingClientIds.has(DAVI_DEMO_CLIENT_ID) &&
        !existingClientEmails.has(DAVI_DEMO_HISTORY_EMAIL)
      ) {
        candidateClients.push(buildDemoHistoryClientAccount(safeWorkspace));
      }
      if (
        !existingClientIds.has(DAVI_TENANT_DEMO_CLIENT_ID) &&
        !existingClientEmails.has(DAVI_TENANT_DEMO_EMAIL)
      ) {
        candidateClients.push(buildDemoTenantClientAccount(safeWorkspace));
      }
      if (
        !existingClientIds.has(DAVI_LEASING_AGENT_CLIENT_ID) &&
        !existingClientEmails.has(DAVI_LEASING_AGENT_EMAIL)
      ) {
        candidateClients.push(buildDemoLeasingClientAccount(safeWorkspace));
      }
      if (
        !existingClientIds.has(DAVI_PROPERTY_MANAGER_CLIENT_ID) &&
        !existingClientEmails.has(DAVI_PROPERTY_MANAGER_EMAIL)
      ) {
        candidateClients.push(buildDemoPropertyManagerClientAccount(safeWorkspace));
      }
      if (
        !existingClientIds.has(DAVI_ALANI_PM_CLIENT_ID) &&
        !existingClientEmails.has(DAVI_ALANI_PM_EMAIL)
      ) {
        candidateClients.push(buildAlaniPropertyManagerClientAccount(safeWorkspace));
      }

      for (const client of candidateClients) {
        try {
          await setDoc(doc(db, 'clientAccounts', client.id), {
            ...client,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        } catch (clientError) {
          console.warn(`Skipped seeding clientAccount ${client.id}:`, clientError);
        }
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, `workspaces/${workspace.id}`);
    }
  }

  return workspace;
}

export async function seedWorkspaceCollections(workspace: GovernanceWorkspace): Promise<void> {
  const wsPath = `workspaces/${workspace.id}`;
  const allowedEmails = mergeAllowedEmails(workspace.ownerEmail, workspace.allowedEmails);
  const safeWorkspace: GovernanceWorkspace = { ...workspace, allowedEmails };

  try {
    const batch = writeBatch(db);
    const { ownerUid } = safeWorkspace;

    for (const entity of INITIAL_ENTITIES) {
      const ref = doc(db, 'workspaces', workspace.id, 'entities', entity.id);
      batch.set(ref, {
        ...entity,
        ownerUid,
        allowedEmails,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }

    for (const mod of INITIAL_DAVI_SUBMODULES) {
      const ref = doc(db, 'workspaces', workspace.id, 'daviModules', mod.id);
      batch.set(ref, {
        ...mod,
        ownerUid,
        allowedEmails,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }

    for (const req of INITIAL_STAGE_GATE_REQUESTS) {
      const ref = doc(db, 'workspaces', workspace.id, 'stageGateRequests', req.id);
      batch.set(ref, {
        ...req,
        ownerUid,
        allowedEmails,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }

    for (const res of INITIAL_RESOLUTIONS) {
      const ref = doc(db, 'workspaces', workspace.id, 'partnerResolutions', res.id);
      batch.set(ref, {
        ...res,
        ownerUid,
        allowedEmails,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }

    for (const entry of INITIAL_FINANCIAL_ENTRIES) {
      const ref = doc(db, 'workspaces', workspace.id, 'financialEntries', entry.id);
      batch.set(ref, {
        ...entry,
        ownerUid,
        allowedEmails,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }

    for (const staff of buildInitialStaffAccounts(safeWorkspace)) {
      const ref = doc(db, 'workspaces', workspace.id, 'staffAccounts', staff.id);
      batch.set(ref, {
        ...staff,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }

    for (const asset of buildInitialOverseenAssets(safeWorkspace)) {
      const ref = doc(db, 'workspaces', workspace.id, 'overseenAssets', asset.id);
      batch.set(ref, {
        ...asset,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }

    for (const ev of INITIAL_AUDIT_EVENTS) {
      const ref = doc(db, 'workspaces', workspace.id, 'auditEvents', ev.id);
      batch.set(ref, {
        ...ev,
        ownerUid,
        allowedEmails,
        createdAt: serverTimestamp(),
      });
    }

    batch.update(doc(db, 'workspaces', workspace.id), {
      seeded: true,
      updatedAt: serverTimestamp(),
    });

    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, wsPath);
  }

  // Seed top-level demo clientAccounts independently so a pre-existing ID from another workspace
  // never fails initial workspace provisioning.
  const initialClients = [
    buildSampleBetaClient(safeWorkspace),
    buildDemoHistoryClientAccount(safeWorkspace),
    buildDemoTenantClientAccount(safeWorkspace),
    buildDemoLeasingClientAccount(safeWorkspace),
    buildDemoPropertyManagerClientAccount(safeWorkspace),
    buildAlaniPropertyManagerClientAccount(safeWorkspace),
  ];

  for (const client of initialClients) {
    try {
      await setDoc(doc(db, 'clientAccounts', client.id), {
        ...client,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } catch (clientError) {
      console.warn(`Skipped seeding clientAccount ${client.id}:`, clientError);
    }
  }
}

export async function fetchClientEntitlementsByEmail(email: string): Promise<ClientAccount[]> {
  const normalized = normalizeEmail(email);
  if (!normalized) return [];
  try {
    const snap = await getDocs(
      query(collection(db, 'clientAccounts'), where('clientEmail', '==', normalized), limit(10))
    );
    return snap.docs.map((d) => d.data() as ClientAccount);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'clientAccounts');
  }
}

export function subscribeClientEntitlementsByEmail(
  email: string,
  onClients: (items: ClientAccount[]) => void
): Unsubscribe {
  const normalized = normalizeEmail(email);
  return onSnapshot(
    query(collection(db, 'clientAccounts'), where('clientEmail', '==', normalized), limit(10)),
    (snapshot) => {
      onClients(snapshot.docs.map((d) => d.data() as ClientAccount));
    },
    (err) => handleFirestoreError(err, OperationType.LIST, 'clientAccounts')
  );
}

export function subscribeWorkspaceData(
  workspace: GovernanceWorkspace,
  user: User,
  handlers: {
    onEntities: (items: PortfolioEntity[]) => void;
    onDaviModules: (items: DaviSubmodule[]) => void;
    onStageGateRequests: (items: StageGateRequest[]) => void;
    onResolutions: (items: PartnerResolution[]) => void;
    onFinancialEntries: (items: FinancialEntry[]) => void;
    onStaffAccounts: (items: StaffAccount[]) => void;
    onOverseenAssets: (items: OverseenAsset[]) => void;
    onClientAccounts: (items: ClientAccount[]) => void;
    onAuditEvents: (items: AuditEvent[]) => void;
    onRoleAccessPolicies?: (items: RoleAccessPolicy[]) => void;
    onMarketingLeads?: (items: MarketingLead[]) => void;
    onError?: (err: unknown, path: string) => void;
  }
): Unsubscribe {
  const isOwner = workspace.ownerUid === user.uid;
  const userEmail = normalizeEmail(user.email);
  const accessFilter = isOwner
    ? where('ownerUid', '==', workspace.ownerUid)
    : where('allowedEmails', 'array-contains', userEmail);

  const entitiesPath = `workspaces/${workspace.id}/entities`;
  let backfillTriggered = false;
  const unsubEntities = onSnapshot(
    query(collection(db, 'workspaces', workspace.id, 'entities'), accessFilter, limit(50)),
    (snapshot) => {
      const missingMigration: PortfolioEntity[] = [];
      const list = snapshot.docs
        .map((d) => {
          const raw = d.data() as PortfolioEntity;
          const baseline = INITIAL_ENTITIES.find((b) => b.id === raw.id);
          if (!raw.externalPlatforms || !raw.stagingEnvironment) {
            const normalized: PortfolioEntity = {
              ...raw,
              platform: raw.platform ?? baseline?.platform ?? 'Web',
              stagingEnvironment:
                raw.stagingEnvironment ?? baseline?.stagingEnvironment ?? 'Preview / Staging',
              externalPlatforms:
                raw.externalPlatforms ?? baseline?.externalPlatforms ?? ['GitHub'],
            };
            missingMigration.push(normalized);
            return normalized;
          }
          return raw;
        })
        .sort((a, b) => a.index - b.index);

      if (missingMigration.length > 0 && !backfillTriggered) {
        backfillTriggered = true;
        const batch = writeBatch(db);
        for (const item of missingMigration) {
          batch.update(doc(db, 'workspaces', workspace.id, 'entities', item.id), {
            platform: item.platform,
            stagingEnvironment: item.stagingEnvironment,
            externalPlatforms: item.externalPlatforms,
            updatedAt: serverTimestamp(),
          });
        }
        void batch.commit().catch((err) => {
          console.error('Entity platform backfill skipped:', err);
        });
      }

      handlers.onEntities(list);
    },
    (err) => {
      if (handlers.onError) {
        handlers.onError(err, entitiesPath);
        return;
      }
      handleFirestoreError(err, OperationType.LIST, entitiesPath);
    }
  );

  const daviPath = `workspaces/${workspace.id}/daviModules`;
  const unsubDavi = onSnapshot(
    query(collection(db, 'workspaces', workspace.id, 'daviModules'), accessFilter, limit(20)),
    (snapshot) => {
      const list = snapshot.docs
        .map((d) => d.data() as DaviSubmodule)
        .sort((a, b) => a.id.localeCompare(b.id));
      handlers.onDaviModules(list);
    },
    (err) => handleFirestoreError(err, OperationType.LIST, daviPath)
  );

  const gatesPath = `workspaces/${workspace.id}/stageGateRequests`;
  const unsubGates = onSnapshot(
    query(collection(db, 'workspaces', workspace.id, 'stageGateRequests'), accessFilter, limit(50)),
    (snapshot) => {
      const list = snapshot.docs
        .map((d) => d.data() as StageGateRequest)
        .sort((a, b) => b.requestedDate.localeCompare(a.requestedDate));
      handlers.onStageGateRequests(list);
    },
    (err) => handleFirestoreError(err, OperationType.LIST, gatesPath)
  );

  const resPath = `workspaces/${workspace.id}/partnerResolutions`;
  const unsubRes = onSnapshot(
    query(collection(db, 'workspaces', workspace.id, 'partnerResolutions'), accessFilter, limit(50)),
    (snapshot) => {
      const list = snapshot.docs
        .map((d) => d.data() as PartnerResolution)
        .sort((a, b) => b.date.localeCompare(a.date));
      handlers.onResolutions(list);
    },
    (err) => handleFirestoreError(err, OperationType.LIST, resPath)
  );

  const finPath = `workspaces/${workspace.id}/financialEntries`;
  const unsubFin = onSnapshot(
    query(collection(db, 'workspaces', workspace.id, 'financialEntries'), accessFilter, limit(100)),
    (snapshot) => {
      const list = snapshot.docs
        .map((d) => d.data() as FinancialEntry)
        .sort((a, b) => b.period.localeCompare(a.period) || a.entityId.localeCompare(b.entityId));
      handlers.onFinancialEntries(list);
    },
    (err) => handleFirestoreError(err, OperationType.LIST, finPath)
  );

  const staffPath = `workspaces/${workspace.id}/staffAccounts`;
  const unsubStaff = onSnapshot(
    query(collection(db, 'workspaces', workspace.id, 'staffAccounts'), accessFilter, limit(50)),
    (snapshot) => {
      const list = snapshot.docs
        .map((d) => d.data() as StaffAccount)
        .sort((a, b) => Number(b.isBetaTestAccount) - Number(a.isBetaTestAccount) || a.email.localeCompare(b.email));
      handlers.onStaffAccounts(list);
    },
    (err) => handleFirestoreError(err, OperationType.LIST, staffPath)
  );

  const assetsPath = `workspaces/${workspace.id}/overseenAssets`;
  const unsubAssets = onSnapshot(
    query(collection(db, 'workspaces', workspace.id, 'overseenAssets'), accessFilter, limit(50)),
    (snapshot) => {
      const list = snapshot.docs
        .map((d) => d.data() as OverseenAsset)
        .sort((a, b) => a.entityId.localeCompare(b.entityId));
      handlers.onOverseenAssets(list);
    },
    (err) => handleFirestoreError(err, OperationType.LIST, assetsPath)
  );

  const clientsPath = 'clientAccounts';
  const unsubClients = onSnapshot(
    query(collection(db, 'clientAccounts'), accessFilter, limit(50)),
    (snapshot) => {
      const list = snapshot.docs
        .map((d) => d.data() as ClientAccount)
        .filter((c) => c.workspaceId === workspace.id)
        .sort((a, b) => a.organizationName.localeCompare(b.organizationName));
      handlers.onClientAccounts(list);
    },
    (err) => handleFirestoreError(err, OperationType.LIST, clientsPath)
  );

  const auditPath = `workspaces/${workspace.id}/auditEvents`;
  const unsubAudit = onSnapshot(
    query(collection(db, 'workspaces', workspace.id, 'auditEvents'), accessFilter, limit(100)),
    (snapshot) => {
      const list = snapshot.docs
        .map((d) => d.data() as AuditEvent)
        .sort((a, b) => b.timestamp.localeCompare(a.timestamp));
      handlers.onAuditEvents(list);
    },
    (err) => handleFirestoreError(err, OperationType.LIST, auditPath)
  );

  const policiesPath = `workspaces/${workspace.id}/roleAccessPolicies`;
  const unsubPolicies = handlers.onRoleAccessPolicies
    ? onSnapshot(
        query(collection(db, 'workspaces', workspace.id, 'roleAccessPolicies'), accessFilter, limit(20)),
        (snapshot) => {
          const list = snapshot.docs.map((d) => d.data() as RoleAccessPolicy);
          handlers.onRoleAccessPolicies?.(list);
        },
        (err) => {
          console.warn('Unable to read roleAccessPolicies (using defaults):', policiesPath, err);
          handlers.onRoleAccessPolicies?.([]);
        }
      )
    : () => {};

  const leadsPath = 'marketingLeads';
  const unsubLeads = handlers.onMarketingLeads
    ? onSnapshot(
        query(collection(db, 'marketingLeads'), limit(100)),
        (snapshot) => {
          const list = snapshot.docs
            .map((d) => d.data() as MarketingLead)
            .sort((a, b) => b.createdAtLabel.localeCompare(a.createdAtLabel));
          handlers.onMarketingLeads?.(list);
        },
        (err) => {
          console.warn('Unable to read marketingLeads:', leadsPath, err);
          handlers.onMarketingLeads?.([]);
        }
      )
    : () => {};

  return () => {
    unsubEntities();
    unsubDavi();
    unsubGates();
    unsubRes();
    unsubFin();
    unsubStaff();
    unsubAssets();
    unsubClients();
    unsubAudit();
    unsubPolicies();
    unsubLeads();
  };
}

export async function appendAuditEvent(
  workspace: GovernanceWorkspace,
  actor: PartnerName,
  module: GovernanceModuleId,
  entityId: string,
  action: string,
  detail: string
): Promise<void> {
  const id = makeEventId();
  const path = `workspaces/${workspace.id}/auditEvents/${id}`;
  try {
    await setDoc(doc(db, 'workspaces', workspace.id, 'auditEvents', id), {
      id,
      ownerUid: workspace.ownerUid,
      allowedEmails: workspace.allowedEmails,
      timestamp: formatTimestampNow(),
      actor,
      module,
      entityId: clampString(entityId, 32),
      action: clampString(action, 120),
      detail: clampString(detail, 500),
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function saveEntityUpdate(
  workspace: GovernanceWorkspace,
  entityId: string,
  patch: Partial<
    Pick<
      PortfolioEntity,
      | 'platform'
      | 'stagingEnvironment'
      | 'externalPlatforms'
      | 'stage'
      | 'standing'
      | 'leadPartner'
      | 'monthlyBudgetUsd'
      | 'omniFlowRole'
      | 'sharedDependencies'
      | 'ipAssigned'
      | 'domainCustodyVerified'
      | 'ossLicenseAudited'
      | 'targetMilestone'
      | 'blockerSummary'
      | 'lastReviewed'
      | 'gateCriteria'
    >
  >,
  audit?: { actor: PartnerName; module: GovernanceModuleId; action: string; detail: string }
): Promise<void> {
  const path = `workspaces/${workspace.id}/entities/${entityId}`;
  const payload: Record<string, unknown> = {
    updatedAt: serverTimestamp(),
    lastReviewed: patch.lastReviewed ? clampString(patch.lastReviewed, 32) : formatDateNow(),
  };

  if (patch.platform !== undefined) payload.platform = patch.platform;
  if (patch.stagingEnvironment !== undefined) {
    payload.stagingEnvironment = patch.stagingEnvironment;
  }
  if (patch.externalPlatforms !== undefined) {
    payload.externalPlatforms = patch.externalPlatforms
      .map((p) => clampString(p, 32))
      .filter(Boolean)
      .slice(0, 10);
  }
  if (patch.stage !== undefined) payload.stage = patch.stage;
  if (patch.standing !== undefined) payload.standing = patch.standing;
  if (patch.leadPartner !== undefined) payload.leadPartner = patch.leadPartner;
  if (patch.monthlyBudgetUsd !== undefined) {
    payload.monthlyBudgetUsd = clampBudget(patch.monthlyBudgetUsd);
  }
  if (patch.omniFlowRole !== undefined) payload.omniFlowRole = patch.omniFlowRole;
  if (patch.sharedDependencies !== undefined) {
    payload.sharedDependencies = patch.sharedDependencies.slice(0, 10);
  }
  if (patch.ipAssigned !== undefined) payload.ipAssigned = patch.ipAssigned;
  if (patch.domainCustodyVerified !== undefined) {
    payload.domainCustodyVerified = patch.domainCustodyVerified;
  }
  if (patch.ossLicenseAudited !== undefined) payload.ossLicenseAudited = patch.ossLicenseAudited;
  if (patch.targetMilestone !== undefined) {
    payload.targetMilestone = clampString(patch.targetMilestone, 240);
  }
  if (patch.blockerSummary !== undefined) {
    payload.blockerSummary = clampNullableString(patch.blockerSummary, 320);
  }
  if (patch.gateCriteria !== undefined) payload.gateCriteria = patch.gateCriteria;

  try {
    await updateDoc(doc(db, 'workspaces', workspace.id, 'entities', entityId), payload);
    if (audit) {
      await appendAuditEvent(
        workspace,
        audit.actor,
        audit.module,
        entityId,
        audit.action,
        audit.detail
      );
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function saveDaviModuleUpdate(
  workspace: GovernanceWorkspace,
  moduleId: string,
  patch: Partial<Pick<DaviSubmodule, 'stage' | 'standing' | 'complianceVerified' | 'ownerLead'>>,
  actor: PartnerName,
  action: string,
  detail: string
): Promise<void> {
  const path = `workspaces/${workspace.id}/daviModules/${moduleId}`;
  try {
    await updateDoc(doc(db, 'workspaces', workspace.id, 'daviModules', moduleId), {
      ...patch,
      lastUpdated: formatDateNow(),
      updatedAt: serverTimestamp(),
    });
    await appendAuditEvent(workspace, actor, 'shared-platforms', moduleId, action, detail);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function createStageGateRequest(
  workspace: GovernanceWorkspace,
  params: {
    entityId: string;
    fromStage: LifecycleStage;
    toStage: LifecycleStage;
    requestedBy: PartnerName;
    rationale: string;
  }
): Promise<void> {
  const id = `SGR-${Date.now().toString(36).toUpperCase()}`;
  const path = `workspaces/${workspace.id}/stageGateRequests/${id}`;
  try {
    await setDoc(doc(db, 'workspaces', workspace.id, 'stageGateRequests', id), {
      id,
      ownerUid: workspace.ownerUid,
      allowedEmails: workspace.allowedEmails,
      entityId: params.entityId,
      fromStage: params.fromStage,
      toStage: params.toStage,
      requestedBy: params.requestedBy,
      requestedDate: formatDateNow(),
      rationale: clampString(params.rationale, 500),
      status: 'Pending Review',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    await appendAuditEvent(
      workspace,
      params.requestedBy,
      'stage-gates',
      params.entityId,
      'Stage-Gate Submission',
      `Requested promotion from ${params.fromStage} to ${params.toStage}.`
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function resolveStageGateRequest(
  workspace: GovernanceWorkspace,
  request: StageGateRequest,
  entity: PortfolioEntity,
  decision: 'Approved' | 'Remediation Required',
  actor: PartnerName
): Promise<void> {
  const reqPath = `workspaces/${workspace.id}/stageGateRequests/${request.id}`;
  try {
    const batch = writeBatch(db);
    batch.update(doc(db, 'workspaces', workspace.id, 'stageGateRequests', request.id), {
      status: decision,
      updatedAt: serverTimestamp(),
    });

    if (decision === 'Approved') {
      batch.update(doc(db, 'workspaces', workspace.id, 'entities', entity.id), {
        stage: request.toStage,
        standing: 'Nominal',
        blockerSummary: null,
        lastReviewed: formatDateNow(),
        gateCriteria: {
          ...entity.gateCriteria,
          partnerSignOff: true,
        },
        updatedAt: serverTimestamp(),
      });
    } else {
      batch.update(doc(db, 'workspaces', workspace.id, 'entities', entity.id), {
        standing: 'Review Due',
        blockerSummary: clampString(
          `Stage-Gate remediation requested for ${request.toStage} promotion.`,
          320
        ),
        lastReviewed: formatDateNow(),
        updatedAt: serverTimestamp(),
      });
    }

    await batch.commit();
    await appendAuditEvent(
      workspace,
      actor,
      'stage-gates',
      entity.id,
      decision === 'Approved' ? 'Stage-Gate Approved' : 'Remediation Requested',
      decision === 'Approved'
        ? `Promoted ${entity.name} (${entity.id}) from ${request.fromStage} to ${request.toStage}.`
        : `Flagged ${entity.name} (${entity.id}) for remediation before ${request.toStage}.`
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, reqPath);
  }
}

export async function cancelStageGateRequest(
  workspace: GovernanceWorkspace,
  request: StageGateRequest,
  actor: PartnerName
): Promise<void> {
  const reqPath = `workspaces/${workspace.id}/stageGateRequests/${request.id}`;
  try {
    await updateDoc(doc(db, 'workspaces', workspace.id, 'stageGateRequests', request.id), {
      status: 'Cancelled',
      updatedAt: serverTimestamp(),
    });
    await appendAuditEvent(
      workspace,
      actor,
      'stage-gates',
      request.entityId,
      'Stage-Gate Request Cancelled',
      `Cancelled release request ${request.id} (${request.fromStage} -> ${request.toStage}).`
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, reqPath);
  }
}

export async function deleteStageGateRequest(
  workspace: GovernanceWorkspace,
  request: StageGateRequest,
  actor: PartnerName
): Promise<void> {
  const reqPath = `workspaces/${workspace.id}/stageGateRequests/${request.id}`;
  try {
    await deleteDoc(doc(db, 'workspaces', workspace.id, 'stageGateRequests', request.id));
    await appendAuditEvent(
      workspace,
      actor,
      'stage-gates',
      request.entityId,
      'Stage-Gate Request Removed',
      `Removed withdrawn release request ${request.id}.`
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, reqPath);
  }
}

export async function createPartnerResolution(
  workspace: GovernanceWorkspace,
  params: {
    title: string;
    sectionRef: string;
    proposedBy: PartnerName;
    capitalImpactUsd: number;
    summary: string;
  }
): Promise<void> {
  const id = `RES-${Date.now().toString(36).toUpperCase()}`;
  const path = `workspaces/${workspace.id}/partnerResolutions/${id}`;
  const pedroApproved = params.proposedBy === 'Pedro Guerrero-Davidson';
  const belindaApproved = params.proposedBy === 'Belinda Nanez';

  try {
    await setDoc(doc(db, 'workspaces', workspace.id, 'partnerResolutions', id), {
      id,
      ownerUid: workspace.ownerUid,
      allowedEmails: workspace.allowedEmails,
      title: clampString(params.title, 200),
      sectionRef: clampString(params.sectionRef, 80),
      proposedBy: params.proposedBy,
      date: formatDateNow(),
      capitalImpactUsd: clampBudget(params.capitalImpactUsd),
      pedroApproved,
      belindaApproved,
      status: 'Pending Co-Signature',
      summary: clampString(params.summary, 600),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    await appendAuditEvent(
      workspace,
      params.proposedBy,
      'capital-partners',
      'ROLLERO-PARENT',
      'Resolution Proposed',
      `Proposed ${id}: ${clampString(params.title, 200)}`
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function coSignPartnerResolution(
  workspace: GovernanceWorkspace,
  resolution: PartnerResolution,
  signer: PartnerName
): Promise<void> {
  const path = `workspaces/${workspace.id}/partnerResolutions/${resolution.id}`;
  const pedroApproved =
    signer === 'Pedro Guerrero-Davidson' ? true : resolution.pedroApproved;
  const belindaApproved =
    signer === 'Belinda Nanez' ? true : resolution.belindaApproved;
  const status: PartnerResolution['status'] =
    pedroApproved && belindaApproved ? 'Ratified' : 'Pending Co-Signature';

  try {
    await updateDoc(doc(db, 'workspaces', workspace.id, 'partnerResolutions', resolution.id), {
      pedroApproved,
      belindaApproved,
      status,
      updatedAt: serverTimestamp(),
    });
    await appendAuditEvent(
      workspace,
      signer,
      'capital-partners',
      'ROLLERO-PARENT',
      status === 'Ratified' ? 'Resolution Ratified' : 'Partner Co-Signed',
      `${signer} signed ${resolution.id} (${status}).`
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function updateWorkspaceAllowedEmails(
  workspace: GovernanceWorkspace,
  nextEmails: string[],
  actor: PartnerName
): Promise<GovernanceWorkspace> {
  const normalized = mergeAllowedEmails(workspace.ownerEmail, nextEmails);

  const wsPath = `workspaces/${workspace.id}`;
  try {
    const batch = writeBatch(db);
    batch.update(doc(db, 'workspaces', workspace.id), {
      allowedEmails: normalized,
      updatedAt: serverTimestamp(),
    });

    for (const entity of INITIAL_ENTITIES) {
      batch.update(doc(db, 'workspaces', workspace.id, 'entities', entity.id), {
        allowedEmails: normalized,
        updatedAt: serverTimestamp(),
      });
    }
    for (const mod of INITIAL_DAVI_SUBMODULES) {
      batch.update(doc(db, 'workspaces', workspace.id, 'daviModules', mod.id), {
        allowedEmails: normalized,
        updatedAt: serverTimestamp(),
      });
    }

    const [finSnap, staffSnap, assetSnap, clientSnap] = await Promise.all([
      getDocs(
        query(
          collection(db, 'workspaces', workspace.id, 'financialEntries'),
          where('ownerUid', '==', workspace.ownerUid),
          limit(100)
        )
      ),
      getDocs(
        query(
          collection(db, 'workspaces', workspace.id, 'staffAccounts'),
          where('ownerUid', '==', workspace.ownerUid),
          limit(50)
        )
      ),
      getDocs(
        query(
          collection(db, 'workspaces', workspace.id, 'overseenAssets'),
          where('ownerUid', '==', workspace.ownerUid),
          limit(50)
        )
      ),
      getDocs(
        query(
          collection(db, 'clientAccounts'),
          where('ownerUid', '==', workspace.ownerUid),
          limit(50)
        )
      ),
    ]);

    for (const docSnap of [...finSnap.docs, ...staffSnap.docs, ...assetSnap.docs, ...clientSnap.docs]) {
      batch.update(docSnap.ref, {
        allowedEmails: normalized,
        updatedAt: serverTimestamp(),
      });
    }

    await batch.commit();
    const updatedWs = { ...workspace, allowedEmails: normalized };
    await appendAuditEvent(
      updatedWs,
      actor,
      'capital-partners',
      'ROLLERO-PARENT',
      'Partner Access Updated',
      `Updated authorized partner email roster (${normalized.length} active).`
    );
    return updatedWs;
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, wsPath);
  }
}

export async function createStaffAccount(
  workspace: GovernanceWorkspace,
  params: {
    email: string;
    displayName: string;
    role: string;
    staffRoleKey: StaffRoleKey;
    assignedDuties?: string[];
    isBetaTestAccount?: boolean;
    notes?: string;
  },
  actor: PartnerName
): Promise<void> {
  const email = normalizeEmail(params.email);
  const id = `STAFF-${Date.now().toString(36).toUpperCase()}`;
  const path = `workspaces/${workspace.id}/staffAccounts/${id}`;
  const profile = STAFF_ROLE_PROFILES[params.staffRoleKey];
  const duties = (params.assignedDuties?.length ? params.assignedDuties : profile.defaultDuties)
    .map((d) => clampString(d, 160))
    .filter(Boolean)
    .slice(0, 10);

  const nextEmails = mergeAllowedEmails(workspace.ownerEmail, [...workspace.allowedEmails, email]);

  try {
    await setDoc(doc(db, 'workspaces', workspace.id, 'staffAccounts', id), {
      id,
      workspaceId: workspace.id,
      ownerUid: workspace.ownerUid,
      allowedEmails: nextEmails,
      email: clampString(email, 160),
      displayName: clampString(params.displayName, 120),
      role: clampString(params.role || profile.title, 120),
      staffRoleKey: params.staffRoleKey,
      assignedDuties: duties.length ? duties : [profile.title],
      accessLevel: 'Level 1 — Rollero OS Governance',
      isBetaTestAccount: Boolean(params.isBetaTestAccount),
      status: 'Active',
      notes: clampString(params.notes ?? '', 320),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    if (nextEmails.length !== workspace.allowedEmails.length) {
      await updateWorkspaceAllowedEmails(workspace, nextEmails, actor);
    }
    await appendAuditEvent(
      workspace,
      actor,
      'client-onboarding',
      'ROLLERO-STAFF',
      'Staff Seat Provisioned',
      `Provisioned Level 1 seat for ${email} (${profile.shortLabel}).`
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateStaffAccount(
  workspace: GovernanceWorkspace,
  staffId: string,
  patch: Partial<Pick<StaffAccount, 'displayName' | 'role' | 'staffRoleKey' | 'assignedDuties' | 'isBetaTestAccount' | 'status' | 'notes'>>,
  actor: PartnerName
): Promise<void> {
  const path = `workspaces/${workspace.id}/staffAccounts/${staffId}`;
  const payload: Record<string, unknown> = {
    updatedAt: serverTimestamp(),
  };
  if (patch.displayName !== undefined) payload.displayName = clampString(patch.displayName, 120);
  if (patch.role !== undefined) payload.role = clampString(patch.role, 120);
  if (patch.staffRoleKey !== undefined) payload.staffRoleKey = patch.staffRoleKey;
  if (patch.assignedDuties !== undefined) {
    const clean = patch.assignedDuties.map((d) => clampString(d, 160)).filter(Boolean).slice(0, 10);
    if (clean.length > 0) payload.assignedDuties = clean;
  }
  if (patch.isBetaTestAccount !== undefined) payload.isBetaTestAccount = patch.isBetaTestAccount;
  if (patch.status !== undefined) payload.status = patch.status;
  if (patch.notes !== undefined) payload.notes = clampString(patch.notes, 320);

  try {
    await updateDoc(doc(db, 'workspaces', workspace.id, 'staffAccounts', staffId), payload);
    await appendAuditEvent(
      workspace,
      actor,
      'client-onboarding',
      staffId,
      'Staff Role Updated',
      `Updated Level 1 staff role/duties configuration for ${staffId}.`
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function saveOverseenAsset(
  workspace: GovernanceWorkspace,
  assetId: string,
  patch: Partial<
    Pick<
      OverseenAsset,
      | 'name'
      | 'connectionStatus'
      | 'environment'
      | 'repositoryUrl'
      | 'productionUrl'
      | 'firebaseProjectId'
      | 'overseenModules'
      | 'clientOnboardingEnabled'
      | 'leadOperatorEmail'
      | 'notes'
    >
  >,
  actor: PartnerName
): Promise<void> {
  const path = `workspaces/${workspace.id}/overseenAssets/${assetId}`;
  const payload: Record<string, unknown> = {
    lastSyncedAt: formatTimestampNow(),
    updatedAt: serverTimestamp(),
  };
  if (patch.name !== undefined) payload.name = clampString(patch.name, 120);
  if (patch.connectionStatus !== undefined) payload.connectionStatus = patch.connectionStatus;
  if (patch.environment !== undefined) payload.environment = patch.environment;
  if (patch.repositoryUrl !== undefined) payload.repositoryUrl = clampString(patch.repositoryUrl, 300);
  if (patch.productionUrl !== undefined) payload.productionUrl = clampString(patch.productionUrl, 300);
  if (patch.firebaseProjectId !== undefined) {
    payload.firebaseProjectId = clampString(patch.firebaseProjectId, 128);
  }
  if (patch.overseenModules !== undefined) {
    payload.overseenModules = patch.overseenModules.map((m) => clampString(m, 32)).filter(Boolean).slice(0, 10);
  }
  if (patch.clientOnboardingEnabled !== undefined) {
    payload.clientOnboardingEnabled = patch.clientOnboardingEnabled;
  }
  if (patch.leadOperatorEmail !== undefined) {
    payload.leadOperatorEmail = clampString(normalizeEmail(patch.leadOperatorEmail), 160);
  }
  if (patch.notes !== undefined) payload.notes = clampString(patch.notes, 600);

  try {
    await updateDoc(doc(db, 'workspaces', workspace.id, 'overseenAssets', assetId), payload);
    await appendAuditEvent(
      workspace,
      actor,
      'client-onboarding',
      assetId,
      'Overseen Asset Updated',
      `Updated Rollero OS overseen project link (${patch.connectionStatus ?? 'Settings Saved'}) for ${assetId}.`
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function createClientAccount(
  workspace: GovernanceWorkspace,
  params: {
    clientEmail: string;
    clientName: string;
    organizationName: string;
    clientRoleKey: ClientRoleKey;
    assignedDuties?: string[];
    assetId: string;
    assetName: string;
    enabledModules: string[];
    unitAllocation: number;
    status: ClientAccount['status'];
    onboardedBy: string;
    notes: string;
  },
  actor: PartnerName
): Promise<void> {
  const id = `CLI-${Date.now().toString(36).toUpperCase()}-${Math.random().toString(36).slice(2, 5).toUpperCase()}`;
  const path = `clientAccounts/${id}`;
  const profile = CLIENT_ROLE_PROFILES[params.clientRoleKey];
  const duties = (params.assignedDuties?.length ? params.assignedDuties : profile.defaultDuties)
    .map((d) => clampString(d, 160))
    .filter(Boolean)
    .slice(0, 10);
  const modules = (params.enabledModules.length ? params.enabledModules : profile.defaultModules)
    .map((m) => clampString(m, 32))
    .filter(Boolean)
    .slice(0, 10);

  try {
    await setDoc(doc(db, 'clientAccounts', id), {
      id,
      workspaceId: workspace.id,
      ownerUid: workspace.ownerUid,
      allowedEmails: workspace.allowedEmails,
      clientEmail: clampString(normalizeEmail(params.clientEmail), 160),
      clientName: clampString(params.clientName, 120),
      organizationName: clampString(params.organizationName, 120),
      clientRoleKey: params.clientRoleKey,
      assignedDuties: duties.length ? duties : [profile.title],
      assetId: params.assetId,
      assetName: clampString(params.assetName, 120),
      enabledModules: modules.length
        ? modules
        : [params.assetId === ROLLERO_NEWS_ASSET_ID ? 'NEWS-CURRENT' : 'DAVI-01'],
      unitAllocation: clampUnitAllocation(params.unitAllocation),
      status: params.status,
      onboardedBy: clampString(normalizeEmail(params.onboardedBy) || BELINDA_BETA_EMAIL, 160),
      notes: clampString(params.notes, 500),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    await appendAuditEvent(
      workspace,
      actor,
      'client-onboarding',
      params.assetId,
      'Client Onboarded (Level 2)',
      `Provisioned ${normalizeEmail(params.clientEmail)} (${params.organizationName} · ${profile.shortLabel}) on ${params.assetName}.`
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateClientAccount(
  workspace: GovernanceWorkspace,
  clientId: string,
  patch: Partial<
    Pick<
      ClientAccount,
      | 'clientEmail'
      | 'clientName'
      | 'organizationName'
      | 'clientRoleKey'
      | 'assignedDuties'
      | 'assetId'
      | 'assetName'
      | 'enabledModules'
      | 'unitAllocation'
      | 'status'
      | 'onboardedBy'
      | 'notes'
    >
  >,
  actor: PartnerName
): Promise<void> {
  const path = `clientAccounts/${clientId}`;
  const payload: Record<string, unknown> = {
    updatedAt: serverTimestamp(),
  };
  if (patch.clientEmail !== undefined) payload.clientEmail = clampString(normalizeEmail(patch.clientEmail), 160);
  if (patch.clientName !== undefined) payload.clientName = clampString(patch.clientName, 120);
  if (patch.organizationName !== undefined) {
    payload.organizationName = clampString(patch.organizationName, 120);
  }
  if (patch.clientRoleKey !== undefined) payload.clientRoleKey = patch.clientRoleKey;
  if (patch.assignedDuties !== undefined) {
    const clean = patch.assignedDuties.map((d) => clampString(d, 160)).filter(Boolean).slice(0, 10);
    if (clean.length > 0) payload.assignedDuties = clean;
  }
  if (patch.assetId !== undefined) payload.assetId = patch.assetId;
  if (patch.assetName !== undefined) payload.assetName = clampString(patch.assetName, 120);
  if (patch.enabledModules !== undefined) {
    const clean = patch.enabledModules.map((m) => clampString(m, 32)).filter(Boolean).slice(0, 10);
    if (clean.length > 0) payload.enabledModules = clean;
  }
  if (patch.unitAllocation !== undefined) {
    payload.unitAllocation = clampUnitAllocation(patch.unitAllocation);
  }
  if (patch.status !== undefined) payload.status = patch.status;
  if (patch.onboardedBy !== undefined) payload.onboardedBy = clampString(normalizeEmail(patch.onboardedBy), 160);
  if (patch.notes !== undefined) payload.notes = clampString(patch.notes, 500);

  try {
    await updateDoc(doc(db, 'clientAccounts', clientId), payload);
    await appendAuditEvent(
      workspace,
      actor,
      'client-onboarding',
      patch.assetId ?? 'ENT-001',
      'Client Entitlement Updated',
      `Updated Level 2 onboarding seat ${clientId}${patch.status ? ` (${patch.status})` : ''}.`
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function removeClientAccount(
  workspace: GovernanceWorkspace,
  client: ClientAccount,
  actor: PartnerName
): Promise<void> {
  const path = `clientAccounts/${client.id}`;
  try {
    await deleteDoc(doc(db, 'clientAccounts', client.id));
    await appendAuditEvent(
      workspace,
      actor,
      'client-onboarding',
      client.assetId,
      'Client Seat Revoked',
      `Removed Level 2 access for ${client.clientEmail} (${client.organizationName}).`
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function createFinancialEntry(
  workspace: GovernanceWorkspace,
  params: {
    entityId: string;
    type: FinancialEntryType;
    category: FinancialCategory;
    period: string;
    amountUsd: number;
    description: string;
    recordedBy: PartnerName;
  }
): Promise<void> {
  const id = `FIN-${Date.now().toString(36).toUpperCase()}-${Math.random().toString(36).slice(2, 5).toUpperCase()}`;
  const path = `workspaces/${workspace.id}/financialEntries/${id}`;
  const safeAmount = Math.max(1, clampBudget(params.amountUsd));

  try {
    await setDoc(doc(db, 'workspaces', workspace.id, 'financialEntries', id), {
      id,
      ownerUid: workspace.ownerUid,
      allowedEmails: workspace.allowedEmails,
      entityId: params.entityId,
      type: params.type,
      category: params.category,
      period: params.period,
      amountUsd: safeAmount,
      description: clampString(params.description, 300),
      recordedBy: params.recordedBy,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    await appendAuditEvent(
      workspace,
      params.recordedBy,
      'financials',
      params.entityId,
      `${params.type} Recorded`,
      `${params.period} · ${params.category}: $${safeAmount.toLocaleString()} (${clampString(params.description, 120)})`
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function deleteFinancialEntry(
  workspace: GovernanceWorkspace,
  entry: FinancialEntry,
  actor: PartnerName
): Promise<void> {
  const path = `workspaces/${workspace.id}/financialEntries/${entry.id}`;
  try {
    await deleteDoc(doc(db, 'workspaces', workspace.id, 'financialEntries', entry.id));
    await appendAuditEvent(
      workspace,
      actor,
      'financials',
      entry.entityId,
      'Financial Entry Removed',
      `Removed ${entry.id} (${entry.type} · $${entry.amountUsd.toLocaleString()}).`
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function restoreBaselineWorkspace(
  workspace: GovernanceWorkspace,
  actor: PartnerName,
  currentUser?: { uid: string; email?: string | null }
): Promise<void> {
  const wsPath = `workspaces/${workspace.id}`;
  const isOwner = currentUser ? workspace.ownerUid === currentUser.uid : true;
  const userEmail = normalizeEmail(currentUser?.email ?? workspace.ownerEmail);
  const accessFilter = isOwner
    ? where('ownerUid', '==', workspace.ownerUid)
    : where('allowedEmails', 'array-contains', userEmail);
  const allowedEmails = mergeAllowedEmails(workspace.ownerEmail, workspace.allowedEmails);

  try {
    const [existingEntities, existingDaviModules] = await Promise.all([
      getDocs(query(collection(db, 'workspaces', workspace.id, 'entities'), accessFilter, limit(50))),
      getDocs(query(collection(db, 'workspaces', workspace.id, 'daviModules'), accessFilter, limit(20))),
    ]);

    const existingEntityIds = new Set(existingEntities.docs.map((d) => d.id));
    const existingDaviIds = new Set(existingDaviModules.docs.map((d) => d.id));
    const canonicalIds = new Set(INITIAL_ENTITIES.map((e) => e.id));

    if (isOwner) {
      const extraDocs = existingEntities.docs.filter((d) => !canonicalIds.has(d.id));
      if (extraDocs.length > 0) {
        const cleanupBatch = writeBatch(db);
        for (const extra of extraDocs) {
          cleanupBatch.delete(extra.ref);
        }
        await cleanupBatch.commit();
      }
    }

    const batch = writeBatch(db);

    for (const entity of INITIAL_ENTITIES) {
      const ref = doc(db, 'workspaces', workspace.id, 'entities', entity.id);
      if (existingEntityIds.has(entity.id)) {
        batch.update(ref, {
          platform: entity.platform,
          stagingEnvironment: entity.stagingEnvironment,
          externalPlatforms: entity.externalPlatforms,
          stage: entity.stage,
          standing: entity.standing,
          leadPartner: entity.leadPartner,
          monthlyBudgetUsd: entity.monthlyBudgetUsd,
          omniFlowRole: entity.omniFlowRole,
          sharedDependencies: entity.sharedDependencies,
          ipAssigned: entity.ipAssigned,
          domainCustodyVerified: entity.domainCustodyVerified,
          ossLicenseAudited: entity.ossLicenseAudited,
          targetMilestone: entity.targetMilestone,
          blockerSummary: entity.blockerSummary,
          lastReviewed: entity.lastReviewed,
          gateCriteria: entity.gateCriteria,
          allowedEmails,
          updatedAt: serverTimestamp(),
        });
      } else {
        batch.set(ref, {
          ...entity,
          ownerUid: workspace.ownerUid,
          allowedEmails,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
    }

    for (const mod of INITIAL_DAVI_SUBMODULES) {
      const ref = doc(db, 'workspaces', workspace.id, 'daviModules', mod.id);
      if (existingDaviIds.has(mod.id)) {
        batch.update(ref, {
          stage: mod.stage,
          standing: mod.standing,
          complianceVerified: mod.complianceVerified,
          ownerLead: mod.ownerLead,
          lastUpdated: mod.lastUpdated,
          allowedEmails,
          updatedAt: serverTimestamp(),
        });
      } else {
        batch.set(ref, {
          ...mod,
          ownerUid: workspace.ownerUid,
          allowedEmails,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
    }

    await batch.commit();
    await appendAuditEvent(
      { ...workspace, allowedEmails },
      actor,
      'overview',
      'ROLLERO-PARENT',
      'Baseline Restored',
      'Restored all 4 active projects (Davi Portfolio Ecosystem, ClarityStem, HivePilot, OmniFlow) and 6 Davi Portfolio Ecosystem sub-modules to initial governance baseline.'
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, wsPath);
  }
}

export async function saveRoleAccessPolicy(
  workspace: GovernanceWorkspace,
  roleKey: StaffRoleKey,
  enabledModules: GovernanceModuleId[],
  capabilities: Record<FeatureCapabilityKey, boolean>,
  actor: PartnerName
): Promise<void> {
  const path = `workspaces/${workspace.id}/roleAccessPolicies/${roleKey}`;
  const cleanModules = Array.from(new Set(enabledModules)).slice(0, 25);
  try {
    await setDoc(doc(db, 'workspaces', workspace.id, 'roleAccessPolicies', roleKey), {
      id: roleKey,
      workspaceId: workspace.id,
      ownerUid: workspace.ownerUid,
      allowedEmails: workspace.allowedEmails,
      roleKey,
      enabledModules: cleanModules,
      capabilities,
      updatedBy: actor,
      updatedAtLabel: formatTimestampNow(),
      updatedAt: serverTimestamp(),
    });
    await appendAuditEvent(
      workspace,
      actor,
      'feature-access',
      'ROLE-ACCESS',
      'Role Toggles Updated',
      `Updated module & feature switches for ${roleKey} (${cleanModules.length} modules ON).`
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function submitPublicMarketingLead(params: {
  fullName: string;
  email: string;
  company: string;
  productInterest: LeadProductInterest;
  sourcePage: string;
  message: string;
  consentGiven: boolean;
}): Promise<void> {
  if (!params.consentGiven) {
    throw new Error('Please check the consent box to submit your information.');
  }
  const id = `LEAD-${Date.now().toString(36).toUpperCase()}-${Math.random().toString(36).slice(2, 6).toUpperCase()}`;
  const path = `marketingLeads/${id}`;
  try {
    await setDoc(doc(db, 'marketingLeads', id), {
      id,
      fullName: clampString(params.fullName, 120),
      email: clampString(normalizeEmail(params.email), 160),
      company: clampString(params.company, 120),
      productInterest: params.productInterest,
      sourcePage: clampString(params.sourcePage, 80),
      message: clampString(params.message, 600),
      consentGiven: true,
      stage: 'New Lead',
      estimatedDealUsd: 0,
      assignedTo: '',
      notes: '',
      createdAtLabel: formatTimestampNow(),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateMarketingLead(
  workspace: GovernanceWorkspace,
  leadId: string,
  patch: Partial<Pick<MarketingLead, 'stage' | 'estimatedDealUsd' | 'notes' | 'assignedTo'>>,
  actor: PartnerName
): Promise<void> {
  const path = `marketingLeads/${leadId}`;
  const payload: Record<string, unknown> = {
    updatedAt: serverTimestamp(),
  };
  if (patch.stage !== undefined) payload.stage = patch.stage;
  if (patch.estimatedDealUsd !== undefined) payload.estimatedDealUsd = clampBudget(patch.estimatedDealUsd);
  if (patch.notes !== undefined) payload.notes = clampString(patch.notes, 800);
  if (patch.assignedTo !== undefined) payload.assignedTo = clampString(patch.assignedTo, 120);

  try {
    await updateDoc(doc(db, 'marketingLeads', leadId), payload);
    await appendAuditEvent(
      workspace,
      actor,
      'sales-marketing',
      leadId,
      'Lead Updated',
      `Updated funnel lead ${leadId}${patch.stage ? ` → ${patch.stage}` : ''}.`
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteMarketingLead(
  workspace: GovernanceWorkspace,
  leadId: string,
  actor: PartnerName
): Promise<void> {
  const path = `marketingLeads/${leadId}`;
  try {
    await deleteDoc(doc(db, 'marketingLeads', leadId));
    await appendAuditEvent(
      workspace,
      actor,
      'sales-marketing',
      leadId,
      'Lead Removed',
      `Removed marketing lead ${leadId} from the funnel.`
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}
