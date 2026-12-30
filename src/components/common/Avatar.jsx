import { useState } from 'react';

export function Avatar({ src, name = 'User', size = 'sm' }) {
  const [failed, setFailed] = useState(false);
  const initials = name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0].toUpperCase())
    .join('');

  const sizeClass =
    size === 'lg' ? 'h-14 w-14 text-base' : size === 'md' ? 'h-9 w-9 text-xs' : 'h-8 w-8 text-xs';

  if (!src || failed) {
    return (
      <div
        className={`flex ${sizeClass} shrink-0 items-center justify-center rounded-full border border-zinc-200 bg-violet-500/15 font-display font-semibold text-violet-600 dark:border-[#27272A] dark:text-violet-300`}
        aria-label={name}
      >
        {initials || 'FK'}
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={name}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={`${sizeClass} shrink-0 rounded-full border border-zinc-200 object-cover dark:border-[#27272A]`}
    />
  );
}
