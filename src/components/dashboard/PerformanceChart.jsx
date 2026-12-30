import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useApp } from '../../context/AppContext.jsx';

export function PerformanceChart({ data }) {
  const { theme } = useApp();
  const isDark = theme === 'dark';

  const gridStroke = isDark ? '#27272A' : '#E4E4E7';
  const tickColor = isDark ? '#71717A' : '#71717A';

  return (
    <div className="rounded-xl border border-zinc-200 bg-white p-5 sm:p-6 dark:border-[#27272A] dark:bg-[#18181B]">
      <div className="mb-5 flex flex-wrap items-baseline justify-between gap-2">
        <div>
          <h2 className="font-display text-base font-semibold text-zinc-900 dark:text-zinc-100">
            Automation performance
          </h2>
          <p className="mt-0.5 text-xs text-zinc-500 dark:text-zinc-400">
            7-day sample execution volume across configured workflows
          </p>
        </div>
        <div className="flex items-center gap-4 text-xs text-zinc-500 dark:text-zinc-400">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-sm bg-[#8B5CF6]" aria-hidden="true" />
            Successful
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-sm bg-[#3B82F6]" aria-hidden="true" />
            Failed
          </span>
        </div>
      </div>

      <div className="h-64 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={data} margin={{ top: 8, right: 8, left: -20, bottom: 0 }}>
            <defs>
              <linearGradient id="flowkitSuccessGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#8B5CF6" stopOpacity={0.28} />
                <stop offset="95%" stopColor="#8B5CF6" stopOpacity={0} />
              </linearGradient>
              <linearGradient id="flowkitFailedGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#3B82F6" stopOpacity={0.22} />
                <stop offset="95%" stopColor="#3B82F6" stopOpacity={0} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke={gridStroke} vertical={false} />
            <XAxis
              dataKey="date"
              tick={{ fill: tickColor, fontSize: 12 }}
              axisLine={false}
              tickLine={false}
            />
            <YAxis
              tick={{ fill: tickColor, fontSize: 12 }}
              axisLine={false}
              tickLine={false}
              allowDecimals={false}
            />
            <Tooltip
              contentStyle={{
                backgroundColor: isDark ? '#18181B' : '#FFFFFF',
                borderColor: isDark ? '#27272A' : '#E4E4E7',
                borderRadius: '8px',
                fontSize: '12px',
                color: isDark ? '#F4F4F5' : '#18181B',
              }}
            />
            <Area
              type="monotone"
              dataKey="successful"
              name="Successful runs"
              stroke="#8B5CF6"
              strokeWidth={2}
              fill="url(#flowkitSuccessGrad)"
            />
            <Area
              type="monotone"
              dataKey="failed"
              name="Failed runs"
              stroke="#3B82F6"
              strokeWidth={2}
              fill="url(#flowkitFailedGrad)"
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
