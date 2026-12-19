import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';

import EmptyState from '../common/EmptyState.jsx';
import { BarChart3 } from 'lucide-react';

function ChartTooltip({ active, payload, label }) {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-md border border-line bg-surface px-2.5 py-1.5 text-xs shadow-pop">
      <p className="font-medium text-ink">{label}</p>
      <p className="text-muted">
        {payload[0].value} task{payload[0].value === 1 ? '' : 's'} completed
      </p>
    </div>
  );
}

export default function CompletionChart({ data = [], loading = false }) {
  const total = data.reduce((sum, day) => sum + day.completed, 0);

  return (
    <section className="card p-5" aria-labelledby="chart-heading">
      <div className="mb-4 flex items-start justify-between gap-3">
        <div>
          <h2 id="chart-heading" className="text-sm font-semibold text-ink">
            Task completion
          </h2>
          <p className="mt-0.5 text-xs text-muted">Tasks completed in the last 7 days</p>
        </div>
        <div className="text-right">
          <p className="text-lg font-semibold leading-none text-ink">{total}</p>
          <p className="text-2xs text-muted">this week</p>
        </div>
      </div>

      {loading ? (
        <div className="skeleton h-[220px] w-full" />
      ) : total === 0 ? (
        <EmptyState
          compact
          icon={BarChart3}
          title="No completions yet"
          description="Complete a task and it will show up here."
        />
      ) : (
        <div className="h-[220px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={data} margin={{ top: 8, right: 4, bottom: 0, left: 0 }}>
              <CartesianGrid stroke="#E2E8F0" strokeDasharray="3 3" vertical={false} />
              <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} tickLine={false} />
              <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} tickLine={false} width={28} />
              <Tooltip content={<ChartTooltip />} cursor={{ fill: 'rgba(99, 102, 241, 0.06)' }} />
              <Bar dataKey="completed" fill="#6366F1" radius={[4, 4, 0, 0]} maxBarSize={36} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}
    </section>
  );
}
