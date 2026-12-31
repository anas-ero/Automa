# Native inbound webhooks and n8n dispatch

Automa exposes a signed inbound webhook URL for each workflow that uses the `webhook_received` trigger. After authenticating and recording an event, the Supabase Edge Function can forward it to one private n8n webhook. Customers do not need an n8n account or access to the n8n editor.

## Required Supabase Edge Function secrets

Configure these in Supabase Dashboard → Edge Functions → Secrets (or with `npx supabase secrets set`):

- `N8N_WEBHOOK_URL`: the **Production URL** copied from the n8n Webhook node. It must be an HTTPS URL. For local development, use a temporary HTTPS tunnel to your local n8n instance.
- `N8N_WEBHOOK_AUTH_VALUE`: the long random value stored in the n8n Header Auth credential. The credential's header name must be `X-Automa-Internal-Key`.

Never place the n8n credential value in Vite environment variables or browser code. Do not commit it to Git.

Example PowerShell command (replace the placeholders locally; do not commit the values):

```powershell
npx supabase secrets set N8N_WEBHOOK_URL="https://your-public-host/webhook/automa-incoming" N8N_WEBHOOK_AUTH_VALUE="your-private-header-secret"
```

## n8n Webhook node

1. Add a Webhook node as the workflow trigger.
2. Method: `POST`.
3. Path: `automa-incoming` (or your chosen path).
4. Authentication: `Header Auth`.
5. Configure a Header Auth credential with header name `X-Automa-Internal-Key` and the same secret as `N8N_WEBHOOK_AUTH_VALUE`.
6. Set Respond to `Immediately` for the initial integration test.
7. Save and activate/publish the workflow.
8. Copy the **Production URL**, not the Test URL.

If n8n runs on the developer's computer, Supabase cannot call `localhost:5678`. Expose the local n8n service through a secure HTTPS tunnel for development, or use a hosted/always-on n8n deployment for production. Temporary tunnel URLs change when the tunnel restarts.

## What Automa sends to n8n

The receiver sends a JSON object with this shape:

```json
{
  "source": "automa",
  "eventId": "event UUID",
  "requestId": "sender request ID",
  "receivedAt": "ISO timestamp",
  "automation": {
    "id": "automation UUID",
    "name": "Workflow name",
    "triggerType": "webhook_received",
    "triggerConfig": {}
  },
  "steps": [
    {
      "order": 1,
      "type": "action",
      "actionKey": "send_gmail",
      "integrationProvider": "gmail",
      "title": "Send an email",
      "config": {}
    }
  ],
  "payload": {
    "event": "feedback.submitted"
  }
}
```

In n8n, the payload is available under the Webhook node's request body (usually `$json.body.payload` when the Webhook node uses its standard output format).

## Request authentication from external senders

External services send a POST with a JSON object and these headers:

- `X-Automa-Secret`: the signing secret shown once by Automa.
- `X-Automa-Timestamp`: current Unix time in seconds.
- `X-Automa-Request-Id`: unique request identifier (at least 16 characters). Reuse it when retrying the same event.
- `X-Automa-Signature`: `sha256=` followed by the hex HMAC-SHA256 of `timestamp + "." + request_id + "." + exact_raw_request_body`, using the signing secret.

Timestamps are accepted for five minutes. The JSON body is limited to 256 KB. If the trigger has an `expectedEvent` filter, the payload's `event` property must match it.

## Event status semantics

- `received`: Automa authenticated and stored the event.
- `processing`: n8n returned a successful HTTP response and accepted the webhook. This does **not** prove that later n8n nodes (for example, Gmail) completed.
- `failed`: Automa could not forward the event or n8n rejected it.

Duplicate request IDs are not forwarded a second time. Use a new request ID for a deliberate new attempt. A future execution callback can update Automa's event to `completed` or `failed` after n8n finishes.

## Deploy

```powershell
npx supabase functions deploy webhook-receiver --no-verify-jwt
```

The public receiver verifies the customer-specific HMAC signature before accessing Supabase or forwarding anything to n8n. The n8n URL and internal Header Auth value remain server-side.
