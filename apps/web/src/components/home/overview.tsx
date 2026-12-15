'use client';

import { ActivityTrend, type ActivityPoint } from '@/components/shared/dashboard-charts';
import { Icon, type IconName } from '@/components/shared/icons';
import type { AdminTabId } from '@/lib/admin-workspaces';

export type OverviewMetrics = {
  totalUsers: number;
  totalOrganizations: number;
  activeOrganizations: number;
  totalUniversalWallets: number;
  totalBalanceCredits: number;
  pendingMemberships: number;
  pendingSuperAdminCount: number;
  pendingSuperAdmins: {
    membershipId: string;
    organizationId: string;
    organizationName: string | null;
    fullName: string | null;
    phoneE164: string | null;
  }[];
  activityTrend?: ActivityPoint[];
};

export type OverviewEvent = {
  id: string;
  eventType: string;
  organizationId?: string | null;
  createdAt: string;
};

export type OverviewMembership = {
  id: string;
  organizationId: string;
  status: string;
  user?: { fullName?: string | null };
};

export type OverviewProps = {
  metrics: OverviewMetrics | null;
  memberships: OverviewMembership[];
  events: OverviewEvent[];
  organizations: { id: string; name: string }[];
  selectedOrgName?: string | undefined;
  tenant: string;
  pending: boolean;
  loading: boolean;
  directoryLoading: boolean;
  error: string;
  directoryError: string;
  activityError: string;
  activityScope: string | null;
  nextApproval?: OverviewMetrics['pendingSuperAdmins'][number] | undefined;
  activityIcon: (eventType: string) => IconName;
  eventLabel: (value: string) => string;
  onChangeTab: (tab: AdminTabId) => void;
  onSelectTenant: (organizationId: string) => void;
  onFilterStatus: (status: string) => void;
  onReviewMember: (member: { id: string; organizationId: string }) => void;
  onRefresh: () => void;
};

const AVATAR_TONES = [
  'bg-tb-primary-soft text-tb-primary-ink',
  'bg-tb-info-soft text-tb-info',
  'bg-tb-accent-soft text-tb-accent',
  'bg-tb-danger-soft text-tb-danger',
] as const;

function initials(name?: string | null): string {
  const cleaned = (name ?? '').trim();
  if (!cleaned) return 'M';
  const parts = cleaned.split(/\s+/);
  return ((parts[0]?.[0] ?? '') + (parts[1]?.[0] ?? parts[0]?.[1] ?? '')).toUpperCase() || 'M';
}

