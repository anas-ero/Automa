import { supabase } from '../lib/supabaseClient.js';

function getInvocationError(error, action) {
  console.error(`[Automa] webhook-manage ${action} failed:`, error);
  const status = error?.context?.status;
  if (status) return new Error(`Webhook endpoint request failed (HTTP ${status}). Check the webhook-manage Edge Function logs.`);
  return new Error(
    `${error?.message || 'Could not reach Supabase Edge Functions.'} Check that webhook-manage is deployed and that your browser can reach the Supabase project.`
  );
}

// Webhook endpoints belong to individual automations, not the global
// outbound Webhooks integration. Only the Edge Function ever sees the secret.
export const webhookService = {
  async ensureEndpoint(automationId) {
    if (!supabase || !automationId) throw new Error('Sign in and save this automation before generating its webhook.');
    const { data, error } = await supabase.functions.invoke('webhook-manage', {
      body: { action: 'ensure', automationId },
    });
    if (error) throw getInvocationError(error, 'ensure');
    if (!data?.success || !data?.url) throw new Error(data?.error || 'Webhook endpoint was not created.');
    return data;
  },

  async rotateSecret(automationId) {
    if (!supabase || !automationId) throw new Error('Sign in and save this automation before rotating its secret.');
    const { data, error } = await supabase.functions.invoke('webhook-manage', {
      body: { action: 'rotate', automationId },
    });
    if (error) throw getInvocationError(error, 'rotate');
    if (!data?.success || !data?.url) throw new Error(data?.error || 'Webhook secret was not rotated.');
    return data;
  },
};
