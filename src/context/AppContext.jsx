import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import {
  DEMO_NOTIFICATIONS,
  DEMO_TEMPLATES,
  DEMO_USER,
  DEMO_WORKSPACE,
} from '../data/demoData.js';
import { INTEGRATION_META } from '../data/workflowCatalog.js';
import { authService } from '../services/authService.js';
import { automationService, getMissingIntegrations } from '../services/automationService.js';
import { databaseService } from '../services/databaseService.js';
import { executionService } from '../services/executionService.js';
import { integrationService } from '../services/integrationService.js';
import { useToast } from './ToastContext.jsx';

const AppContext = createContext(null);

export function AppProvider({ children }) {
  const { addToast } = useToast();

  const [theme, setThemeState] = useState(() => {
    const saved = databaseService.readLocal('theme', 'dark');
    return saved === 'light' ? 'light' : 'dark';
  });

  const [session, setSession] = useState(null);
  const [user, setUser] = useState(() => databaseService.readLocal('profile', DEMO_USER));
  const [workspace, setWorkspace] = useState(() => databaseService.readLocal('workspace', DEMO_WORKSPACE));
  const [automations, setAutomations] = useState([]);
  const [integrations, setIntegrations] = useState([]);
  const [executions, setExecutions] = useState([]);
  const [notifications, setNotifications] = useState(() =>
    databaseService.readLocal('notifications', DEMO_NOTIFICATIONS)
  );
  const [globalSearch, setGlobalSearch] = useState('');
  const [isLoading, setIsLoading] = useState(true);

  const isSupabaseEnabled = authService.isConfigured();

  // Sync Tailwind dark class on <html>
  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    databaseService.writeLocal('theme', theme);
  }, [theme]);

  // Load initial workspace data (remote Supabase when authenticated, otherwise local demo)
  const loadWorkspaceData = useCallback(async (activeSession) => {
    setIsLoading(true);
    try {
      let targetWorkspaceId = null;
      const useRemote = Boolean(activeSession?.user && databaseService.isRemoteEnabled());

      if (useRemote) {
        const remote = await databaseService.fetchProfileAndWorkspace(activeSession.user.id);
        if (remote?.profile) {
          setUser({
            id: remote.profile.id,
            email: remote.profile.email,
            fullName: remote.profile.full_name || activeSession.user.email.split('@')[0],
            role: remote.profile.role || 'Owner',
            avatarUrl: remote.profile.avatar_url || DEMO_USER.avatarUrl,
            timezone: remote.profile.timezone || 'UTC',
            isDemo: false,
            notificationPreferences: remote.profile.notification_preferences || DEMO_USER.notificationPreferences,
          });
        }
        if (remote?.workspace) {
          targetWorkspaceId = remote.workspace.id;
          setWorkspace({
            id: remote.workspace.id,
            name: remote.workspace.name,
            slug: remote.workspace.slug,
            plan: remote.workspace.plan || 'Starter',
            defaultTimezone: remote.workspace.default_timezone || 'UTC',
            isDemo: false,
          });
        }
      }

      const [loadedAutos, loadedInts, loadedExecs] = await Promise.all([
        automationService.list(targetWorkspaceId, useRemote),
        integrationService.list(targetWorkspaceId, useRemote),
        executionService.list(targetWorkspaceId, useRemote),
      ]);

      setAutomations(loadedAutos);
      setIntegrations(loadedInts);
      setExecutions(loadedExecs);
    } finally {
      window.setTimeout(() => setIsLoading(false), 180);
    }
  }, []);

  useEffect(() => {
    let active = true;
    authService.getSession().then(({ session: current }) => {
      if (!active) return;
      setSession(current);
      loadWorkspaceData(current);
    });

    const { data } = authService.onAuthStateChange((nextSession) => {
      if (!active) return;
      setSession(nextSession);
      loadWorkspaceData(nextSession);
    });

    return () => {
      active = false;
      data?.subscription?.unsubscribe?.();
    };
  }, [loadWorkspaceData]);

  const setTheme = useCallback((nextTheme) => {
    setThemeState(nextTheme === 'light' ? 'light' : 'dark');
  }, []);

  const toggleTheme = useCallback(() => {
    setThemeState((prev) => (prev === 'dark' ? 'light' : 'dark'));
  }, []);

  const saveAutomation = useCallback(
    async (payload, existingId = null) => {
      const existing = existingId ? automations.find((a) => a.id === existingId) : null;
      let record = automationService.buildWorkflowRecord(payload, existing);

      // Always use the live OAuth state when deciding whether a workflow can activate.
      const latestIntegrations = await integrationService.refreshLiveOAuthStatuses(integrations);
      setIntegrations(latestIntegrations);
      integrationService.saveAllLocal(latestIntegrations);
      const missing = getMissingIntegrations(record, latestIntegrations);
      if (record.status === 'active' && missing.length > 0) {
        record.status = 'connection_required';
        const missingNames = missing.map((p) => INTEGRATION_META[p]?.name || p).join(', ');
        addToast({
          title: 'Workflow saved — connection required',
          description: `Connect ${missingNames} on Integrations before live runs can activate.`,
          type: 'warning',
        });
      } else {
        addToast({
          title: existing ? 'Automation updated' : 'Automation created',
          description: `${record.name} has been saved to your workspace.`,
          type: 'success',
        });
      }

      let nextList = existing
        ? automations.map((a) => (a.id === existingId ? record : a))
        : [record, ...automations];
      setAutomations(nextList);
      await automationService.saveAllLocal(nextList);

      if (session?.user && !workspace.isDemo) {
        if (existing && !existing.isDemo) {
          const result = await automationService.updateRemote(workspace.id, existing.id, record);
          if (result.error) {
            addToast({
              title: 'Automation saved locally',
              description: 'The remote workflow could not be updated. Check your connection and try again.',
              type: 'warning',
            });
          }
        } else if (!existing || existing.isDemo) {
          const result = await automationService.createRemote(workspace.id, session.user.id, record);
          if (result.data?.id) {
            record = { ...record, id: result.data.id, workspaceId: workspace.id, isDemo: false };
            nextList = existing
              ? automations.map((item) => (item.id === existingId ? record : item))
              : [record, ...automations];
            setAutomations(nextList);
            await automationService.saveAllLocal(nextList);
          } else if (result.error) {
            addToast({
              title: 'Automation saved locally only',
              description: 'Supabase did not save this workflow. A webhook URL cannot be created until it is saved remotely.',
              type: 'warning',
            });
          }
        }
      }

      return record;
    },
    [automations, integrations, session, workspace, addToast]
  );

  const toggleAutomationStatus = useCallback(
    async (id) => {
      const target = automations.find((a) => a.id === id);
      if (!target) return;

      const wantsActive = target.status !== 'active';
      const latestIntegrations = await integrationService.refreshLiveOAuthStatuses(integrations);
      setIntegrations(latestIntegrations);
      integrationService.saveAllLocal(latestIntegrations);
      const missing = getMissingIntegrations(target, latestIntegrations);

      if (wantsActive && missing.length > 0) {
        const missingNames = missing.map((p) => INTEGRATION_META[p]?.name || p).join(', ');
        const updated = automations.map((a) =>
          a.id === id ? { ...a, status: 'connection_required' } : a
        );
        setAutomations(updated);
        await automationService.saveAllLocal(updated);
        addToast({
          title: 'Connection required to activate',
          description: `Connect ${missingNames} before enabling "${target.name}".`,
          type: 'warning',
        });
        return;
      }

      const nextStatus = wantsActive ? 'active' : 'paused';
      const updated = automations.map((a) => (a.id === id ? { ...a, status: nextStatus } : a));
      setAutomations(updated);
      await automationService.saveAllLocal(updated);
      addToast({
        title: nextStatus === 'active' ? 'Automation activated' : 'Automation paused',
        description: target.name,
        type: 'info',
      });
    },
    [automations, integrations, addToast]
  );

  const deleteAutomation = useCallback(
    async (id) => {
      const target = automations.find((a) => a.id === id);
      const updated = automations.filter((a) => a.id !== id);
      setAutomations(updated);
      await automationService.saveAllLocal(updated);
      if (session?.user && target && !target.isDemo) {
        await automationService.deleteRemote(id);
      }
      addToast({
        title: 'Automation deleted',
        description: target ? `${target.name} was removed.` : 'Workflow removed.',
        type: 'success',
      });
    },
    [automations, session, addToast]
  );

  const runAutomationCheck = useCallback(
    async (id) => {
      const target = automations.find((a) => a.id === id);
      if (!target) return { ok: false, missing: [] };

      // Refresh OAuth status at run time. The Integrations page can show Gmail
      // connected while this context still holds an older local "not_connected" value.
      const latestIntegrations = await integrationService.refreshLiveOAuthStatuses(integrations);
      setIntegrations(latestIntegrations);
      integrationService.saveAllLocal(latestIntegrations);

      const missing = getMissingIntegrations(target, latestIntegrations);
      if (missing.length > 0) {
        const missingNames = missing.map((p) => INTEGRATION_META[p]?.name || p);
        const blockedLog = await executionService.recordBlockedAttempt(target, missingNames);
        const nextExecs = [blockedLog, ...executions];
        setExecutions(nextExecs);
        executionService.saveAllLocal(nextExecs);

        const nextAutos = automations.map((a) =>
          a.id === id
            ? {
                ...a,
                status: 'connection_required',
                lastExecutedAt: blockedLog.startedAt,
                totalRuns: (a.totalRuns || 0) + 1,
                failedRuns: (a.failedRuns || 0) + 1,
              }
            : a
        );
        setAutomations(nextAutos);
        automationService.saveAllLocal(nextAutos);

        addToast({
          title: 'Run blocked — connection required',
          description: `Connect ${missingNames.join(', ')} to execute "${target.name}".`,
          type: 'error',
        });
        return { ok: false, missing: missingNames };
      }

      addToast({
        title: 'Pre-flight check passed',
        description: 'All required integrations appear configured.',
        type: 'success',
      });
      return { ok: true, missing: [] };
    },
    [automations, integrations, executions, addToast]
  );

  const saveIntegrationConfig = useCallback(
    (provider, config, accountLabel) => {
      const next = integrations.map((item) => {
        if (item.provider !== provider) return item;
        // Never fake OAuth success: OAuth stays not_connected; webhook/bot tokens move to pending_verification until a backend verifies them.
        const nextStatus = item.authType === 'oauth' ? 'not_connected' : 'pending_verification';
        return {
          ...item,
          status: nextStatus,
          accountLabel: accountLabel || item.accountLabel,
          config,
          lastCheckedAt: new Date().toISOString(),
        };
      });
      setIntegrations(next);
      integrationService.saveAllLocal(next);

      const meta = INTEGRATION_META[provider];
      addToast({
        title: `${meta?.name || provider} configuration saved`,
        description:
          meta?.authType === 'oauth'
            ? 'Server-side OAuth credentials are required to complete authorization.'
            : 'Saved locally with status Pending Verification until a backend handshake confirms it.',
        type: 'info',
      });
    },
    [integrations, addToast]
  );

  const disconnectIntegration = useCallback(
    (provider) => {
      const next = integrations.map((item) =>
        item.provider === provider
          ? {
              ...item,
              status: 'not_connected',
              accountLabel: null,
              config: {},
              lastCheckedAt: null,
            }
          : item
      );
      setIntegrations(next);
      integrationService.saveAllLocal(next);
      addToast({
        title: `${INTEGRATION_META[provider]?.name || provider} disconnected`,
        description: 'Saved configuration has been cleared.',
        type: 'info',
      });
    },
    [integrations, addToast]
  );

  const updateProfile = useCallback(
    async (updates) => {
      const next = { ...user, ...updates };
      setUser(next);
      databaseService.writeLocal('profile', next);
      if (session?.user && !user.isDemo) {
        await databaseService.updateProfileRemote(session.user.id, next);
      }
      addToast({
        title: 'Profile updated',
        description: 'Your personal settings have been saved.',
        type: 'success',
      });
    },
    [user, session, addToast]
  );

  const updateWorkspace = useCallback(
    async (updates) => {
      const next = { ...workspace, ...updates };
      setWorkspace(next);
      databaseService.writeLocal('workspace', next);
      if (session?.user && !workspace.isDemo) {
        await databaseService.updateWorkspaceRemote(workspace.id, next);
      }
      addToast({
        title: 'Workspace updated',
        description: `${next.name} settings saved.`,
        type: 'success',
      });
    },
    [workspace, session, addToast]
  );

  const markAllNotificationsRead = useCallback(() => {
    const next = notifications.map((n) => ({ ...n, read: true }));
    setNotifications(next);
    databaseService.writeLocal('notifications', next);
  }, [notifications]);

  const resetDemoWorkspace = useCallback(async () => {
    const [autos, execs] = await Promise.all([
      automationService.resetDemoLocal(),
      executionService.resetDemoLocal(),
    ]);
    const ints = integrationService.resetLocal();
    setAutomations(autos);
    setExecutions(execs);
    setIntegrations(ints);
    setUser(DEMO_USER);
    setWorkspace(DEMO_WORKSPACE);
    setNotifications(DEMO_NOTIFICATIONS);
    databaseService.writeLocal('profile', DEMO_USER);
    databaseService.writeLocal('workspace', DEMO_WORKSPACE);
    databaseService.writeLocal('notifications', DEMO_NOTIFICATIONS);
    addToast({
      title: 'Sample workspace restored',
      description: 'Default demo automations and history have been reloaded.',
      type: 'info',
    });
  }, [addToast]);

  const stats = useMemo(() => {
    const totalAutomations = automations.length;
    const activeAutomations = automations.filter((a) => a.status === 'active').length;
    const connectionRequiredCount = automations.filter((a) => a.status === 'connection_required').length;
    const successfulExecutions = automations.reduce((s, a) => s + (a.successfulRuns || 0), 0);
    const failedExecutions = automations.reduce((s, a) => s + (a.failedRuns || 0), 0);
    const unreadNotifications = notifications.filter((n) => !n.read).length;

    return {
      totalAutomations,
      activeAutomations,
      connectionRequiredCount,
      successfulExecutions,
      failedExecutions,
      unreadNotifications,
    };
  }, [automations, notifications]);

  const value = {
    theme,
    setTheme,
    toggleTheme,
    session,
    isSupabaseEnabled,
    user,
    workspace,
    automations,
    templates: DEMO_TEMPLATES,
    integrations,
    executions,
    notifications,
    globalSearch,
    setGlobalSearch,
    isLoading,
    stats,
    saveAutomation,
    toggleAutomationStatus,
    deleteAutomation,
    runAutomationCheck,
    saveIntegrationConfig,
    disconnectIntegration,
    updateProfile,
    updateWorkspace,
    markAllNotificationsRead,
    resetDemoWorkspace,
  };

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used within AppProvider');
  return ctx;
}
