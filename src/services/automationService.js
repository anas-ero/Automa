import { DEMO_AUTOMATIONS } from '../data/demoData.js';
import { deriveRequiredIntegrations, getTriggerByKey } from '../data/workflowCatalog.js';
import { supabase } from '../lib/supabaseClient.js';
import { databaseService } from './databaseService.js';

const STORAGE_KEY = 'automations';

function mapAutomationFromDb(row, steps = []) {
  return {
    id: row.id,
    workspaceId: row.workspace_id,
    name: row.name,
    description: row.description,
    category: row.category,
    status: row.status,
    triggerType: row.trigger_type,
    triggerLabel: row.trigger_label,
    triggerConfig: row.trigger_config || {},
    requiredIntegrations: row.required_integrations || [],
    estimatedMinutesSaved: row.estimated_minutes_saved || 5,
    lastExecutedAt: row.last_executed_at,
    totalRuns: row.total_runs || 0,
    successfulRuns: row.successful_runs || 0,
    failedRuns: row.failed_runs || 0,
    isDemo: false,
    createdAt: row.created_at,
    steps: steps
      .filter((s) => s.automation_id === row.id)
      .sort((a, b) => a.step_order - b.step_order)
      .map((s) => ({
        id: s.id,
        order: s.step_order,
        type: s.step_type,
        actionKey: s.action_key,
        integrationProvider: s.integration_provider,
        title: s.title,
        config: s.config || {},
      })),
  };
}

export function getMissingIntegrations(automation, integrations = []) {
  const required = automation.requiredIntegrations || [];
  return required.filter((provider) => {
    // Legacy saved workflows may still list webhooks as a connected integration.
    // Incoming webhook triggers are provisioned per automation instead.
    if (automation.triggerType === 'webhook_received' && provider === 'webhooks') return false;
    const record = integrations.find((i) => i.provider === provider);
    return !record || record.status !== 'connected';
  });
}

export const automationService = {
  async list(workspaceId, useRemote = false) {
    if (useRemote && databaseService.isRemoteEnabled() && workspaceId) {
      const { data: rows, error } = await supabase
        .from('automations')
        .select('*')
        .eq('workspace_id', workspaceId)
        .order('created_at', { ascending: false });

      if (!error && rows) {
        const ids = rows.map((r) => r.id);
        let steps = [];
        if (ids.length > 0) {
          const stepsRes = await supabase
            .from('workflow_steps')
            .select('*')
            .in('automation_id', ids);
          if (!stepsRes.error && stepsRes.data) steps = stepsRes.data;
        }
        return rows.map((row) => mapAutomationFromDb(row, steps));
      }
    }

    const stored = databaseService.readLocal(STORAGE_KEY, null);
    if (stored && Array.isArray(stored)) return stored;
    databaseService.writeLocal(STORAGE_KEY, DEMO_AUTOMATIONS);
    return DEMO_AUTOMATIONS;
  },

  async saveAllLocal(automations) {
    databaseService.writeLocal(STORAGE_KEY, automations);
    return automations;
  },

  buildWorkflowRecord(payload, existing = null) {
    const triggerMeta = getTriggerByKey(payload.triggerType);
    const normalizedSteps = (payload.steps || []).map((step, index) => ({
      ...step,
      id: step.id || `step-${Date.now()}-${index}`,
      order: index + 1,
    }));
    const actionSteps = normalizedSteps.filter((s) => s.type !== 'trigger');
    const requiredIntegrations = deriveRequiredIntegrations(payload.triggerType, actionSteps);

    return {
      id: existing?.id || `auto-${Date.now()}`,
      name: payload.name.trim(),
      description: (payload.description || '').trim(),
      category: payload.category || 'Productivity',
      status: payload.status || existing?.status || 'draft',
      triggerType: payload.triggerType,
      triggerLabel: payload.triggerLabel || triggerMeta.label,
      triggerConfig: payload.triggerConfig || {},
      steps: normalizedSteps,
      requiredIntegrations,
      estimatedMinutesSaved: Number(payload.estimatedMinutesSaved) || existing?.estimatedMinutesSaved || 5,
      lastExecutedAt: existing?.lastExecutedAt || null,
      totalRuns: existing?.totalRuns || 0,
      successfulRuns: existing?.successfulRuns || 0,
      failedRuns: existing?.failedRuns || 0,
      isDemo: existing ? Boolean(existing.isDemo) : false,
      createdAt: existing?.createdAt || new Date().toISOString(),
    };
  },

  async createRemote(workspaceId, userId, record) {
    if (!databaseService.isRemoteEnabled() || !workspaceId) return { data: null, error: null };
    const { data, error } = await supabase
      .from('automations')
      .insert({
        workspace_id: workspaceId,
        created_by: userId,
        name: record.name,
        description: record.description,
        category: record.category,
        status: record.status,
        trigger_type: record.triggerType,
        trigger_label: record.triggerLabel,
        trigger_config: record.triggerConfig,
        required_integrations: record.requiredIntegrations,
        estimated_minutes_saved: record.estimatedMinutesSaved,
      })
      .select()
      .single();

    if (error || !data) return { data: null, error };

    if (record.steps?.length) {
      await supabase.from('workflow_steps').insert(
        record.steps.map((s) => ({
          automation_id: data.id,
          step_order: s.order,
          step_type: s.type,
          integration_provider: s.integrationProvider || null,
          title: s.title,
          action_key: s.actionKey,
          config: s.config || {},
        }))
      );
    }

    return { data: mapAutomationFromDb(data, []), error: null };
  },

  async updateRemote(workspaceId, automationId, record) {
    if (!databaseService.isRemoteEnabled() || !workspaceId || !automationId) return { error: null };
    const { error: updateError } = await supabase
      .from('automations')
      .update({
        name: record.name,
        description: record.description,
        category: record.category,
        status: record.status,
        trigger_type: record.triggerType,
        trigger_label: record.triggerLabel,
        trigger_config: record.triggerConfig || {},
        required_integrations: record.requiredIntegrations || [],
        estimated_minutes_saved: record.estimatedMinutesSaved,
      })
      .eq('id', automationId)
      .eq('workspace_id', workspaceId);
    if (updateError) return { error: updateError };

    const { error: deleteError } = await supabase
      .from('workflow_steps')
      .delete()
      .eq('automation_id', automationId);
    if (deleteError) return { error: deleteError };

    if (record.steps?.length) {
      const { error: insertError } = await supabase.from('workflow_steps').insert(
        record.steps.map((step) => ({
          automation_id: automationId,
          step_order: step.order,
          step_type: step.type,
          integration_provider: step.integrationProvider || null,
          title: step.title,
          action_key: step.actionKey,
          config: step.config || {},
        }))
      );
      if (insertError) return { error: insertError };
    }
    return { error: null };
  },

  async deleteRemote(automationId) {
    if (!databaseService.isRemoteEnabled() || !automationId) return { error: null };
    return supabase.from('automations').delete().eq('id', automationId);
  },

  async resetDemoLocal() {
    databaseService.writeLocal(STORAGE_KEY, DEMO_AUTOMATIONS);
    return DEMO_AUTOMATIONS;
  },
};