function relativeTime(iso: string): string {
  const ts = Date.parse(iso);
  if (Number.isNaN(ts)) return '';
  const diffMin = Math.max(0, Math.round((Date.now() - ts) / 60000));
  if (diffMin < 1) return 'Just now';
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.round(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;
  const diffDays = Math.round(diffHr / 24);
  if (diffDays < 7) return `${diffDays}d ago`;
  return new Date(ts).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
}

function fmt(value: number): string {
  return value.toLocaleString('en-IN');
}

function fmtCredits(value: number): string {
  const rounded = Math.round(value * 100) / 100;
  return rounded.toLocaleString('en-IN', { maximumFractionDigits: 2 });
}

export function OverviewSection({
  metrics,
  memberships,
  events,
  organizations,
  selectedOrgName,
  tenant,
  loading,
  directoryLoading,
  error,
  directoryError,
  activityError,
  activityScope,
  activityIcon,
  eventLabel,
  onChangeTab,
  onSelectTenant,
  onFilterStatus,
  onReviewMember,
  onRefresh,
}: OverviewProps) {
  const orgNameById = new Map(organizations.map((org) => [org.id, org.name]));
  const totalPending =
    (metrics?.pendingMemberships ?? 0) + (metrics?.pendingSuperAdminCount ?? 0);

  // Build unified pending queue from Super Admin approvals + any pending chapter memberships
  const pendingQueue: {
    id: string;
    organizationId: string;
    name: string;
    subtitle: string;
  }[] = [
    ...(metrics?.pendingSuperAdmins ?? []).map((item) => ({
      id: item.membershipId,
      organizationId: item.organizationId,
      name: item.fullName?.trim() || item.phoneE164 || 'Pending Applicant',
      subtitle: item.organizationName || orgNameById.get(item.organizationId) || 'Chapter review',
    })),
    ...memberships
      .filter(
        (m) =>
          m.status === 'PENDING' &&
          !(metrics?.pendingSuperAdmins ?? []).some((p) => p.membershipId === m.id),
      )
      .map((m) => ({
        id: m.id,
        organizationId: m.organizationId,
        name: m.user?.fullName?.trim() || 'Pending Member',
        subtitle: orgNameById.get(m.organizationId) || selectedOrgName || 'Pending membership',
      })),
  ].slice(0, 5);

  const visibleOrgs = organizations.slice(0, 5);
  const visibleEvents = events.slice(0, 5);

  const chapterPct =
    metrics && metrics.totalOrganizations > 0
      ? Math.round((metrics.activeOrganizations / metrics.totalOrganizations) * 100)
      : 0;
  const walletPct =
    metrics && metrics.totalUsers > 0
      ? Math.min(100, Math.round((metrics.totalUniversalWallets / metrics.totalUsers) * 100))
      : 0;
  const clearancePct =
    metrics && metrics.totalUsers + totalPending > 0
      ? Math.round((metrics.totalUsers / (metrics.totalUsers + totalPending)) * 100)
      : 100;

  if (loading && !metrics) {
    return (
      <div className="flex flex-col gap-5 pb-6" aria-label="Loading Super Admin Home" aria-busy="true">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {[0, 1, 2, 3].map((idx) => (
            <div
              key={idx}
              className="h-[112px] animate-pulse rounded-[20px] border border-tb-border bg-tb-surface-muted/60"
            />
          ))}
        </div>
        <div className="grid grid-cols-1 gap-5 xl:grid-cols-3">
          {[0, 1, 2].map((idx) => (
            <div
              key={idx}
              className="h-[310px] animate-pulse rounded-[20px] border border-tb-border bg-tb-surface-muted/60"
            />
          ))}
        </div>
        <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
          <div className="h-[320px] animate-pulse rounded-[20px] border border-tb-border bg-tb-surface-muted/60 xl:col-span-7" />
          <div className="h-[320px] animate-pulse rounded-[20px] border border-tb-border bg-tb-surface-muted/60 xl:col-span-5" />
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-5 pb-6" aria-label="Super Admin Home">
      {/* Inline error notice */}
      {(error || directoryError || activityError) && (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-tb-danger/20 bg-tb-danger-soft px-4 py-3 text-[13px] text-tb-danger"
        >
          <span className="font-medium">{error || directoryError || activityError}</span>
          <button
            type="button"
            onClick={onRefresh}
            className="cursor-pointer appearance-none rounded-full border-0 bg-tb-surface px-3.5 py-1.5 text-[12px] font-semibold text-tb-danger transition-opacity hover:opacity-90"
          >
            Retry
          </button>
        </div>
      )}

      {/* Band 1: 4-Column Compact KPI Strip */}
      <section
        aria-label="Platform key metrics"
        className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4"
      >
        <KpiCard
          label="Total Members"
          value={metrics ? fmt(metrics.totalUsers) : '—'}
          hint={selectedOrgName ? `Viewing ${selectedOrgName}` : 'Across all chapters'}
          icon="users"
          tone="violet"
          onClick={() => onChangeTab('memberships')}
        />
        <KpiCard
          label="Active Chapters"
          value={
            metrics
              ? `${fmt(metrics.activeOrganizations)} / ${fmt(metrics.totalOrganizations)}`
              : '—'
          }
          hint={`${chapterPct}% operational`}
          icon="organizations"
          tone="info"
          onClick={() => onChangeTab('organizations')}
        />
        <KpiCard
          label="Credits in Circulation"
          value={metrics ? fmtCredits(metrics.totalBalanceCredits) : '—'}
          hint={
            metrics
              ? `${fmt(metrics.totalUniversalWallets)} active wallets`
              : 'Universal time wallets'
          }
          icon="clock"
          tone="accent"
          onClick={() => onChangeTab('credits')}
        />
        <KpiCard
          label="Pending Approvals"
          value={metrics ? fmt(totalPending) : '—'}
          hint={totalPending > 0 ? 'Requires review' : 'All caught up'}
          icon="memberships"
          tone={totalPending > 0 ? 'danger' : 'violet'}
          onClick={() => {
            onFilterStatus('PENDING');
            onChangeTab('memberships');
          }}
        />
      </section>

      {/* Band 2: 3-Column Operational Cards */}
      <section aria-label="Operational overview" className="grid grid-cols-1 gap-5 xl:grid-cols-3">
        {/* Card 1: Pending Approvals Queue */}
        <article className="flex flex-col rounded-[20px] border border-tb-border bg-tb-surface p-5">
          <header className="mb-4 flex items-start justify-between gap-2">
            <div>
              <h2 className="text-[16px] font-semibold text-tb-ink">Pending Approvals</h2>
              <p className="mt-0.5 text-[12px] text-tb-ink-muted">
                {totalPending > 0
                  ? `${fmt(totalPending)} waiting for staff review`
                  : 'Membership approval queue'}
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                onFilterStatus('PENDING');
                onChangeTab('memberships');
              }}
              className="cursor-pointer appearance-none rounded-full border-0 bg-tb-primary-soft px-3 py-1 text-[11.5px] font-semibold text-tb-primary-ink transition-opacity hover:opacity-85"
            >
              View all
            </button>
          </header>

          {pendingQueue.length === 0 ? (
            <div className="flex flex-1 flex-col items-center justify-center rounded-2xl bg-tb-surface-muted/60 px-4 py-8 text-center">
              <span className="mb-2 inline-flex h-10 w-10 items-center justify-center rounded-full bg-tb-primary-soft text-tb-primary-ink">
                <Icon name="check" size={18} />
              </span>
              <p className="text-[13.5px] font-semibold text-tb-ink">All caught up</p>
              <p className="mt-0.5 text-[12px] text-tb-ink-muted">
                No pending member approvals right now.
              </p>
            </div>
          ) : (
            <ul className="m-0 flex list-none flex-col gap-3 p-0">
              {pendingQueue.map((item, idx) => (
                <li
                  key={item.id}
                  className="flex items-center justify-between gap-3 rounded-xl px-1.5 py-1 transition-colors hover:bg-tb-surface-muted/70"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <span
                      className={`inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-[12px] font-bold ${AVATAR_TONES[idx % AVATAR_TONES.length]}`}
                      aria-hidden="true"
                    >
                      {initials(item.name)}
                    </span>
                    <div className="min-w-0">
                      <p className="truncate text-[13.5px] font-semibold text-tb-ink">
                        {item.name}
                      </p>
                      <p className="truncate text-[11.5px] text-tb-ink-muted">{item.subtitle}</p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      onReviewMember({ id: item.id, organizationId: item.organizationId })
                    }
                    className="shrink-0 cursor-pointer appearance-none rounded-full border-0 bg-tb-primary-soft px-3 py-1 text-[11.5px] font-semibold text-tb-primary-ink transition-colors hover:bg-tb-primary hover:text-white"
                  >
                    Review
                  </button>
                </li>
              ))}
            </ul>
          )}
        </article>

        {/* Card 2: Municipalities & Chapters */}
        <article className="flex flex-col rounded-[20px] border border-tb-border bg-tb-surface p-5">
          <header className="mb-4 flex items-start justify-between gap-2">
            <div>
              <h2 className="text-[16px] font-semibold text-tb-ink">Municipalities</h2>
              <p className="mt-0.5 text-[12px] text-tb-ink-muted">
                {directoryLoading && organizations.length === 0
                  ? 'Loading chapters…'
                  : `${fmt(organizations.length)} registered ${organizations.length === 1 ? 'chapter' : 'chapters'}`}
              </p>
            </div>
            <button
              type="button"
              onClick={() => onChangeTab('organizations')}
              className="cursor-pointer appearance-none rounded-full border-0 bg-tb-primary-soft px-3 py-1 text-[11.5px] font-semibold text-tb-primary-ink transition-opacity hover:opacity-85"
            >
              Manage
            </button>
          </header>

          {visibleOrgs.length === 0 ? (
            <div className="flex flex-1 flex-col items-center justify-center rounded-2xl bg-tb-surface-muted/60 px-4 py-8 text-center">
              <p className="text-[13px] text-tb-ink-muted">No chapters registered yet.</p>
            </div>
          ) : (
            <ul className="m-0 flex list-none flex-col gap-3 p-0">
              {visibleOrgs.map((org, idx) => {
                const isSelected = tenant === org.id;
                return (
                  <li key={org.id}>
                    <button
                      type="button"
                      onClick={() => onSelectTenant(org.id)}
                      className="flex w-full cursor-pointer items-center justify-between gap-3 rounded-xl border-0 bg-transparent px-1.5 py-1 text-left transition-colors hover:bg-tb-surface-muted/70"
                    >
                      <div className="flex min-w-0 items-center gap-3">
                        <span
                          className={`inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-[12px] font-bold ${AVATAR_TONES[(idx + 1) % AVATAR_TONES.length]}`}
                          aria-hidden="true"
                        >
                          {initials(org.name)}
                        </span>
                        <div className="min-w-0">
                          <p className="truncate text-[13.5px] font-semibold text-tb-ink">
                            {org.name}
                          </p>
                          <p className="truncate text-[11.5px] text-tb-ink-muted">
                            {isSelected ? 'Currently scoped' : 'Click to scope chapter'}
                          </p>
                        </div>
                      </div>
                      <span
                        className={`shrink-0 rounded-full px-3 py-1 text-[11.5px] font-semibold ${
                          isSelected
                            ? 'bg-tb-primary text-white'
                            : 'bg-tb-primary-soft text-tb-primary-ink'
                        }`}
                      >
                        {isSelected ? 'Scoped' : 'Active'}
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </article>

        {/* Card 3: Recent Activity Feed */}
        <article className="flex flex-col rounded-[20px] border border-tb-border bg-tb-surface p-5">
          <header className="mb-4 flex items-start justify-between gap-2">
            <div>
              <h2 className="text-[16px] font-semibold text-tb-ink">Recent Activity</h2>
              <p className="mt-0.5 text-[12px] text-tb-ink-muted">
                {activityScope ? `Latest in ${activityScope}` : 'Live platform audit feed'}
              </p>
            </div>
            <button
              type="button"
              onClick={() => onChangeTab('audit')}
              className="cursor-pointer appearance-none rounded-full border-0 bg-tb-primary-soft px-3 py-1 text-[11.5px] font-semibold text-tb-primary-ink transition-opacity hover:opacity-85"
            >
              Audit log
            </button>
          </header>

          {visibleEvents.length === 0 ? (
            <div className="flex flex-1 flex-col items-center justify-center rounded-2xl bg-tb-surface-muted/60 px-4 py-8 text-center">
              <p className="text-[13px] text-tb-ink-muted">No recent audit events recorded.</p>
            </div>
          ) : (
            <ul className="m-0 flex list-none flex-col gap-3 p-0">
              {visibleEvents.map((ev) => {
                const orgTitle = ev.organizationId ? orgNameById.get(ev.organizationId) : undefined;
                return (
                  <li
                    key={ev.id}
                    className="flex items-start gap-3 rounded-xl px-1.5 py-1 transition-colors hover:bg-tb-surface-muted/70"
                  >
                    <span
                      className="mt-0.5 inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-tb-surface-muted text-tb-primary-ink"
                      aria-hidden="true"
                    >
                      <Icon name={activityIcon(ev.eventType)} size={15} />
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[13px] font-semibold text-tb-ink">
                        {eventLabel(ev.eventType)}
                      </p>
                      <p className="mt-0.5 truncate text-[11.5px] text-tb-ink-muted">
                        {[orgTitle, relativeTime(ev.createdAt)].filter(Boolean).join(' · ')}
                      </p>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </article>
      </section>

      {/* Band 3: 2-Column Analytics & Platform Snapshot */}
      <section aria-label="Analytics and health" className="grid grid-cols-1 gap-5 xl:grid-cols-12">
        <div className="xl:col-span-7">
          <ActivityTrend points={metrics?.activityTrend} />
        </div>

        <article className="flex flex-col justify-between rounded-[20px] border border-tb-border bg-tb-surface p-5 xl:col-span-5">
          <div>
            <header className="mb-4 flex items-start justify-between gap-2">
              <div>
                <h2 className="text-[16px] font-semibold text-tb-ink">Platform Snapshot</h2>
                <p className="mt-0.5 text-[12px] text-tb-ink-muted">
                  Live health indicators across chapters
                </p>
              </div>
              <button
                type="button"
                onClick={onRefresh}
                className="cursor-pointer appearance-none rounded-full border border-tb-border bg-tb-surface px-3 py-1 text-[11.5px] font-medium text-tb-ink-muted transition-colors hover:text-tb-ink"
              >
                Refresh
              </button>
            </header>

            <div className="overflow-hidden rounded-xl border border-tb-border">
              <div className="grid grid-cols-12 bg-tb-surface-muted px-3.5 py-2 text-[10.5px] font-semibold tracking-wider text-tb-ink-muted uppercase">
                <span className="col-span-5">Metric</span>
                <span className="col-span-4">Progress</span>
                <span className="col-span-3 text-right">Value</span>
              </div>
              <div className="divide-y divide-tb-border">
                <SnapshotRow
                  title="Active Chapters"
                  sub="Municipal network"
                  pct={chapterPct}
                  value={metrics ? `${metrics.activeOrganizations}/${metrics.totalOrganizations}` : '—'}
                />
                <SnapshotRow
                  title="Wallet Adoption"
                  sub="Universal wallets"
                  pct={walletPct}
                  value={metrics ? fmt(metrics.totalUniversalWallets) : '—'}
                />
                <SnapshotRow
                  title="Approval Clearance"
                  sub="Verified vs pending"
                  pct={clearancePct}
                  value={`${clearancePct}%`}
                />
                <SnapshotRow
                  title="Credit Pool"
                  sub="Time credits held"
                  pct={metrics && metrics.totalBalanceCredits > 0 ? 100 : 0}
                  value={metrics ? `${fmtCredits(metrics.totalBalanceCredits)} h` : '—'}
                />
              </div>
            </div>
          </div>

          <div className="mt-4 flex flex-wrap items-center gap-2 pt-2">
            <button
              type="button"
              onClick={() => onChangeTab('community')}
              className="cursor-pointer appearance-none rounded-full border-0 bg-tb-primary-soft px-3.5 py-1.5 text-[12px] font-semibold text-tb-primary-ink transition-colors hover:bg-tb-primary hover:text-white"
            >
              Community Events
            </button>
            <button
              type="button"
              onClick={() => onChangeTab('reports')}
              className="cursor-pointer appearance-none rounded-full border-0 bg-tb-surface-muted px-3.5 py-1.5 text-[12px] font-semibold text-tb-ink transition-colors hover:bg-tb-primary-soft hover:text-tb-primary-ink"
            >
              Reports
            </button>
            <button
              type="button"
              onClick={() => onChangeTab('requests')}
              className="cursor-pointer appearance-none rounded-full border-0 bg-tb-surface-muted px-3.5 py-1.5 text-[12px] font-semibold text-tb-ink transition-colors hover:bg-tb-primary-soft hover:text-tb-primary-ink"
            >
              Requests
            </button>
          </div>
        </article>
      </section>
    </div>
  );
}

function KpiCard({
  label,
  value,
  hint,
  icon,
  tone,
  onClick,
}: {
  label: string;
  value: string;
  hint: string;
  icon: IconName;
  tone: 'violet' | 'info' | 'accent' | 'danger';
  onClick: () => void;
}) {
  const toneClass =
    tone === 'danger'
      ? 'bg-tb-danger-soft text-tb-danger'
      : tone === 'accent'
        ? 'bg-tb-accent-soft text-tb-accent'
        : tone === 'info'
          ? 'bg-tb-info-soft text-tb-info'
          : 'bg-tb-primary-soft text-tb-primary-ink';

  return (
    <button
      type="button"
      onClick={onClick}
      className="group flex w-full cursor-pointer flex-col justify-between rounded-[20px] border border-tb-border bg-tb-surface p-5 text-left transition-colors hover:border-tb-primary/40"
    >
      <div className="flex items-center justify-between gap-2">
        <span className="text-[12.5px] font-medium text-tb-ink-muted">{label}</span>
        <span
          className={`inline-flex h-8 w-8 items-center justify-center rounded-full ${toneClass}`}
          aria-hidden="true"
        >
          <Icon name={icon} size={16} />
        </span>
      </div>
      <div className="mt-3">
        <p className="text-[24px] leading-tight font-bold tracking-tight text-tb-ink">{value}</p>
        <p className="mt-1 text-[11.5px] text-tb-ink-muted">{hint}</p>
      </div>
    </button>
  );
}

function SnapshotRow({
  title,
  sub,
  pct,
  value,
}: {
  title: string;
  sub: string;
  pct: number;
  value: string;
}) {
  const clamped = Math.max(0, Math.min(100, pct));
  return (
    <div className="grid grid-cols-12 items-center gap-2 bg-tb-surface px-3.5 py-2.5">
      <div className="col-span-5 min-w-0">
        <p className="truncate text-[12.5px] font-semibold text-tb-ink">{title}</p>
        <p className="truncate text-[11px] text-tb-ink-muted">{sub}</p>
      </div>
      <div className="col-span-4 flex items-center gap-2">
        <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-tb-surface-muted">
          <div
            className="h-full rounded-full bg-tb-accent transition-all"
            style={{ width: `${clamped}%` }}
          />
        </div>
        <span className="w-8 text-right text-[11px] font-medium text-tb-ink-muted">
          {clamped}%
        </span>
      </div>
      <div className="col-span-3 text-right text-[13.5px] font-bold text-tb-primary">{value}</div>
    </div>
  );
}
