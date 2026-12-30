export function formatRelativeTime(isoString) {
  if (!isoString) return 'Never';
  const date = new Date(isoString);
  const diffMs = Date.now() - date.getTime();
  const minutes = Math.floor(diffMs / 60000);
  if (minutes < 1) return 'Just now';
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days < 30) return `${days}d ago`;
  return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

export function formatDateTime(isoString) {
  if (!isoString) return '—';
  const date = new Date(isoString);
  return date.toLocaleString('en-US', {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function formatDuration(durationMs) {
  if (durationMs === null || durationMs === undefined) return 'In progress';
  if (durationMs < 1000) return `${durationMs} ms`;
  return `${(durationMs / 1000).toFixed(2)} s`;
}

export function computeSuccessRate(successful = 0, total = 0) {
  if (!total) return 0;
  return Math.round((successful / total) * 1000) / 10;
}

export function formatTimeSaved(automations = []) {
  const totalMinutes = automations.reduce((sum, a) => {
    return sum + (a.successfulRuns || 0) * (a.estimatedMinutesSaved || 5);
  }, 0);
  const hours = Math.floor(totalMinutes / 60);
  return hours >= 1 ? `${hours.toLocaleString()} hrs` : `${totalMinutes} min`;
}

export function exportExecutionsToCsv(executions = []) {
  const headers = ['ID', 'Automation', 'Status', 'Started At', 'Duration (ms)', 'Error'];
  const rows = executions.map((ex) => [
    ex.id,
    `"${String(ex.automationName || '').replace(/"/g, '""')}"`,
    ex.status,
    ex.startedAt || '',
    ex.durationMs ?? '',
    `"${String(ex.errorMessage || '').replace(/"/g, '""')}"`,
  ]);
  const csv = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', `flowkit-executions-${new Date().toISOString().slice(0, 10)}.csv`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
