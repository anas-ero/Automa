import { useMemo, useState } from 'react';
import { Download, History, Search } from 'lucide-react';
import { useApp } from '../context/AppContext.jsx';
import { exportExecutionsToCsv, formatDateTime, formatDuration } from '../utils/formatters.js';
import { Button } from '../components/common/Button.jsx';
import { EmptyState } from '../components/common/EmptyState.jsx';
import { Modal } from '../components/common/Modal.jsx';
import { StatusIndicator } from '../components/common/StatusIndicator.jsx';

const STATUS_TABS = [
  { key: 'all', label: 'All' },
  { key: 'successful', label: 'Successful' },
  { key: 'failed', label: 'Failed' },
  { key: 'running', label: 'Running' },
];

export default function ExecutionHistoryPage() {
  const { executions } = useApp();
  const [filter, setFilter] = useState('all');
  const [query, setQuery] = useState('');
  const [selectedRun, setSelectedRun] = useState(null);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return executions.filter((ex) => {
      if (filter !== 'all' && ex.status !== filter) return false;
      if (!q) return true;
      return (
        ex.automationName.toLowerCase().includes(q) ||
        (ex.errorMessage || '').toLowerCase().includes(q)
      );
    });
  }, [executions, filter, query]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2 className="font-display text-2xl font-semibold tracking-tight text-zinc-900 dark:text-zinc-100">
            Execution History
          </h2>
          <p className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">
            Audit execution dates, durations, step logs, and error details across every workflow run.
          </p>
        </div>
        <Button
          variant="secondary"
          disabled={filtered.length === 0}
          onClick={() => exportExecutionsToCsv(filtered)}
        >
          <Download className="h-4 w-4" />
          Export CSV
        </Button>
      </div>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-1 rounded-lg border border-zinc-200 bg-zinc-100/80 p-1 dark:border-[#27272A] dark:bg-[#18181B]">
          {STATUS_TABS.map((tab) => (
            <button
              key={tab.key}
              type="button"
              onClick={() => setFilter(tab.key)}
              className={`rounded-md px-3 py-1.5 text-xs font-medium whitespace-nowrap transition-colors ${
                filter === tab.key
                  ? 'bg-white text-zinc-900 shadow-sm dark:bg-zinc-800 dark:text-zinc-100'
                  : 'text-zinc-600 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="relative w-full sm:w-72">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search execution logs..."
            className="w-full rounded-lg border border-zinc-200 bg-white py-2 pl-9 pr-3 text-sm text-zinc-900 placeholder:text-zinc-400 focus:border-[#8B5CF6] focus:outline-none dark:border-[#27272A] dark:bg-[#18181B] dark:text-zinc-100 dark:placeholder:text-zinc-500"
          />
        </div>
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          icon={History}
          title="No matching executions"
          description="Try switching the status filter or clearing your search query."
          action={
            <Button
              variant="secondary"
              onClick={() => {
                setFilter('all');
                setQuery('');
              }}
            >
              Show All Runs
            </Button>
          }
        />
      ) : (
        <div className="overflow-hidden rounded-xl border border-zinc-200 bg-white dark:border-[#27272A] dark:bg-[#18181B]">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[740px] border-collapse text-left">
              <thead>
                <tr className="border-b border-zinc-200 bg-zinc-50/70 text-xs font-medium text-zinc-500 dark:border-[#27272A] dark:bg-zinc-900/50 dark:text-zinc-400">
                  <th className="px-5 py-3">Automation</th>
                  <th className="px-4 py-3">Execution Date</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Duration</th>
                  <th className="px-5 py-3">Error / Details</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-200 text-sm dark:divide-[#27272A]">
                {filtered.map((ex) => (
                  <tr
                    key={ex.id}
                    onClick={() => setSelectedRun(ex)}
                    className="cursor-pointer transition-colors hover:bg-zinc-50/80 dark:hover:bg-zinc-800/35"
                  >
                    <td className="px-5 py-3.5">
                      <p className="font-medium text-zinc-900 dark:text-zinc-100">
                        {ex.automationName}
                      </p>
                      <p className="mt-0.5 font-mono text-[11px] text-zinc-400 dark:text-zinc-500">
                        {ex.id}
                        {ex.isDemo ? ' · Sample' : ''}
                      </p>
                    </td>
                    <td className="px-4 py-3.5 font-mono text-xs text-zinc-500 tabular-nums dark:text-zinc-400">
                      {formatDateTime(ex.startedAt)}
                    </td>
                    <td className="px-4 py-3.5">
                      <StatusIndicator status={ex.status} />
                    </td>
                    <td className="px-4 py-3.5 text-right font-mono text-xs text-zinc-700 tabular-nums dark:text-zinc-300">
                      {formatDuration(ex.durationMs)}
                    </td>
                    <td className="max-w-xs truncate px-5 py-3.5 text-xs text-zinc-500 dark:text-zinc-400">
                      {ex.errorMessage ? (
                        <span className="text-rose-600 dark:text-rose-400">{ex.errorMessage}</span>
                      ) : (
                        'Click to inspect step log'
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <Modal
        open={Boolean(selectedRun)}
        onClose={() => setSelectedRun(null)}
        title={selectedRun ? selectedRun.automationName : ''}
        description={
          selectedRun
            ? `Run ${selectedRun.id} · ${formatDateTime(selectedRun.startedAt)} · ${formatDuration(selectedRun.durationMs)}`
            : ''
        }
        maxWidth="max-w-xl"
      >
        {selectedRun && (
          <div className="space-y-5">
            <div className="flex items-center justify-between border-b border-zinc-200 pb-3 dark:border-[#27272A]">
              <span className="text-xs font-medium text-zinc-500 dark:text-zinc-400">Run status</span>
              <StatusIndicator status={selectedRun.status} />
            </div>

            {selectedRun.errorDetails && (
              <div className="rounded-lg border border-rose-500/25 bg-rose-500/8 p-3.5">
                <p className="text-xs font-semibold text-rose-700 dark:text-rose-400">
                  {selectedRun.errorMessage}
                </p>
                <p className="mt-1 text-xs leading-relaxed text-rose-700/90 dark:text-rose-300">
                  {selectedRun.errorDetails}
                </p>
              </div>
            )}

            <div>
              <p className="mb-2.5 text-xs font-semibold text-zinc-900 dark:text-zinc-100">
                Step breakdown
              </p>
              <div className="divide-y divide-zinc-200 rounded-lg border border-zinc-200 dark:divide-[#27272A] dark:border-[#27272A]">
                {(selectedRun.stepLogs || []).map((step, idx) => (
                  <div key={idx} className="p-3.5">
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-xs font-medium text-zinc-900 dark:text-zinc-100">
                        {String(idx + 1).padStart(2, '0')}. {step.step}
                      </p>
                      <div className="flex items-center gap-3">
                        <span className="font-mono text-[11px] text-zinc-400 tabular-nums">
                          {formatDuration(step.durationMs)}
                        </span>
                        <StatusIndicator status={step.status} />
                      </div>
                    </div>
                    {step.note && (
                      <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-400">{step.note}</p>
                    )}
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
