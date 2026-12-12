'use client';

import { useState } from 'react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { shown } from '@/lib/report-utils';

const palette = {
  blue: 'var(--admin-series-memberships)',
  purple: 'var(--admin-series-users)',
  teal: 'var(--admin-series-organizations)',
  grey: 'var(--admin-strong-line)',
  grid: 'var(--admin-line)',
  label: 'var(--admin-copy)',
};
const tick = { fill: palette.label, fontSize: 12 };
const tooltipStyle = {
  border: '1px solid var(--admin-line)',
  borderRadius: 12,
  background: 'var(--admin-raised)',
  color: 'var(--admin-ink)',
  boxShadow: 'var(--admin-popover-shadow)',
  padding: '10px 14px',
};

export type ActivityPoint = {
  month: string;
  users: number;
  organizations: number;
  memberships: number;
};

type MetricFilter = 'all' | 'memberships' | 'users';

const filterOptions: { key: MetricFilter; label: string }[] = [
  { key: 'all', label: 'All Activity' },
  { key: 'memberships', label: 'Memberships' },
  { key: 'users', label: 'Registered Users' },
];

export function ActivityTrend({ points }: { points?: ActivityPoint[] | undefined }) {
  const [months, setMonths] = useState<3 | 6>(6);
  const [metric, setMetric] = useState<MetricFilter>('all');
  const data = (points ?? []).slice(-months).map((point) => ({
    month: point.month,
    records: metric === 'all' ? point.users + point.memberships + point.organizations : point[metric],
  }));
  const total = data.reduce((sum, point) => sum + point.records, 0);

  return (
    <section
      aria-labelledby="ov-activity-title"
      className="flex flex-col rounded-[20px] border border-tb-border bg-tb-surface p-5"
    >
      <header className="mb-4 flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 id="ov-activity-title" className="text-[16px] font-semibold text-tb-ink">
            Platform Activity
          </h2>
          <p className="mt-0.5 text-[12px] text-tb-ink-muted">
            {total.toLocaleString('en-IN')} records over the last {months} months
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <select
            aria-label="Activity metric"
            value={metric}
            onChange={(event) => setMetric(event.currentTarget.value as MetricFilter)}
            className="cursor-pointer rounded-full border border-tb-border bg-tb-surface px-3 py-1.5 text-[12px] font-medium text-tb-ink focus:border-tb-primary focus:outline-none"
          >
            {filterOptions.map(({ key, label }) => (
              <option key={key} value={key}>
                {label}
              </option>
            ))}
          </select>
          <div className="inline-flex items-center gap-1" role="group" aria-label="Time range">
            {([3, 6] as const).map((period) => {
              const active = months === period;
              return (
                <button
                  key={period}
                  type="button"
                  aria-label={`Last ${period} months`}
                  aria-pressed={active}
                  onClick={() => setMonths(period)}
                  className={[
                    'cursor-pointer appearance-none rounded-full border-0 px-3.5 py-1.5 text-[12px] font-medium transition-colors',
                    active
                      ? 'bg-tb-dark-pill text-white'
                      : 'bg-tb-surface-muted text-tb-ink-muted hover:text-tb-ink',
                  ].join(' ')}
                >
                  {period}M
                </button>
              );
            })}
          </div>
        </div>
      </header>
      {data.length === 0 ? (
        <p className="py-12 text-center text-xs text-tb-ink-muted">
          Monthly activity is unavailable.
        </p>
      ) : (
        <div className="mt-2 h-[220px] w-full">
          <ResponsiveContainer width="100%" height={220} minWidth={0}>
            <BarChart
              data={data}
              accessibilityLayer
              barCategoryGap="28%"
              margin={{ top: 8, right: 8, bottom: 0, left: -12 }}
            >
              <XAxis
                dataKey="month"
                tick={{ fill: 'var(--tb-ink-muted)', fontSize: 11 }}
                axisLine={false}
                tickLine={false}
              />
              <YAxis
                width={40}
                allowDecimals={false}
                tick={{ fill: 'var(--tb-ink-muted)', fontSize: 11 }}
                axisLine={false}
                tickLine={false}
              />
              <Tooltip
                cursor={{ fill: 'transparent' }}
                contentStyle={{
                  border: '1px solid var(--tb-border)',
                  borderRadius: 14,
                  background: 'var(--tb-surface)',
                  color: 'var(--tb-ink)',
                  padding: '8px 12px',
                  fontSize: 12,
                }}
              />
              <Bar
                name="Records"
                dataKey="records"
                fill="var(--tb-primary)"
                radius={[999, 999, 999, 999]}
                maxBarSize={18}
                background={{ fill: 'var(--tb-surface-muted)', radius: 999 }}
                isAnimationActive={false}
              />
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}
    </section>
  );
}

export function ReportBars({
  title,
  description,
  rows,
  unit,
  color = palette.purple,
}: {
  title: string;
  description?: string;
  rows: { label: string; value: number | string }[];
  unit: string;
  color?: string;
}) {
  const published = rows.filter(({ value }) => typeof value === 'number' && Number.isFinite(value));
  const limited =
    published.length > 8
      ? published.sort((first, second) => Number(second.value) - Number(first.value)).slice(0, 8)
      : published;
  const withheld = rows.length - published.length;
  const hasValues = limited.some(({ value }) => value !== 0);
  return (
    <section className="analytics-panel report-chart" aria-label={title}>
      <div className="analytics-panel-heading">
        <div>
          <h3>{title}</h3>
          {description && <p>{description}</p>}
        </div>
      </div>
      {hasValues ? (
        <div className="analytics-plot" style={{ height: Math.max(174, limited.length * 33 + 35) }}>
          <ResponsiveContainer width="100%" height="100%" minWidth={0}>
            <BarChart accessibilityLayer data={limited} layout="vertical" margin={{ right: 12 }}>
              <CartesianGrid stroke={palette.grid} strokeDasharray="4 5" horizontal={false} />
              <XAxis
                type="number"
                tick={tick}
                axisLine={false}
                tickLine={false}
                allowDecimals={unit === 'Hours' || unit === 'Credits'}
              />
              <YAxis
                type="category"
                dataKey="label"
                width={112}
                tick={tick}
                axisLine={false}
                tickLine={false}
                tickFormatter={(label: string) =>
                  label.length > 16 ? label.slice(0, 15) + '…' : label
                }
              />
              <Tooltip
                contentStyle={tooltipStyle}
                cursor={{ fill: 'var(--admin-hover)' }}
                formatter={(value) => [typeof value === 'number' ? shown(value) : value, unit]}
              />
              <Bar
                name={unit}
                dataKey="value"
                fill={color}
                radius={[0, 5, 5, 0]}
                maxBarSize={16}
                isAnimationActive="auto"
                animationDuration={525}
              />
            </BarChart>
          </ResponsiveContainer>
        </div>
      ) : (
        <p className="analytics-empty">
          {withheld ? 'No chartable figures in this breakdown.' : 'No activity in this period.'}
        </p>
      )}
      {(withheld > 0 || published.length > limited.length) && (
        <p className="analytics-note">
          {withheld > 0 && 'Withheld figures appear in the detailed table. '}
          {published.length > limited.length &&
            'The chart shows the eight highest published values.'}
        </p>
      )}
    </section>
  );
}
