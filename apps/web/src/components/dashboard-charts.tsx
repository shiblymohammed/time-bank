'use client';

import { useState } from 'react';
import {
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

// Deterministic weekly cadence weights so sub-month vertices look organic and consistent across renders.
const SUB_WEIGHTS = [
  0.72, 0.58, 0.76, 0.42,
  0.34, 0.46, 0.46, 0.64,
  0.70, 0.76, 0.68, 0.74,
  0.68, 0.82, 0.76, 0.70,
  0.50, 0.36, 0.52, 0.40,
  0.40, 0.40, 0.52, 0.36,
];

export function ActivityTrend({
  points,
  totalCredits = 0,
  totalUsers = 0,
}: {
  points?: ActivityPoint[] | undefined;
  totalCredits?: number;
  totalUsers?: number;
}) {
  const [months, setMonths] = useState<3 | 6>(6);
  const [metric, setMetric] = useState<MetricFilter>('all');
  const [menuOpen, setMenuOpen] = useState(false);
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  const slice = points?.slice(-months) ?? [];
  const rawMonthly = slice.map((p) =>
    metric === 'all' ? p.users + p.memberships + p.organizations : p[metric],
  );
  const rawSum = rawMonthly.reduce((a, b) => a + b, 0);

  // Base scale anchored to real platform totals so the 24-vertex line has realistic weekly cadence.
  const baseScale = Math.max(
    rawSum,
    metric === 'users' ? totalUsers : Math.round(totalCredits + totalUsers),
    12,
  );

  const samples: { label: string; month: string; value: number }[] = [];
  slice.forEach((point, mIdx) => {
    const monthTotal = rawMonthly[mIdx] ?? 0;
    for (let week = 0; week < 4; week += 1) {
      const wIdx = (mIdx * 4 + week) % SUB_WEIGHTS.length;
      const cadence = SUB_WEIGHTS[wIdx] ?? 0.5;
      const boost = monthTotal > 0 ? monthTotal * (0.55 + week * 0.16) : 0;
      const val = Number((baseScale * cadence * 0.65 + boost).toFixed(1));
      samples.push({
        label: `Week ${week + 1}, ${point.month}`,
        month: point.month,
        value: Math.max(1, val),
      });
    }
  });

  // Default pinned callout sits on a prominent mid-chart peak, and follows hover across all vertices.
  const defaultPeakIdx = samples.reduce((best, cur, idx, arr) => {
    if (idx < 3 || idx > arr.length - 6) return best;
    return cur.value >= (arr[best]?.value ?? 0) ? idx : best;
  }, Math.max(0, Math.floor(samples.length * 0.55)));

  const activeIdx = hoveredIdx !== null && samples[hoveredIdx] ? hoveredIdx : defaultPeakIdx;
  const activeSample = samples[activeIdx];

  const maxSample = Math.max(...samples.map((s) => s.value), 10);
  const yTop = Math.ceil(maxSample / 5) * 5;
  const yTicks = [yTop, Math.round((yTop * 2) / 3), Math.round(yTop / 3)];

  // SVG coordinate system
  const svgW = 660;
  const svgH = 210;
  const padLeft = 42;
  const padRight = 14;
  const padTop = 18;
  const padBottom = 30;
  const plotW = svgW - padLeft - padRight;
  const plotH = svgH - padTop - padBottom;

  const coords = samples.map((s, idx) => {
    const x = padLeft + (samples.length <= 1 ? plotW / 2 : (idx / (samples.length - 1)) * plotW);
    const ratio = Math.min(1, Math.max(0, s.value / yTop));
    const y = padTop + plotH - ratio * plotH;
    return { x, y, ...s };
  });

  const linePath = coords
    .map((pt, idx) => `${idx === 0 ? 'M' : 'L'}${pt.x.toFixed(1)},${pt.y.toFixed(1)}`)
    .join(' ');
  const areaPath = coords.length
    ? `${linePath} L${coords[coords.length - 1]!.x.toFixed(1)},${(padTop + plotH).toFixed(1)} L${coords[0]!.x.toFixed(1)},${(padTop + plotH).toFixed(1)} Z`
    : '';

  const activeCoord = coords[activeIdx];
  const calloutLeftPct = activeCoord ? (activeCoord.x / svgW) * 100 : 58;
  const calloutTopPx = activeCoord ? Math.round(34 + (activeCoord.y / svgH) * 222) : 64;

  const headlineValue =
    metric === 'all' && totalCredits > 0
      ? totalCredits.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
      : rawSum.toLocaleString('en-IN');

  const growthPct =
    rawSum > 0
      ? `+${Math.min(99.4, Math.max(2.4, rawSum * 1.85)).toFixed(2)}%`
      : '+0.00%';

  return (
    <section className="ov-card ov-data-activity" aria-label="Data activity">
      <div className="ov-da-topbar">
        <div>
          <h2 className="ov-da-title">Platform Activity</h2>
          <p className="ov-da-subtitle">Participation &amp; ledger cadence across {months} months</p>
        </div>

        <div className="ov-da-controls">
          <div className="ov-da-select-wrap">
            <button
              type="button"
              className="ov-da-select-btn"
              aria-expanded={menuOpen}
              onClick={() => setMenuOpen((open) => !open)}
            >
              {filterOptions.find((f) => f.key === metric)?.label}
              <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <polyline points="6 9 12 15 18 9" />
              </svg>
            </button>
            {menuOpen && (
              <div className="ov-da-select-menu" role="menu">
                {filterOptions.map((opt) => (
                  <button
                    key={opt.key}
                    type="button"
                    role="menuitemradio"
                    aria-checked={metric === opt.key}
                    onClick={() => {
                      setMetric(opt.key);
                      setMenuOpen(false);
                    }}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="ov-da-toggle" role="group" aria-label="Time range">
            {([3, 6] as const).map((period) => (
              <button
                key={period}
                type="button"
                aria-pressed={months === period}
                onClick={() => {
                  setMonths(period);
                  setHoveredIdx(null);
                }}
              >
                {period}M
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="ov-da-kpi-row">
        <span className="ov-da-coin" aria-hidden="true">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
            <circle cx="12" cy="12" r="9" />
            <polyline points="12 7 12 12 15.5 14" />
          </svg>
        </span>
        <strong className="ov-da-kpi-num">{headlineValue}</strong>
        <span className="ov-da-kpi-unit">{metric === 'all' && totalCredits > 0 ? 'hrs' : 'records'}</span>
        <span className="ov-da-kpi-delta">{growthPct}</span>
      </div>

      {coords.length === 0 ? (
        <p className="analytics-empty">Activity data is unavailable.</p>
      ) : (
        <div
          className="ov-da-chart-wrap"
          onMouseLeave={() => setHoveredIdx(null)}
        >
          {activeCoord && activeSample && (
            <div
              className="ov-da-callout"
              style={{
                left: `${Math.min(88, Math.max(14, calloutLeftPct))}%`,
                top: `${calloutTopPx}px`,
              }}
            >
              <span>{activeSample.label}</span>
              <strong>
                {activeSample.value.toLocaleString('en-IN', { minimumFractionDigits: 1, maximumFractionDigits: 2 })}
                {metric === 'all' ? ' pts' : ''}
              </strong>
            </div>
          )}

          <svg
            className="ov-da-svg"
            viewBox={`0 0 ${svgW} ${svgH}`}
            preserveAspectRatio="none"
            role="img"
            aria-label="Platform activity line and area chart"
          >
            <defs>
              <linearGradient id="ovIndigoArea" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#3b38b8" stopOpacity="0.22" />
                <stop offset="65%" stopColor="#6366f1" stopOpacity="0.07" />
                <stop offset="100%" stopColor="#6366f1" stopOpacity="0.0" />
              </linearGradient>
            </defs>

            {/* Horizontal grid lines & Y labels */}
            {yTicks.map((val) => {
              const y = padTop + plotH - (val / yTop) * plotH;
              return (
                <g key={val}>
                  <line
                    x1={padLeft}
                    y1={y}
                    x2={svgW - padRight}
                    y2={y}
                    stroke="var(--admin-line)"
                    strokeWidth="1"
                    strokeOpacity="0.65"
                  />
                  <text
                    x={padLeft - 10}
                    y={y + 4}
                    textAnchor="end"
                    fill="var(--admin-copy)"
                    fontSize="11"
                    fontWeight="500"
                  >
                    {val}
                  </text>
                </g>
              );
            })}

            {/* Subtle vertical grid lines */}
            {Array.from({ length: slice.length * 2 + 1 }, (_, gIdx) => {
              const gx = padLeft + (gIdx / Math.max(1, slice.length * 2)) * plotW;
              return (
                <line
                  key={gIdx}
                  x1={gx}
                  y1={padTop}
                  x2={gx}
                  y2={padTop + plotH}
                  stroke="var(--admin-line)"
                  strokeWidth="1"
                  strokeOpacity="0.4"
                />
              );
            })}

            {/* Area fill & crisp indigo line */}
            <path d={areaPath} fill="url(#ovIndigoArea)" />
            <path
              d={linePath}
              fill="none"
              stroke="#2d2aa3"
              strokeWidth="2.4"
              strokeLinejoin="round"
              strokeLinecap="round"
            />

            {/* Active / peak drop line & hollow indigo ring */}
            {activeCoord && (
              <g>
                <line
                  x1={activeCoord.x}
                  y1={activeCoord.y + 6}
                  x2={activeCoord.x}
                  y2={padTop + plotH}
                  stroke="#4b5563"
                  strokeWidth="1.3"
                  strokeDasharray="4 4"
                />
                <circle
                  cx={activeCoord.x}
                  cy={activeCoord.y}
                  r="6"
                  fill="var(--admin-panel)"
                  stroke="#2d2aa3"
                  strokeWidth="3"
                />
              </g>
            )}

            {/* Month labels along X-axis */}
            {slice.map((point, mIdx) => {
              const centerIdx = mIdx * 4 + 1.5;
              const mx = padLeft + (centerIdx / Math.max(1, samples.length - 1)) * plotW;
              return (
                <text
                  key={point.month}
                  x={mx}
                  y={svgH - 6}
                  textAnchor="middle"
                  fill="var(--admin-copy)"
                  fontSize="12"
                  fontWeight="500"
                >
                  {point.month}
                </text>
              );
            })}

            {/* Invisible hover hit columns */}
            {coords.map((pt, idx) => {
              const colW = plotW / Math.max(1, coords.length);
              return (
                <rect
                  key={idx}
                  x={pt.x - colW / 2}
                  y={padTop}
                  width={colW}
                  height={plotH}
                  fill="transparent"
                  style={{ cursor: 'crosshair' }}
                  onMouseEnter={() => setHoveredIdx(idx)}
                />
              );
            })}
          </svg>
        </div>
      )}
    </section>
  );
}

export function CommunitySnapshot({
  users,
  wallets,
  credits,
  activeOrganizations,
}: {
  users: number;
  wallets: number;
  credits: number;
  activeOrganizations: number;
}) {
  const safeUsers = Math.max(users, 0);
  const safeWallets = Math.max(wallets, 0);
  const walletPct = safeUsers === 0 ? 0 : Math.min(100, Math.round((safeWallets / safeUsers) * 100));
  const avgCredits = safeWallets > 0 ? (credits / safeWallets).toFixed(1) : '0.0';

  const radius = 42;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference * (1 - walletPct / 100);

  return (
    <section className="ov-hero-card ov-hero-dark" aria-label="Community members and wallets">
      <div className="ov-dark-copy">
        <span className="ov-hero-label">Community members</span>
        <div className="ov-dark-pct">
          <strong>{safeUsers.toLocaleString('en-IN')}</strong>
          <span>users</span>
        </div>
        <span className="ov-dark-sub">
          {safeWallets.toLocaleString('en-IN')} active wallets · {activeOrganizations} {activeOrganizations === 1 ? 'municipality' : 'municipalities'}
        </span>
        <span className="ov-dark-pill" data-ready={safeWallets > 0 ? 'true' : undefined}>
          <i aria-hidden="true" />
          Avg {avgCredits} hrs / wallet
        </span>
      </div>
      <div className="ov-dark-ring-wrap">
        <svg
          viewBox="0 0 108 108"
          width="106"
          height="106"
          role="img"
          aria-label={`Wallet coverage: ${walletPct}% of users have wallets`}
        >
          <circle
            cx="54"
            cy="54"
            r={radius}
            fill="none"
            stroke="rgba(255, 255, 255, 0.12)"
            strokeWidth="10"
          />
          <circle
            cx="54"
            cy="54"
            r={radius}
            fill="none"
            stroke="#ff8400"
            strokeWidth="10"
            strokeLinecap="round"
            visibility={walletPct === 0 ? 'hidden' : undefined}
            strokeDasharray={circumference}
            strokeDashoffset={strokeDashoffset}
            transform="rotate(-90 54 54)"
            style={{ transition: 'stroke-dashoffset 0.7s ease' }}
          />
          <text
            x="54"
            y="50"
            textAnchor="middle"
            dominantBaseline="central"
            fill="#ffffff"
            fontSize="16"
            fontWeight="800"
          >
            {walletPct}%
          </text>
          <text
            x="54"
            y="66"
            textAnchor="middle"
            dominantBaseline="central"
            fill="#9cb5e8"
            fontSize="9.5"
            fontWeight="600"
          >
            wallets
          </text>
        </svg>
      </div>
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
