import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Moon, RotateCcw, Shield, Sun } from 'lucide-react';
import { useApp } from '../context/AppContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { Avatar } from '../components/common/Avatar.jsx';
import { Button } from '../components/common/Button.jsx';
import { ConfirmDialog } from '../components/common/ConfirmDialog.jsx';

const TABS = [
  { key: 'profile', label: 'Profile' },
  { key: 'workspace', label: 'Workspace' },
  { key: 'notifications', label: 'Notifications' },
  { key: 'security', label: 'Security' },
  { key: 'appearance', label: 'Appearance' },
];

export default function SettingsPage() {
  const { addToast } = useToast();
  const {
    theme,
    setTheme,
    user,
    workspace,
    session,
    isSupabaseEnabled,
    updateProfile,
    updateWorkspace,
    resetDemoWorkspace,
  } = useApp();

  const [tab, setTab] = useState('profile');
  const [confirmReset, setConfirmReset] = useState(false);

  const [profileForm, setProfileForm] = useState({
    fullName: user.fullName || '',
    email: user.email || '',
    role: user.role || '',
    timezone: user.timezone || 'America/New_York',
  });

  const [workspaceForm, setWorkspaceForm] = useState({
    name: workspace.name || '',
    slug: workspace.slug || '',
    defaultTimezone: workspace.defaultTimezone || 'America/New_York',
  });

  const [notifPrefs, setNotifPrefs] = useState({
    executionFailures: user.notificationPreferences?.executionFailures ?? true,
    dailyDigest: user.notificationPreferences?.dailyDigest ?? true,
    integrationAlerts: user.notificationPreferences?.integrationAlerts ?? true,
    productUpdates: user.notificationPreferences?.productUpdates ?? false,
  });

  const handleProfileSave = (event) => {
    event.preventDefault();
    updateProfile(profileForm);
  };

  const handleWorkspaceSave = (event) => {
    event.preventDefault();
    updateWorkspace(workspaceForm);
  };

  const handleNotifSave = () => {
    updateProfile({ notificationPreferences: notifPrefs });
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-display text-2xl font-semibold tracking-tight text-zinc-900 dark:text-zinc-100">
          Settings
        </h2>
        <p className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">
          Configure your account profile, workspace defaults, alerts, security, and visual theme.
        </p>
      </div>

      <div className="flex flex-wrap items-center gap-1 rounded-lg border border-zinc-200 bg-zinc-100/80 p-1 w-fit dark:border-[#27272A] dark:bg-[#18181B]">
        {TABS.map((item) => (
          <button
            key={item.key}
            type="button"
            onClick={() => setTab(item.key)}
            className={`rounded-md px-3.5 py-1.5 text-xs font-medium whitespace-nowrap transition-colors ${
              tab === item.key
                ? 'bg-white text-zinc-900 shadow-sm dark:bg-zinc-800 dark:text-zinc-100'
                : 'text-zinc-600 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100'
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      <div className="max-w-2xl rounded-xl border border-zinc-200 bg-white p-6 dark:border-[#27272A] dark:bg-[#18181B]">
        {tab === 'profile' && (
          <form onSubmit={handleProfileSave} className="space-y-5">
            <div className="flex items-center gap-4 border-b border-zinc-200 pb-5 dark:border-[#27272A]">
              <Avatar src={user.avatarUrl} name={profileForm.fullName} size="lg" />
              <div>
                <p className="font-display text-base font-semibold text-zinc-900 dark:text-zinc-100">
                  {profileForm.fullName || 'Workspace Member'}
                </p>
                <p className="text-xs text-zinc-500 dark:text-zinc-400">
                  {user.isDemo ? 'Local sample profile' : 'Supabase authenticated user'}
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1.5 block text-xs font-medium text-zinc-700 dark:text-zinc-300">
                  Full name
                </label>
                <input
                  type="text"
                  value={profileForm.fullName}
                  onChange={(e) => setProfileForm((p) => ({ ...p, fullName: e.target.value }))}
                  className="w-full rounded-lg border border-zinc-200 bg-zinc-50 px-3 py-2 text-sm text-zinc-900 focus:border-[#8B5CF6] focus:outline-none dark:border-[#27272A] dark:bg-[#09090B] dark:text-zinc-100"
                />
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-medium text-zinc-700 dark:text-zinc-300">
                  Role title
                </label>
                <input
                  type="text"
                  value={profileForm.role}
                  onChange={(e) => setProfileForm((p) => ({ ...p, role: e.target.value }))}
                  className="w-full rounded-lg border border-zinc-200 bg-zinc-50 px-3 py-2 text-sm text-zinc-900 focus:border-[#8B5CF6] focus:outline-none dark:border-[#27272A] dark:bg-[#09090B] dark:text-zinc-100"
                />
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-medium text-zinc-700 dark:text-zinc-300">
                  Email address
                </label>
                <input
                  type="email"
                  value={profileForm.email}
                  onChange={(e) => setProfileForm((p) => ({ ...p, email: e.target.value }))}
                  className="w-full rounded-lg border border-zinc-200 bg-zinc-50 px-3 py-2 text-sm text-zinc-900 focus:border-[#8B5CF6] focus:outline-none dark:border-[#27272A] dark:bg-[#09090B] dark:text-zinc-100"
                />
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-medium text-zinc-700 dark:text-zinc-300">
                  Timezone
                </label>
                <select
                  value={profileForm.timezone}
                  onChange={(e) => setProfileForm((p) => ({ ...p, timezone: e.target.value }))}
                  className="w-full rounded-lg border border-zinc-200 bg-zinc-50 px-3 py-2 text-sm text-zinc-900 focus:border-[#8B5CF6] focus:outline-none dark:border-[#27272A] dark:bg-[#09090B] dark:text-zinc-100"
                >
                  <option value="America/New_York">America/New_York (EST/EDT)</option>
                  <option value="America/Los_Angeles">America/Los_Angeles (PST/PDT)</option>
                  <option value="Europe/London">Europe/London (GMT/BST)</option>
                  <option value="Europe/Berlin">Europe/Berlin (CET/CEST)</option>
                  <option value="UTC">UTC</option>
                </select>
              </div>
            </div>

            <div className="flex justify-end pt-2">
              <Button type="submit">Save Profile</Button>
            </div>
          </form>
        )}

        {tab === 'workspace' && (
          <form onSubmit={handleWorkspaceSave} className="space-y-5">
            <div className="space-y-4">
              <div>
                <label className="mb-1.5 block text-xs font-medium text-zinc-700 dark:text-zinc-300">
                  Workspace name
                </label>
                <input
                  type="text"
                  value={workspaceForm.name}
                  onChange={(e) => setWorkspaceForm((p) => ({ ...p, name: e.target.value }))}
                  className="w-full rounded-lg border border-zinc-200 bg-zinc-50 px-3 py-2 text-sm text-zinc-900 focus:border-[#8B5CF6] focus:outline-none dark:border-[#27272A] dark:bg-[#09090B] dark:text-zinc-100"
                />
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-medium text-zinc-700 dark:text-zinc-300">
                  Workspace URL slug
                </label>
                <input
                  type="text"
                  value={workspaceForm.slug}
                  onChange={(e) => setWorkspaceForm((p) => ({ ...p, slug: e.target.value }))}
                  className="w-full rounded-lg border border-zinc-200 bg-zinc-50 px-3 py-2 font-mono text-xs text-zinc-900 focus:border-[#8B5CF6] focus:outline-none dark:border-[#27272A] dark:bg-[#09090B] dark:text-zinc-100"
                />
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-medium text-zinc-700 dark:text-zinc-300">
                  Default schedule timezone
                </label>
                <select
                  value={workspaceForm.defaultTimezone}
                  onChange={(e) => setWorkspaceForm((p) => ({ ...p, defaultTimezone: e.target.value }))}
                  className="w-full rounded-lg border border-zinc-200 bg-zinc-50 px-3 py-2 text-sm text-zinc-900 focus:border-[#8B5CF6] focus:outline-none dark:border-[#27272A] dark:bg-[#09090B] dark:text-zinc-100"
                >
                  <option value="America/New_York">America/New_York</option>
                  <option value="America/Los_Angeles">America/Los_Angeles</option>
                  <option value="Europe/London">Europe/London</option>
                  <option value="Europe/Berlin">Europe/Berlin</option>
                  <option value="UTC">UTC</option>
                </select>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-zinc-200 pt-5 dark:border-[#27272A]">
              <Button variant="secondary" onClick={() => setConfirmReset(true)}>
                <RotateCcw className="h-4 w-4" />
                Reset Sample Data
              </Button>
              <Button type="submit">Save Workspace</Button>
            </div>
          </form>
        )}

        {tab === 'notifications' && (
          <div className="space-y-4">
            {[
              {
                key: 'executionFailures',
                title: 'Execution failure alerts',
                desc: 'Notify when an active workflow encounters an error or missing credential.',
              },
              {
                key: 'dailyDigest',
                title: 'Daily automation digest',
                desc: 'Receive a concise morning summary of run counts and time saved.',
              },
              {
                key: 'integrationAlerts',
                title: 'Integration authorization notices',
                desc: 'Alert when tokens expire or webhook verification is required.',
              },
              {
                key: 'productUpdates',
                title: 'Template and platform updates',
                desc: 'Occasional notes when new workflow templates are released.',
              },
            ].map((item) => (
              <label
                key={item.key}
                className="flex cursor-pointer items-start justify-between gap-4 border-b border-zinc-200 pb-4 last:border-b-0 last:pb-0 dark:border-[#27272A]"
              >
                <div>
                  <p className="text-sm font-medium text-zinc-900 dark:text-zinc-100">{item.title}</p>
                  <p className="mt-0.5 text-xs text-zinc-500 dark:text-zinc-400">{item.desc}</p>
                </div>
                <input
                  type="checkbox"
                  checked={Boolean(notifPrefs[item.key])}
                  onChange={(e) =>
                    setNotifPrefs((prev) => ({ ...prev, [item.key]: e.target.checked }))
                  }
                  className="mt-1 h-4 w-4 rounded accent-[#8B5CF6]"
                />
              </label>
            ))}

            <div className="flex justify-end pt-3">
              <Button onClick={handleNotifSave}>Save Preferences</Button>
            </div>
          </div>
        )}

        {tab === 'security' && (
          <div className="space-y-5">
            <div className="flex items-start gap-3">
              <div className="rounded-lg border border-zinc-200 bg-zinc-50 p-2 dark:border-[#27272A] dark:bg-[#09090B]">
                <Shield className="h-4 w-4 text-[#8B5CF6]" />
              </div>
              <div>
                <p className="text-sm font-medium text-zinc-900 dark:text-zinc-100">
                  Supabase Authentication
                </p>
                <p className="mt-1 text-xs leading-relaxed text-zinc-500 dark:text-zinc-400">
                  {isSupabaseEnabled
                    ? session
                      ? `Signed in via Supabase Auth as ${session.user.email}.`
                      : 'Supabase environment variables detected. Sign in to sync workspace records.'
                    : 'Running in local demo mode because VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY are not configured. No credentials are hardcoded in this app.'}
                </p>
                <div className="mt-3">
                  <Link to="/auth">
                    <Button size="sm" variant="secondary">
                      Open Account Access
                    </Button>
                  </Link>
                </div>
              </div>
            </div>

            <div className="border-t border-zinc-200 pt-5 dark:border-[#27272A]">
              <p className="text-sm font-medium text-zinc-900 dark:text-zinc-100">
                Password &amp; session security
              </p>
              <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-400">
                Password resets and multi-factor authentication are managed through Supabase Auth policies when connected to a live project.
              </p>
              <Button
                size="sm"
                variant="secondary"
                className="mt-3"
                onClick={() =>
                  addToast({
                    title: 'Requires live Supabase Auth',
                    description: 'Configure Supabase in .env.local to manage password resets and active sessions.',
                    type: 'info',
                  })
                }
              >
                Manage Security Policy
              </Button>
            </div>
          </div>
        )}

        {tab === 'appearance' && (
          <div className="space-y-4">
            <div>
              <p className="text-sm font-medium text-zinc-900 dark:text-zinc-100">Interface theme</p>
              <p className="mt-0.5 text-xs text-zinc-500 dark:text-zinc-400">
                FlowKit defaults to near-black dark mode (#09090B). Switch freely between Dark and Light themes.
              </p>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <button
                type="button"
                onClick={() => setTheme('dark')}
                className={`flex items-center gap-3 rounded-xl border p-4 text-left transition-colors ${
                  theme === 'dark'
                    ? 'border-[#8B5CF6] bg-violet-500/8'
                    : 'border-zinc-200 hover:border-zinc-300 dark:border-[#27272A] dark:hover:border-zinc-700'
                }`}
              >
                <Moon className="h-4 w-4 text-[#8B5CF6]" />
                <div>
                  <p className="text-sm font-medium text-zinc-900 dark:text-zinc-100">Dark</p>
                  <p className="text-xs text-zinc-500 dark:text-zinc-400">Near-black canvas (#09090B)</p>
                </div>
              </button>

              <button
                type="button"
                onClick={() => setTheme('light')}
                className={`flex items-center gap-3 rounded-xl border p-4 text-left transition-colors ${
                  theme === 'light'
                    ? 'border-[#8B5CF6] bg-violet-500/8'
                    : 'border-zinc-200 hover:border-zinc-300 dark:border-[#27272A] dark:hover:border-zinc-700'
                }`}
              >
                <Sun className="h-4 w-4 text-amber-500" />
                <div>
                  <p className="text-sm font-medium text-zinc-900 dark:text-zinc-100">Light</p>
                  <p className="text-xs text-zinc-500 dark:text-zinc-400">Clean zinc canvas (#FAFAFA)</p>
                </div>
              </button>
            </div>
          </div>
        )}
      </div>

      <ConfirmDialog
        open={confirmReset}
        onClose={() => setConfirmReset(false)}
        onConfirm={resetDemoWorkspace}
        title="Restore sample workspace data?"
        description="This resets local automations, execution history, and integration references back to FlowKit defaults."
        confirmLabel="Reset Data"
      />
    </div>
  );
}
