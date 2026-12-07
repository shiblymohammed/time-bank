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
    barClass: 'is-rose',
    tone: 'rose',
  },
  dispatch: {
    icon: 'requests',
    shortLabel: 'Dispatch',
    badge: 'Needs volunteer',
    hint: 'Match and assign an available volunteer to this request',
    summaryDesc: 'Approved help requests waiting for a volunteer match.',
    action: 'Open requests',
    barClass: 'is-indigo',
    tone: 'blue',
  },
  visits: {
    icon: 'calendar',
    shortLabel: 'Visits',
    badge: 'Visit review',
    hint: 'Review scheduled visit status or coordinator check-in',
    summaryDesc: 'Scheduled assistance sessions needing staff review.',
    action: 'Open requests',
    barClass: 'is-purple',
    tone: 'violet',
  },
  instant: {
    icon: 'lightning',
    shortLabel: 'Instant Help',
    badge: 'Verify session',
    hint: 'Verify completed Instant Help before releasing credits',
    summaryDesc: 'On-the-spot help logs waiting for verification.',
    action: 'Open Instant Help',
    barClass: 'is-amber',
    tone: 'amber',
  },
  members: {
    icon: 'memberships',
    shortLabel: 'Memberships',
    badge: 'New applicant',
    hint: 'Verify identity, ward NOC, and approve membership',
    summaryDesc: 'New community members waiting for onboarding approval.',
    action: 'Open memberships',
    barClass: 'is-teal',
    tone: 'emerald',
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
    barClass: string;
    tone: string;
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
              error: group.id === 'dispatch' && status === 400
                ? 'The running API could not load the dispatch queue. Check that the API is up to date.'
                : 'Could not load this queue. Use Refresh to retry.',
              keepPrevious: status !== 401 && status !== 403,
            };
          }
        }),
      );
      if (!controller.signal.aborted) {
        setGroups((previous) => result.map((group) => {
          const cached = group.keepPrevious && previous?.find((item) => item.id === group.id)?.queue;
          return cached ? { ...group, queue: cached } : group;
        }));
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
  const clearedQueues = groups?.filter((item) => !item.error && (item.queue?.total ?? 0) === 0).length ?? 0;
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

  const ringRadius = 42;
  const ringCircumference = 2 * Math.PI * ringRadius;
  const ringOffset = ringCircumference * (1 - clearPct / 100);

  const queueErrors = (groups ?? []).filter((g) => Boolean(g.error));

  return (
    <section className="na-dashboard" aria-labelledby="staff-queue-title">
      <h2 id="staff-queue-title" className="sr-only">Work queues needing attention</h2>

      {!groups ? (
        <div className="na-loading-card">
          <Icon name="refresh" size={18} />
          <span>Checking all 5 work queues for items needing your attention…</span>
        </div>
      ) : (
        <>
          {/* Row 1: 3 Signature Hero Cards (matching Overview geometry) */}
          <div className="na-hero-row">
            <button
              type="button"
              className={`na-hero-card na-hero-primary${safetyCount > 0 ? ' is-safety' : totalWaiting > 0 ? ' is-urgent' : ''}`}
              onClick={handlePrimaryAction}
            >
              <span className="na-hero-orbits" aria-hidden="true" />
              <div className="na-hero-top">
                <span className="na-live-pill">
                  <i aria-hidden="true" />
                  {safetyCount > 0
                    ? 'Urgent safety alert'
                    : totalWaiting > 0
                      ? 'Action needed'
                      : 'All caught up'}
                </span>
                <span className="na-launch-circle" aria-hidden="true">
                  <Icon name="arrowRight" size={14} />
                </span>
              </div>

              <div className="na-primary-center">
                <strong className="na-hero-value">{totalWaiting.toLocaleString('en-IN')}</strong>
                <span className="na-primary-titles">
                  <strong>{totalWaiting === 1 ? 'Item waiting' : 'Items waiting'}</strong>
                  <small>
                    {firstUrgentGroup
                      ? `Top priority: ${firstUrgentGroup.title.toLowerCase()}`
                      : 'Every work queue is clear right now'}
                  </small>
                </span>
              </div>

              <div className="na-hero-dock">
                {allItems.length > 0 ? (
                  <span className="na-dock-left">
                    <span className="na-avatar-stack" aria-hidden="true">
                      {allItems.slice(0, 3).map((item, idx) => (
                        <span key={item.key} className="na-stack-circle" data-tone={idx}>
                          {initialsFrom(item.label)}
                        </span>
                      ))}
                      {totalWaiting > 3 && (
                        <span className="na-stack-circle na-stack-plus">+{totalWaiting - 3}</span>
                      )}
                    </span>
                    <span className="na-dock-caption">
                      {firstItem ? `Next: ${firstItem.label}` : `${totalWaiting} waiting`}
                    </span>
                  </span>
                ) : (
                  <span className="na-dock-calm">No pending cases across queues</span>
                )}
                <span className="na-hero-chip">
                  {totalWaiting > 0 ? 'Handle next →' : 'Browse'}
                </span>
              </div>
            </button>

            <button
              type="button"
              className="na-hero-card na-hero-surface"
              onClick={() => onOpen(instantCount > dispatchCount + visitsCount ? 'instant-help' : 'requests', '')}
            >
              <div className="na-hero-top">
                <span className="na-hero-label">Help &amp; visit tasks</span>
                <span className="na-hero-mini-icon" aria-hidden="true">
                  <Icon name="requests" size={16} />
                </span>
              </div>

              <div className="na-inline-val">
                <strong className="na-hero-value">{serviceTasksTotal.toLocaleString('en-IN')}</strong>
                <span>open</span>
              </div>

              <div className="na-progress-block">
                <div className="na-progress-labels">
                  <strong>{dispatchCount} dispatch · {visitsCount} visits</strong>
                  <span>{instantCount} instant</span>
                </div>
                <div className="na-segments" aria-hidden="true">
                  <span className={dispatchCount > 0 ? 'is-blue' : ''} />
                  <span className={visitsCount > 0 ? 'is-violet' : ''} />
                  <span className={instantCount > 0 ? 'is-amber' : ''} />
                </div>
              </div>
            </button>

            <div className="na-hero-card na-hero-dark">
              <div className="na-dark-copy">
                <span className="na-hero-label">Queue health</span>
                <div className="na-dark-pct">
                  <strong>{clearPct}</strong>
                  <span>%</span>
                </div>
                <span className="na-dark-sub">
                  {clearedQueues} of {totalQueues} work queues clear
                </span>
                <button
                  type="button"
                  className="na-dark-refresh"
                  disabled={loading}
                  onClick={() => setRefresh((value) => value + 1)}
                >
                  <Icon name="refresh" size={13} />
                  {loading ? 'Refreshing…' : 'Refresh now'}
                </button>
              </div>

              <div className="na-dark-ring-wrap">
                <svg
                  viewBox="0 0 108 108"
                  width="104"
                  height="104"
                  role="img"
                  aria-label={`Queue clearance: ${clearPct}% of queues clear`}
                >
                  <circle
                    cx="54"
                    cy="54"
                    r={ringRadius}
                    fill="none"
                    stroke="rgba(255, 255, 255, 0.12)"
                    strokeWidth="10"
                  />
                  <circle
                    cx="54"
                    cy="54"
                    r={ringRadius}
                    fill="none"
                    stroke={totalWaiting === 0 ? '#22c55e' : '#ff8400'}
                    strokeWidth="10"
                    strokeLinecap="round"
                    visibility={clearPct === 0 ? 'hidden' : undefined}
                    strokeDasharray={ringCircumference}
                    strokeDashoffset={ringOffset}
                    transform="rotate(-90 54 54)"
                    style={{ transition: 'stroke-dashoffset 0.6s ease' }}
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
                    {clearedQueues}/{totalQueues}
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
                    clear
                  </text>
                </svg>
              </div>
            </div>
          </div>

          {/* Row 2: Priority Action Stream (Left 1.85fr) + All 5 Queues Breakdown (Right 1fr) */}
          <div className="na-main-row">
            <section className="na-card na-inbox-card" aria-labelledby="na-inbox-heading">
              <div className="na-inbox-head">
                <div>
                  <h3 id="na-inbox-heading">Priority Action List</h3>
                  <p>
                    {totalWaiting > 0
                      ? 'Sorted by urgency — select any item to open and resolve it.'
                      : 'Items appear here automatically whenever a member or request needs staff action.'}
                  </p>
                </div>

                <div className="na-filter-pills" role="group" aria-label="Filter action list by queue">
                  <button
                    type="button"
                    className="na-filter-pill"
                    aria-pressed={activeFilter === 'all'}
                    onClick={() => setActiveFilter('all')}
                  >
                    All <span>{totalWaiting}</span>
                  </button>
                  {groups.map((group) => {
                    const c = group.queue?.total ?? 0;
                    return (
                      <button
                        key={group.id}
                        type="button"
                        className="na-filter-pill"
                        aria-pressed={activeFilter === group.id}
                        onClick={() => setActiveFilter(group.id)}
                      >
                        {queueDetails[group.id].shortLabel} <span>{c}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {queueErrors.length > 0 && (
                <div className="na-error-banner" role="alert">
                  <Icon name="complaints" size={17} />
                  <div>
                    {queueErrors.map((g) => (
                      <p key={g.id}>
                        <strong>{g.title}:</strong> {g.error}
                      </p>
                    ))}
                  </div>
                  <button
                    type="button"
                    className="btn btn-sm btn-secondary"
                    disabled={loading}
                    onClick={() => setRefresh((value) => value + 1)}
                  >
                    Retry
                  </button>
                </div>
              )}

              {visibleItems.length > 0 ? (
                <ul className="na-action-list" role="list">
                  {visibleItems.map((item) => (
                    <li key={item.key}>
                      <button
                        type="button"
                        className="na-action-row"
                        data-tone={item.meta.tone}
                        onClick={() => onOpen(item.destination, item.id)}
                      >
                        <span className="na-action-icon" aria-hidden="true">
                          <Icon name={item.meta.icon} size={18} />
                        </span>
                        <span className="na-action-copy">
                          <span className="na-action-top">
                            <strong>{item.label}</strong>
                            <span className="na-action-badge">{item.meta.badge}</span>
                            {item.detail && <code className="na-action-ref">{item.detail}</code>}
                          </span>
                          <small>{item.meta.hint}</small>
                        </span>
                        <span className="na-action-cta">
                          Resolve <Icon name="arrowRight" size={14} />
                        </span>
                      </button>
                    </li>
                  ))}
                </ul>
              ) : (
                <div className="na-all-clear">
                  <span className="na-clear-badge" aria-hidden="true">
                    <Icon name="check" size={22} />
                  </span>
                  <strong>
                    {activeFilter === 'all'
                      ? 'Everything is caught up!'
                      : `No waiting items in ${queueDetails[activeFilter].shortLabel}`}
                  </strong>
                  <p>
                    {activeFilter === 'all'
                      ? 'There are no pending safety alerts, unassigned requests, visit reviews, or applications right now.'
                      : queueDetails[activeFilter].summaryDesc}
                  </p>
                  <div className="na-clear-actions">
                    {activeFilter !== 'all' ? (
                      <>
                        <button
                          type="button"
                          className="btn btn-secondary btn-sm"
                          onClick={() => setActiveFilter('all')}
                        >
                          Show all queues
                        </button>
                        <button
                          type="button"
                          className="btn btn-primary btn-sm"
                          onClick={() => {
                            const target = groups.find((g) => g.id === activeFilter);
                            if (target) onOpen(target.destination, '');
                          }}
                        >
                          {queueDetails[activeFilter].action} <Icon name="arrowRight" size={14} />
                        </button>
                      </>
                    ) : (
                      <>
                        <button
                          type="button"
                          className="btn btn-secondary btn-sm"
                          onClick={() => onOpen('requests', '')}
                        >
                          View service requests
                        </button>
                        <button
                          type="button"
                          className="btn btn-secondary btn-sm"
                          onClick={() => onOpen('memberships', '')}
                        >
                          View memberships
                        </button>
                      </>
                    )}
                  </div>
                </div>
              )}
            </section>

            <aside className="na-card na-breakdown-card" aria-labelledby="na-breakdown-heading">
              <header className="na-breakdown-head">
                <div>
                  <h3 id="na-breakdown-heading">Work Queues</h3>
                  <p>Jump directly to any workspace</p>
                </div>
                <span className="na-auto-tag">Live · 30s</span>
              </header>

              <div className="na-summary-box" role="group" aria-label="Category totals">
                <div>
                  <span>Safety</span>
                  <strong>{safetyCount.toLocaleString('en-IN')}</strong>
                </div>
                <div>
                  <span>Requests</span>
                  <strong>{serviceTasksTotal.toLocaleString('en-IN')}</strong>
                </div>
                <div>
                  <span>Members</span>
                  <strong>{membersCount.toLocaleString('en-IN')}</strong>
                </div>
              </div>

              <ol className="na-queue-bars" role="list">
                {groups.map((group, idx) => {
                  const total = group.queue?.total ?? 0;
                  const meta = queueDetails[group.id];
                  const barWidth =
                    total > 0 ? Math.min(94, Math.max(34, total * 26)) : 14;
                  return (
                    <li key={group.id}>
                      <button
                        type="button"
                        className="na-bar-row"
                        onClick={() => onOpen(group.destination, '')}
                      >
                        <div className="na-bar-top">
                          <span className="na-bar-idx">{idx + 1}</span>
                          <span className="na-bar-title">{group.title}</span>
                          <strong className={`na-bar-val${total > 0 ? ' is-nonzero' : ''}`}>
                            {total.toLocaleString('en-IN')}{group.queue?.capped ? '+' : ''}
                          </strong>
                        </div>
                        <p className="na-bar-desc">{meta.summaryDesc}</p>
                        <span className="na-bar-track" aria-hidden="true">
                          <span
                            className={`na-bar-fill ${meta.barClass}`}
                            style={{ width: `${barWidth}%` }}
                          />
                        </span>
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
