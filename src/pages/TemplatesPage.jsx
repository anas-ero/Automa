import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowRight, Search } from 'lucide-react';
import { useApp } from '../context/AppContext.jsx';
import { INTEGRATION_META, WORKFLOW_CATEGORIES } from '../data/workflowCatalog.js';
import { Button } from '../components/common/Button.jsx';
import { EmptyState } from '../components/common/EmptyState.jsx';
import { IntegrationIcon } from '../components/common/IntegrationIcon.jsx';

export default function TemplatesPage() {
  const navigate = useNavigate();
  const { templates } = useApp();
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [query, setQuery] = useState('');

  const categories = ['All', ...WORKFLOW_CATEGORIES];

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return templates.filter((tpl) => {
      if (selectedCategory !== 'All' && tpl.category !== selectedCategory) return false;
      if (!q) return true;
      return (
        tpl.name.toLowerCase().includes(q) ||
        tpl.description.toLowerCase().includes(q) ||
        tpl.category.toLowerCase().includes(q)
      );
    });
  }, [templates, selectedCategory, query]);

  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-display text-2xl font-semibold tracking-tight text-zinc-900 dark:text-zinc-100">
          Templates
        </h2>
        <p className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">
          Launch pre-structured business workflows and customize triggers, messages, and destination sheets.
        </p>
      </div>

      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap items-center gap-1 rounded-lg border border-zinc-200 bg-zinc-100/80 p-1 dark:border-[#27272A] dark:bg-[#18181B]">
          {categories.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setSelectedCategory(cat)}
              className={`rounded-md px-3 py-1.5 text-xs font-medium whitespace-nowrap transition-colors ${
                selectedCategory === cat
                  ? 'bg-white text-zinc-900 shadow-sm dark:bg-zinc-800 dark:text-zinc-100'
                  : 'text-zinc-600 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        <div className="relative w-full lg:w-64">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search templates..."
            className="w-full rounded-lg border border-zinc-200 bg-white py-2 pl-9 pr-3 text-sm text-zinc-900 placeholder:text-zinc-400 focus:border-[#8B5CF6] focus:outline-none dark:border-[#27272A] dark:bg-[#18181B] dark:text-zinc-100 dark:placeholder:text-zinc-500"
          />
        </div>
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          title="No matching templates"
          description="Try selecting another category or clearing your search query."
          action={
            <Button
              variant="secondary"
              onClick={() => {
                setSelectedCategory('All');
                setQuery('');
              }}
            >
              Reset Filters
            </Button>
          }
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {filtered.map((tpl) => (
            <article
              key={tpl.id}
              className="flex flex-col justify-between rounded-xl border border-zinc-200 bg-white p-5 transition-colors hover:border-zinc-300 dark:border-[#27272A] dark:bg-[#18181B] dark:hover:border-zinc-700"
            >
              <div>
                <p className="text-xs text-zinc-500 dark:text-zinc-400">
                  <span>{tpl.category}</span>
                  <span className="mx-1.5" aria-hidden="true">·</span>
                  <span className="font-mono tabular-nums">{tpl.steps.length} steps</span>
                  <span className="mx-1.5" aria-hidden="true">·</span>
                  <span>~{tpl.estimatedMinutesSaved} min saved/run</span>
                </p>

                <h3 className="mt-2 font-display text-base font-semibold text-zinc-900 dark:text-zinc-100">
                  {tpl.name}
                </h3>

                <p className="mt-1.5 text-sm leading-relaxed text-zinc-500 dark:text-zinc-400">
                  {tpl.description}
                </p>
              </div>

              <div className="mt-5 border-t border-zinc-200 pt-4 dark:border-[#27272A]">
                <p className="mb-2 text-[11px] font-medium text-zinc-500 dark:text-zinc-400">
                  Required integrations
                </p>
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-1.5">
                    {tpl.requiredIntegrations.map((provider) => (
                      <div key={provider} title={INTEGRATION_META[provider]?.name || provider}>
                        <IntegrationIcon provider={provider} size="sm" />
                      </div>
                    ))}
                  </div>
                  <Button
                    size="sm"
                    onClick={() => navigate(`/automations/new?template=${tpl.id}`)}
                  >
                    Use Template
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Button>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
