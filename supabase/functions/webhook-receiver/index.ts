import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'content-type, x-automa-signature, x-automa-timestamp, x-automa-secret, x-automa-request-id',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), {
  status, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
});
const hex = (bytes: Uint8Array) => Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
async function digest(value: string) {
  return hex(new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(value))));
}
async function hmac(secret: string, message: string) {
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  return hex(new Uint8Array(await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(message))));
}
function safeEqual(a: string, b: string) {
  if (a.length !== b.length) return false;
  let out = 0;
  for (let i = 0; i < a.length; i++) out |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return out === 0;
}

async function markEventFailed(admin: ReturnType<typeof createClient>, eventId: string, message: string) {
  const { error } = await admin.from('webhook_events')
    .update({ status: 'failed', processed_at: new Date().toISOString(), error_message: message })
    .eq('id', eventId);
  if (error) console.error('[webhook-receiver] Could not mark event as failed:', error.message);
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });
  if (req.method !== 'POST') return json({ success: false, error: 'Only POST is supported.' }, 405);

  const token = new URL(req.url).pathname.split('/').filter(Boolean).at(-1);
  if (!token || token.length > 100) return json({ success: false, error: 'Invalid webhook URL.' }, 404);
  const raw = await req.text();
  if (raw.length > 256_000) return json({ success: false, error: 'Payload exceeds 256 KB.' }, 413);

  let payload: Record<string, unknown>;
  try { payload = JSON.parse(raw); } catch { return json({ success: false, error: 'Body must be valid JSON.' }, 400); }
  if (!payload || Array.isArray(payload) || typeof payload !== 'object') {
    return json({ success: false, error: 'Body must be a JSON object.' }, 400);
  }

  const supabaseUrl = Deno.env.get('SUPABASE_URL');
  const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
  if (!supabaseUrl || !serviceRoleKey) {
    console.error('[webhook-receiver] Missing Supabase server configuration.');
    return json({ success: false, error: 'Webhook receiver is not configured.' }, 500);
  }
  const admin = createClient(supabaseUrl, serviceRoleKey);

  const { data: endpoint, error: endpointError } = await admin.from('webhook_endpoints')
    .select('id, automation_id, workspace_id, secret_hash, active')
    .eq('token', token).eq('active', true).single();
  if (endpointError || !endpoint) return json({ success: false, error: 'Webhook endpoint not found or inactive.' }, 404);

  const timestamp = req.headers.get('x-automa-timestamp') || '';
  const signature = req.headers.get('x-automa-signature') || '';
  const requestId = req.headers.get('x-automa-request-id') || '';
  const presentedSecret = req.headers.get('x-automa-secret') || '';
  if (!/^\d{10}$/.test(timestamp) || Math.abs(Date.now() / 1000 - Number(timestamp)) > 300 ||
      !/^[A-Za-z0-9_-]{16,80}$/.test(requestId) ||
      !/^sha256=[a-f0-9]{64}$/.test(signature) || !presentedSecret) {
    return json({ success: false, error: 'Missing or expired webhook authentication headers.' }, 401);
  }
  if (!safeEqual(await digest(presentedSecret), endpoint.secret_hash)) {
    return json({ success: false, error: 'Invalid webhook secret.' }, 401);
  }
  const expected = await hmac(presentedSecret, timestamp + '.' + requestId + '.' + raw);
  if (!safeEqual(`sha256=${expected}`, signature)) {
    return json({ success: false, error: 'Invalid webhook signature.' }, 401);
  }

  const { data: automation, error: automationError } = await admin.from('automations')
    .select('id, name, status, trigger_type, trigger_config')
    .eq('id', endpoint.automation_id).eq('workspace_id', endpoint.workspace_id).single();
  if (automationError || !automation || automation.trigger_type !== 'webhook_received') {
    return json({ success: false, error: 'Automation trigger is no longer available.' }, 404);
  }
  if (automation.status !== 'active') {
    return json({ success: false, error: 'This automation is not active.' }, 409);
  }

  const { data: workflowSteps, error: stepsError } = await admin.from('workflow_steps')
    .select('step_order, step_type, action_key, integration_provider, title, config')
    .eq('automation_id', automation.id)
    .order('step_order', { ascending: true });
  if (stepsError) {
    console.error('[webhook-receiver] Could not load workflow steps:', stepsError.message);
    return json({ success: false, error: 'Could not load this automation’s configured steps.' }, 500);
  }
  const expectedEvent = automation.trigger_config?.expectedEvent;
  if (expectedEvent && payload.event !== expectedEvent) {
    return json({ success: true, ignored: true, reason: 'Event did not match this webhook trigger filter.' }, 202);
  }

  const { data: event, error: eventError } = await admin.from('webhook_events').insert({
    endpoint_id: endpoint.id,
    automation_id: endpoint.automation_id,
    workspace_id: endpoint.workspace_id,
    request_id: requestId,
    payload,
    status: 'received',
  }).select('id').single();

  if (eventError?.code === '23505') {
    const { data: duplicate } = await admin.from('webhook_events').select('id, status')
      .eq('endpoint_id', endpoint.id).eq('request_id', requestId).single();
    return json({
      success: true,
      duplicate: true,
      eventId: duplicate?.id,
      status: duplicate?.status,
      message: 'This request ID was already received; it was not forwarded a second time.',
    }, 200);
  }
  if (eventError || !event) return json({ success: false, error: 'Webhook could not be recorded.' }, 500);

  await admin.from('webhook_endpoints')
    .update({ last_received_at: new Date().toISOString() })
    .eq('id', endpoint.id);

  const n8nWebhookUrl = Deno.env.get('N8N_WEBHOOK_URL')?.trim();
  const n8nAuthValue = Deno.env.get('N8N_WEBHOOK_AUTH_VALUE');
  if (!n8nWebhookUrl || !n8nAuthValue) {
    await markEventFailed(admin, event.id, 'n8n is not configured. Set N8N_WEBHOOK_URL and N8N_WEBHOOK_AUTH_VALUE in Supabase Edge Function secrets.');
    return json({
      success: false,
      received: true,
      forwarded: false,
      eventId: event.id,
      error: 'The event was recorded, but n8n forwarding is not configured.',
    }, 503);
  }

  let parsedN8nUrl: URL;
  try {
    parsedN8nUrl = new URL(n8nWebhookUrl);
    if (parsedN8nUrl.protocol !== 'https:' || parsedN8nUrl.username || parsedN8nUrl.password) {
      throw new Error('N8N_WEBHOOK_URL must be an HTTPS URL without embedded credentials.');
    }
  } catch {
    await markEventFailed(admin, event.id, 'N8N_WEBHOOK_URL must be a valid HTTPS production webhook URL.');
    return json({ success: false, received: true, forwarded: false, eventId: event.id, error: 'n8n webhook URL is invalid. Configure an HTTPS production URL.' }, 500);
  }

  const n8nPayload = {
    source: 'automa',
    eventId: event.id,
    requestId,
    receivedAt: new Date().toISOString(),
    automation: {
      id: automation.id,
      name: automation.name,
      triggerType: automation.trigger_type,
      triggerConfig: automation.trigger_config || {},
    },
    steps: (workflowSteps || []).map((step) => ({
      order: step.step_order,
      type: step.step_type,
      actionKey: step.action_key,
      integrationProvider: step.integration_provider,
      title: step.title,
      config: step.config || {},
    })),
    payload,
  };

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 15_000);
  let n8nResponse: Response;
  try {
    n8nResponse = await fetch(parsedN8nUrl.toString(), {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Automa-Internal-Key': n8nAuthValue,
        'X-Automa-Event-Id': event.id,
      },
      body: JSON.stringify(n8nPayload),
      signal: controller.signal,
    });
  } catch (error) {
    const message = error instanceof Error && error.name === 'AbortError'
      ? 'Timed out while forwarding the event to n8n.'
      : 'Could not reach the configured n8n webhook.';
    console.error('[webhook-receiver] n8n delivery failed:', error);
    await markEventFailed(admin, event.id, message);
    return json({ success: false, received: true, forwarded: false, eventId: event.id, error: message }, 502);
  } finally {
    clearTimeout(timeoutId);
  }

  if (!n8nResponse.ok) {
    const message = `n8n returned HTTP ${n8nResponse.status}.`;
    await markEventFailed(admin, event.id, message);
    return json({
      success: false,
      received: true,
      forwarded: false,
      eventId: event.id,
      error: 'n8n rejected the event. Check the n8n webhook credential and workflow activation.',
      n8nStatus: n8nResponse.status,
    }, 502);
  }

  const { error: statusError } = await admin.from('webhook_events')
    .update({ status: 'processing', error_message: null })
    .eq('id', event.id);
  if (statusError) console.error('[webhook-receiver] Event was forwarded but status update failed:', statusError.message);

  // n8n's "Respond Immediately" mode only confirms that the webhook was accepted.
  // A later callback is required before Automa can mark the workflow completed.
  return json({
    success: true,
    received: true,
    forwarded: true,
    eventId: event.id,
    status: 'processing',
    n8nStatus: n8nResponse.status,
    message: 'Event recorded and accepted by n8n. Check n8n execution history for downstream action results.',
  }, 202);
});
