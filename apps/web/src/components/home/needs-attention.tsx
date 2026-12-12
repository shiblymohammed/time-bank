'use client';

import { useEffect, useState } from 'react';
import { Icon, type IconName } from '@/components/shared/icons';
import { ApiError, backend } from '@/lib/api';

export type AttentionDestination = 'safety' | 'requests' | 'instant-help' | 'memberships';

const queueDetails = {
  safety: {
    icon: 'safety',
    shortLabel: 'Safety',
    badge: 'Safety alert',
    hint: 'Check on the member or volunteer and log follow-up',
    summaryDesc: 'Urgent SOS or check-in alerts raised during visits.',
    action: 'Open safety alerts',
    tone: 'danger',
  },
  dispatch: {
    icon: 'requests',
    shortLabel: 'Dispatch',
    badge: 'Needs volunteer',
    hint: 'Match and assign an available volunteer to this request',
    summaryDesc: 'Approved help requests waiting for a volunteer match.',
    action: 'Open requests',
    tone: 'primary',
  },
  visits: {
    icon: 'calendar',
    shortLabel: 'Visits',
    badge: 'Visit review',
    hint: 'Review scheduled visit status or coordinator check-in',
    summaryDesc: 'Scheduled assistance sessions needing staff review.',
    action: 'Open requests',
    tone: 'primary',
  },
  instant: {
    icon: 'lightning',
    shortLabel: 'Instant Help',
    badge: 'Verify session',
    hint: 'Verify completed Instant Help before releasing credits',
    summaryDesc: 'On-the-spot help logs waiting for verification.',
    action: 'Open Instant Help',
    tone: 'accent',
  },
  members: {
    icon: 'memberships',
    shortLabel: 'Memberships',
    badge: 'New applicant',
    hint: 'Verify identity, ward NOC, and approve membership',
    summaryDesc: 'New community members waiting for onboarding approval.',
    action: 'Open memberships',
    tone: 'primary',
  },
} satisfies Record<
  string,
  {
    icon: IconName;
    shortLabel: string;
    badge: string;
    hint: string;
    summaryDesc: string;
    action: string;
    tone: 'danger' | 'primary' | 'accent';
  }
>;

type QueueId = keyof typeof queueDetails;
type Row = { id: string; label: string; detail?: string };
type Queue = { total: number; rows: Row[]; capped?: boolean };
type Group = {
  id: QueueId;
  title: string;
  destination: AttentionDestination;
  load: () => Promise<Queue>;
};
type GroupResult = Pick<Group, 'id' | 'title' | 'destination'> & {
  queue?: Queue;
  error?: string;
  keepPrevious?: boolean;
};
type RequestRow = {
  id: string;
  requestNumber: string;
  serviceCatalog?: { customLabelEn?: string; globalService?: { nameEn: string } };
};
type Member = {
  id: string;
  membershipNumber?: string;
  user?: { fullName?: string };
};

