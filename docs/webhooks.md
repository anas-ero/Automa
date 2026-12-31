# Native inbound webhooks

Automa creates one inbound endpoint per workflow that uses the `webhook_received` trigger. Customers do not need an n8n account or a third-party webhook host; n8n is only one possible sender.

## Setup

1. Apply `supabase/migrations/202612310001_native_webhooks.sql` in the Supabase SQL Editor.
2. Deploy both Edge Functions:
   ```bash
   supabase functions deploy webhook-manage
   supabase functions deploy webhook-receiver --no-verify-jwt
   ```
3. Keep `SUPABASE_SERVICE_ROLE_KEY` configured as an Edge Function secret. Do not add it to Vite environment variables.
4. In Automa, create or edit a workflow and select **Incoming webhook payload**.
5. Save the workflow. Automa will generate its URL and a signing secret. Copy the secret immediately; it is not stored in plaintext and cannot be retrieved later. Rotate it if it is lost.

The project `supabase/config.toml` disables JWT verification only for the public receiver. The management function continues to require a logged-in Supabase user.

## Request authentication

Send a POST request with a JSON object and these headers:

- `X-Automa-Secret`: the signing secret shown once by Automa.
- `X-Automa-Timestamp`: current Unix time in seconds.
- `X-Automa-Request-Id`: a unique request identifier (at least 16 characters). Reuse it when retrying the same event.
- `X-Automa-Signature`: `sha256=` followed by the hex HMAC-SHA256 of `timestamp + "." + request_id + "." + exact_raw_request_body`, using the signing secret.

Timestamps are accepted for five minutes. The JSON body is limited to 256 KB. If the trigger has an `expectedEvent` filter, the payload's `event` property must match it.

## Example n8n workflow

Use a **Code** node before an **HTTP Request** node. Set an n8n environment variable named `AUTOMA_WEBHOOK_SECRET` to the secret copied from Automa.

Code node (JavaScript):

```js
const crypto = require('crypto');

const payload = {
  event: 'lead.created',
  firstName: 'Test',
  email: 'you@example.com',
  service: 'Web design',
};

const rawBody = JSON.stringify(payload);
const timestamp = String(Math.floor(Date.now() / 1000));
const requestId = crypto.randomUUID();
const signature = 'sha256=' + crypto
  .createHmac('sha256', $env.AUTOMA_WEBHOOK_SECRET)
  .update(timestamp + '.' + requestId + '.' + rawBody)
  .digest('hex');

return [{
  json: {
    rawBody,
    timestamp,
    requestId,
    signature,
  },
}];
```

HTTP Request node:

- Method: `POST`
- URL: paste the Automa webhook URL
- Send Body: enabled
- Body Content Type: `Raw`
- Content Type: `application/json`
- Body: `{{$json.rawBody}}`
- Headers:
  - `X-Automa-Secret`: your `AUTOMA_WEBHOOK_SECRET` environment value
  - `X-Automa-Timestamp`: `{{$json.timestamp}}`
  - `X-Automa-Request-Id`: `{{$json.requestId}}`
  - `X-Automa-Signature`: `{{$json.signature}}`

For self-hosted n8n, allow the built-in Node `crypto` module for Code nodes if your instance restricts built-in modules.

## Current scope

The receiver authenticates requests, checks that the workflow is active, applies the optional event filter, and records accepted payloads in `webhook_events`. It does **not** yet execute action steps or send Gmail. Do not treat an HTTP 202 response as proof that an automation or email completed; it means the inbound event was recorded. The execution worker and Gmail action runner are a separate implementation phase.
