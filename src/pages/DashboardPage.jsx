import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, LayoutTemplate, Plug, Plus, Workflow } from 'lucide-react';
import { useApp } from '../context/AppContext.jsx';
import { DEMO_PERFORMANCE_SERIES } from '../data/demoData.js';
import { computeSuccessRate, formatTimeSaved } from '../utils/formatters.js';
import { Button } from '../components/common/Button.jsx';
import { LoadingSkeleton } from '../components/common/LoadingSkeleton.jsx';
import { StatusIndicator } from '../components/common/StatusIndicator.jsx';
import { ActivityFeed } from '../components/dashboard/ActivityFeed.jsx';
import { PerformanceChart } from '../components/dashboard/PerformanceChart.jsx';
import { StatCard } from '../components/dashboard/StatCard.jsx';

export default function DashboardPage() {
  const navigate = useNavigate();
  const { user, automations, executions, stats, isLoading } = useApp();

  const firstName = (user.fullName || 'there').split(' ')[0];
  const topAutomations = [...automations]
    .sort((a, b) => (b.totalRuns || 0) - (a.totalRuns || 0))
    .slice(0, 4);

  const hasDemoRecords = automations.some((a) => a.isDemo);

  if (isLoading) {
    return (
      <div className="space-y-6">
        <div className="h-14 w-72 animate-pulse rounded-lg bg-zinc-200/70 dark:bg-[#18181B]" />
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-5">
          {Array.from({ length: 5 }).map((_, i) => (
            <div key={i} className="h-24 animate-pulse rounded-xl bg-zinc-200/70 dark:bg-[#18181B]" />
          ))}
        </div>
        <LoadingSkeleton rows={4} />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2 className="font-display text-2xl font-semibold tracking-tight text-zinc-900 dark:text-zinc-100">
            Welcome back, {firstName}
          </h2>
          <p className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">
            Manage your workflows, review execution health, and connect external tools from one workspace.
            {hasDemoRecords ? ' Metrics below include sample demo data.' : ''}
          </p>
        </div>
        <Button onClick={() => navigate('/automations/new')}>
          <Plus className="h-4 w-4" />
          Create Automation
        </Button>
      </div>

      <section
        aria-label="Workspace statistics"
        className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-5"
      >
        <StatCard
          label="Total automations"
          value={stats.totalAutomations}
          detail={`${stats.connectionRequiredCount} awaiting connection`}
        />
        <StatCard
          label="Active automations"
          value={stats.activeAutomations}
          detail="Enabled for live runs"
        />
        <StatCard
          label="Successful executions"
          value={stats.successfulExecutions.toLocaleString()}
          detail="Historical sample total"
        />
        <StatCard
          label="Failed executions"
          value={stats.failedExecutions.toLocaleString()}
          detail="Review in Execution History"
        />
        <StatCard
          label="Time saved"
          value={formatTimeSaved(automations)}
          detail="Estimated from run volume"
        />
      </section>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <PerformanceChart data={DEMO_PERFORMANCE_SERIES} />
        </div>
        <div className="rounded-xl border border-zinc-200 bg-white p-5 sm:p-6 dark:border-[#27272A] dark:bg-[#18181B]">
          <h2 className="font-display text-base font-semibold text-zinc-900 dark:text-zinc-100">
            Quick actions
          </h2>
          <p className="mt-0.5 text-xs text-zinc-500 dark:text-zinc-400">
            Jump directly into common setup tasks
          </p>
          <div className="mt-5 divide-y divide-zinc-200 dark:divide-[#27272A]">
            <Link
              to="/automations/new"
              className="group flex items-center justify-between gap-3 py-3.5 text-sm transition-colors hover:text-[#8B5CF6]"
            >
              <span className="flex items-center gap-3 font-medium text-zinc-900 group-hover:text-[#8B5CF6] dark:text-zinc-100">
                <Workflow className="h-4 w-4 text-zinc-400 group-hover:text-[#8B5CF6]" />
                Build a custom workflow
              </span>
              <ArrowRight className="h-4 w-4 text-zinc-400 transition-transform group-hover:translate-x-0.5 group-hover:text-[#8B5CF6]" />
            </Link>
            <Link
              to="/templates"
              className="group flex items-center justify-between gap-3 py-3.5 text-sm transition-colors hover:text-[#8B5CF6]"
            >
              <span className="flex items-center gap-3 font-medium text-zinc-900 group-hover:text-[#8B5CF6] dark:text-zinc-100">
                <LayoutTemplate className="h-4 w-4 text-zinc-400 group-hover:text-[#8B5CF6]" />
                Browse starter templates
              </span>
              <ArrowRight className="h-4 w-4 text-zinc-400 transition-transform group-hover:translate-x-0.5 group-hover:text-[#8B5CF6]" />
            </Link>
            <Link
              to="/integrations"
              className="group flex items-center justify-between gap-3 py-3.5 text-sm transition-colors hover:text-[#8B5CF6]"
            >
              <span className="flex items-center gap-3 font-medium text-zinc-900 group-hover:text-[#8B5CF6] dark:text-zinc-100">
                <Plug className="h-4 w-4 text-zinc-400 group-hover:text-[#8B5CF6]" />
                Connect external services
              </span>
              <ArrowRight className="h-4 w-4 text-zinc-400 transition-transform group-hover:translate-x-0.5 group-hover:text-[#8B5CF6]" />
            </Link>
          </div>
          {stats.connectionRequiredCount > 0 && (
            <p className="mt-4 border-t border-zinc-200 pt-4 text-xs leading-relaxed text-zinc-500 dark:border-[#27272A] dark:text-zinc-400">
              {stats.connectionRequiredCount} workflow{stats.connectionRequiredCount === 1 ? ' requires' : 's require'} verified
              external credentials before live execution can run.
            </p>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <ActivityFeed executions={executions} />

        <div className="rounded-xl border border-zinc-200 bg-white dark:border-[#27272A] dark:bg-[#18181B]">
          <div className="flex items-center justify-between border-b border-zinc-200 px-5 py-4 dark:border-[#27272A]">
            <div>
              <h2 className="font-display text-base font-semibold text-zinc-900 dark:text-zinc-100">
                Most used automations
              </h2>
              <p className="mt-0.5 text-xs text-zinc-500 dark:text-zinc-400">
                Sorted by historical run count
              </p>
            </div>
            <Link
              to="/automations"
              className="inline-flex items-center gap-1 text-xs font-medium text-[#8B5CF6] transition-colors hover:text-violet-400 whitespace-nowrap"
            >
              Manage
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          <div className="divide-y divide-zinc-200 dark:divide-[#27272A]">
            {topAutomations.map((auto) => {
              const rate = computeSuccessRate(auto.successfulRuns, auto.totalRuns);
              return (
                <Link
                  key={auto.id}
                  to={`/automations/${auto.id}/edit`}
                  className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5 transition-colors hover:bg-zinc-50/70 dark:hover:bg-zinc-800/35"
                >
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium text-zinc-900 dark:text-zinc-100">
                      {auto.name}
                    </p>
                    <p className="mt-0.5 text-xs text-zinc-500 dark:text-zinc-400">
                      <span>{auto.category}</span>
                      <span className="mx-1.5" aria-hidden="true">·</span>
                      <span className="font-mono tabular-nums">{auto.totalRuns} runs</span>
                      <span className="mx-1.5" aria-hidden="true">·</span>
                      <span className="font-mono tabular-nums">{rate}% success</span>
                    </p>
                  </div>
                  <StatusIndicator status={auto.status} />
                </Link>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
