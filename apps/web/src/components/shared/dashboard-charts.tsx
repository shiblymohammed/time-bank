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
    <section className="ov-card ov-data-activity" aria-labelledby="ov-activity-title">
      <header className="ov-section-head">
        <div>
          <h2 id="ov-activity-title">Platform activity</h2>
          <p>Monthly records over the last {months} months</p>
        </div>
        <div className="ov-da-controls">
          <select
            className="ov-da-select"
            aria-label="Activity metric"
            value={metric}
            onChange={(event) => setMetric(event.currentTarget.value as MetricFilter)}
          >
            {filterOptions.map(({ key, label }) => <option key={key} value={key}>{label}</option>)}
          </select>
          <div className="ov-da-toggle" role="group" aria-label="Time range">
            {([3, 6] as const).map((period) => (
              <button
                key={period}
                type="button"
                aria-label={`Last ${period} months`}
                aria-pressed={months === period}
                onClick={() => setMonths(period)}
              >
                {period}M
              </button>
            ))}
          </div>
        </div>
      </header>
      {data.length === 0 ? (
        <p className="ov-feed-state">Monthly activity is unavailable.</p>
      ) : (
        <>
          <div className="ov-da-total">
            <strong>{total.toLocaleString('en-IN')}</strong>
            <span>records in this period</span>
          </div>
          <div className="ov-da-chart">
            <ResponsiveContainer width="100%" height={212} minWidth={0}>
              <AreaChart data={data} accessibilityLayer margin={{ top: 8, right: 10, bottom: 0, left: 0 }}>
                <defs>
                  <linearGradient id="overviewActivityFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="var(--admin-blue)" stopOpacity={0.24} />
                    <stop offset="100%" stopColor="var(--admin-blue)" stopOpacity={0.02} />
                  </linearGradient>
                </defs>
                <CartesianGrid stroke={palette.grid} vertical={false} />
                <XAxis dataKey="month" tick={tick} axisLine={false} tickLine={false} />
                <YAxis width={34} allowDecimals={false} tick={tick} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={tooltipStyle} />
                <Area
                  type="linear"
                  name="Records"
                  dataKey="records"
                  stroke="var(--admin-blue)"
                  strokeWidth={2}
                  fill="url(#overviewActivityFill)"
                  dot={{ r: 3, fill: 'var(--admin-panel)' }}
                  activeDot={{ r: 5, fill: 'var(--admin-warning-solid)', stroke: 'var(--admin-panel)' }}
                  isAnimationActive={false}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </>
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
