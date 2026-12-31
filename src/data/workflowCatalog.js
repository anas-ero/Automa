export const WORKFLOW_CATEGORIES = [
  'Lead Generation',
  'Email Automation',
  'Customer Support',
  'Marketing',
  'Sales',
  'Productivity',
];

export const TRIGGER_CATALOG = [
  {
    key: 'new_lead_row',
    label: 'New row in spreadsheet',
    provider: 'google_sheets',
    description: 'Fires when a new lead or record is appended to a Google Sheet.',
    params: [
      { key: 'spreadsheetName', label: 'Spreadsheet name', type: 'text', placeholder: 'Q4 Inbound Leads' },
      { key: 'sheetTab', label: 'Sheet tab', type: 'text', placeholder: 'Leads' },
      { key: 'pollInterval', label: 'Check frequency', type: 'select', options: ['Every 5 minutes', 'Every 15 minutes', 'Hourly'] },
    ],
  },
  {
    key: 'incoming_email',
    label: 'Incoming email received',
    provider: 'gmail',
    description: 'Triggers when a new email arrives matching a label or keyword filter.',
    params: [
      { key: 'labelFilter', label: 'Gmail label', type: 'text', placeholder: 'Support / Inbox' },
      { key: 'subjectContains', label: 'Subject contains (optional)', type: 'text', placeholder: 'Inquiry, Quote, Help' },
    ],
  },
  {
    key: 'upcoming_calendar_event',
    label: 'Before calendar event starts',
    provider: 'google_calendar',
    description: 'Triggers a set number of minutes before a scheduled appointment.',
    params: [
      { key: 'calendarName', label: 'Calendar', type: 'text', placeholder: 'Client Bookings' },
      { key: 'leadTimeMinutes', label: 'Minutes before start', type: 'select', options: ['15', '30', '60', '1440'] },
    ],
  },
  {
    key: 'schedule_daily',
    label: 'Daily schedule',
    provider: null,
    description: 'Runs every day at a configured local time.',
    params: [
      { key: 'runTime', label: 'Run time', type: 'text', placeholder: '08:30' },
      { key: 'timezone', label: 'Timezone', type: 'select', options: ['America/New_York', 'America/Los_Angeles', 'Europe/London', 'Europe/Berlin', 'UTC'] },
    ],
  },
  {
    key: 'webhook_received',
    label: 'Incoming webhook payload',
    provider: 'webhooks',
    description: 'Triggers when an external form, checkout, or app sends a JSON POST request.',
    params: [
      { key: 'sourceLabel', label: 'Payload source', type: 'text', placeholder: 'Website Feedback Form' },
      { key: 'expectedEvent', label: 'Event filter', type: 'text', placeholder: 'feedback.submitted' },
    ],
  },
  {
    key: 'invoice_overdue_check',
    label: 'Unpaid invoice due check',
    provider: 'google_sheets',
    description: 'Checks your invoice tracker sheet daily for past-due balances.',
    params: [
      { key: 'spreadsheetName', label: 'Invoice ledger sheet', type: 'text', placeholder: 'Invoices 2026' },
      { key: 'daysOverdue', label: 'Reminder threshold (days overdue)', type: 'select', options: ['1', '3', '7', '14'] },
    ],
  },
];

export const ACTION_CATALOG = [
  {
    key: 'send_gmail',
    label: 'Send email via Gmail',
    provider: 'gmail',
    description: 'Compose and send a personalized email to the contact.',
    params: [
      { key: 'toField', label: 'Recipient field', type: 'text', placeholder: '{{lead.email}}' },
      { key: 'subject', label: 'Subject line', type: 'text', placeholder: 'Thanks for reaching out, {{lead.name}}' },
      { key: 'body', label: 'Message body', type: 'textarea', placeholder: 'Write your follow-up message using {{variables}}...' },
    ],
  },
  {
    key: 'append_sheet_row',
    label: 'Append row to Google Sheets',
    provider: 'google_sheets',
    description: 'Log structured output into a spreadsheet for tracking and reporting.',
    params: [
      { key: 'spreadsheetName', label: 'Target spreadsheet', type: 'text', placeholder: 'Operations Tracker' },
      { key: 'sheetTab', label: 'Sheet tab', type: 'text', placeholder: 'Log' },
      { key: 'columns', label: 'Column mapping', type: 'text', placeholder: 'timestamp, name, email, status' },
    ],
  },
  {
    key: 'send_slack_message',
    label: 'Post message to Slack',
    provider: 'slack',
    description: 'Share formatted updates or alerts inside a Slack channel.',
    params: [
      { key: 'channel', label: 'Channel', type: 'text', placeholder: '#ops-updates' },
      { key: 'message', label: 'Message template', type: 'textarea', placeholder: 'New update: {{summary}}' },
    ],
  },
  {
    key: 'send_webhook',
    label: 'Send outbound webhook',
    provider: 'webhooks',
    description: 'POST structured JSON data to any HTTPS endpoint or internal API.',
    params: [
      { key: 'endpointUrl', label: 'Endpoint URL', type: 'text', placeholder: 'https://hooks.example.com/flowkit' },
      { key: 'method', label: 'HTTP method', type: 'select', options: ['POST', 'PUT'] },
      { key: 'payloadSummary', label: 'Payload keys', type: 'text', placeholder: 'event, customer, timestamp' },
    ],
  },
  {
    key: 'send_telegram',
    label: 'Send Telegram notification',
    provider: 'telegram',
    description: 'Deliver an instant alert to your Telegram chat or team group.',
    params: [
      { key: 'chatId', label: 'Target chat ID', type: 'text', placeholder: '@flowkit_alerts' },
      { key: 'message', label: 'Alert message', type: 'textarea', placeholder: 'FlowKit alert: {{title}}' },
    ],
  },
  {
    key: 'create_calendar_note',
    label: 'Create follow-up calendar event',
    provider: 'google_calendar',
    description: 'Schedule a reminder or check-in event directly on Google Calendar.',
    params: [
      { key: 'calendarName', label: 'Calendar', type: 'text', placeholder: 'Primary' },
      { key: 'eventTitle', label: 'Event title', type: 'text', placeholder: 'Follow up with {{lead.name}}' },
      { key: 'durationMinutes', label: 'Duration (minutes)', type: 'select', options: ['15', '30', '45', '60'] },
    ],
  },
];

