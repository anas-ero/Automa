import { NavLink } from 'react-router-dom';
import {
  BookOpen,
  History,
  LayoutDashboard,
  LayoutTemplate,
  Plug,
  Settings,
  Workflow,
  X,
} from 'lucide-react';
import { useApp } from '../../context/AppContext.jsx';

const PRIMARY_NAV = [
  { to: '/', label: 'Dashboard', Icon: LayoutDashboard, end: true },
  { to: '/automations', label: 'Automations', Icon: Workflow },
  { to: '/templates', label: 'Templates', Icon: LayoutTemplate },
  { to: '/integrations', label: 'Integrations', Icon: Plug },
  { to: '/history', label: 'Execution History', Icon: History },
];

const SECONDARY_NAV = [
  { to: '/settings', label: 'Settings', Icon: Settings },
  { to: '/help', label: 'Help Center', Icon: BookOpen },
];

function FlowKitMark() {
  return (
    <svg
      width="24"
      height="24"
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
      className="shrink-0"
    >
      <rect width="24" height="24" rx="6" fill="#8B5CF6" />
      <path
        d="M7 8.5H13.5C15.1569 8.5 16.5 9.84315 16.5 11.5V12.5"
        stroke="white"
        strokeWidth="2"
        strokeLinecap="round"
      />
      <path
        d="M17 15.5H10.5C8.84315 15.5 7.5 14.1569 7.5 12.5V11.5"
        stroke="white"
        strokeWidth="2"
        strokeLinecap="round"
      />
      <circle cx="16.5" cy="15.5" r="1.5" fill="white" />
      <circle cx="7.5" cy="8.5" r="1.5" fill="white" />
    </svg>
  );
}

export function Sidebar({ mobileOpen, onClose }) {
  const { workspace, isSupabaseEnabled, session } = useApp();

  const renderLink = ({ to, label, Icon, end }) => (
    <NavLink
      key={to}
      to={to}
      end={end}
      onClick={onClose}
      className={({ isActive }) =>
        `group flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium whitespace-nowrap transition-colors duration-150 ${
          isActive
            ? 'bg-violet-500/12 text-violet-700 dark:bg-[#8B5CF6]/15 dark:text-violet-300'
            : 'text-zinc-600 hover:bg-zinc-100 hover:text-zinc-900 dark:text-zinc-400 dark:hover:bg-zinc-800/60 dark:hover:text-zinc-100'
        }`
      }
    >
      <Icon className="h-4 w-4 shrink-0" />
      <span className="truncate">{label}</span>
    </NavLink>
  );

  const sidebarContent = (
    <div className="flex h-full flex-col border-r border-zinc-200 bg-white dark:border-[#27272A] dark:bg-[#0D0D10]">
      <div className="flex h-16 items-center justify-between border-b border-zinc-200 px-5 dark:border-[#27272A]">
        <NavLink to="/" onClick={onClose} className="flex items-center gap-2.5 whitespace-nowrap">
          <FlowKitMark />
          <span className="font-display text-base font-bold tracking-tight text-zinc-900 dark:text-zinc-100">
            FlowKit
          </span>
        </NavLink>
        <button
          type="button"
          onClick={onClose}
          className="rounded-md p-1.5 text-zinc-400 hover:bg-zinc-100 hover:text-zinc-800 lg:hidden dark:hover:bg-zinc-800 dark:hover:text-zinc-100"
          aria-label="Close navigation"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <div className="flex-1 overflow-y-auto px-3 py-5">
        <nav aria-label="Main navigation" className="space-y-1">
          {PRIMARY_NAV.map(renderLink)}
        </nav>

        <div className="my-5 border-t border-zinc-200 dark:border-[#27272A]" />

        <nav aria-label="Support and settings" className="space-y-1">
          {SECONDARY_NAV.map(renderLink)}
        </nav>
      </div>

      <div className="border-t border-zinc-200 px-4 py-4 dark:border-[#27272A]">
        <p className="truncate text-xs font-medium text-zinc-900 dark:text-zinc-200">
          {workspace.name}
        </p>
        <p className="mt-0.5 text-xs text-zinc-500 dark:text-zinc-400">
          {session && isSupabaseEnabled ? 'Supabase synced' : 'Local sample workspace'}
        </p>
      </div>
    </div>
  );

  return (
    <>
      <aside className="hidden w-60 shrink-0 lg:fixed lg:inset-y-0 lg:left-0 lg:block">
        {sidebarContent}
      </aside>

      {mobileOpen && (
        <div className="fixed inset-0 z-40 lg:hidden">
          <div
            className="fixed inset-0 bg-black/60 backdrop-blur-[1px]"
            onClick={onClose}
            aria-hidden="true"
          />
          <aside className="fixed inset-y-0 left-0 z-50 w-64 max-w-[82vw]">{sidebarContent}</aside>
        </div>
      )}
    </>
  );
}
