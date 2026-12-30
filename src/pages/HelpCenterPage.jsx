import { useState } from 'react';
import { ChevronDown, Search } from 'lucide-react';

const FAQS = [
  {
    q: 'Why do OAuth integrations show "Not connected"?',
    a: 'FlowKit never fakes successful OAuth authorizations. To authorize Gmail, Google Sheets, Google Calendar, or Slack, configure provider client credentials on a backend endpoint (such as Supabase Edge Functions) and store returned tokens securely server-side.',
  },
  {
    q: 'How do I connect FlowKit to my own Supabase project?',
    a: 'Run the SQL script in supabase/schema.sql inside your Supabase SQL Editor. Then copy .env.example to .env.local and fill in VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY. Restart npm run dev to enable live authentication and database persistence.',
  },
  {
    q: 'What happens when I click "Run pre-flight check" on an automation?',
    a: 'FlowKit verifies whether all required integrations for that workflow have a verified connection. If any service is missing, FlowKit stops honestly and logs a Connection required entry in Execution History instead of pretending the workflow succeeded.',
  },
  {
    q: 'How do template variables like {{lead.email}} work?',
    a: 'Wrap field keys in double curly braces inside email subjects, message bodies, or webhook payloads. When executed by your workflow runner, FlowKit replaces each token with the matching field from the trigger payload.',
  },
  {
    q: 'Can I switch between sample demo data and live Supabase records?',
    a: 'Yes. When Supabase environment variables are absent or you are signed out, FlowKit operates on clearly marked sample data stored in localStorage. Once signed in with a configured Supabase project, new workflows sync directly to your PostgreSQL tables.',
  },
];

export default function HelpCenterPage() {
  const [query, setQuery] = useState('');
  const [openIndex, setOpenIndex] = useState(0);

  const filteredFaqs = FAQS.filter((item) => {
    const q = query.trim().toLowerCase();
    if (!q) return true;
    return item.q.toLowerCase().includes(q) || item.a.toLowerCase().includes(q);
  });

  return (
    <div className="max-w-3xl space-y-8">
      <div>
        <h2 className="font-display text-2xl font-semibold tracking-tight text-zinc-900 dark:text-zinc-100">
          Help Center
        </h2>
        <p className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">
          Setup instructions for Supabase, OAuth integrations, and workflow configuration.
        </p>
      </div>

      <div className="relative">
        <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400" />
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search help articles..."
          className="w-full rounded-lg border border-zinc-200 bg-white py-2.5 pl-10 pr-4 text-sm text-zinc-900 placeholder:text-zinc-400 focus:border-[#8B5CF6] focus:outline-none dark:border-[#27272A] dark:bg-[#18181B] dark:text-zinc-100 dark:placeholder:text-zinc-500"
        />
      </div>

      <section className="space-y-3">
        <h3 className="font-display text-base font-semibold text-zinc-900 dark:text-zinc-100">
          Quick start checklist
        </h3>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div className="rounded-xl border border-zinc-200 bg-white p-4 dark:border-[#27272A] dark:bg-[#18181B]">
            <p className="font-mono text-xs text-[#8B5CF6]">01</p>
            <p className="mt-1.5 text-sm font-medium text-zinc-900 dark:text-zinc-100">
              Create Supabase schema
            </p>
            <p className="mt-1 text-xs leading-relaxed text-zinc-500 dark:text-zinc-400">
              Execute <code className="font-mono">supabase/schema.sql</code> in the SQL Editor to create all 6 tables with RLS policies.
            </p>
          </div>
          <div className="rounded-xl border border-zinc-200 bg-white p-4 dark:border-[#27272A] dark:bg-[#18181B]">
            <p className="font-mono text-xs text-[#8B5CF6]">02</p>
            <p className="mt-1.5 text-sm font-medium text-zinc-900 dark:text-zinc-100">
              Add environment keys
            </p>
            <p className="mt-1 text-xs leading-relaxed text-zinc-500 dark:text-zinc-400">
              Copy <code className="font-mono">.env.example</code> to <code className="font-mono">.env.local</code> with your project URL and anon key.
            </p>
          </div>
          <div className="rounded-xl border border-zinc-200 bg-white p-4 dark:border-[#27272A] dark:bg-[#18181B]">
            <p className="font-mono text-xs text-[#8B5CF6]">03</p>
            <p className="mt-1.5 text-sm font-medium text-zinc-900 dark:text-zinc-100">
              Wire integration workers
            </p>
            <p className="mt-1 text-xs leading-relaxed text-zinc-500 dark:text-zinc-400">
              Keep OAuth secrets and bot tokens strictly in server endpoints or Edge Functions before enabling live runs.
            </p>
          </div>
        </div>
      </section>

      <section className="space-y-3">
        <h3 className="font-display text-base font-semibold text-zinc-900 dark:text-zinc-100">
          Frequently asked questions
        </h3>
        <div className="divide-y divide-zinc-200 overflow-hidden rounded-xl border border-zinc-200 bg-white dark:divide-[#27272A] dark:border-[#27272A] dark:bg-[#18181B]">
          {filteredFaqs.map((item, idx) => {
            const isOpen = openIndex === idx;
            return (
              <div key={item.q}>
                <button
                  type="button"
                  onClick={() => setOpenIndex(isOpen ? -1 : idx)}
                  className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left text-sm font-medium text-zinc-900 transition-colors hover:bg-zinc-50 dark:text-zinc-100 dark:hover:bg-zinc-800/40"
                >
                  <span>{item.q}</span>
                  <ChevronDown
                    className={`h-4 w-4 shrink-0 text-zinc-400 transition-transform duration-150 ${
                      isOpen ? 'rotate-180' : ''
                    }`}
                  />
                </button>
                {isOpen && (
                  <p className="px-5 pb-4 text-sm leading-relaxed text-zinc-500 dark:text-zinc-400">
                    {item.a}
                  </p>
                )}
              </div>
            );
          })}
          {filteredFaqs.length === 0 && (
            <p className="px-5 py-8 text-center text-sm text-zinc-500 dark:text-zinc-400">
              No help articles matched your search.
            </p>
          )}
        </div>
      </section>
    </div>
  );
}