function queueGroups(organizationId: string, signal: AbortSignal): Group[] {
  const base = `/organizations/${organizationId}`;
  const get = <T,>(path: string) => backend<T>(`${base}/${path}`, 'GET', undefined, signal);
  const requests = async (filter: 'needsDispatch' | 'needsReview') => {
    const result = await get<{ data: RequestRow[]; total: number }>(
      `requests?${filter}=true&limit=5`,
    );
    return {
      total: result.total,
      rows: result.data.map((row) => ({
        id: row.id,
        label:
          row.serviceCatalog?.customLabelEn ||
          row.serviceCatalog?.globalService?.nameEn ||
          'Help request',
        detail: row.requestNumber,
      })),
    };
  };
  return [
    {
      id: 'safety',
      title: 'Safety alerts',
      destination: 'safety',
      load: async () => {
        const alerts = await get<
          {
            id: string;
            status: string;
            request: { serviceName: string; requestNumber: string };
          }[]
        >('safety-alerts');
        const ordered = [...alerts].sort(
          (a, b) => Number(b.status === 'OPEN') - Number(a.status === 'OPEN'),
        );
        return {
          total: alerts.length,
          capped: alerts.length === 100,
          rows: ordered.slice(0, 5).map((alert) => ({
            id: alert.id,
            label: alert.request.serviceName,
            detail: `${alert.status === 'OPEN' ? 'New alert' : 'Acknowledged'} · ${alert.request.requestNumber}`,
          })),
        };
      },
    },
    {
      id: 'dispatch',
      title: 'Requests needing a volunteer',
      destination: 'requests',
      load: () => requests('needsDispatch'),
    },
    {
      id: 'visits',
      title: 'Scheduled visits needing review',
      destination: 'requests',
      load: () => requests('needsReview'),
    },
    {
      id: 'instant',
      title: 'Instant Help to verify',
      destination: 'instant-help',
      load: async () => {
        const sessions = await get<
          { id: string; volunteerName: string | null; membershipNumber: string }[]
        >('instant-help/reviews?status=PENDING');
        return {
          total: sessions.length,
          capped: sessions.length === 100,
          rows: sessions.slice(0, 5).map((session) => ({
            id: session.id,
            label: session.volunteerName || 'Volunteer',
            detail: session.membershipNumber,
          })),
        };
      },
    },
    {
      id: 'members',
      title: 'Open membership applications',
      destination: 'memberships',
      load: async () => {
        const batches = await Promise.all(
          ['PENDING_REVIEW', 'APPLIED'].map((status) =>
            get<{ memberships: Member[]; total: number }>(`memberships?status=${status}&limit=5`),
          ),
        );
        return {
          total: batches.reduce((total, batch) => total + batch.total, 0),
          rows: batches
            .flatMap((batch) => batch.memberships)
            .slice(0, 5)
            .map((member) => ({
              id: member.id,
              label: member.user?.fullName || 'Membership application',
              ...(member.membershipNumber ? { detail: member.membershipNumber } : {}),
            })),
        };
      },
    },
  ];
}

