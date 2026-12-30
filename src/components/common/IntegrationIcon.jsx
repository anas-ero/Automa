import {
  Calendar,
  FileSpreadsheet,
  Mail,
  MessageSquare,
  Send,
  Webhook,
} from 'lucide-react';

const ICON_CONFIG = {
  gmail: {
    Icon: Mail,
    color: 'text-rose-500',
    surface: 'bg-rose-500/10 border-rose-500/20',
    label: 'Gmail',
  },
  google_sheets: {
    Icon: FileSpreadsheet,
    color: 'text-emerald-500',
    surface: 'bg-emerald-500/10 border-emerald-500/20',
    label: 'Google Sheets',
  },
  google_calendar: {
    Icon: Calendar,
    color: 'text-blue-500',
    surface: 'bg-blue-500/10 border-blue-500/20',
    label: 'Google Calendar',
  },
  slack: {
    Icon: MessageSquare,
    color: 'text-violet-500',
    surface: 'bg-violet-500/10 border-violet-500/20',
    label: 'Slack',
  },
  webhooks: {
    Icon: Webhook,
    color: 'text-amber-500',
    surface: 'bg-amber-500/10 border-amber-500/20',
    label: 'Webhooks',
  },
  telegram: {
    Icon: Send,
    color: 'text-sky-500',
    surface: 'bg-sky-500/10 border-sky-500/20',
    label: 'Telegram',
  },
};

export function IntegrationIcon({ provider, size = 'md' }) {
  const entry = ICON_CONFIG[provider] || {
    Icon: Webhook,
    color: 'text-zinc-400',
    surface: 'bg-zinc-500/10 border-zinc-500/20',
    label: provider || 'Integration',
  };
  const Icon = entry.Icon;
  const dims = size === 'sm' ? 'h-7 w-7' : size === 'lg' ? 'h-11 w-11' : 'h-9 w-9';
  const iconDims = size === 'sm' ? 'h-3.5 w-3.5' : size === 'lg' ? 'h-5 w-5' : 'h-4 w-4';

  return (
    <div
      className={`inline-flex shrink-0 items-center justify-center rounded-lg border ${entry.surface} ${entry.color} ${dims}`}
      title={entry.label}
    >
      <Icon className={iconDims} />
    </div>
  );
}
