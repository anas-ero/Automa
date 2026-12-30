import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  FileEdit,
  Link2Off,
  Loader2,
  PauseCircle,
  XCircle,
} from 'lucide-react';

const STATUS_MAP = {
  active: {
    label: 'Active',
    color: 'text-emerald-600 dark:text-emerald-400',
    Icon: CheckCircle2,
  },
  successful: {
    label: 'Successful',
    color: 'text-emerald-600 dark:text-emerald-400',
    Icon: CheckCircle2,
  },
  paused: {
    label: 'Paused',
    color: 'text-zinc-500 dark:text-zinc-400',
    Icon: PauseCircle,
  },
  draft: {
    label: 'Draft',
    color: 'text-zinc-500 dark:text-zinc-400',
    Icon: FileEdit,
  },
  failed: {
    label: 'Failed',
    color: 'text-rose-600 dark:text-rose-400',
    Icon: XCircle,
  },
  running: {
    label: 'Running',
    color: 'text-blue-600 dark:text-blue-400',
    Icon: Loader2,
    spin: true,
  },
  connection_required: {
    label: 'Connection required',
    color: 'text-amber-600 dark:text-amber-400',
    Icon: AlertTriangle,
  },
  pending_verification: {
    label: 'Pending verification',
    color: 'text-blue-600 dark:text-blue-400',
    Icon: Clock,
  },
  not_connected: {
    label: 'Not connected',
    color: 'text-zinc-500 dark:text-zinc-400',
    Icon: Link2Off,
  },
  connected: {
    label: 'Connected',
    color: 'text-emerald-600 dark:text-emerald-400',
    Icon: CheckCircle2,
  },
};

// Clean unboxed icon + text label (zero pill capsules, accessible beyond hue alone).
export function StatusIndicator({ status, className = '' }) {
  const config = STATUS_MAP[status] || {
    label: status || 'Unknown',
    color: 'text-zinc-500 dark:text-zinc-400',
    Icon: Clock,
  };
  const Icon = config.Icon;

  return (
    <span className={`inline-flex items-center gap-1.5 text-xs font-medium whitespace-nowrap ${config.color} ${className}`}>
      <Icon className={`h-3.5 w-3.5 shrink-0 ${config.spin ? 'animate-spin' : ''}`} />
      <span>{config.label}</span>
    </span>
  );
}