export function NeedsAttention({
  organizationId,
  revision,
  onOpen,
  onExpired,
}: {
  organizationId: string;
  revision: number;
  onOpen: (destination: AttentionDestination, id: string) => void;
  onExpired: () => void;
}) {
  const [groups, setGroups] = useState<GroupResult[] | null>(null);
  const [refresh, setRefresh] = useState(0);
  const [loading, setLoading] = useState(true);
  const [activeFilter, setActiveFilter] = useState<'all' | QueueId>('all');

  useEffect(() => {
    const controller = new AbortController();
    let inFlight = false;
    async function load() {
      if (inFlight || controller.signal.aborted) return;
      inFlight = true;
      setLoading(true);
      const result: GroupResult[] = await Promise.all(
        queueGroups(organizationId, controller.signal).map(async ({ load, ...group }) => {
          try {
            return { ...group, queue: await load() };
          } catch (error) {
            if (!controller.signal.aborted && error instanceof ApiError && error.status === 401)
              onExpired();
            const status = error instanceof ApiError ? error.status : undefined;
            return {
              ...group,
              error:
                group.id === 'dispatch' && status === 400
                  ? 'The running API could not load the dispatch queue. Check that the API is up to date.'
                  : 'Could not load this queue. Use Refresh to retry.',
              keepPrevious: status !== 401 && status !== 403,
            };
          }
        }),
      );
      if (!controller.signal.aborted) {
        setGroups((previous) =>
          result.map((group) => {
            const cached =
              group.keepPrevious && previous?.find((item) => item.id === group.id)?.queue;
            return cached ? { ...group, queue: cached } : group;
          }),
        );
        setLoading(false);
      }
      inFlight = false;
    }
    void load();
    const timer = setInterval(() => {
      if (!document.hidden) void load();
    }, 30_000);
    return () => {
      clearInterval(timer);
      controller.abort();
    };
  }, [organizationId, revision, refresh, onExpired]);

  const countOf = (id: QueueId) => groups?.find((item) => item.id === id)?.queue?.total ?? 0;
  const totalWaiting = groups?.reduce((sum, item) => sum + (item.queue?.total ?? 0), 0) ?? 0;
  const safetyCount = countOf('safety');
  const dispatchCount = countOf('dispatch');
  const visitsCount = countOf('visits');
  const instantCount = countOf('instant');
  const membersCount = countOf('members');
  const serviceTasksTotal = dispatchCount + visitsCount + instantCount;

  const totalQueues = groups?.length ?? 5;
  const clearedQueues =
    groups?.filter((item) => !item.error && (item.queue?.total ?? 0) === 0).length ?? 0;
  const clearPct = groups ? Math.round((clearedQueues / Math.max(1, totalQueues)) * 100) : 100;

  const allItems = (groups ?? []).flatMap((group) =>
    (group.queue?.rows ?? []).map((row) => ({
      key: `${group.id}:${row.id}`,
      queueId: group.id,
      destination: group.destination,
      id: row.id,
      label: row.label,
      detail: row.detail,
      meta: queueDetails[group.id],
    })),
  );

  const visibleItems =
    activeFilter === 'all' ? allItems : allItems.filter((item) => item.queueId === activeFilter);

  const firstUrgentGroup = groups?.find((g) => (g.queue?.total ?? 0) > 0);
  const firstItem = allItems[0];

  const handlePrimaryAction = () => {
    if (firstItem) {
      onOpen(firstItem.destination, firstItem.id);
    } else if (firstUrgentGroup) {
      onOpen(firstUrgentGroup.destination, '');
    } else {
      onOpen('requests', '');
    }
  };

  const initialsFrom = (text: string) => {
    const clean = text.trim();
    if (!clean) return '•';
    const parts = clean.split(/\s+/).filter(Boolean);
    if (parts.length >= 2) return `${parts[0]![0] ?? ''}${parts[1]![0] ?? ''}`.toUpperCase();
    return clean.slice(0, 2).toUpperCase();
  };

  const ringRadius = 40;
  const ringCircumference = 2 * Math.PI * ringRadius;
  const ringOffset = ringCircumference * (1 - clearPct / 100);
  const queueErrors = (groups ?? []).filter((g) => Boolean(g.error));

  const badgeToneClass = (tone: 'danger' | 'primary' | 'accent') => {
    if (tone === 'danger') return 'bg-tb-danger-soft text-tb-danger';
    if (tone === 'accent') return 'bg-tb-accent-soft text-tb-accent';
    return 'bg-tb-primary-soft text-tb-primary-ink';
  };

  return (
    <section aria-labelledby="staff-queue-title" className="space-y-5 p-1">
      <h2 id="staff-queue-title" className="sr-only">
        Work queues needing attention
      </h2>

      {queueErrors.length > 0 && (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-tb-danger/25 bg-tb-danger-soft px-4 py-3 text-xs text-tb-danger"
        >
          <div className="flex items-center gap-2">
            <Icon name="complaints" size={16} />
            <span>
              {queueErrors.length === 1
                ? `${queueErrors[0]!.title}: ${queueErrors[0]!.error}`
                : `${queueErrors.length} work queues could not be refreshed.`}
            </span>
          </div>
          <button
            type="button"
            disabled={loading}
            onClick={() => setRefresh((n) => n + 1)}
            className="cursor-pointer appearance-none rounded-full border-0 bg-tb-surface px-3 py-1 text-[11.5px] font-semibold text-tb-ink"
          >
            Retry
          </button>
        </div>
      )}

      {!groups ? (
        <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
          {[0, 1, 2].map((idx) => (
            <div
              key={idx}
              className="h-44 animate-pulse rounded-[20px] border border-tb-border bg-tb-surface-muted/60"
            />
          ))}
        </div>
      ) : (
        <>
          {/* Row 1: 3 Bordered White Cards */}
          <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
            {/* Card 1: Priority Action Summary */}
            <section className="flex flex-col justify-between rounded-[20px] border border-tb-border bg-tb-surface p-5">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h3 className="text-[16px] font-semibold text-tb-ink">Priority Queue</h3>
                  <p className="mt-0.5 text-[12px] text-tb-ink-muted">
                    Live items waiting for staff review
                  </p>
                </div>
                <span
                  className={[
                    'inline-flex shrink-0 items-center rounded-full px-3 py-1 text-[11px] font-semibold',
                    safetyCount > 0
                      ? 'bg-tb-danger-soft text-tb-danger'
                      : totalWaiting > 0
                        ? 'bg-tb-primary-soft text-tb-primary-ink'
                        : 'bg-tb-surface-muted text-tb-ink-muted',
                  ].join(' ')}
                >
                  {safetyCount > 0
                    ? `${safetyCount} Safety`
                    : totalWaiting > 0
                      ? 'Active'
                      : 'All Clear'}
                </span>
              </div>

              <div className="my-4">
                <strong
                  className={[
                    'text-[32px] leading-none font-bold tracking-tight',
                    safetyCount > 0 ? 'text-tb-danger' : 'text-tb-primary-ink',
                  ].join(' ')}
                >
                  {totalWaiting.toLocaleString('en-IN')}
                </strong>
                <p className="mt-1.5 text-[12px] text-tb-ink-muted">
                  {totalWaiting > 0
                    ? safetyCount > 0
                      ? 'Safety alerts require immediate coordinator attention.'
                      : `${serviceTasksTotal} service tasks and ${membersCount} membership reviews open.`
                    : 'All municipal queues are clear right now.'}
                </p>
              </div>

              <button
                type="button"
                onClick={handlePrimaryAction}
                className={[
                  'inline-flex w-full cursor-pointer appearance-none items-center justify-center gap-2 rounded-full border-0 px-4 py-2.5 text-[12.5px] font-medium text-white transition-colors',
                  safetyCount > 0
                    ? 'bg-tb-danger hover:opacity-90'
                    : 'bg-tb-primary hover:bg-tb-primary-hover',
                ].join(' ')}
              >
                <span>
                  {firstItem
                    ? `Open next ${firstItem.meta.shortLabel.toLowerCase()}`
                    : 'Open requests workspace'}
                </span>
                <Icon name="arrowRight" size={14} />
              </button>
            </section>

            {/* Card 2: Service & Onboarding Breakdown */}
            <section className="flex flex-col justify-between rounded-[20px] border border-tb-border bg-tb-surface p-5">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h3 className="text-[16px] font-semibold text-tb-ink">Active Tasks</h3>
                  <p className="mt-0.5 text-[12px] text-tb-ink-muted">
                    {serviceTasksTotal} service · {membersCount} onboarding
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setRefresh((n) => n + 1)}
                  disabled={loading}
                  aria-label="Refresh queues"
                  title="Refresh queues"
                  className="flex h-7 w-7 shrink-0 cursor-pointer appearance-none items-center justify-center rounded-full border border-tb-border bg-transparent text-tb-ink-muted transition-colors hover:border-tb-primary hover:text-tb-primary-ink disabled:opacity-50"
                >
                  <Icon name="refresh" size={13} />
                </button>
              </div>

              <div className="mt-3 space-y-2.5">
                {(
                  [
                    { id: 'dispatch', label: 'Needs Volunteer', count: dispatchCount },
                    { id: 'visits', label: 'Visit Reviews', count: visitsCount },
                    { id: 'instant', label: 'Instant Help', count: instantCount },
                    { id: 'members', label: 'Memberships', count: membersCount },
                  ] as const
                ).map((item) => {
                  const pct =
                    totalWaiting > 0 ? Math.min(100, Math.round((item.count / totalWaiting) * 100)) : 0;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setActiveFilter(item.id)}
                      className="flex w-full cursor-pointer appearance-none flex-col gap-1 rounded-xl border-0 bg-transparent p-1 text-left transition-colors hover:bg-tb-surface-muted"
                    >
                      <div className="flex items-center justify-between text-[12.5px]">
                        <span className="font-medium text-tb-ink">{item.label}</span>
                        <span className="font-semibold text-tb-primary-ink">{item.count}</span>
                      </div>
                      <div className="h-1.5 w-full overflow-hidden rounded-full bg-tb-surface-muted">
                        <div
                          className="h-full rounded-full bg-tb-accent transition-all"
                          style={{ width: `${item.count > 0 ? Math.max(8, pct) : 0}%` }}
                        />
                      </div>
                    </button>
                  );
                })}
              </div>
            </section>

            {/* Card 3: Queue Health Ring */}
            <section className="flex flex-col justify-between rounded-[20px] border border-tb-border bg-tb-surface p-5">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h3 className="text-[16px] font-semibold text-tb-ink">Queue Health</h3>
                  <p className="mt-0.5 text-[12px] text-tb-ink-muted">
                    {clearedQueues} of {totalQueues} queues clear
                  </p>
                </div>
                <span className="inline-flex shrink-0 items-center rounded-full bg-tb-primary-soft px-3 py-1 text-[11px] font-semibold text-tb-primary-ink">
                  {clearPct}% Clear
                </span>
              </div>

              <div className="my-2 flex items-center justify-center gap-5">
                <div className="relative flex h-24 w-24 shrink-0 items-center justify-center">
                  <svg viewBox="0 0 100 100" className="h-24 w-24 -rotate-90">
                    <circle
                      cx="50"
                      cy="50"
                      r={ringRadius}
                      fill="none"
                      stroke="var(--tb-surface-muted)"
                      strokeWidth="9"
                    />
                    <circle
                      cx="50"
                      cy="50"
                      r={ringRadius}
                      fill="none"
                      stroke="var(--tb-primary)"
                      strokeWidth="9"
                      strokeLinecap="round"
                      strokeDasharray={ringCircumference}
                      strokeDashoffset={ringOffset}
                    />
                  </svg>
                  <span className="absolute text-lg font-bold text-tb-ink">{clearPct}%</span>
                </div>
                <div className="space-y-1 text-[12px] text-tb-ink-muted">
                  <p className="font-semibold text-tb-ink">
                    {clearPct === 100 ? 'Healthy Operations' : 'Items In Progress'}
                  </p>
                  <p>Auto-refreshes every 30s while this tab is open.</p>
                </div>
              </div>
            </section>
          </div>

          {/* Row 2: Priority Action Stream + Work Queues Breakdown */}
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
            {/* Left: Priority Action Stream */}
            <section className="flex flex-col rounded-[20px] border border-tb-border bg-tb-surface p-5 lg:col-span-7">
              <header className="mb-4 flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h3 className="text-[16px] font-semibold text-tb-ink">Priority Action Stream</h3>
                  <p className="mt-0.5 text-[12px] text-tb-ink-muted">
                    Click any item to jump straight into its review screen
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-1.5" role="tablist" aria-label="Filter queue items">
                  {(
                    [
                      { id: 'all', label: `All (${allItems.length})` },
                      { id: 'safety', label: `Safety (${safetyCount})` },
                      { id: 'dispatch', label: `Dispatch (${dispatchCount})` },
                      { id: 'visits', label: `Visits (${visitsCount})` },
                      { id: 'instant', label: `Instant (${instantCount})` },
                      { id: 'members', label: `Members (${membersCount})` },
                    ] as const
                  ).map((chip) => {
                    const active = activeFilter === chip.id;
                    return (
                      <button
                        key={chip.id}
                        type="button"
                        role="tab"
                        aria-selected={active}
                        onClick={() => setActiveFilter(chip.id)}
                        className={[
                          'cursor-pointer appearance-none rounded-full border-0 px-3 py-1 text-[11.5px] font-medium transition-colors',
                          active
                            ? 'bg-tb-dark-pill text-white'
                            : 'bg-tb-surface-muted text-tb-ink-muted hover:text-tb-ink',
                        ].join(' ')}
                      >
                        {chip.label}
                      </button>
                    );
                  })}
                </div>
              </header>

              {visibleItems.length === 0 ? (
                <div className="flex flex-col items-center justify-center rounded-2xl bg-tb-surface-muted/50 py-10 text-center">
                  <span className="flex h-11 w-11 items-center justify-center rounded-full bg-tb-primary-soft text-tb-primary-ink">
                    <Icon name="check" size={20} />
                  </span>
                  <h4 className="mt-3 text-sm font-semibold text-tb-ink">All caught up</h4>
                  <p className="mt-1 text-xs text-tb-ink-muted">
                    No pending items in this filter right now.
                  </p>
                </div>
              ) : (
                <ul className="divide-y divide-tb-border/70">
                  {visibleItems.map((item) => (
                    <li key={item.key}>
                      <button
                        type="button"
                        onClick={() => onOpen(item.destination, item.id)}
                        className="flex w-full cursor-pointer appearance-none items-center gap-3 rounded-xl border-0 bg-transparent px-2 py-3 text-left transition-colors hover:bg-tb-surface-muted"
                      >
                        <span
                          className={[
                            'flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-xs font-bold',
                            badgeToneClass(item.meta.tone),
                          ].join(' ')}
                        >
                          {initialsFrom(item.label)}
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-[13.5px] font-semibold text-tb-ink">
                            {item.label}
                          </span>
                          <span className="block truncate text-[11.5px] text-tb-ink-muted">
                            {item.detail ? `${item.detail} · ${item.meta.hint}` : item.meta.hint}
                          </span>
                        </span>
                        <span
                          className={[
                            'hidden shrink-0 items-center rounded-full px-3 py-1 text-[11px] font-semibold sm:inline-flex',
                            badgeToneClass(item.meta.tone),
                          ].join(' ')}
                        >
                          {item.meta.badge}
                        </span>
                        <span className="text-tb-ink-muted">
                          <Icon name="arrowRight" size={14} />
                        </span>
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </section>

            {/* Right: Work Queues Breakdown */}
            <aside className="flex flex-col rounded-[20px] border border-tb-border bg-tb-surface p-5 lg:col-span-5">
              <header className="mb-4">
                <h3 className="text-[16px] font-semibold text-tb-ink">Work Queues</h3>
                <p className="mt-0.5 text-[12px] text-tb-ink-muted">
                  All municipal queues by status and volume
                </p>
              </header>

              <div className="grid grid-cols-12 rounded-xl bg-tb-surface-muted px-3.5 py-2 text-[10.5px] font-semibold tracking-wider text-tb-ink-muted uppercase">
                <span className="col-span-6">Queue</span>
                <span className="col-span-3">Status</span>
                <span className="col-span-3 text-right">Count</span>
              </div>

              <ol className="divide-y divide-tb-border/70">
                {groups.map((group) => {
                  const meta = queueDetails[group.id];
                  const count = group.queue?.total ?? 0;
                  const capped = group.queue?.capped;
                  return (
                    <li key={group.id}>
                      <button
                        type="button"
                        onClick={() => onOpen(group.destination, '')}
                        className="grid w-full cursor-pointer appearance-none grid-cols-12 items-center gap-2 border-0 bg-transparent px-2 py-3 text-left transition-colors hover:bg-tb-surface-muted"
                      >
                        <div className="col-span-6 flex min-w-0 items-center gap-2.5">
                          <span
                            className={[
                              'flex h-8 w-8 shrink-0 items-center justify-center rounded-xl',
                              badgeToneClass(meta.tone),
                            ].join(' ')}
                          >
                            <Icon name={meta.icon} size={15} />
                          </span>
                          <span className="min-w-0">
                            <span className="block truncate text-[13px] font-semibold text-tb-ink">
                              {meta.shortLabel}
                            </span>
                            <span className="block truncate text-[11px] text-tb-ink-muted">
                              {meta.action}
                            </span>
                          </span>
                        </div>
                        <div className="col-span-3">
                          <span
                            className={[
                              'inline-flex items-center rounded-full px-2.5 py-0.5 text-[10.5px] font-semibold',
                              count > 0
                                ? group.id === 'safety'
                                  ? 'bg-tb-danger-soft text-tb-danger'
                                  : 'bg-tb-primary-soft text-tb-primary-ink'
                                : 'bg-tb-surface-muted text-tb-ink-muted',
                            ].join(' ')}
                          >
                            {count > 0 ? 'Active' : 'Clear'}
                          </span>
                        </div>
                        <strong className="col-span-3 text-right text-[14px] font-bold text-tb-primary-ink">
                          {capped ? `${count}+` : count}
                        </strong>
                      </button>
                    </li>
                  );
                })}
              </ol>
            </aside>
          </div>
        </>
      )}
    </section>
  );
}
