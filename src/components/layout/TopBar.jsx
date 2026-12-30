import { useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Bell, LogIn, LogOut, Menu, Moon, Search, Settings, Sun } from 'lucide-react';
import { useApp } from '../../context/AppContext.jsx';
import { useToast } from '../../context/ToastContext.jsx';
import { authService } from '../../services/authService.js';
import { Avatar } from '../common/Avatar.jsx';

const ROUTE_TITLES = {
  '/': 'Dashboard',
  '/automations': 'Automations',
  '/automations/new': 'Workflow Builder',
  '/templates': 'Templates',
  '/integrations': 'Integrations',
  '/history': 'Execution History',
  '/settings': 'Settings',
  '/help': 'Help Center',
  '/auth': 'Account Access',
};

export function TopBar({ onOpenMobileMenu }) {
  const location = useLocation();
  const navigate = useNavigate();
  const { addToast } = useToast();
  const {
    theme,
    toggleTheme,
    user,
    session,
    notifications,
    stats,
    globalSearch,
    setGlobalSearch,
    markAllNotificationsRead,
  } = useApp();

  const [notifOpen, setNotifOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const notifRef = useRef(null);
  const profileRef = useRef(null);

  useEffect(() => {
    const handleOutside = (event) => {
      if (notifRef.current && !notifRef.current.contains(event.target)) setNotifOpen(false);
      if (profileRef.current && !profileRef.current.contains(event.target)) setProfileOpen(false);
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  const pageTitle = location.pathname.startsWith('/automations/') && location.pathname.endsWith('/edit')
    ? 'Edit Workflow'
    : ROUTE_TITLES[location.pathname] || 'FlowKit';

  const handleSearchSubmit = (event) => {
    event.preventDefault();
    if (location.pathname !== '/automations') {
      navigate('/automations');
    }
  };

  const handleSignOut = async () => {
    setProfileOpen(false);
    await authService.signOut();
    addToast({ title: 'Signed out', description: 'Returned to local workspace mode.', type: 'info' });
    navigate('/');
  };

  return (
    <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-4 border-b border-zinc-200 bg-white/95 px-4 backdrop-blur-sm sm:px-6 lg:px-8 dark:border-[#27272A] dark:bg-[#09090B]/95">
      <div className="flex min-w-0 items-center gap-3">
        <button
          type="button"
          onClick={onOpenMobileMenu}
          className="rounded-lg p-2 text-zinc-500 hover:bg-zinc-100 hover:text-zinc-900 lg:hidden dark:text-zinc-400 dark:hover:bg-zinc-800 dark:hover:text-zinc-100"
          aria-label="Open navigation menu"
        >
          <Menu className="h-5 w-5" />
        </button>
        <div className="flex min-w-0 items-center gap-2 text-sm">
          <span className="hidden text-zinc-400 sm:inline dark:text-zinc-500">FlowKit</span>
          <span className="hidden text-zinc-300 sm:inline dark:text-zinc-700" aria-hidden="true">
            /
          </span>
          <h1 className="truncate font-display text-sm font-semibold text-zinc-900 dark:text-zinc-100">
            {pageTitle}
          </h1>
        </div>
      </div>

      <div className="flex items-center gap-2 sm:gap-3">
        <form onSubmit={handleSearchSubmit} className="relative hidden md:block">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400" />
          <input
            type="search"
            value={globalSearch}
            onChange={(e) => {
              setGlobalSearch(e.target.value);
              if (location.pathname !== '/automations' && e.target.value.length > 0) {
                navigate('/automations');
              }
            }}
            placeholder="Search automations..."
            aria-label="Search automations"
            className="w-56 rounded-lg border border-zinc-200 bg-zinc-50 py-1.5 pl-9 pr-3 text-sm text-zinc-900 placeholder:text-zinc-400 transition-colors focus:border-[#8B5CF6] focus:bg-white focus:outline-none lg:w-64 dark:border-[#27272A] dark:bg-[#18181B] dark:text-zinc-100 dark:placeholder:text-zinc-500 dark:focus:bg-[#18181B]"
          />
        </form>

        <button
          type="button"
          onClick={toggleTheme}
          aria-label={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
          className="rounded-lg p-2 text-zinc-500 transition-colors hover:bg-zinc-100 hover:text-zinc-900 dark:text-zinc-400 dark:hover:bg-zinc-800/80 dark:hover:text-zinc-100"
        >
          {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
        </button>

        <div className="relative" ref={notifRef}>
          <button
            type="button"
            onClick={() => {
              setNotifOpen((prev) => !prev);
              setProfileOpen(false);
            }}
            aria-label="Notifications"
            className="relative rounded-lg p-2 text-zinc-500 transition-colors hover:bg-zinc-100 hover:text-zinc-900 dark:text-zinc-400 dark:hover:bg-zinc-800/80 dark:hover:text-zinc-100"
          >
            <Bell className="h-4 w-4" />
            {stats.unreadNotifications > 0 && (
              <span className="absolute right-1.5 top-1.5 h-1.5 w-1.5 rounded-full bg-[#8B5CF6]" />
            )}
          </button>

          {notifOpen && (
            <div className="absolute right-0 mt-2 w-80 overflow-hidden rounded-xl border border-zinc-200 bg-white shadow-xl dark:border-[#27272A] dark:bg-[#18181B]">
              <div className="flex items-center justify-between border-b border-zinc-200 px-4 py-3 dark:border-[#27272A]">
                <span className="text-xs font-semibold text-zinc-900 dark:text-zinc-100">
                  Notifications
                </span>
                {stats.unreadNotifications > 0 && (
                  <button
                    type="button"
                    onClick={markAllNotificationsRead}
                    className="text-xs font-medium text-[#8B5CF6] hover:text-violet-400"
                  >
                    Mark all read
                  </button>
                )}
              </div>
              <div className="max-h-72 divide-y divide-zinc-200 overflow-y-auto dark:divide-[#27272A]">
                {notifications.map((item) => (
                  <Link
                    key={item.id}
                    to={item.href || '/'}
                    onClick={() => setNotifOpen(false)}
                    className={`block px-4 py-3 transition-colors hover:bg-zinc-50 dark:hover:bg-zinc-800/50 ${
                      !item.read ? 'bg-violet-500/[0.04]' : ''
                    }`}
                  >
                    <div className="flex items-baseline justify-between gap-2">
                      <p className="text-xs font-medium text-zinc-900 dark:text-zinc-100">
                        {item.title}
                      </p>
                      <span className="shrink-0 text-[11px] text-zinc-400 dark:text-zinc-500">
                        {item.time}
                      </span>
                    </div>
                    <p className="mt-1 text-xs leading-relaxed text-zinc-500 dark:text-zinc-400">
                      {item.message}
                    </p>
                  </Link>
                ))}
              </div>
            </div>
          )}
        </div>

        <div className="relative" ref={profileRef}>
          <button
            type="button"
            onClick={() => {
              setProfileOpen((prev) => !prev);
              setNotifOpen(false);
            }}
            className="flex items-center gap-2.5 rounded-lg p-1 pr-2 transition-colors hover:bg-zinc-100 dark:hover:bg-zinc-800/70"
            aria-label="Account menu"
          >
            <Avatar src={user.avatarUrl ?? '/src/assets/images/default_avatar.png'} name={user.fullName} size="sm" />
            <span className="hidden max-w-[120px] truncate text-xs font-medium text-zinc-900 sm:inline dark:text-zinc-200">
              {user.fullName ?? "Guest"} 
            </span>
          </button>

          {profileOpen && (
            <div className="absolute right-0 mt-2 w-56 overflow-hidden rounded-xl border border-zinc-200 bg-white shadow-xl dark:border-[#27272A] dark:bg-[#18181B]">
              <div className="border-b border-zinc-200 px-4 py-3 dark:border-[#27272A]">
                <p className="truncate text-sm font-medium text-zinc-900 dark:text-zinc-100">
                  {user.fullName ?? "Guest"}
                </p>
                <p className="truncate text-xs text-zinc-500 dark:text-zinc-400">{user.email}</p>
              </div>
              <div className="py-1.5">
                <Link
                  to="/settings"
                  onClick={() => setProfileOpen(false)}
                  className="flex items-center gap-2.5 px-4 py-2 text-xs font-medium text-zinc-700 hover:bg-zinc-50 dark:text-zinc-300 dark:hover:bg-zinc-800/60"
                >
                  <Settings className="h-3.5 w-3.5" />
                  Settings
                </Link>
                {session ? (
                  <button
                    type="button"
                    onClick={handleSignOut}
                    className="flex w-full items-center gap-2.5 px-4 py-2 text-left text-xs font-medium text-rose-600 hover:bg-zinc-50 dark:text-rose-400 dark:hover:bg-zinc-800/60"
                  >
                    <LogOut className="h-3.5 w-3.5" />
                    Sign out
                  </button>
                ) : (
                  <Link
                    to="/auth"
                    onClick={() => setProfileOpen(false)}
                    className="flex items-center gap-2.5 px-4 py-2 text-xs font-medium text-zinc-700 hover:bg-zinc-50 dark:text-zinc-300 dark:hover:bg-zinc-800/60"
                  >
                    <LogIn className="h-3.5 w-3.5" />
                    Connect Supabase Account
                  </Link>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
