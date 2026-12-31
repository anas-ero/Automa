import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

// Endpoint management is protected by the caller's Supabase user JWT and an
// ownership check below. A wildcard CORS origin is safe here because CORS is
// not the authorization mechanism; it also avoids local dev-port mismatches.
const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
  'Access-Control-Max-Age': '86400',
};
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), {
  status, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
});
const hex = (bytes: Uint8Array) => Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
async function sha256(value: string) {
  return hex(new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(value))));
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });
  if (req.method !== 'POST') return json({ success: false, error: 'Method not allowed.' }, 405);

  const url = Deno.env.get('SUPABASE_URL')!;
  const anon = Deno.env.get('SUPABASE_ANON_KEY')!;
  const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
  const auth = req.headers.get('Authorization');
  if (!auth) return json({ success: false, error: 'Authentication required.' }, 401);
  const userClient = createClient(url, anon, { global: { headers: { Authorization: auth } } });
  const { data: { user }, error: userError } = await userClient.auth.getUser();
  if (userError || !user) return json({ success: false, error: 'Invalid session.' }, 401);

  let body: { action?: string; automationId?: string };
  try { body = await req.json(); } catch { return json({ success: false, error: 'Invalid JSON.' }, 400); }
  if (!body.automationId || !['ensure', 'rotate'].includes(body.action || '')) {
    return json({ success: false, error: 'Expected action ensure/rotate and automationId.' }, 400);
  }

  const admin = createClient(url, serviceKey);
  const { data: automation, error: automationError } = await admin
    .from('automations').select('id, workspace_id, status, trigger_type')
    .eq('id', body.automationId).single();
  if (automationError || !automation) return json({ success: false, error: 'Automation not found.' }, 404);
  const { data: workspace } = await admin.from('workspaces').select('id').eq('id', automation.workspace_id).eq('owner_id', user.id).single();
  if (!workspace) return json({ success: false, error: 'You do not own this automation.' }, 403);
  if (automation.trigger_type !== 'webhook_received') return json({ success: false, error: 'This automation does not use an incoming webhook trigger.' }, 400);

  const { data: existing } = await admin.from('webhook_endpoints').select('id, token').eq('automation_id', automation.id).maybeSingle();
  if (existing && body.action === 'ensure') {
    const { data: settings } = await admin.from('webhook_endpoints').select('id, token, active').eq('id', existing.id).single();
    const base = url.endsWith('/') ? url.slice(0, -1) : url;
    return json({ success: true, url: `${base}/functions/v1/webhook-receiver/${settings!.token}`, active: settings!.active, secretAvailable: false });
  }

  const token = existing?.token || crypto.randomUUID().replaceAll('-', '') + crypto.randomUUID().replaceAll('-', '');
  const secret = `whsec_${crypto.randomUUID().replaceAll('-', '')}${crypto.randomUUID().replaceAll('-', '')}`;
  const secretHash = await sha256(secret);
  const row = { automation_id: automation.id, workspace_id: automation.workspace_id, token, secret_hash: secretHash, active: true, updated_at: new Date().toISOString() };
  const write = existing
    ? await admin.from('webhook_endpoints').update(row).eq('id', existing.id)
    : await admin.from('webhook_endpoints').insert(row);
  if (write.error) return json({ success: false, error: 'Could not save webhook endpoint.' }, 500);
  const base = url.endsWith('/') ? url.slice(0, -1) : url;
  return json({ success: true, url: `${base}/functions/v1/webhook-receiver/${token}`, secret, active: true, secretAvailable: true });
});
