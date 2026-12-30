import { INITIAL_INTEGRATIONS } from '../data/demoData.js';
import { INTEGRATION_META } from '../data/workflowCatalog.js';
import { supabase } from '../lib/supabaseClient.js';
import { databaseService } from './databaseService.js';

const STORAGE_KEY = 'integrations';

export const integrationService = {
  async list(workspaceId, useRemote = false) {
    if (useRemote && databaseService.isRemoteEnabled() && workspaceId) {
      const { data, error } = await supabase
        .from('integrations')
        .select('*')
        .eq('workspace_id', workspaceId);
      if (!error && data?.length) {
        return INITIAL_INTEGRATIONS.map((base) => {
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
      }
    }

    const stored = databaseService.readLocal(STORAGE_KEY, null);
    if (stored && Array.isArray(stored)) return stored;
    databaseService.writeLocal(STORAGE_KEY, INITIAL_INTEGRATIONS);
    return INITIAL_INTEGRATIONS;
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
