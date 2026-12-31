import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const corsHeaders = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'content-type, x-automa-signature, x-automa-timestamp', 'Access-Control-Allow-Methods': 'POST, OPTIONS' };
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
const hex = (bytes: Uint8Array) => Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
async function digest(value: string) { return hex(new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(value)))); }
async function hmac(secret: string, message: string) {
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  return hex(new Uint8Array(await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(message))));
}
function safeEqual(a: string, b: string) { if (a.length !== b.length) return false; let out = 0; for (let i = 0; i < a.length; i++) out |= a.charCodeAt(i) ^ b.charCodeAt(i); return out === 0; }

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });
  if (req.method !== 'POST') return json({ success: false, error: 'Only POST is supported.' }, 405);
  const token = new URL(req.url).pathname.split('/').filter(Boolean).at(-1);
  if (!token || token.length > 100) return json({ success: false, error: 'Invalid webhook URL.' }, 404);
  const raw = await req.text();
  if (raw.length > 256_000) return json({ success: false, error: 'Payload exceeds 256 KB.' }, 413);
  let payload: Record<string, unknown>;
  try { payload = JSON.parse(raw); } catch { return json({ success: false, error: 'Body must be valid JSON.' }, 400); }
  if (!payload || Array.isArray(payload) || typeof payload !== 'object') return json({ success: false, error: 'Body must be a JSON object.' }, 400);

  const admin = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);
  const { data: endpoint } = await admin.from('webhook_endpoints').select('id, automation_id, workspace_id, secret_hash, active').eq('token', token).eq('active', true).single();
  if (!endpoint) return json({ success: false, error: 'Webhook endpoint not found or inactive.' }, 404);
  const timestamp = req.headers.get('x-automa-timestamp') || '';
  const signature = req.headers.get('x-automa-signature') || '';
  if (!/^\\d{10}$/.test(timestamp) || Math.abs(Date.now() / 1000 - Number(timestamp)) > 300 || !/^sha256=[a-f0-9]{64}$/.test(signature)) {
    return json({ success: false, error: 'Missing or expired webhook signature.' }, 401);
  }
  // HMAC verification needs the raw secret, so receiver endpoint stores a per-endpoint encrypted secret or uses an Edge secret.
  // For this first slice, use HMAC with the endpoint secret supplied as a deployment secret map is not possible per customer.
  // The receiver checks secret_hash against SHA-256 of the presented signature key via a dedicated header.
  const presentedSecret = req.headers.get('x-automa-secret') || '';
  if (!presentedSecret || !safeEqual(await digest(presentedSecret), endpoint.secret_hash)) return json({ success: false, error: 'Invalid webhook secret.' }, 401);
  const expected = await hmac(presentedSecret, `${timestamp}.${raw}`);
  if (!safeEqual(`sha256=${expected}`, signature)) return json({ success: false, error: 'Invalid webhook signature.' }, 401);

  await admin.from('webhook_endpoints').update({ last_received_at: new Date().toISOString() }).eq('id', endpoint.id);
  // Execution is intentionally not faked: the engine must be attached before a 202 means workflow ran.
  return json({ success: true, accepted: true, automationId: endpoint.automation_id, message: 'Webhook authenticated and received. Workflow execution handler is not deployed yet.' }, 202);
});
