import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  Plus,
  Save,
  Trash2,
} from 'lucide-react';
import { useApp } from '../context/AppContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import {
  ACTION_CATALOG,
  INTEGRATION_META,
  TRIGGER_CATALOG,
  WORKFLOW_CATEGORIES,
  deriveRequiredIntegrations,
  getActionByKey,
  getTriggerByKey,
} from '../data/workflowCatalog.js';
import { Button } from '../components/common/Button.jsx';
import { IntegrationIcon } from '../components/common/IntegrationIcon.jsx';
import { StatusIndicator } from '../components/common/StatusIndicator.jsx';
import { webhookService } from '../services/webhookService.js';

export default function WorkflowBuilderPage() {
  const { id } = useParams();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { addToast } = useToast();
  const { automations, templates, integrations, saveAutomation } = useApp();

  const isEditing = Boolean(id);
  const templateId = searchParams.get('template');

  const existing = useMemo(() => (id ? automations.find((a) => a.id === id) : null), [automations, id]);
  const selectedTemplate = useMemo(
    () => (templateId ? templates.find((t) => t.id === templateId) : null),
    [templates, templateId]
  );

  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState(WORKFLOW_CATEGORIES[0]);
  const [status, setStatus] = useState('draft');
  const [estimatedMinutesSaved, setEstimatedMinutesSaved] = useState(5);
  const [triggerKey, setTriggerKey] = useState(TRIGGER_CATALOG[0].key);
  const [triggerConfig, setTriggerConfig] = useState({});
  const [webhookDetails, setWebhookDetails] = useState(null);
  const [webhookLoading, setWebhookLoading] = useState(false);
  const [savedAutomationId, setSavedAutomationId] = useState(id || null);
  const [actionSteps, setActionSteps] = useState([
    {
      id: `action-init-1`,
      actionKey: ACTION_CATALOG[0].key,
      title: ACTION_CATALOG[0].label,
      integrationProvider: ACTION_CATALOG[0].provider,
      config: {},
    },
  ]);

  useEffect(() => {
    if (existing) {
      setName(existing.name);
      setDescription(existing.description || '');
      setCategory(existing.category || WORKFLOW_CATEGORIES[0]);
      setStatus(existing.status === 'active' ? 'active' : 'draft');
      setEstimatedMinutesSaved(existing.estimatedMinutesSaved || 5);
      setTriggerKey(existing.triggerType || TRIGGER_CATALOG[0].key);
      setTriggerConfig(existing.triggerConfig || {});
      const actions = (existing.steps || [])
        .filter((s) => s.type !== 'trigger')
        .map((s) => ({
          id: s.id,
          actionKey: s.actionKey,
          title: s.title,
          integrationProvider: s.integrationProvider,
          config: s.config || {},
        }));
      setActionSteps(actions.length ? actions : []);
    } else if (selectedTemplate) {
      const tplTrigger = selectedTemplate.steps?.find((s) => s.type === 'trigger');
      setName(selectedTemplate.name);
      setDescription(selectedTemplate.description);
      setCategory(selectedTemplate.category);
      setEstimatedMinutesSaved(selectedTemplate.estimatedMinutesSaved || 5);
      setTriggerKey(selectedTemplate.triggerType || TRIGGER_CATALOG[0].key);
      setTriggerConfig(tplTrigger?.config || {});
      setActionSteps(
        (selectedTemplate.steps || [])
          .filter((s) => s.type !== 'trigger')
          .map((s, idx) => ({
            id: `tpl-action-${Date.now()}-${idx}`,
            actionKey: s.actionKey,
            title: s.title,
            integrationProvider: s.integrationProvider,
            config: { ...(s.config || {}) },
          }))
      );
    }
  }, [existing, selectedTemplate]);

  const activeTrigger = getTriggerByKey(triggerKey);
  const requiredProviders = deriveRequiredIntegrations(triggerKey, actionSteps);
  const missingProviders = requiredProviders.filter((provider) => {
    const rec = integrations.find((i) => i.provider === provider);
    return !rec || rec.status !== 'connected';
  });

  const handleAddAction = () => {
    const defaultAction = ACTION_CATALOG[0];
    setActionSteps((prev) => [
      ...prev,
      {
        id: `action-${Date.now()}-${prev.length}`,
        actionKey: defaultAction.key,
        title: defaultAction.label,
        integrationProvider: defaultAction.provider,
        config: {},
      },
    ]);
  };

  const handleRemoveAction = (index) => {
    setActionSteps((prev) => prev.filter((_, idx) => idx !== index));
  };

  const handleMoveAction = (index, direction) => {
    setActionSteps((prev) => {
      const next = [...prev];
      const target = index + direction;
      if (target < 0 || target >= next.length) return prev;
      [next[index], next[target]] = [next[target], next[index]];
      return next;
    });
  };

  const handleActionTypeChange = (index, newKey) => {
    const meta = getActionByKey(newKey);
    setActionSteps((prev) =>
      prev.map((step, idx) =>
        idx === index
          ? {
              ...step,
              actionKey: meta.key,
              title: meta.label,
              integrationProvider: meta.provider,
              config: {},
            }
          : step
      )
    );
  };

  const handleActionParamChange = (index, paramKey, value) => {
    setActionSteps((prev) =>
      prev.map((step, idx) =>
        idx === index
          ? {
              ...step,
              config: { ...(step.config || {}), [paramKey]: value },
            }
          : step
      )
    );
  };

  const handleGenerateWebhook = async (automationId = savedAutomationId || existing?.id) => {
    if (!automationId || String(automationId).startsWith('auto-')) {
      addToast({
        title: 'Save this automation first',
        description: 'A webhook endpoint can only be created after the automation is saved to your Supabase workspace.',
        type: 'warning',
      });
      return;
    }
    setWebhookLoading(true);
    try {
      const result = await webhookService.ensureEndpoint(automationId);
      setWebhookDetails(result);
      addToast({
        title: 'Webhook endpoint ready',
        description: result.secret
          ? 'Copy the URL and signing secret now. The secret is only shown once.'
          : 'The endpoint is ready. Rotate the signing secret if you need to reveal a new one.',
        type: 'success',
      });
    } catch (error) {
      addToast({ title: 'Webhook setup failed', description: error.message, type: 'error' });
    } finally {
      setWebhookLoading(false);
    }
  };

  const handleRotateWebhookSecret = async () => {
    const automationId = savedAutomationId || existing?.id;
    if (!automationId || String(automationId).startsWith('auto-')) return;
    setWebhookLoading(true);
    try {
      const result = await webhookService.rotateSecret(automationId);
      setWebhookDetails(result);
      addToast({
        title: 'Webhook secret rotated',
        description: 'The previous secret is now invalid. Update the sending app with this new secret.',
        type: 'success',
      });
    } catch (error) {
      addToast({ title: 'Secret rotation failed', description: error.message, type: 'error' });
    } finally {
      setWebhookLoading(false);
    }
  };

  const copyWebhookValue = async (value, label) => {
    try {
      await navigator.clipboard.writeText(value);
      addToast({ title: `${label} copied`, description: 'Ready to paste into your sending app.', type: 'success' });
    } catch {
      addToast({ title: 'Copy failed', description: 'Select the value and copy it manually.', type: 'warning' });
    }
  };

  useEffect(() => {
    if (existing?.id) setSavedAutomationId(existing.id);
  }, [existing?.id]);

  useEffect(() => {
    if (existing && triggerKey === 'webhook_received' && !existing.isDemo) {
      let mounted = true;
      webhookService.ensureEndpoint(existing.id)
        .then((result) => { if (mounted) setWebhookDetails(result); })
        .catch(() => { if (mounted) setWebhookDetails(null); });
      return () => { mounted = false; };
    }
    setWebhookDetails(null);
    return undefined;
  }, [existing?.id, triggerKey]);

  const handleSubmit = async (desiredStatus) => {
    if (!name.trim()) {
      addToast({
        title: 'Workflow name required',
        description: 'Enter a clear name before saving your workflow.',
        type: 'error',
      });
      return;
    }

    if (actionSteps.length === 0) {
      addToast({
        title: 'Add at least one action',
        description: 'A workflow needs a trigger followed by at least one action step.',
        type: 'error',
      });
      return;
    }

    const compiledSteps = [
      {
        id: `step-trigger-${Date.now()}`,
        order: 1,
        type: 'trigger',
        actionKey: activeTrigger.key,
        integrationProvider: activeTrigger.provider,
        title: activeTrigger.label,
        config: triggerConfig,
      },
      ...actionSteps.map((step, index) => ({
        id: step.id,
        order: index + 2,
        type: 'action',
        actionKey: step.actionKey,
        integrationProvider: step.integrationProvider,
        title: step.title || getActionByKey(step.actionKey).label,
        config: step.config || {},
      })),
    ];

    const savedRecord = await saveAutomation(
      {
        name,
        description,
        category,
        status: desiredStatus,
        triggerType: activeTrigger.key,
        triggerLabel: activeTrigger.label,
        triggerConfig,
        estimatedMinutesSaved,
        steps: compiledSteps,
      },
      savedAutomationId || existing?.id || null
    );

    if (savedRecord?.id) setSavedAutomationId(savedRecord.id);

    if (activeTrigger.key === 'webhook_received') {
      setStatus(savedRecord?.status || desiredStatus);
      await handleGenerateWebhook(savedRecord?.id);
      return;
    }

    navigate('/automations');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <Link
            to="/automations"
            className="mb-2 inline-flex items-center gap-1.5 text-xs font-medium text-zinc-500 transition-colors hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to Automations
          </Link>
          <h2 className="font-display text-2xl font-semibold tracking-tight text-zinc-900 dark:text-zinc-100">
            {isEditing ? `Edit: ${existing?.name || 'Workflow'}` : selectedTemplate ? `Use Template: ${selectedTemplate.name}` : 'Create Workflow'}
          </h2>
          <p className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">
            Guided step-by-step builder: define metadata, configure your trigger, and chain actions cleanly.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <Button variant="secondary" onClick={() => handleSubmit('draft')}>
            <Save className="h-4 w-4" />
            Save Draft
          </Button>
          <Button onClick={() => handleSubmit('active')}>
            Save &amp; Activate
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Left: Guided steps */}
        <div className="space-y-0 lg:col-span-2">
          {/* Step 1: Workflow Details */}
          <section className="rounded-xl border border-zinc-200 bg-white p-5 sm:p-6 dark:border-[#27272A] dark:bg-[#18181B]">
            <div className="mb-4 flex items-center justify-between gap-2">
              <div>
                <p className="text-xs font-medium text-[#8B5CF6]">Step 01</p>
                <h3 className="mt-0.5 font-display text-base font-semibold text-zinc-900 dark:text-zinc-100">
                  Workflow details
                </h3>
              </div>
              <StatusIndicator status={status} />
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label
                  htmlFor="wf-name"
                  className="mb-1.5 block text-xs font-medium text-zinc-700 dark:text-zinc-300"
                >
                  Workflow name
                </label>
                <input
                  id="wf-name"
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g., New Lead Follow-up"
                  className="w-full rounded-lg border focus:text-black border-zinc-200 bg-zinc-50 px-3.5 py-2 text-sm text-zinc-900 placeholder:text-zinc-400 focus:border-[#8B5CF6] focus:bg-white focus:text-black focus:outline-none dark:border-[#27272A] dark:bg-[#09090B] dark:text-zinc-100 dark:placeholder:text-zinc-500"
                />
              </div>

              <div className="sm:col-span-2">
                <label
                  htmlFor="wf-desc"
                  className="mb-1.5 block text-xs font-medium text-zinc-700 dark:text-zinc-300"
                >
                  Description
                </label>
                <textarea
                  id="wf-desc"
                  rows={2}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Briefly describe what this automation accomplishes..."
                  className="w-full focus:text-black rounded-lg border border-zinc-200 bg-zinc-50 px-3.5 py-2 text-sm text-zinc-900 placeholder:text-zinc-400 focus:border-[#8B5CF6] focus:bg-white focus:outline-none dark:border-[#27272A] dark:bg-[#09090B] dark:text-zinc-100 dark:placeholder:text-zinc-500"
                />
              </div>

              <div>
                <label
                  htmlFor="wf-category"
                  className="mb-1.5 block text-xs font-medium text-zinc-700 dark:text-zinc-300"
                >
                  Category
                </label>
                <select
                  id="wf-category"
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="w-full rounded-lg border border-zinc-200 bg-zinc-50 px-3.5 py-2 text-sm text-zinc-900 focus:border-[#8B5CF6] focus:outline-none dark:border-[#27272A] dark:bg-[#09090B] dark:text-zinc-100"
                >
                  {WORKFLOW_CATEGORIES.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label
                  htmlFor="wf-minutes"
                  className="mb-1.5 block text-xs font-medium text-zinc-700 dark:text-zinc-300"
                >
                  Estimated minutes saved per run
                </label>
                <input
                  id="wf-minutes"
                  type="number"
                  min={1}
                  max={240}
                  value={estimatedMinutesSaved}
                  onChange={(e) => setEstimatedMinutesSaved(Number(e.target.value) || 1)}
                  className="w-full rounded-lg border border-zinc-200  bg-zinc-50 px-3.5 py-2 font-mono text-sm text-zinc-900 tabular-nums focus:border-[#8B5CF6] focus:outline-none dark:border-[#27272A] dark:bg-[#09090B] dark:text-zinc-100"
                />
              </div>
            </div>
          </section>

          {/* Visual connector */}
          <div className="flex justify-center py-2" aria-hidden="true">
            <div className="h-6 w-px bg-zinc-300 dark:bg-[#27272A]" />
          </div>

          {/* Step 2: Trigger */}
          <section className="rounded-xl border border-zinc-200 bg-white p-5 sm:p-6 dark:border-[#27272A] dark:bg-[#18181B]">
            <div className="mb-4 flex items-start justify-between gap-3">
              <div>
                <p className="text-xs font-medium text-[#3B82F6]">Step 02 · Trigger</p>
                <h3 className="mt-0.5 font-display text-base font-semibold text-zinc-900 dark:text-zinc-100">
                  When this happens
                </h3>
              </div>
              {activeTrigger.provider && <IntegrationIcon provider={activeTrigger.provider} />}
            </div>

            <div className="space-y-4">
              <div>
                <label
                  htmlFor="wf-trigger"
                  className="mb-1.5 block text-xs font-medium text-zinc-700 dark:text-zinc-300"
                >
                  Trigger event
                </label>
                <select
                  id="wf-trigger"
                  value={triggerKey}
                  onChange={(e) => {
                    setTriggerKey(e.target.value);
                    setTriggerConfig({});
                  }}
                  className="w-full rounded-lg border border-zinc-200 bg-zinc-50 px-3.5 py-2 text-sm text-zinc-900 focus:border-[#8B5CF6] focus:outline-none dark:border-[#27272A] dark:bg-[#09090B] dark:text-zinc-100"
                >
                  {TRIGGER_CATALOG.map((item) => (
                    <option key={item.key} value={item.key}>
                      {item.label}
                    </option>
                  ))}
                </select>
                <p className="mt-1.5 text-xs text-zinc-500 dark:text-zinc-400">
                  {activeTrigger.description}
                </p>
              </div>

              {activeTrigger.params.length > 0 && (
                <div className="grid grid-cols-1 gap-4 border-t border-zinc-200 pt-4 sm:grid-cols-2 dark:border-[#27272A]">
                  {activeTrigger.params.map((param) => (
                    <div key={param.key}>
                      <label className="mb-1.5 block text-xs font-medium text-zinc-700 dark:text-zinc-300">
                        {param.label}
                      </label>
                      {param.type === 'select' ? (
                        <select
                          value={triggerConfig[param.key] || param.options[0]}
                          onChange={(e) =>
                            setTriggerConfig((prev) => ({ ...prev, [param.key]: e.target.value }))
                          }
                          className="w-full rounded-lg border focus:text-black border-zinc-200 bg-zinc-50 px-3 py-2 text-sm text-zinc-900 focus:border-[#8B5CF6] focus:outline-none dark:border-[#27272A] dark:bg-[#09090B] dark:text-zinc-100"
                        >
                          {param.options.map((opt) => (
                            <option key={opt} value={opt}>
                              {opt}
                            </option>
                          ))}
                        </select>
                      ) : (
                        <input
                          type="text"
                          value={triggerConfig[param.key] || ''}
                          onChange={(e) =>
                            setTriggerConfig((prev) => ({ ...prev, [param.key]: e.target.value }))
                          }
                          placeholder={param.placeholder}
                          className="w-full rounded-lg border border-zinc-200 bg-zinc-50 px-3 py-2 text-sm text-zinc-900 placeholder:text-zinc-400 focus:border-[#8B5CF6] focus:outline-none dark:border-[#27272A] dark:bg-[#09090B] dark:text-zinc-100 dark:placeholder:text-zinc-500"
                        />
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </section>

          {triggerKey === 'webhook_received' && (
            <section className="mt-5 rounded-xl border border-blue-200 bg-blue-50/60 p-5 dark:border-blue-900/60 dark:bg-blue-950/20">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h3 className="font-display text-base font-semibold text-zinc-900 dark:text-zinc-100">
                    Your incoming webhook
                  </h3>
                  <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">
                    Save the automation to generate a unique URL. Send a JSON POST request to this endpoint.
                  </p>
                </div>
                <Button variant="secondary" onClick={() => handleGenerateWebhook()} disabled={webhookLoading}>
                  {webhookLoading ? 'Working…' : webhookDetails?.url ? 'Refresh endpoint' : 'Generate endpoint'}
                </Button>
              </div>

              {webhookDetails?.url && (
                <div className="mt-4 space-y-3">
                  <div>
                    <label className="mb-1 block text-xs font-medium text-zinc-700 dark:text-zinc-300">Webhook URL</label>
                    <div className="flex gap-2">
                      <input readOnly value={webhookDetails.url} className="min-w-0 flex-1 rounded-lg border border-zinc-200 bg-white px-3 py-2 font-mono text-xs text-zinc-800 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100" />
                      <Button variant="secondary" onClick={() => copyWebhookValue(webhookDetails.url, 'Webhook URL')}>Copy</Button>
                    </div>
                  </div>
                  {webhookDetails.secret ? (
                    <div>
                      <label className="mb-1 block text-xs font-medium text-zinc-700 dark:text-zinc-300">Signing secret — shown once</label>
                      <div className="flex gap-2">
                        <input readOnly type="password" value={webhookDetails.secret} className="min-w-0 flex-1 rounded-lg border border-zinc-200 bg-white px-3 py-2 font-mono text-xs text-zinc-800 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100" />
                        <Button variant="secondary" onClick={() => copyWebhookValue(webhookDetails.secret, 'Signing secret')}>Copy</Button>
                      </div>
                      <p className="mt-1 text-xs text-amber-700 dark:text-amber-400">Store this securely in the app that sends requests. Automa stores only its hash.</p>
                    </div>
                  ) : (
                    <p className="text-xs text-zinc-600 dark:text-zinc-400">The existing secret is not retrievable. Rotate it to create and reveal a new secret.</p>
                  )}
                  <div className="rounded-lg bg-white/80 p-3 text-xs text-zinc-600 dark:bg-zinc-900/70 dark:text-zinc-300">
                    Send headers <code>X-Automa-Secret</code>, <code>X-Automa-Timestamp</code>, <code>X-Automa-Request-Id</code>, and <code>X-Automa-Signature</code> (<code>sha256=HMAC_SHA256(secret, timestamp + "." + requestId + "." + rawBody)</code>).
                  </div>
                  <Button variant="secondary" onClick={handleRotateWebhookSecret} disabled={webhookLoading}>
                    Rotate signing secret
                  </Button>
                </div>
              )}
            </section>
          )}

          {/* Action steps chain */}
          {actionSteps.map((step, index) => {
            const actionMeta = getActionByKey(step.actionKey);
            return (
              <div key={step.id}>
                <div className="flex justify-center py-2" aria-hidden="true">
                  <div className="h-6 w-px bg-zinc-300 dark:bg-[#27272A]" />
                </div>

                <section className="rounded-xl border border-zinc-200 bg-white p-5 sm:p-6 dark:border-[#27272A] dark:bg-[#18181B]">
                  <div className="mb-4 flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <IntegrationIcon provider={actionMeta.provider} />
                      <div>
                        <p className="text-xs font-medium text-[#8B5CF6]">
                          Step {String(index + 3).padStart(2, '0')} · Action
                        </p>
                        <h3 className="mt-0.5 font-display text-base font-semibold text-zinc-900 dark:text-zinc-100">
                          {step.title || actionMeta.label}
                        </h3>
                      </div>
                    </div>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        disabled={index === 0}
                        onClick={() => handleMoveAction(index, -1)}
                        aria-label="Move step up"
                        className="rounded-md p-1.5 text-zinc-400 hover:bg-zinc-100 hover:text-zinc-900 disabled:opacity-30 dark:hover:bg-zinc-800 dark:hover:text-zinc-100"
                      >
                        <ArrowUp className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        disabled={index === actionSteps.length - 1}
                        onClick={() => handleMoveAction(index, 1)}
                        aria-label="Move step down"
                        className="rounded-md p-1.5 text-zinc-400 hover:bg-zinc-100 hover:text-zinc-900 disabled:opacity-30 dark:hover:bg-zinc-800 dark:hover:text-zinc-100"
                      >
                        <ArrowDown className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleRemoveAction(index)}
                        aria-label="Remove action step"
                        className="rounded-md p-1.5 text-zinc-400 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-500/10 dark:hover:text-rose-400"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>

                  <div className="space-y-4">
                    <div>
                      <label className="mb-1.5 block text-xs font-medium text-zinc-700 dark:text-zinc-300">
                        Action type
                      </label>
                      <select
                        value={step.actionKey}
                        onChange={(e) => handleActionTypeChange(index, e.target.value)}
                        className="w-full rounded-lg border border-zinc-200 bg-zinc-50 px-3.5 py-2 text-sm text-zinc-900 focus:border-[#8B5CF6] focus:outline-none dark:border-[#27272A] dark:bg-[#09090B] dark:text-zinc-100"
                      >
                        {ACTION_CATALOG.map((item) => (
                          <option key={item.key} value={item.key}>
                            {item.label}
                          </option>
                        ))}
                      </select>
                      <p className="mt-1.5 text-xs text-zinc-500 dark:text-zinc-400">
                        {actionMeta.description}
                      </p>
                    </div>

                    <div className="grid grid-cols-1 gap-4 border-t border-zinc-200 pt-4 sm:grid-cols-2 dark:border-[#27272A]">
                      {actionMeta.params.map((param) => (
                        <div key={param.key} className={param.type === 'textarea' ? 'sm:col-span-2' : ''}>
                          <label className="mb-1.5 block text-xs font-medium text-zinc-700 dark:text-zinc-300">
                            {param.label}
                          </label>
                          {param.type === 'textarea' ? (
                            <textarea
                              rows={3}
                              value={step.config?.[param.key] || ''}
                              onChange={(e) => handleActionParamChange(index, param.key, e.target.value)}
                              placeholder={param.placeholder}
                              className="w-full rounded-lg border border-zinc-200 bg-zinc-50 px-3 py-2 text-sm text-zinc-900 placeholder:text-zinc-400 focus:border-[#8B5CF6] focus:outline-none dark:border-[#27272A] dark:bg-[#09090B] dark:text-zinc-100 dark:placeholder:text-zinc-500"
                            />
                          ) : param.type === 'select' ? (
                            <select
                              value={step.config?.[param.key] || param.options[0]}
                              onChange={(e) => handleActionParamChange(index, param.key, e.target.value)}
                              className="w-full rounded-lg border border-zinc-200 bg-zinc-50 px-3 py-2 text-sm text-zinc-900 focus:border-[#8B5CF6] focus:outline-none dark:border-[#27272A] dark:bg-[#09090B] dark:text-zinc-100"
                            >
                              {param.options.map((opt) => (
                                <option key={opt} value={opt}>
                                  {opt}
                                </option>
                              ))}
                            </select>
                          ) : (
                            <input
                              type="text"
                              value={step.config?.[param.key] || ''}
                              onChange={(e) => handleActionParamChange(index, param.key, e.target.value)}
                              placeholder={param.placeholder}
                              className="w-full rounded-lg border border-zinc-200 bg-zinc-50 px-3 py-2 text-sm text-zinc-900 placeholder:text-zinc-400 focus:border-[#8B5CF6] focus:outline-none dark:border-[#27272A] dark:bg-[#09090B] dark:text-zinc-100 dark:placeholder:text-zinc-500"
                            />
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                </section>
              </div>
            );
          })}

          <div className="flex justify-center pt-5">
            <Button variant="secondary" onClick={handleAddAction}>
              <Plus className="h-4 w-4" />
              Add Action Step
            </Button>
          </div>
        </div>

        {/* Right: Workflow summary & integration readiness */}
        <aside className="space-y-4">
          <div className="rounded-xl border border-zinc-200 bg-white p-5 dark:border-[#27272A] dark:bg-[#18181B]">
            <h3 className="font-display text-sm font-semibold text-zinc-900 dark:text-zinc-100">
              Workflow outline
            </h3>
            <ol className="mt-4 space-y-3 border-t border-zinc-200 pt-4 text-xs dark:border-[#27272A]">
              <li className="flex items-start gap-2.5">
                <span className="font-mono text-zinc-400 tabular-nums">01</span>
                <div>
                  <p className="font-medium text-zinc-900 dark:text-zinc-100">{activeTrigger.label}</p>
                  <p className="text-zinc-500 dark:text-zinc-400">Trigger</p>
                </div>
              </li>
              {actionSteps.map((step, index) => (
                <li key={step.id} className="flex items-start gap-2.5">
                  <span className="font-mono text-zinc-400 tabular-nums">
                    {String(index + 2).padStart(2, '0')}
                  </span>
                  <div>
                    <p className="font-medium text-zinc-900 dark:text-zinc-100">
                      {step.title || getActionByKey(step.actionKey).label}
                    </p>
                    <p className="text-zinc-500 dark:text-zinc-400">Action</p>
                  </div>
                </li>
              ))}
            </ol>
          </div>

          <div className="rounded-xl border border-zinc-200 bg-white p-5 dark:border-[#27272A] dark:bg-[#18181B]">
            <h3 className="font-display text-sm font-semibold text-zinc-900 dark:text-zinc-100">
              Required integrations
            </h3>
            {requiredProviders.length === 0 ? (
              <p className="mt-3 text-xs text-zinc-500 dark:text-zinc-400">
                No external services required for this configuration.
              </p>
            ) : (
              <div className="mt-3 divide-y divide-zinc-200 dark:divide-[#27272A]">
                {requiredProviders.map((provider) => {
                  const rec = integrations.find((i) => i.provider === provider);
                  return (
                    <div key={provider} className="flex items-center justify-between gap-2 py-2.5">
                      <div className="flex items-center gap-2.5">
                        <IntegrationIcon provider={provider} size="sm" />
                        <span className="text-xs font-medium text-zinc-900 dark:text-zinc-100">
                          {INTEGRATION_META[provider]?.name || provider}
                        </span>
                      </div>
                      <StatusIndicator status={rec?.status || 'not_connected'} />
                    </div>
                  );
                })}
              </div>
            )}

            {missingProviders.length > 0 && (
              <div className="mt-4 rounded-lg border border-amber-500/25 bg-amber-500/8 p-3">
                <div className="flex items-start gap-2">
                  <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-500" />
                  <p className="text-xs leading-relaxed text-amber-800 dark:text-amber-300">
                    Saving &amp; activating will set this workflow to <strong>Connection required</strong> until all required integrations are authorized.
                  </p>
                </div>
                <Link
                  to="/integrations"
                  className="mt-2 inline-block text-xs font-medium text-amber-700 underline underline-offset-2 dark:text-amber-300"
                >
                  Open Integrations
                </Link>
              </div>
            )}
          </div>
        </aside>
      </div>
    </div>
  );
}
