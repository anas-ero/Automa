export function EmptyState({ icon: Icon, title, description, action }) {
  return (
    <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-zinc-300 bg-zinc-50/50 px-6 py-14 text-center dark:border-[#27272A] dark:bg-[#18181B]/40">
      {Icon && (
        <div className="mb-4 flex h-11 w-11 items-center justify-center rounded-lg border border-zinc-200 bg-white text-zinc-500 dark:border-[#27272A] dark:bg-[#18181B] dark:text-zinc-400">
          <Icon className="h-5 w-5" />
        </div>
      )}
      <h3 className="font-display text-base font-semibold text-zinc-900 dark:text-zinc-100">
        {title}
      </h3>
      <p className="mt-1.5 max-w-md text-sm leading-relaxed text-zinc-500 dark:text-zinc-400">
        {description}
      </p>
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}
