import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AlertCircle, ArrowLeft } from 'lucide-react';
import { useApp } from '../context/AppContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { authService } from '../services/authService.js';
import { Button } from '../components/common/Button.jsx';

export default function AuthPage() {
  const navigate = useNavigate();
  const { addToast } = useToast();
  const { isSupabaseEnabled } = useApp();

  const [mode, setMode] = useState('signin');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  const handleSubmit = async (event) => {
    event.preventDefault();
    setErrorMessage('');
    setSubmitting(true);
    try {
      if (mode === 'signin') {
        const { error } = await authService.signInWithPassword(email, password);
        if (error) {
          setErrorMessage(error.message);
          return;
        }
        addToast({ title: 'Signed in', description: 'Connected to your Supabase workspace.', type: 'success' });
        navigate('/');
      } else {
        const { error } = await authService.signUp(email, password, fullName);
        if (error) {
          setErrorMessage(error.message);
          return;
        }
        addToast({
          title: 'Account created',
          description: 'Check your email inbox if confirmation is enabled in Supabase.',
          type: 'success',
        });
        setMode('signin');
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-md space-y-6 py-4">
      <Link
        to="/"
        className="inline-flex items-center gap-1.5 text-xs font-medium text-zinc-500 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        Back to Dashboard
      </Link>

      <div className="rounded-xl border border-zinc-200 bg-white p-6 dark:border-[#27272A] dark:bg-[#18181B]">
        <h2 className="font-display text-xl font-semibold text-zinc-900 dark:text-zinc-100">
          {mode === 'signin' ? 'Sign in to FlowKit' : 'Create your account'}
        </h2>
        <p className="mt-1 text-xs leading-relaxed text-zinc-500 dark:text-zinc-400">
          Authenticate via Supabase to sync workflows, integrations, and execution logs across sessions.
        </p>

        {!isSupabaseEnabled && (
          <div className="mt-4 rounded-lg border border-amber-500/25 bg-amber-500/8 p-3.5">
            <div className="flex items-start gap-2.5">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-amber-500" />
              <div className="text-xs leading-relaxed text-amber-800 dark:text-amber-300">
                <p className="font-medium">Supabase credentials not detected</p>
                <p className="mt-1">
                  Add <code className="font-mono">VITE_SUPABASE_URL</code> and{' '}
                  <code className="font-mono">VITE_SUPABASE_ANON_KEY</code> to <code className="font-mono">.env.local</code>{' '}
                  and run <code className="font-mono">supabase/schema.sql</code> to enable live sign-in.
                </p>
              </div>
            </div>
          </div>
        )}

        <div className="mt-5 flex items-center gap-1 rounded-lg border border-zinc-200 bg-zinc-100/80 p-1 dark:border-[#27272A] dark:bg-[#09090B]">
          <button
            type="button"
            onClick={() => {
              setMode('signin');
              setErrorMessage('');
            }}
            className={`flex-1 rounded-md py-1.5 text-xs font-medium transition-colors ${
              mode === 'signin'
                ? 'bg-white text-zinc-900 shadow-sm dark:bg-[#18181B] dark:text-zinc-100'
                : 'text-zinc-500 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100'
            }`}
          >
            Sign in
          </button>
          <button
            type="button"
            onClick={() => {
              setMode('signup');
              setErrorMessage('');
            }}
            className={`flex-1 rounded-md py-1.5 text-xs font-medium transition-colors ${
              mode === 'signup'
                ? 'bg-white text-zinc-900 shadow-sm dark:bg-[#18181B] dark:text-zinc-100'
                : 'text-zinc-500 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100'
            }`}
          >
            Create account
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          {mode === 'signup' && (
            <div>
              <label className="mb-1.5 block text-xs font-medium text-zinc-700 dark:text-zinc-300">
                Full name
              </label>
              <input
                type="text"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="Alex Mercer"
                className="w-full rounded-lg border border-zinc-200 bg-zinc-50 px-3 py-2 text-sm text-zinc-900 focus:border-[#8B5CF6] focus:outline-none dark:border-[#27272A] dark:bg-[#09090B] dark:text-zinc-100"
              />
            </div>
          )}

          <div>
            <label className="mb-1.5 block text-xs font-medium text-zinc-700 dark:text-zinc-300">
              Email address
            </label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@company.com"
              className="w-full rounded-lg border border-zinc-200 bg-zinc-50 px-3 py-2 text-sm text-zinc-900 focus:border-[#8B5CF6] focus:outline-none dark:border-[#27272A] dark:bg-[#09090B] dark:text-zinc-100"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-medium text-zinc-700 dark:text-zinc-300">
              Password
            </label>
            <input
              type="password"
              required
              minLength={6}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="At least 6 characters"
              className="w-full rounded-lg border border-zinc-200 bg-zinc-50 px-3 py-2 text-sm text-zinc-900 focus:border-[#8B5CF6] focus:outline-none dark:border-[#27272A] dark:bg-[#09090B] dark:text-zinc-100"
            />
          </div>

          {errorMessage && (
            <p className="text-xs font-medium text-rose-600 dark:text-rose-400">{errorMessage}</p>
          )}

          <Button type="submit" disabled={submitting} className="w-full">
            {submitting
              ? 'Please wait...'
              : mode === 'signin'
              ? 'Sign in'
              : 'Create account'}
          </Button>
        </form>
      </div>
    </div>
  );
}
