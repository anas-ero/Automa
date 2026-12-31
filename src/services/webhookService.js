import { supabase } from '../lib/supabaseClient.js';

// Webhook endpoints belong to individual automations, not the global
// outbound Webhooks integration. Only the Edge Function ever sees the secret.
export const webhookService = {
  async ensureEndpoint(automationId) {
    if (!supabase || !automationId) throw new Error('Sign in and save this automation before generating its webhook.');
    const { data, error } = await supabase.functions.invoke('webhook-manage', {
      body: { action: 'ensure', automationId },
    });
    if (error) throw new Error(error.message || 'Could not create webhook endpoint.');
    if (!data?.success || !data?.url) throw new Error(data?.error || 'Webhook endpoint was not created.');
    return data;
  },

  async rotateSecret(automationId) {
    if (!supabase || !automationId) throw new Error('Sign in and save this automation before rotating its secret.');
    const { data, error } = await supabase.functions.invoke('webhook-manage', {
      body: { action: 'rotate', automationId },
    });
    if (error) throw new Error(error.message || 'Could not rotate webhook secret.');
    if (!data?.success || !data?.url) throw new Error(data?.error || 'Webhook secret was not rotated.');
    return data;
  },
};
