import { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Edit3, Play, Plus, Power, Search, Trash2, Workflow } from 'lucide-react';
import { useApp } from '../context/AppContext.jsx';
import { INTEGRATION_META } from '../data/workflowCatalog.js';
import { computeSuccessRate, formatRelativeTime } from '../utils/formatters.js';
import { Button } from '../components/common/Button.jsx';
import { ConfirmDialog } from '../components/common/ConfirmDialog.jsx';
import { EmptyState } from '../components/common/EmptyState.jsx';
import { IntegrationIcon } from '../components/common/IntegrationIcon.jsx';
import { StatusIndicator } from '../components/common/StatusIndicator.jsx';

const STATUS_FILTERS = [
  { key: 'all', label: 'All' },
  { key: 'active', label: 'Active' },
  { key: 'connection_required', label: 'Needs Connection' },
  { key: 'paused', label: 'Paused' },
  { key: 'draft', label: 'Draft' },
];

export default function AutomationsPage() {
  const navigate = useNavigate();
  const {
    automations,
    globalSearch,
    setGlobalSearch,
    toggleAutomationStatus,
    deleteAutomation,
    runAutomationCheck,
  } = useApp();

  const [statusFilter, setStatusFilter] = useState('all');
  const [localQuery, setLocalQuery] = useState('');
  const [pendingDelete, setPendingDelete] = useState(null);

  const effectiveQuery = (localQuery || globalSearch).trim().toLowerCase();

  const filtered = useMemo(() => {
    return automations.filter((item) => {
      if (statusFilter !== 'all' && item.status !== statusFilter) return false;
      if (!effectiveQuery) return true;
      return (
        item.name.toLowerCase().includes(effectiveQuery) ||
        item.description.toLowerCase().includes(effectiveQuery) ||
        item.category.toLowerCase().includes(effectiveQuery) ||
        item.triggerLabel.toLowerCase().includes(effectiveQuery)
      );
    });
  }, [automations, statusFilter, effectiveQuery]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2 className="font-display text-2xl font-semibold tracking-tight text-zinc-900 dark:text-zinc-100">
            Automations
          </h2>
          <p className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">
            Configure triggers, manage active status, and review execution reliability across your workflows.
          </p>
        </div>
        <Button onClick={() => navigate('/automations/new')}>
          <Plus className="h-4 w-4" />
          New Automation
        </Button>
      </div>

      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap items-center gap-1 rounded-lg border border-zinc-200 bg-zinc-100/80 p-1 dark:border-[#27272A] dark:bg-[#18181B]">
          {STATUS_FILTERS.map((tab) => (
            <button
              key={tab.key}
              type="button"
              onClick={() => setStatusFilter(tab.key)}
              className={`rounded-md px-3 py-1.5 text-xs font-medium whitespace-nowrap transition-colors ${
                statusFilter === tab.key
                  ? 'bg-white text-zinc-900 shadow-sm dark:bg-zinc-800 dark:text-zinc-100'
                  : 'text-zinc-600 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="relative w-full lg:w-72">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400" />
          <input
            type="search"
            value={localQuery || globalSearch}
            onChange={(e) => {
              setLocalQuery(e.target.value);
              setGlobalSearch(e.target.value);
            }}
            placeholder="Filter by name, category, trigger..."
            className="w-full rounded-lg border border-zinc-200 bg-white py-2 pl-9 pr-3 text-sm text-zinc-900 placeholder:text-zinc-400 focus:border-[#8B5CF6] focus:outline-none dark:border-[#27272A] dark:bg-[#18181B] dark:text-zinc-100 dark:placeholder:text-zinc-500"
          />
        </div>
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          icon={Workflow}
          title={automations.length === 0 ? 'No automations yet' : 'No matching automations'}
          description={
            automations.length === 0
              ? 'Create your first guided workflow or start from a pre-configured template.'
              : 'Try clearing your search term or switching the status filter.'
          }
          action={
            <Button onClick={() => navigate('/automations/new')}>
              <Plus className="h-4 w-4" />
              Create Automation
            </Button>
          }
        />
      ) : (
        <div className="overflow-hidden rounded-xl border border-zinc-200 bg-white dark:border-[#27272A] dark:bg-[#18181B]">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[820px] border-collapse text-left">
              <thead>
                <tr className="border-b border-zinc-200 bg-zinc-50/70 text-xs font-medium text-zinc-500 dark:border-[#27272A] dark:bg-zinc-900/50 dark:text-zinc-400">
                  <th className="px-5 py-3">Automation</th>
                  <th className="px-4 py-3">Trigger &amp; Apps</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Last Run</th>
                  <th className="px-4 py-3 text-right">Success Rate</th>
                  <th className="px-5 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-200 text-sm dark:divide-[#27272A]">
                {filtered.map((auto) => {
                  const rate = computeSuccessRate(auto.successfulRuns, auto.totalRuns);
                  return (
                    <tr
                      key={auto.id}
                      className="transition-colors hover:bg-zinc-50/70 dark:hover:bg-zinc-800/30"
                    >
                      <td className="px-5 py-4 align-top">
                        <Link
                          to={`/automations/${auto.id}/edit`}
                          className="font-medium text-zinc-900 hover:text-[#8B5CF6] dark:text-zinc-100"
                        >
                          {auto.name}
                        </Link>
                        <p className="mt-0.5 max-w-xs truncate text-xs text-zinc-500 dark:text-zinc-400">
                          {auto.description}
                        </p>
                        <p className="mt-1 text-xs text-zinc-400 dark:text-zinc-500">
                          <span>{auto.category}</span>
                          {auto.isDemo && (
                            <>
                              <span className="mx-1.5" aria-hidden="true">·</span>
                              <span>Sample</span>
                            </>
                          )}
                        </p>
                      </td>

                      <td className="px-4 py-4 align-top">
                        <p className="text-xs font-medium text-zinc-700 dark:text-zinc-300">
                          {auto.triggerLabel}
                        </p>
                        <div className="mt-2 flex items-center gap-1.5">
                          {(auto.requiredIntegrations || []).map((provider) => (
                            <IntegrationIcon key={provider} provider={provider} size="sm" />
                          ))}
                          {(!auto.requiredIntegrations || auto.requiredIntegrations.length === 0) && (
                            <span className="text-xs text-zinc-400">No external apps</span>
                          )}
                        </div>
                        {auto.status === 'connection_required' && auto.requiredIntegrations?.length > 0 && (
                          <Link
                            to="/integrations"
                            className="mt-1.5 inline-block text-[11px] font-medium text-amber-600 hover:underline dark:text-amber-400"
                          >
                            Connect {auto.requiredIntegrations.map((p) => INTEGRATION_META[p]?.name || p).join(', ')}
                          </Link>
                        )}
                      </td>

                      <td className="px-4 py-4 align-top">
                        <StatusIndicator status={auto.status} />
                      </td>

                      <td className="px-4 py-4 text-right align-top font-mono text-xs text-zinc-500 tabular-nums dark:text-zinc-400">
                        {formatRelativeTime(auto.lastExecutedAt)}
                      </td>

                      <td className="px-4 py-4 text-right align-top">
                        <p className="font-mono text-xs font-medium text-zinc-900 tabular-nums dark:text-zinc-100">
                          {auto.totalRuns > 0 ? `${rate}%` : '—'}
                        </p>
                        <p className="mt-0.5 font-mono text-[11px] text-zinc-500 tabular-nums dark:text-zinc-400">
                          {auto.totalRuns} runs
                        </p>
                      </td>

                      <td className="px-5 py-4 text-right align-top">
                        <div className="inline-flex items-center justify-end gap-1">
                          <button
                            type="button"
                            onClick={() => runAutomationCheck(auto.id)}
                            title="Run pre-flight check"
                            aria-label={`Check ${auto.name}`}
                            className="rounded-md p-1.5 text-zinc-500 transition-colors hover:bg-zinc-100 hover:text-zinc-900 dark:text-zinc-400 dark:hover:bg-zinc-800 dark:hover:text-zinc-100"
                          >
                            <Play className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => toggleAutomationStatus(auto.id)}
                            title={auto.status === 'active' ? 'Pause automation' : 'Activate automation'}
                            aria-label={auto.status === 'active' ? `Pause ${auto.name}` : `Activate ${auto.name}`}
                            className={`rounded-md p-1.5 transition-colors hover:bg-zinc-100 dark:hover:bg-zinc-800 ${
                              auto.status === 'active'
                                ? 'text-emerald-600 dark:text-emerald-400'
                                : 'text-zinc-500 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100'
                            }`}
                          >
                            <Power className="h-4 w-4" />
                          </button>
                          <Link
                            to={`/automations/${auto.id}/edit`}
                            title="Edit workflow"
                            aria-label={`Edit ${auto.name}`}
                            className="rounded-md p-1.5 text-zinc-500 transition-colors hover:bg-zinc-100 hover:text-zinc-900 dark:text-zinc-400 dark:hover:bg-zinc-800 dark:hover:text-zinc-100"
                          >
                            <Edit3 className="h-4 w-4" />
                          </Link>
                          <button
                            type="button"
                            onClick={() => setPendingDelete(auto)}
                            title="Delete automation"
                            aria-label={`Delete ${auto.name}`}
                            className="rounded-md p-1.5 text-zinc-500 transition-colors hover:bg-rose-50 hover:text-rose-600 dark:text-zinc-400 dark:hover:bg-rose-500/10 dark:hover:text-rose-400"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(pendingDelete)}
        onClose={() => setPendingDelete(null)}
        onConfirm={() => pendingDelete && deleteAutomation(pendingDelete.id)}
        title="Delete automation?"
        description={
          pendingDelete
            ? `Are you sure you want to permanently remove "${pendingDelete.name}"? Existing execution logs remain readable in Execution History.`
            : ''
        }
        confirmLabel="Delete Automation"
      />
    </div>
  );
}
