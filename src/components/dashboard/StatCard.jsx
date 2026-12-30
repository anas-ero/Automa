export function StatCard({ label, value, detail }) {
  return (
    <div className="rounded-xl border border-zinc-200 bg-white p-5 transition-colors dark:border-[#27272A] dark:bg-[#18181B]">
      <p className="text-xs font-medium text-zinc-500 dark:text-zinc-400">{label}</p>
      <p className="mt-2 font-mono text-2xl font-semibold tracking-tight text-zinc-900 tabular-nums dark:text-zinc-100">
        {value}
      </p>
      {detail && <p className="mt-1.5 text-xs text-zinc-500 dark:text-zinc-400">{detail}</p>}
    </div>
  );
}
