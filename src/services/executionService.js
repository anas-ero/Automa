import { DEMO_EXECUTIONS } from '../data/demoData.js';
import { supabase } from '../lib/supabaseClient.js';
import { databaseService } from './databaseService.js';

const STORAGE_KEY = 'executions';

function mapExecutionFromDb(row) {
  return {
    id: row.id,
    workspaceId: row.workspace_id,
    automationId: row.automation_id,
    automationName: row.automation_name,
    status: row.status,
    startedAt: row.started_at,
    completedAt: row.completed_at,
    durationMs: row.duration_ms,
    errorMessage: row.error_message,
    errorDetails: row.error_details,
    stepLogs: row.step_logs || [],
    isDemo: false,
  };
}

export const executionService = {
  async list(workspaceId, useRemote = false) {
    if (useRemote && databaseService.isRemoteEnabled() && workspaceId) {
      const { data, error } = await supabase
        .from('executions')
        .select('*')
        .eq('workspace_id', workspaceId)
        .order('started_at', { ascending: false })
        .limit(100);
      if (!error && data) {
        return data.map(mapExecutionFromDb);
      }
    }

    const stored = databaseService.readLocal(STORAGE_KEY, null);
    if (stored && Array.isArray(stored)) return stored;
    databaseService.writeLocal(STORAGE_KEY, DEMO_EXECUTIONS);
    return DEMO_EXECUTIONS;
  },

  saveAllLocal(executions) {
    databaseService.writeLocal(STORAGE_KEY, executions);
    return executions;
  },

  async recordBlockedAttempt(automation, missingIntegrationNames) {
    return {
      id: `exec-blocked-${Date.now()}`,
      automationId: automation.id,
      automationName: automation.name,
      status: 'failed',
      startedAt: new Date().toISOString(),
      durationMs: 120,
      errorMessage: `Connection required: ${missingIntegrationNames.join(', ')}`,
      errorDetails: `Run stopped before execution because the following required integrations are not connected: ${missingIntegrationNames.join(
        ', '
      )}. FlowKit never simulates a successful run without verified integration credentials.`,
      isDemo: false,
      stepLogs: [
        {
          step: 'Pre-flight integration verification',
          status: 'failed',
          durationMs: 120,
          note: `Missing verified connection for: ${missingIntegrationNames.join(', ')}`,
        },
      ],
    };
  },

  async resetDemoLocal() {
    databaseService.writeLocal(STORAGE_KEY, DEMO_EXECUTIONS);
    return DEMO_EXECUTIONS;
  },
};