export const INTEGRATION_META = {
  gmail: {
    provider: 'gmail',
    name: 'Gmail',
    authType: 'oauth',
    category: 'Email',
    description: 'Read incoming inquiries and send automated follow-up or reminder emails.',
    setupSteps: [
      'Enable the Gmail API in Google Cloud Console.',
      'Configure OAuth 2.0 consent screen and redirect URI pointing to your backend.',
      'Store client credentials securely in your server environment or Supabase Edge Functions.',
    ],
  },
  google_sheets: {
    provider: 'google_sheets',
    name: 'Google Sheets',
    authType: 'oauth',
    category: 'Spreadsheets',
    description: 'Watch rows for new leads or invoices and log structured automation outputs.',
    setupSteps: [
      'Enable the Google Sheets API in Google Cloud Console.',
      'Grant read/write spreadsheet scopes through server-side OAuth.',
      'Select target spreadsheet IDs inside each workflow step.',
    ],
  },
  google_calendar: {
    provider: 'google_calendar',
    name: 'Google Calendar',
    authType: 'oauth',
    category: 'Scheduling',
    description: 'Trigger appointment reminders before scheduled meetings and book follow-ups.',
    setupSteps: [
      'Enable the Google Calendar API in Google Cloud Console.',
      'Configure OAuth calendar read and event creation scopes.',
      'Connect a primary or booking calendar from a verified backend callback.',
    ],
  },
  slack: {
    provider: 'slack',
    name: 'Slack',
    authType: 'oauth',
    category: 'Messaging',
    description: 'Post daily business summaries, lead alerts, and failure notices to channels.',
    setupSteps: [
      'Create a Slack app and add chat:write bot permissions.',
      'Configure OAuth redirect URL on your backend server.',
      'Invite the FlowKit bot to the channels you want to update.',
    ],
  },
  webhooks: {
    provider: 'webhooks',
    name: 'Webhooks',
    authType: 'webhook',
    category: 'Developer',
    description: 'Send workflow data to external HTTPS endpoints. Incoming webhook triggers generate a dedicated URL per automation.',
    setupSteps: [
      'For inbound events, choose the Incoming webhook payload trigger in a workflow and copy its generated URL and signing secret.',
      'For outbound actions, provide a valid HTTPS destination URL in the Send outbound webhook step.',
      'Keep webhook signing secrets in the sending or receiving service environment, never in frontend source code.',
    ],
  },
  telegram: {
    provider: 'telegram',
    name: 'Telegram',
    authType: 'api_key',
    category: 'Messaging',
    description: 'Send fast operational notifications and workflow summaries to a Telegram bot chat.',
    setupSteps: [
      'Message @BotFather on Telegram to create a bot and obtain a bot token.',
      'Add your bot to the destination group or start a direct chat to get the chat ID.',
      'Store the token server-side when running production automations.',
    ],
  },
};

export function getTriggerByKey(key) {
  return TRIGGER_CATALOG.find((item) => item.key === key) || TRIGGER_CATALOG[0];
}

export function getActionByKey(key) {
  return ACTION_CATALOG.find((item) => item.key === key) || ACTION_CATALOG[0];
}

export function deriveRequiredIntegrations(triggerKey, actionSteps = []) {
  const providers = new Set();
  const trigger = TRIGGER_CATALOG.find((t) => t.key === triggerKey);

  // An incoming webhook is a per-automation endpoint, not a workspace integration.
  if (trigger?.provider && triggerKey !== 'webhook_received') providers.add(trigger.provider);

  for (const step of actionSteps) {
    const action = ACTION_CATALOG.find((a) => a.key === step.actionKey);
    if (action?.provider) providers.add(action.provider);
    if (step.integrationProvider) providers.add(step.integrationProvider);
  }
  return Array.from(providers);
}
