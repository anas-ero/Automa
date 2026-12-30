import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { formatDuration, formatRelativeTime } from '../../utils/formatters.js';
import { StatusIndicator } from '../common/StatusIndicator.jsx';

export function ActivityFeed({ executions = [] }) {
  const recent = executions.slice(0, 5);

  return (
    <div className="rounded-xl border border-zinc-200 bg-white dark:border-[#27272A] dark:bg-[#18181B]">
      <div className="flex items-center justify-between border-b border-zinc-200 px-5 py-4 dark:border-[#27272A]">
        <div>
          <h2 className="font-display text-base font-semibold text-zinc-900 dark:text-zinc-100">
            Recent activity
          </h2>
          <p className="mt-0.5 text-xs text-zinc-500 dark:text-zinc-400">
            Latest automation execution records
          </p>
        </div>
        <Link
          to="/history"
          className="inline-flex items-center gap-1 text-xs font-medium text-[#8B5CF6] transition-colors hover:text-violet-400 whitespace-nowrap"
        >
          View all
          <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      </div>

      {recent.length === 0 ? (
        <p className="px-5 py-10 text-center text-sm text-zinc-500 dark:text-zinc-400">
          No executions recorded yet.
        </p>
      ) : (
        <div className="divide-y divide-zinc-200 dark:divide-[#27272A]">
          {recent.map((item) => (
            <div
              key={item.id}
              className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5 transition-colors hover:bg-zinc-50/70 dark:hover:bg-zinc-800/35"
            >
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium text-zinc-900 dark:text-zinc-100">
                  {item.automationName}
                </p>
                <div className="mt-0.5 flex flex-wrap items-center gap-2 text-xs text-zinc-500 dark:text-zinc-400">
                  <span className="tabular-nums">{formatRelativeTime(item.startedAt)}</span>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono tabular-nums">{formatDuration(item.durationMs)}</span>
                  {item.isDemo && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span>Sample</span>
                    </>
                  )}
                </div>
              </div>
              <StatusIndicator status={item.status} />
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
