import { useEffect, useState } from 'react';
import {
  Check,
  Code2,
  Copy,
  ExternalLink,
  GitBranch,
  Globe,
  KeyRound,
  Lock,
  Plus,
  ShieldCheck,
  Trash2,
} from 'lucide-react';
import { auth } from '../firebase';
import { SECRETS_AND_API_REGISTRY } from '../data/roleFeatureAccess';
import {
  GovernanceModuleId,
  OverseenAsset,
  PortfolioEntity,
} from '../types/governance';

interface SandboxNote {
  id: string;
  projectId: string;
  title: string;
  body: string;
  status: 'Idea' | 'Building' | 'Ready for PR';
  updatedAt: string;
}

interface DeveloperHubModuleProps {
  entities: PortfolioEntity[];
  overseenAssets: OverseenAsset[];
  canViewSecretsRegistry: boolean;
  canAccessCodeLinks: boolean;
  canUseDevSandbox: boolean;
  onInspectEntity: (entityId: string) => void;
  onNavigateModule: (module: GovernanceModuleId) => void;
}

const SANDBOX_STORAGE_KEY = 'rollero_dev_sandbox_notes_v1';

const HOSTING_SITES = [
  { label: 'Main Website', url: 'https://www.rolleroassets.com', site: 'rolleroos' },
  { label: 'Rollero Magazine', url: 'https://www.rolleroassets.com/rollero-magazine', site: 'rolleroos' },
  { label: 'Davi Portfolio Ecosystem', url: 'https://www.rolleroassets.com/davi-ecosystem', site: 'rolleroos' },
  { label: 'OmniFlow AI Studio', url: 'https://www.rolleroassets.com/omni-flow', site: 'rolleroos' },
  { label: 'Relay Studio', url: 'https://www.rolleroassets.com/relay-studio', site: 'rolleroos' },
  { label: 'Rollero OS Portal', url: 'https://www.rolleroassets.com/rollero-os', site: 'rolleroos' },
];

const REPO_WORKFLOWS = [
  {
    name: 'Deploy ROLLERO Assets Website',
    file: 'deploy-rolleroos.yml',
    url: 'https://github.com/Rollero-Assets-LLc/Rollero-OS/actions/workflows/deploy-rolleroos.yml',
    note: 'Builds & deploys www.rolleroassets.com to Firebase Hosting (rolleroos).',
  },
  {
    name: 'Weekly Magazine Draft Agent',
    file: 'weekly-magazine-agent.yml',
    url: 'https://github.com/Rollero-Assets-LLc/Rollero-OS/actions/workflows/weekly-magazine-agent.yml',
    note: 'Runs Mondays 14:00 UTC to draft the next weekly issue PR.',
  },
  {
    name: 'Editor’s Essay /essay Automation',
    file: 'draft-editors-essay.yml',
    url: 'https://github.com/Rollero-Assets-LLc/Rollero-OS/actions/workflows/draft-editors-essay.yml',
    note: 'Responds to /essay PR comments and triggers deployment on publish.',
  },
];

const ENV_TEMPLATE = `# Safe .env.example template (never commit real values)
VITE_FIREBASE_API_KEY=your_public_web_api_key
VITE_FIREBASE_PROJECT_ID=rolleroos
# Server / GitHub Actions secrets only:
GEMINI_API_KEY=set_in_github_actions_secrets
RESEND_API_KEY=set_in_github_actions_secrets
FIREBASE_SERVICE_ACCOUNT_ROLLEROOS=set_in_github_actions_secrets`;

