# FlowKit — Business Automation SaaS Platform

FlowKit is a modern business automation web application built with **React (JavaScript / JSX only)**, **Vite**, **Tailwind CSS**, **React Router**, **Lucide React**, **Recharts**, and **Supabase**.

It helps small businesses, agencies, freelancers, and entrepreneurs manage workflows, browse templates, configure integrations, and inspect execution history from a single dark-mode-first dashboard.

---

## Key Features

- **Dashboard**: Total/active/successful/failed metrics, estimated time saved, 7-day Recharts performance graph, recent execution feed, most used automations, and quick actions.
- **Automations Management**: Search, filter by status (`All`, `Active`, `Needs Connection`, `Paused`, `Draft`), create, edit, activate/pause, delete, and run honest pre-flight integration checks.
- **Guided Workflow Builder**: Step-by-step builder to configure workflow details, select triggers and parameters, add/reorder/remove action steps, inspect required integrations, and save drafts or activate workflows.
- **Templates Marketplace**: 9 realistic starter workflows across 6 categories (`Lead Generation`, `Email Automation`, `Customer Support`, `Marketing`, `Sales`, `Productivity`).
- **Integrations**: Configuration UI for **Gmail**, **Google Sheets**, **Google Calendar**, **Slack**, **Webhooks**, and **Telegram**. OAuth connections are never faked—status reflects real configuration state honestly.
- **Execution History**: Filterable log (`All`, `Successful`, `Failed`, `Running`), search, CSV export, and detailed step-by-step error inspection modal.
- **Settings**: Profile, Workspace, Notifications, Security, and Dark/Light Theme preferences, plus a sample data reset control.
- **Help Center**: Quick-start setup guide and searchable FAQ accordion.
- **Supabase Ready**: Includes client configuration, auth/database/automation/integration services, and a complete PostgreSQL schema with Row Level Security policies. Falls back cleanly to clearly marked local sample data when Supabase credentials are absent.

---

## Folder Structure

```text
flowkit/
├── index.html
├── jsconfig.json
├── package.json
├── vite.config.js
├── .env.example
├── README.md
├── supabase/
│   └── schema.sql
└── src/
    ├── main.jsx
    ├── App.jsx
    ├── index.css
    ├── lib/
    │   └── supabaseClient.js
    ├── data/
    │   ├── demoData.js
    │   └── workflowCatalog.js
    ├── services/
    │   ├── authService.js
    │   ├── databaseService.js
    │   ├── automationService.js
    │   ├── executionService.js
    │   └── integrationService.js
    ├── context/
    │   ├── ToastContext.jsx
    │   └── AppContext.jsx
    ├── utils/
    │   └── formatters.js
    ├── components/
    │   ├── common/
    │   │   ├── Avatar.jsx
    │   │   ├── Button.jsx
    │   │   ├── ConfirmDialog.jsx
    │   │   ├── EmptyState.jsx
    │   │   ├── IntegrationIcon.jsx
    │   │   ├── LoadingSkeleton.jsx
    │   │   ├── Modal.jsx
    │   │   └── StatusIndicator.jsx
    │   ├── dashboard/
    │   │   ├── ActivityFeed.jsx
    │   │   ├── PerformanceChart.jsx
    │   │   └── StatCard.jsx
    │   └── layout/
    │       ├── AppShell.jsx
    │       ├── Sidebar.jsx
    │       └── TopBar.jsx
    └── pages/
        ├── AuthPage.jsx
        ├── AutomationsPage.jsx
        ├── DashboardPage.jsx
        ├── ExecutionHistoryPage.jsx
        ├── HelpCenterPage.jsx
        ├── IntegrationsPage.jsx
        ├── SettingsPage.jsx
        ├── TemplatesPage.jsx
        └── WorkflowBuilderPage.jsx
```

---

## Getting Started Locally

1. **Install dependencies**

   ```bash
   npm install
   ```

2. **Start the development server**

   ```bash
   npm run dev
   ```

   Open `http://localhost:3000`. Without `.env.local` configured, FlowKit runs immediately using sample data persisted in `localStorage`.

3. **Build for production**

   ```bash
   npm run build
   npm run preview
   ```

---

## Connecting Supabase (Optional)

1. Create a project at [supabase.com](https://supabase.com).
2. Open the **SQL Editor** and run the contents of `supabase/schema.sql`. This creates:
   - `profiles`
   - `workspaces`
   - `integrations`
   - `automations`
   - `workflow_steps`
   - `executions`
   along with `updated_at` triggers, auto-provisioning on signup, indexes, and Row Level Security policies.
3. Copy `.env.example` to `.env.local`:

   ```bash
   cp .env.example .env.local
   ```

4. Populate `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` from **Project Settings → API**.
5. Restart `npm run dev` and sign in via **Account Access** (`/auth`).

---

## Honesty Note on Integrations & Executions

- OAuth providers (**Gmail**, **Google Sheets**, **Google Calendar**, **Slack**) remain marked **Not connected** until real server-side OAuth credentials and redirect callbacks are wired.
- **Webhooks** and **Telegram** configurations validate input format client-side and display **Pending verification** until confirmed by a backend worker.
- Running a pre-flight check on an automation missing required connections honestly stops and records a failed `Connection required` entry rather than simulating a false success.
