import { INITIAL_INTEGRATIONS } from '../data/demoData.js';
import { INTEGRATION_META } from '../data/workflowCatalog.js';
import { supabase } from '../lib/supabaseClient.js';
import { databaseService } from './databaseService.js';

const STORAGE_KEY = 'integrations';

async function applyLiveOAuthStatuses(integrations) {
  if (!supabase) return integrations;
  try {
    const { data, error } = await supabase.functions.invoke('google-gmail-status');
    if (error) return integrations;

    // Supabase may return a string when an Edge Function responds with a text
    // content-type; IntegrationsPage already handles this response shape.
    const result = typeof data === 'string' ? JSON.parse(data) : data;
    if (typeof result?.connected !== 'boolean') return integrations;

    return integrations.map((item) =>
      item.provider === 'gmail'
        ? {
            ...item,
            status: result.connected ? 'connected' : 'not_connected',
            accountLabel: result.connected ? result.accountEmail || item.accountLabel : null,
            lastCheckedAt: result.updatedAt || item.lastCheckedAt,
          }
        : item
    );
  } catch {
    // Keep the last known integration state if the OAuth status service is unavailable.
    return integrations;
  }
}

export const integrationService = {
  async refreshLiveOAuthStatuses(integrations = []) {
    return applyLiveOAuthStatuses(integrations);
  },

  async list(workspaceId, useRemote = false) {
    if (useRemote && databaseService.isRemoteEnabled() && workspaceId) {
      const { data, error } = await supabase
        .from('integrations')
        .select('*')
        .eq('workspace_id', workspaceId);
      if (!error && data?.length) {
        const mapped = INITIAL_INTEGRATIONS.map((base) => {
          const match = data.find((d) => d.provider === base.provider);
          if (!match) return base;
          return {
            ...base,
            id: match.id,
            status: match.status,
            accountLabel: match.account_label,
            config: match.config || {},
            lastCheckedAt: match.last_checked_at,
          };
        });
        return applyLiveOAuthStatuses(mapped);
      }
    }

    const stored = databaseService.readLocal(STORAGE_KEY, null);
    if (stored && Array.isArray(stored)) return applyLiveOAuthStatuses(stored);
    databaseService.writeLocal(STORAGE_KEY, INITIAL_INTEGRATIONS);
    return applyLiveOAuthStatuses(INITIAL_INTEGRATIONS);
  },

  saveAllLocal(integrations) {
    databaseService.writeLocal(STORAGE_KEY, integrations);
    return integrations;
  },

  validateConfig(provider, values) {
    if (provider === 'webhooks') {
      const url = (values.endpointUrl || '').trim();
      if (!url) return 'Enter a destination HTTPS webhook URL.';
      try {
        const parsed = new URL(url);
        if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
          return 'Webhook URL must start with https:// or http://.';
        }
      } catch {
        return 'Enter a valid URL (for example, https://hooks.example.com/flowkit).';
      }
      return null;
    }

    if (provider === 'telegram') {
      const token = (values.botToken || '').trim();
      const chatId = (values.chatId || '').trim();
      if (!/^\d{6,}:[A-Za-z0-9_-]{20,}$/.test(token)) {
        return 'Enter a valid Telegram bot token format from @BotFather (e.g., 123456789:AAH...).';
      }
      if (!chatId) {
        return 'Enter a target chat ID or @channel username.';
      }
      return null;
    }

    return null;
  },

  getMeta(provider) {
    return INTEGRATION_META[provider] || null;
  },

  resetLocal() {
    databaseService.writeLocal(STORAGE_KEY, INITIAL_INTEGRATIONS);
    return INITIAL_INTEGRATIONS;
  },
};