function loadSandboxNotes(): SandboxNote[] {
  try {
    const raw = localStorage.getItem(SANDBOX_STORAGE_KEY);
    if (!raw) {
      return [
        {
          id: 'note-1',
          projectId: 'ENT-004',
          title: 'OmniFlow PDF batch importer',
          body: 'Evaluate OCR pre-pass for legacy hospital paper chart scans before schema inference.',
          status: 'Idea',
          updatedAt: 'Dec 23',
        },
        {
          id: 'note-2',
          projectId: 'ENT-001',
          title: 'Switch Harborview demo emails once finalized',
          body: 'Update email constants in daviHistoricalData.ts, firestore.rules, and test suite together.',
          status: 'Ready for PR',
          updatedAt: 'Dec 23',
        },
      ];
    }
    const parsed = JSON.parse(raw) as SandboxNote[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function DeveloperHubModule({
  entities,
  overseenAssets,
  canViewSecretsRegistry,
  canAccessCodeLinks,
  canUseDevSandbox,
  onInspectEntity,
  onNavigateModule,
}: DeveloperHubModuleProps) {
  const [notes, setNotes] = useState<SandboxNote[]>(() => loadSandboxNotes());
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [newProjectId, setNewProjectId] = useState<string>(entities[0]?.id ?? 'ENT-001');
  const [newTitle, setNewTitle] = useState('');
  const [newBody, setNewBody] = useState('');
  const [newStatus, setNewStatus] = useState<SandboxNote['status']>('Idea');
  const activeAuthProjectId = auth.app.options.projectId || 'rolleroos';

  useEffect(() => {
    try {
      localStorage.setItem(SANDBOX_STORAGE_KEY, JSON.stringify(notes));
    } catch {
      // ignore storage quota errors
    }
  }, [notes]);

  function handleCopy(id: string, text: string) {
    navigator.clipboard?.writeText(text).catch(() => {});
    setCopiedKey(id);
    window.setTimeout(() => setCopiedKey(null), 1600);
  }

  function handleAddNote(e: React.FormEvent) {
    e.preventDefault();
    if (!newTitle.trim()) return;
    const item: SandboxNote = {
      id: `note-${Date.now().toString(36)}`,
      projectId: newProjectId,
      title: newTitle.trim().slice(0, 120),
      body: newBody.trim().slice(0, 500),
      status: newStatus,
      updatedAt: new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
    };
    setNotes((prev) => [item, ...prev]);
    setNewTitle('');
    setNewBody('');
  }

  function handleCycleStatus(id: string) {
    const order: SandboxNote['status'][] = ['Idea', 'Building', 'Ready for PR'];
    setNotes((prev) =>
      prev.map((n) =>
        n.id === id ? { ...n, status: order[(order.indexOf(n.status) + 1) % order.length] } : n
      )
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <section className="bg-white border border-slate-200 rounded-lg p-5 sm:p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-xs font-medium text-blue-700">
            <Code2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>Developer Workspace · All Projects</span>
          </div>
          <h2 className="font-display text-xl font-semibold text-slate-900 mt-1">
            Developer Hub, API Registry &amp; Build Sandbox
          </h2>
          <p className="text-xs text-slate-600 mt-1 max-w-2xl">
            Manage code repositories, deployment workflows, and environment variable rotation across
            all {entities.length} ROLLERO projects. Raw secret values are never stored in the browser
            or database—open GitHub Secrets or Firebase Console directly to rotate keys safely.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {canAccessCodeLinks && (
            <>
              <a
                href="https://github.com/Rollero-Assets-LLc/Rollero-OS"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-white bg-slate-900 hover:bg-slate-800 rounded-md whitespace-nowrap"
              >
                <GitBranch className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Open GitHub Repo</span>
                <ExternalLink className="w-3 h-3" aria-hidden="true" />
              </a>
              <a
                href="https://console.firebase.google.com/project/rolleroos/overview"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-md whitespace-nowrap"
              >
                <span>Firebase Console</span>
                <ExternalLink className="w-3 h-3" aria-hidden="true" />
              </a>
            </>
          )}
        </div>
      </section>

      {/* All Projects Quick Switcher */}
      <section className="bg-white border border-slate-200 rounded-lg p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-200">
          <div>
            <h3 className="font-display text-base font-semibold text-slate-900">
              All ROLLERO Projects ({entities.length})
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Click any project to inspect details, staging links, and release readiness.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => onNavigateModule('omni-flow')}
              className="px-3 py-1.5 text-xs font-medium text-slate-700 border border-slate-300 hover:bg-slate-50 rounded-md cursor-pointer"
            >
              OmniFlow Studio
            </button>
            <button
              type="button"
              onClick={() => onNavigateModule('relay-studio')}
              className="px-3 py-1.5 text-xs font-medium text-slate-700 border border-slate-300 hover:bg-slate-50 rounded-md cursor-pointer"
            >
              Relay Studio
            </button>
            <button
              type="button"
              onClick={() => onNavigateModule('rollero-news')}
              className="px-3 py-1.5 text-xs font-medium text-slate-700 border border-slate-300 hover:bg-slate-50 rounded-md cursor-pointer"
            >
              Rollero Magazine
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
          {entities.map((entity) => {
            const asset = overseenAssets.find((a) => a.entityId === entity.id);
            return (
              <div
                key={entity.id}
                className="p-4 border border-slate-200 rounded-md bg-slate-50/40 hover:bg-slate-50 transition-colors flex flex-col gap-2"
              >
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="font-mono font-semibold text-slate-500">{entity.id}</span>
                  <span className="text-slate-600 font-medium">{entity.stage}</span>
                </div>
                <div className="font-display text-sm font-semibold text-slate-900 truncate">
                  {entity.name}
                </div>
                <p className="text-xs text-slate-600 line-clamp-2">{entity.productDescription}</p>
                <div className="flex flex-wrap items-center justify-between gap-2 pt-2 mt-auto border-t border-slate-200 text-xs">
                  <span className="text-slate-500">{entity.stagingEnvironment}</span>
                  <div className="flex items-center gap-3">
                    {asset?.repositoryUrl && (
                      <a
                        href={asset.repositoryUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-slate-600 hover:text-slate-900 inline-flex items-center gap-1"
                      >
                        <span>Repo</span>
                        <ExternalLink className="w-3 h-3" aria-hidden="true" />
                      </a>
                    )}
                    <button
                      type="button"
                      onClick={() => onInspectEntity(entity.id)}
                      className="font-medium text-blue-700 hover:text-blue-800 cursor-pointer"
                    >
                      Inspect
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Safe Secrets & API Registry */}
      {canViewSecretsRegistry ? (
        <section className="bg-white border border-slate-200 rounded-lg overflow-hidden">
          <div className="p-5 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <div className="flex items-center gap-2">
                <KeyRound className="w-4 h-4 text-slate-700" aria-hidden="true" />
                <h3 className="font-display text-base font-semibold text-slate-900">
                  Secrets, APIs &amp; Environment Variable Registry
                </h3>
              </div>
              <p className="text-xs text-slate-500 mt-1 flex items-center gap-1.5">
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-700 shrink-0" aria-hidden="true" />
                <span>
                  Metadata only—raw keys are masked and rotated inside GitHub Secrets / Firebase Console.
                </span>
              </p>
            </div>
            <button
              type="button"
              onClick={() => handleCopy('env-template', ENV_TEMPLATE)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 border border-slate-300 hover:bg-slate-50 rounded-md cursor-pointer self-start sm:self-auto whitespace-nowrap"
            >
              {copiedKey === 'env-template' ? (
                <Check className="w-3.5 h-3.5 text-emerald-700" aria-hidden="true" />
              ) : (
                <Copy className="w-3.5 h-3.5" aria-hidden="true" />
              )}
              <span>{copiedKey === 'env-template' ? 'Copied Template' : 'Copy .env.example'}</span>
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-slate-600">
                  <th className="py-2.5 px-4 font-medium">Variable / Key Name</th>
                  <th className="py-2.5 px-4 font-medium">Scope</th>
                  <th className="py-2.5 px-4 font-medium">Products</th>
                  <th className="py-2.5 px-4 font-medium">Stored In</th>
                  <th className="py-2.5 px-4 font-medium">Rotation</th>
                  <th className="py-2.5 px-4 font-medium text-right">Manage</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {SECRETS_AND_API_REGISTRY.map((item) => (
                  <tr key={item.name} className="hover:bg-slate-50">
                    <td className="py-3 px-4 align-top">
                      <div className="font-mono font-semibold text-slate-900 flex items-center gap-1.5 whitespace-nowrap">
                        {item.sensitive && (
                          <Lock className="w-3 h-3 text-amber-700 shrink-0" aria-hidden="true" />
                        )}
                        <span>{item.name}</span>
                      </div>
                      <p className="text-[11px] text-slate-500 mt-0.5 max-w-xs">{item.purpose}</p>
                    </td>
                    <td className="py-3 px-4 align-top text-slate-700 whitespace-nowrap">
                      {item.scope}
                    </td>
                    <td className="py-3 px-4 align-top text-slate-600 max-w-[180px]">
                      {item.products}
                    </td>
                    <td className="py-3 px-4 align-top text-slate-600 max-w-[200px]">
                      {item.storedIn}
                    </td>
                    <td className="py-3 px-4 align-top text-slate-600 whitespace-nowrap">
                      {item.rotationCadence}
                    </td>
                    <td className="py-3 px-4 align-top text-right whitespace-nowrap">
                      <a
                        href={item.manageUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 font-medium text-blue-700 hover:text-blue-800"
                      >
                        <span>Open Vault</span>
                        <ExternalLink className="w-3 h-3" aria-hidden="true" />
                      </a>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      ) : (
        <div className="bg-white border border-slate-200 rounded-lg p-5 text-xs text-slate-600 flex items-center gap-2">
          <Lock className="w-4 h-4 text-slate-400 shrink-0" aria-hidden="true" />
          <span>
            Secrets &amp; API Registry is currently turned off for your role. Ask an administrator to enable it under Access &amp; Toggles.
          </span>
        </div>
      )}

      {/* Codebase Deployments + Developer Sandbox */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {canAccessCodeLinks && (
          <section className="lg:col-span-5 bg-white border border-slate-200 rounded-lg p-5 space-y-5">
            <div className="pb-3 border-b border-slate-200">
              <h3 className="font-display text-sm font-semibold text-slate-900">
                CI/CD Workflows &amp; Hosting Targets
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Trigger deploys, inspect PRs, and open all routes on www.rolleroassets.com.
              </p>
            </div>

            <div className="space-y-2.5">
              {REPO_WORKFLOWS.map((wf) => (
                <a
                  key={wf.file}
                  href={wf.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="block p-3 border border-slate-200 rounded-md hover:border-blue-300 hover:bg-slate-50 transition-colors"
                >
                  <div className="flex items-center justify-between gap-2 text-xs font-medium text-slate-900">
                    <span>{wf.name}</span>
                    <ExternalLink className="w-3 h-3 text-slate-400 shrink-0" aria-hidden="true" />
                  </div>
                  <div className="font-mono text-[11px] text-blue-700 mt-0.5">{wf.file}</div>
                  <p className="text-[11px] text-slate-500 mt-1">{wf.note}</p>
                </a>
              ))}
            </div>

            <div className="pt-2 border-t border-slate-200 space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-medium text-slate-500 uppercase tracking-wide">
                <span>Live URLs (www.rolleroassets.com)</span>
                <div className="flex items-center gap-3 normal-case tracking-normal">
                  <a
                    href="https://console.firebase.google.com/project/rolleroos/hosting/sites"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-blue-700 hover:text-blue-800"
                  >
                    <span>Hosting</span>
                    <ExternalLink className="w-3 h-3" aria-hidden="true" />
                  </a>
                  <a
                    href={`https://console.firebase.google.com/project/${activeAuthProjectId}/authentication/settings`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-blue-700 hover:text-blue-800"
                  >
                    <span>Authorized Domains</span>
                    <ExternalLink className="w-3 h-3" aria-hidden="true" />
                  </a>
                </div>
              </div>
              {activeAuthProjectId !== 'rolleroos' && (
                <p className="text-[11px] text-amber-800 bg-amber-50 border border-amber-200 rounded-md px-3 py-2 leading-relaxed">
                  Runtime Auth &amp; Firestore currently point to{' '}
                  <span className="font-mono font-semibold">{activeAuthProjectId}</span>, while
                  Hosting targets live in <span className="font-mono font-semibold">rolleroos</span>.
                  Add every custom domain under Authorized Domains in{' '}
                  <span className="font-mono font-semibold">{activeAuthProjectId}</span> (or set{' '}
                  <span className="font-mono">FIREBASE_CONFIG_ROLLEROOS</span> in GitHub Secrets).
                </p>
              )}
              <div className="divide-y divide-slate-200 border border-slate-200 rounded-md">
                {HOSTING_SITES.map((site) => (
                  <a
                    key={site.url}
                    href={site.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="px-3 py-2 flex items-center justify-between gap-2 text-xs hover:bg-slate-50"
                  >
                    <span className="inline-flex items-center gap-1.5 text-slate-800 font-medium">
                      <Globe className="w-3.5 h-3.5 text-slate-400" aria-hidden="true" />
                      <span>{site.label}</span>
                    </span>
                    <span className="font-mono text-[11px] text-blue-700 truncate">
                      {site.url.replace('https://', '')}
                    </span>
                  </a>
                ))}
              </div>
            </div>
          </section>
        )}

        {canUseDevSandbox && (
          <section
            className={`${canAccessCodeLinks ? 'lg:col-span-7' : 'lg:col-span-12'} bg-white border border-slate-200 rounded-lg p-5 space-y-4`}
          >
            <div className="pb-3 border-b border-slate-200">
              <h3 className="font-display text-sm font-semibold text-slate-900">
                Developer Build Sandbox &amp; Feature Notes
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Draft new ideas, bug specs, and PR checklists scoped to any project. Saved locally in this browser.
              </p>
            </div>

            <form onSubmit={handleAddNote} className="space-y-3 p-4 bg-slate-50 border border-slate-200 rounded-md">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                <select
                  aria-label="Project for note"
                  value={newProjectId}
                  onChange={(e) => setNewProjectId(e.target.value)}
                  className="px-2.5 py-2 text-xs bg-white border border-slate-300 rounded-md"
                >
                  {entities.map((ent) => (
                    <option key={ent.id} value={ent.id}>
                      {ent.id} — {ent.name.replace(/,?\s+LLC$/i, '')}
                    </option>
                  ))}
                </select>
                <input
                  type="text"
                  required
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                  placeholder="Feature or bug title..."
                  className="sm:col-span-2 px-3 py-2 text-xs bg-white border border-slate-300 rounded-md"
                />
              </div>
              <textarea
                rows={2}
                value={newBody}
                onChange={(e) => setNewBody(e.target.value)}
                placeholder="Technical notes, branch name, or acceptance criteria..."
                className="w-full px-3 py-2 text-xs bg-white border border-slate-300 rounded-md"
              />
              <div className="flex flex-wrap items-center justify-between gap-2">
                <select
                  aria-label="Sandbox note status"
                  value={newStatus}
                  onChange={(e) => setNewStatus(e.target.value as SandboxNote['status'])}
                  className="px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded-md"
                >
                  <option value="Idea">Idea</option>
                  <option value="Building">Building</option>
                  <option value="Ready for PR">Ready for PR</option>
                </select>
                <button
                  type="submit"
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-medium text-white bg-blue-700 hover:bg-blue-800 rounded-md cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Add Sandbox Note</span>
                </button>
              </div>
            </form>

            <div className="divide-y divide-slate-200 border border-slate-200 rounded-md">
              {notes.length === 0 ? (
                <div className="p-6 text-center text-xs text-slate-500">
                  No sandbox notes yet. Add an experiment above.
                </div>
              ) : (
                notes.map((note) => (
                  <div key={note.id} className="p-4 flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                    <div className="space-y-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-2 text-xs">
                        <span className="font-mono font-semibold text-slate-500">{note.projectId}</span>
                        <span className="font-semibold text-slate-900">{note.title}</span>
                      </div>
                      {note.body && (
                        <p className="text-xs text-slate-600 leading-relaxed">{note.body}</p>
                      )}
                      <div className="text-[11px] text-slate-400">Updated {note.updatedAt}</div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => handleCycleStatus(note.id)}
                        className="px-2.5 py-1 text-[11px] font-medium border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 rounded cursor-pointer whitespace-nowrap"
                        title="Click to advance status"
                      >
                        {note.status}
                      </button>
                      <button
                        type="button"
                        onClick={() => setNotes((prev) => prev.filter((n) => n.id !== note.id))}
                        className="p-1.5 text-slate-400 hover:text-red-700 cursor-pointer"
                        aria-label={`Delete ${note.title}`}
                      >
                        <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </section>
        )}
      </div>
    </div>
  );
}
