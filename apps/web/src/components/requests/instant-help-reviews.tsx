'use client';

import { useEffect, useRef, useState } from 'react';
import { Icon } from '@/components/shared/icons';
import { backend, ApiError } from '@/lib/api';
import { indiaTime } from '@/lib/request-utils';

type StatusKey = 'PENDING' | 'RUNNING' | 'NEEDS_INFO' | 'APPROVED' | 'REJECTED';

type Session = {
  id: string;
  description: string;
  status: string;
  volunteerName: string | null;
  membershipNumber: string;
  membershipStatus: string;
  startedAt: string;
  finishedAt: string | null;
  locationLabel: string;
  latitude: number | null;
  longitude: number | null;
  reportedMinutes: number | null;
  approvedMinutes: number | null;
  notes: string | null;
  reviewNotes: string | null;
  version: number;
  photos: string[];
  voiceDurationMs: number | null;
  creditsEarned: number;
};

const STATUS_TABS: {
  id: StatusKey;
  label: string;
  shortLabel: string;
  hint: string;
}[] = [
  {
    id: 'PENDING',
    label: 'Awaiting review',
    shortLabel: 'Awaiting',
    hint: 'Completed on-the-spot help sessions waiting for time verification and credit payout.',
  },
  {
    id: 'RUNNING',
    label: 'Live timers',
    shortLabel: 'Running',
    hint: 'Active volunteer timers currently in progress (or abandoned timers that need closing).',
  },
  {
    id: 'NEEDS_INFO',
    label: 'Needs info',
    shortLabel: 'Needs info',
    hint: 'Sessions flagged for follow-up clarification before a final credit decision.',
  },
  {
    id: 'APPROVED',
    label: 'Approved',
    shortLabel: 'Approved',
    hint: 'Verified sessions whose approved minutes have been credited to the volunteer wallet.',
  },
  {
    id: 'REJECTED',
    label: 'Not approved',
    shortLabel: 'Rejected',
    hint: 'Closed or declined sessions where no time credits were issued.',
  },
];

const ALL_STATUSES: StatusKey[] = ['PENDING', 'RUNNING', 'NEEDS_INFO', 'APPROVED', 'REJECTED'];

function emptyBuckets(): Record<StatusKey, Session[]> {
  return {
    PENDING: [],
    RUNNING: [],
    NEEDS_INFO: [],
    APPROVED: [],
    REJECTED: [],
  };
}

function volunteerInitials(name: string | null, fallback: string) {
  const source = (name || fallback || 'V').trim();
  const parts = source.split(/\s+/).filter(Boolean);
  if (parts.length >= 2) return `${parts[0]![0] ?? ''}${parts[1]![0] ?? ''}`.toUpperCase();
  return source.slice(0, 2).toUpperCase();
}

function formatElapsed(startedAt: string, finishedAt: string | null) {
  if (!finishedAt) return 'Running';
  const secs = Math.max(0, Math.floor((Date.parse(finishedAt) - Date.parse(startedAt)) / 1000));
  if (secs < 60) return `${secs}s`;
  const mins = Math.floor(secs / 60);
  const remSecs = secs % 60;
  if (mins < 60) return remSecs > 0 ? `${mins}m ${remSecs}s` : `${mins}m`;
  const hrs = Math.floor(mins / 60);
  const remMins = mins % 60;
  return remMins > 0 ? `${hrs}h ${remMins}m` : `${hrs}h`;
}

export function InstantHelpReviews({
  organizationId,
  initialCaseId = '',
  onExpired,
  dashboardRevision,
}: {
  organizationId: string;
  initialCaseId?: string;
  onExpired: () => void;
  dashboardRevision: number;
}) {
  const [status, setStatus] = useState<StatusKey>('PENDING');
  const [refresh, setRefresh] = useState(0);
  const [buckets, setBuckets] = useState<Record<StatusKey, Session[]>>(emptyBuckets);
  const [hasLoadedOnce, setHasLoadedOnce] = useState(false);
  const [selected, setSelected] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [loadError, setLoadError] = useState('');
  const [message, setMessage] = useState('');
  const [minutes, setMinutes] = useState('');
  const [notes, setNotes] = useState('');

  const epoch = useRef(0);
  const mounted = useRef(false);
  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);

  const caseToOpen = useRef(initialCaseId);
  const openedFromAttention = useRef(false);

  useEffect(() => {
    if (!initialCaseId || selected?.id !== initialCaseId || openedFromAttention.current) return;
    const panel = document.getElementById('instant-help-review-detail');
    if (!panel) return;
    openedFromAttention.current = true;
    panel.focus();
    panel.scrollIntoView({ block: 'start' });
  }, [initialCaseId, selected]);

  function choose(row: Session) {
    setSelected(row);
    setNotes('');
    setMinutes(String(Math.max(1, Math.min(row.reportedMinutes ?? 1, 720))));
    setError('');
    setMessage('');
  }

  useEffect(() => {
    if (busy) return;
    const version = ++epoch.current;
    setLoading(true);
    setLoadError('');
    const controller = new AbortController();

    Promise.allSettled(
      ALL_STATUSES.map((st) =>
        backend<Session[]>(
          `/organizations/${organizationId}/instant-help/reviews?status=${st}`,
          'GET',
          undefined,
          controller.signal,
        ),
      ),
    )
      .then((results) => {
        if (controller.signal.aborted || epoch.current !== version) return;
        const unauthorized = results.some(
          (r) => r.status === 'rejected' && r.reason instanceof ApiError && r.reason.status === 401,
        );
        if (unauthorized) {
          onExpired();
          return;
        }
        const forbidden = results.some(
          (r) => r.status === 'rejected' && r.reason instanceof ApiError && r.reason.status === 403,
        );
        if (forbidden) {
          setBuckets(emptyBuckets());
          setSelected(null);
          setLoadError('Coordinator or administrator access is required to review Instant Help.');
          return;
        }

        const next = emptyBuckets();
        let anyFulfilled = false;
        ALL_STATUSES.forEach((st, idx) => {
          const res = results[idx];
          if (res && res.status === 'fulfilled') {
            next[st] = res.value;
            anyFulfilled = true;
          }
        });

        if (!anyFulfilled) {
          setLoadError('Could not load the latest sessions. Use Refresh to retry.');
          return;
        }

        setBuckets(next);
        setHasLoadedOnce(true);

        if (caseToOpen.current) {
          const wanted = caseToOpen.current;
          caseToOpen.current = '';
          let found: { st: StatusKey; session: Session } | null = null;
          for (const st of ALL_STATUSES) {
            const match = next[st].find((row) => row.id === wanted);
            if (match) {
              found = { st, session: match };
              break;
            }
          }
          if (found) {
            setStatus(found.st);
            choose(found.session);
          } else {
            setMessage('This case is no longer waiting for review.');
          }
        } else {
          setSelected((prev) => {
            if (!prev) return null;
            for (const st of ALL_STATUSES) {
              const updated = next[st].find((row) => row.id === prev.id);
              if (updated) return updated;
            }
            return prev;
          });
        }
      })
      .finally(() => {
        if (epoch.current === version) setLoading(false);
      });

    return () => {
      controller.abort();
      epoch.current++;
    };
  }, [organizationId, onExpired, refresh, dashboardRevision, busy]);

  useEffect(() => {
    const id = window.setInterval(() => {
      if (document.visibilityState !== 'visible' || busy) return;
      backend<Session[]>(
        `/organizations/${organizationId}/instant-help/reviews?status=${status}`,
        'GET',
      )
        .then((data) => {
          if (!mounted.current) return;
          setBuckets((old) => ({ ...old, [status]: data }));
        })
        .catch(() => {
          /* Quiet background poll: keep current table state on transient errors. */
        });
    }, 5000);
    return () => window.clearInterval(id);
  }, [organizationId, status, busy]);
  /** Approve or reject. A note is optional; quick approve pays the recorded minutes. */
  async function review(
    decision: 'APPROVE' | 'REJECT',
    target: Session | null = selected,
    quick = false,
  ) {
    if (!target || busy || loading) return;
    const approved = quick ? Math.min(target.reportedMinutes ?? 1, 720) : Number(minutes);
    const note = quick ? '' : notes.trim();
    if (
      decision === 'APPROVE' &&
      (!Number.isInteger(approved) ||
        approved < 1 ||
        approved > Math.min(target.reportedMinutes ?? 0, 720))
    ) {
      setError('Enter whole minutes up to the recorded duration, with a maximum of 720.');
      return;
    }
    setBusy(true);
    setError('');
    setMessage('');
    try {
      const saved = await backend<Session>(
        `/organizations/${organizationId}/instant-help/${target.id}/review`,
        'POST',
        {
          decision,
          version: target.version,
          ...(note ? { notes: note } : {}),
          ...(decision === 'APPROVE' ? { minutes: approved } : {}),
        },
      );
      if (!mounted.current) return;
      setBuckets((old) => {
        const next: Record<StatusKey, Session[]> = {
          PENDING: old.PENDING.filter((r) => r.id !== saved.id),
          RUNNING: old.RUNNING.filter((r) => r.id !== saved.id),
          NEEDS_INFO: old.NEEDS_INFO.filter((r) => r.id !== saved.id),
          APPROVED: old.APPROVED.filter((r) => r.id !== saved.id),
          REJECTED: old.REJECTED.filter((r) => r.id !== saved.id),
        };
        const destKey = (ALL_STATUSES.includes(saved.status as StatusKey)
          ? saved.status
          : decision === 'APPROVE'
            ? 'APPROVED'
            : 'REJECTED') as StatusKey;
        next[destKey] = [saved, ...next[destKey]];
        return next;
      });
      setSelected(quick ? null : saved);
      const who = saved.volunteerName ?? saved.membershipNumber;
      setMessage(
        decision === 'APPROVE'
          ? `Approved ${saved.approvedMinutes} minutes for ${who}. ${saved.creditsEarned} time credits recorded.`
          : `Rejected ${who}'s session. No credits were given.`,
      );
    } catch (e) {
      if (!mounted.current) return;
      if (e instanceof ApiError && e.status === 401) onExpired();
      else {
        setError(e instanceof Error ? e.message : 'Review failed');
        if (e instanceof ApiError && e.status === 409) {
          setSelected(null);
          setRefresh((value) => value + 1);
        }
      }
    } finally {
      if (mounted.current) setBusy(false);
    }
  }

  const rows = buckets[status];
  const pendingRows = buckets.PENDING;
  const runningRows = buckets.RUNNING;
  const needsInfoRows = buckets.NEEDS_INFO;
  const approvedRows = buckets.APPROVED;
  const rejectedRows = buckets.REJECTED;

  const pendingMinutes = pendingRows.reduce((sum, r) => sum + (r.reportedMinutes ?? 0), 0);
  const approvedMinutesTotal = approvedRows.reduce((sum, r) => sum + (r.approvedMinutes ?? 0), 0);
  const approvedCreditsTotal = approvedRows.reduce((sum, r) => sum + (r.creditsEarned ?? 0), 0);

  const decidedTotal = approvedRows.length + rejectedRows.length;
  const verifiedPct =
    decidedTotal + pendingRows.length > 0
      ? Math.round((approvedRows.length / (decidedTotal + pendingRows.length)) * 100)
      : 100;

  const ringRadius = 42;
  const ringCircumference = 2 * Math.PI * ringRadius;
  const ringOffset = ringCircumference * (1 - verifiedPct / 100);

  const currentTabMeta = STATUS_TABS.find((t) => t.id === status) ?? STATUS_TABS[0]!;
  const maxApprovable = selected ? Math.min(selected.reportedMinutes ?? 0, 720) : 0;

  return (
    <section className="ih-dashboard" aria-label="Instant help reviews">
      {/* Row 1: 3 Overview-Matched Signature Hero Cards */}
      <div className="ih-hero-row">
        <button
          type="button"
          className={`na-hero-card na-hero-primary${pendingRows.length > 0 ? ' is-urgent' : ''}`}
          onClick={() => {
            setStatus('PENDING');
            if (pendingRows[0]) choose(pendingRows[0]);
          }}
        >
          <span className="na-hero-orbits" aria-hidden="true" />
          <div className="na-hero-top">
            <span className="na-live-pill">
              <i aria-hidden="true" />
              {pendingRows.length > 0 ? 'Awaiting verification' : 'Queue clear'}
            </span>
            <span className="na-launch-circle" aria-hidden="true">
              <Icon name="arrowRight" size={14} />
            </span>
          </div>

          <div className="na-primary-center">
            <strong className="na-hero-value">{pendingRows.length.toLocaleString('en-IN')}</strong>
            <span className="na-primary-titles">
              <strong>{pendingRows.length === 1 ? 'Session to verify' : 'Sessions to verify'}</strong>
              <small>
                {pendingRows.length > 0
                  ? `${pendingMinutes.toLocaleString('en-IN')} reported minutes waiting`
                  : 'All submitted help logs have been reviewed'}
              </small>
            </span>
          </div>

          <div className="na-hero-dock">
            {pendingRows.length > 0 ? (
              <span className="na-dock-left">
                <span className="na-avatar-stack" aria-hidden="true">
                  {pendingRows.slice(0, 3).map((item, idx) => (
                    <span key={item.id} className="na-stack-circle" data-tone={idx}>
                      {volunteerInitials(item.volunteerName, item.membershipNumber)}
                    </span>
                  ))}
                  {pendingRows.length > 3 && (
                    <span className="na-stack-circle na-stack-plus">+{pendingRows.length - 3}</span>
                  )}
                </span>
                <span className="na-dock-caption">
                  Next: {pendingRows[0]!.volunteerName ?? pendingRows[0]!.membershipNumber}
                </span>
              </span>
            ) : (
              <span className="na-dock-calm">No pending Instant Help logs</span>
            )}
            <span className="na-hero-chip">
              {pendingRows.length > 0 ? 'Inspect next →' : 'View queue'}
            </span>
          </div>
        </button>

        <button
          type="button"
          className="na-hero-card na-hero-surface"
          onClick={() => setStatus('APPROVED')}
        >
          <div className="na-hero-top">
            <span className="na-hero-label">Verified Instant Help</span>
            <span className="na-hero-mini-icon" aria-hidden="true">
              <Icon name="lightning" size={16} />
            </span>
          </div>

          <div className="na-inline-val">
            <strong className="na-hero-value">
              {approvedCreditsTotal.toLocaleString('en-IN', { maximumFractionDigits: 2 })}
            </strong>
            <span>credits</span>
          </div>

          <div className="na-progress-block">
            <div className="na-progress-labels">
              <strong>{approvedRows.length.toLocaleString('en-IN')} approved sessions</strong>
              <span>{approvedMinutesTotal.toLocaleString('en-IN')} min</span>
            </div>
            <div className="na-segments" aria-hidden="true">
              <span className={approvedRows.length > 0 ? 'is-blue' : ''} />
              <span className={approvedMinutesTotal > 0 ? 'is-violet' : ''} />
              <span className={approvedCreditsTotal > 0 ? 'is-amber' : ''} />
            </div>
          </div>
        </button>

        <div className="na-hero-card na-hero-dark">
          <div className="na-dark-copy">
            <span className="na-hero-label">Live &amp; review status</span>
            <div className="na-dark-pct">
              <strong>{runningRows.length.toLocaleString('en-IN')}</strong>
              <span>live</span>
            </div>
            <span className="na-dark-sub">
              {needsInfoRows.length} needs info · {rejectedRows.length} rejected
            </span>
            <button
              type="button"
              className="na-dark-refresh"
              disabled={busy || loading}
              onClick={() => setRefresh((value) => value + 1)}
            >
              <Icon name="refresh" size={13} />
              {loading ? 'Checking…' : 'Check for new'}
            </button>
          </div>

          <div className="na-dark-ring-wrap">
            <svg
              viewBox="0 0 108 108"
              width="104"
              height="104"
              role="img"
              aria-label={`Verification rate: ${verifiedPct}%`}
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
                stroke={pendingRows.length === 0 ? '#22c55e' : '#ff8400'}
                strokeWidth="10"
                strokeLinecap="round"
                visibility={verifiedPct === 0 ? 'hidden' : undefined}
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
                {verifiedPct}%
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
                verified
              </text>
            </svg>
          </div>
        </div>
      </div>

      {/* Status & Feedback Banners */}
      {error && (
        <div className="ih-banner is-error" role="alert">
          <Icon name="complaints" size={17} />
          <span>{error}</span>
        </div>
      )}
      {loadError && (
        <div className="ih-banner is-warning" role="alert">
          <Icon name="complaints" size={17} />
          <span>{loadError}</span>
          <button
            type="button"
            className="btn btn-sm btn-secondary"
            disabled={busy || loading}
            onClick={() => setRefresh((value) => value + 1)}
          >
            Retry
          </button>
        </div>
      )}
      {message && (
        <div className="ih-banner is-success" role="status">
          <Icon name="check" size={17} />
          <span>{message}</span>
        </div>
      )}

      {/* Row 2: Master-Detail Split — Session Queue (Left) + Evidence Inspector / Guide (Right) */}
      <div className="ih-main-row">
        <section className="na-card ih-list-card" aria-labelledby="ih-list-heading">
          <div className="ih-list-head">
            <div>
              <h3 id="ih-list-heading">{currentTabMeta.label}</h3>
              <p>{currentTabMeta.hint}</p>
            </div>

            <div className="na-filter-pills" role="tablist" aria-label="Session status filter">
              {STATUS_TABS.map((tab) => {
                const count = buckets[tab.id].length;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    className="na-filter-pill"
                    aria-selected={status === tab.id}
                    aria-pressed={status === tab.id}
                    disabled={busy}
                    onClick={() => {
                      setStatus(tab.id);
                      setError('');
                    }}
                  >
                    {tab.shortLabel}
                    {hasLoadedOnce && <span>{count}</span>}
                  </button>
                );
              })}
            </div>
          </div>

          {loading && !hasLoadedOnce ? (
            <div className="ih-empty-box" role="status">
              <Icon name="refresh" size={20} />
              <strong>Loading Instant Help sessions…</strong>
              <p>Fetching volunteer logs and evidence records for this municipality.</p>
            </div>
          ) : rows.length === 0 ? (
            <div className="na-all-clear">
              <span className="na-clear-badge" aria-hidden="true">
                <Icon name={status === 'PENDING' ? 'check' : 'lightning'} size={22} />
              </span>
              <strong>
                {status === 'PENDING'
                  ? 'No sessions waiting for review'
                  : `No sessions in "${currentTabMeta.label}"`}
              </strong>
              <p>
                {status === 'PENDING'
                  ? 'When a volunteer records spontaneous help in the mobile app and stops their timer, it appears here for credit approval.'
                  : currentTabMeta.hint}
              </p>
              {status !== 'PENDING' && pendingRows.length > 0 && (
                <div className="na-clear-actions">
                  <button
                    type="button"
                    className="btn btn-primary btn-sm"
                    onClick={() => setStatus('PENDING')}
                  >
                    Review {pendingRows.length} waiting {pendingRows.length === 1 ? 'session' : 'sessions'} →
                  </button>
                </div>
              )}
            </div>
          ) : (
            <ul className="ih-session-list" role="list">
              {rows.map((row) => {
                const isSelected = selected?.id === row.id;
                const who = row.volunteerName ?? row.membershipNumber;
                const quickMins = Math.min(row.reportedMinutes ?? 1, 720);
                return (
                  <li
                    key={row.id}
                    className={`ih-session-card${isSelected ? ' is-selected' : ''}`}
                  >
                    <div className="ih-session-main" onClick={() => choose(row)}>
                      <span className="ih-volunteer-avatar" aria-hidden="true">
                        {volunteerInitials(row.volunteerName, row.membershipNumber)}
                      </span>

                      <div className="ih-session-body">
                        <div className="ih-session-top">
                          <strong>{who}</strong>
                          <code className="na-action-ref">{row.membershipNumber}</code>
                          <span className="ih-duration-badge" data-running={row.reportedMinutes == null ? 'true' : undefined}>
                            <Icon name="clock" size={12} />
                            {row.reportedMinutes == null ? 'Timer running' : `${row.reportedMinutes} min`}
                          </span>
                        </div>

                        <p className="ih-session-desc">
                          {row.notes || row.description}
                        </p>

                        <div className="ih-session-meta">
                          <span>{indiaTime(row.startedAt)}</span>
                          {row.locationLabel && <span>· {row.locationLabel}</span>}
                          {row.photos.length > 0 && (
                            <span className="ih-evidence-chip">
                              {row.photos.length} {row.photos.length === 1 ? 'photo' : 'photos'}
                            </span>
                          )}
                          {row.voiceDurationMs != null && (
                            <span className="ih-evidence-chip">
                              Voice ({Math.ceil(row.voiceDurationMs / 1000)}s)
                            </span>
                          )}
                          {row.status === 'APPROVED' && row.creditsEarned > 0 && (
                            <span className="ih-credit-chip">
                              +{row.creditsEarned} cr
                            </span>
                          )}
                        </div>
                      </div>
                    </div>

                    <div className="ih-session-actions">
                      {row.status === 'PENDING' && (
                        <button
                          type="button"
                          className="btn btn-primary btn-sm"
                          disabled={busy}
                          onClick={() => void review('APPROVE', row, true)}
                        >
                          Approve {quickMins}m
                        </button>
                      )}
                      <button
                        type="button"
                        className="btn btn-secondary btn-sm"
                        disabled={busy}
                        onClick={() => choose(row)}
                      >
                        {isSelected ? 'Open' : 'Inspect →'}
                      </button>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}

          <footer className="ih-list-footer">
            <span>Showing up to 100 recent sessions · Max 720 min (12 credits) per session</span>
            {loading && hasLoadedOnce && <span>Refreshing…</span>}
          </footer>
        </section>

        {/* Right Column: Live Evidence Inspector OR Friendly Verification Guide */}
        {selected ? (
          <aside
            id="instant-help-review-detail"
            tabIndex={-1}
            className="na-card ih-inspector-card"
            aria-label="Session evidence"
          >
            <header className="ih-inspector-head">
              <div>
                <span className="ih-status-kicker" data-status={selected.status}>
                  {STATUS_TABS.find((t) => t.id === selected.status)?.label ?? selected.status}
                </span>
                <h3>{selected.description}</h3>
              </div>
              <button
                type="button"
                className="ih-close-btn"
                aria-label="Close details"
                title="Close details"
                disabled={busy}
                onClick={() => setSelected(null)}
              >
                <Icon name="close" size={16} />
              </button>
            </header>

            <div className="ih-volunteer-banner">
              <span className="ih-volunteer-avatar" aria-hidden="true">
                {volunteerInitials(selected.volunteerName, selected.membershipNumber)}
              </span>
              <div className="ih-volunteer-copy">
                <strong>{selected.volunteerName ?? selected.membershipNumber}</strong>
                <small>
                  {selected.membershipNumber} · Membership {selected.membershipStatus.toLowerCase()}
                </small>
              </div>
            </div>

            <div className="na-summary-box" role="group" aria-label="Duration comparison">
              <div>
                <span>Reported</span>
                <strong>
                  {selected.reportedMinutes == null ? 'Live' : `${selected.reportedMinutes}m`}
                </strong>
              </div>
              <div>
                <span>Server timer</span>
                <strong>{formatElapsed(selected.startedAt, selected.finishedAt)}</strong>
              </div>
              <div>
                <span>Approved</span>
                <strong>
                  {selected.approvedMinutes != null ? `${selected.approvedMinutes}m` : '—'}
                </strong>
              </div>
            </div>

            <div className="ih-detail-grid">
              <div className="ih-detail-item">
                <span>Started</span>
                <strong>{indiaTime(selected.startedAt)}</strong>
              </div>
              <div className="ih-detail-item">
                <span>Finished</span>
                <strong>{selected.finishedAt ? indiaTime(selected.finishedAt) : 'Still running'}</strong>
              </div>
              <div className="ih-detail-item is-wide">
                <span>Location</span>
                <div className="ih-location-row">
                  <div>
                    <strong>{selected.locationLabel || 'Location not provided'}</strong>
                    {selected.latitude != null && selected.longitude != null && (
                      <small className="mono">
                        {selected.latitude.toFixed(5)}, {selected.longitude.toFixed(5)}
                      </small>
                    )}
                  </div>
                  {selected.latitude != null && selected.longitude != null && (
                    <a
                      className="btn btn-secondary btn-sm"
                      target="_blank"
                      rel="noreferrer"
                      href={`https://www.google.com/maps?q=${selected.latitude},${selected.longitude}`}
                    >
                      Map pin ↗
                    </a>
                  )}
                </div>
              </div>
            </div>

            <div className="ih-note-box">
              <span className="ih-box-label">Volunteer note</span>
              <p>{selected.notes || 'The volunteer did not add a written note.'}</p>
              {selected.reviewNotes && (
                <div className="ih-prev-review">
                  <strong>Staff note:</strong> {selected.reviewNotes}
                </div>
              )}
            </div>

            {(selected.voiceDurationMs != null || selected.photos.length > 0) ? (
              <div className="ih-evidence-block">
                <span className="ih-box-label">Attached evidence</span>

                {selected.voiceDurationMs != null && (
                  <div className="ih-voice-box" key={selected.id}>
                    <span>
                      Voice note · {Math.ceil(selected.voiceDurationMs / 1000)} sec
                    </span>
                    <audio
                      controls
                      preload="none"
                      aria-label="Play private voice note"
                      src={`/api/backend/organizations/${organizationId}/instant-help/${selected.id}/voice`}
                      onError={() =>
                        setError('Could not load the voice note. Reopen the session to try again.')
                      }
                    />
                  </div>
                )}

                {selected.photos.length > 0 && (
                  <div className="ih-photo-grid">
                    {selected.photos.map((id, index) => (
                      <a
                        key={id}
                        className="ih-photo-link"
                        target="_blank"
                        rel="noreferrer"
                        href={`/api/backend/organizations/${organizationId}/instant-help/${selected.id}/photos/${id}`}
                        aria-label={`Open private evidence photo ${index + 1}`}
                      >
                        {/* Private same-origin gateway supplies authentication; no public image URLs. */}
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={`/api/backend/organizations/${organizationId}/instant-help/${selected.id}/photos/${id}`}
                          alt={`Evidence ${index + 1}`}
                        />
                      </a>
                    ))}
                  </div>
                )}
              </div>
            ) : (
              <p className="ih-no-media">No photos or voice note attached to this session.</p>
            )}

            {['PENDING', 'RUNNING', 'NEEDS_INFO'].includes(selected.status) && (
              <form className="ih-decision-form" onSubmit={(e) => e.preventDefault()}>
                {selected.status === 'PENDING' && (
                  <div className="ih-field">
                    <div className="ih-field-head">
                      <label htmlFor="ih-approve-minutes">Minutes to approve</label>
                      <span>Max {maxApprovable} min</span>
                    </div>
                    <input
                      id="ih-approve-minutes"
                      className="form-input"
                      type="number"
                      min={1}
                      max={maxApprovable}
                      step={1}
                      value={minutes}
                      disabled={busy}
                      onChange={(e) => setMinutes(e.target.value)}
                    />
                  </div>
                )}

                <div className="ih-field">
                  <label htmlFor="ih-volunteer-note">Note for the volunteer (optional)</label>
                  <textarea
                    id="ih-volunteer-note"
                    className="form-input"
                    placeholder="Add context if adjusting minutes or declining…"
                    value={notes}
                    maxLength={2000}
                    disabled={busy}
                    onChange={(e) => setNotes(e.target.value)}
                  />
                </div>

                <div className="ih-decision-actions">
                  {selected.status === 'PENDING' && (
                    <button
                      type="button"
                      className="btn btn-primary"
                      disabled={busy}
                      onClick={() => void review('APPROVE')}
                    >
                      <Icon name="check" size={16} />
                      {busy ? 'Saving…' : `Approve ${minutes || maxApprovable} min`}
                    </button>
                  )}
                  <button
                    type="button"
                    className="btn btn-secondary ih-reject-btn"
                    disabled={busy}
                    onClick={() => void review('REJECT')}
                  >
                    {selected.status === 'RUNNING'
                      ? 'Close abandoned timer'
                      : 'Reject session'}
                  </button>
                </div>
              </form>
            )}
          </aside>
        ) : (
          <aside className="na-card ih-guide-card" aria-labelledby="ih-guide-title">
            <header className="na-breakdown-head">
              <div>
                <h3 id="ih-guide-title">How Review Works</h3>
                <p>Select any session on the left to inspect its evidence</p>
              </div>
              <span className="na-auto-tag">60m = 1 cr</span>
            </header>

            <div className="na-summary-box" role="group" aria-label="Session counts">
              <div>
                <span>Awaiting</span>
                <strong>{pendingRows.length.toLocaleString('en-IN')}</strong>
              </div>
              <div>
                <span>Running</span>
                <strong>{runningRows.length.toLocaleString('en-IN')}</strong>
              </div>
              <div>
                <span>Approved</span>
                <strong>{approvedRows.length.toLocaleString('en-IN')}</strong>
              </div>
            </div>

            <ol className="na-queue-bars" role="list">
              <li>
                <div className="ih-step-item">
                  <div className="na-bar-top">
                    <span className="na-bar-idx">1</span>
                    <span className="na-bar-title">Compare timer &amp; duration</span>
                  </div>
                  <p className="na-bar-desc">
                    Check that the volunteer’s reported minutes match the server-recorded start and finish timestamps.
                  </p>
                  <span className="na-bar-track" aria-hidden="true">
                    <span className="na-bar-fill is-indigo" style={{ width: '78%' }} />
                  </span>
                </div>
              </li>
              <li>
                <div className="ih-step-item">
                  <div className="na-bar-top">
                    <span className="na-bar-idx">2</span>
                    <span className="na-bar-title">Inspect location, photos &amp; voice</span>
                  </div>
                  <p className="na-bar-desc">
                    Open the GPS map pin, private evidence photos, or voice note to confirm the community assistance.
                  </p>
                  <span className="na-bar-track" aria-hidden="true">
                    <span className="na-bar-fill is-purple" style={{ width: '62%' }} />
                  </span>
                </div>
              </li>
              <li>
                <div className="ih-step-item">
                  <div className="na-bar-top">
                    <span className="na-bar-idx">3</span>
                    <span className="na-bar-title">Approve or adjust minutes</span>
                  </div>
                  <p className="na-bar-desc">
                    Quick-approve directly from the list, or adjust approved minutes (up to 720 min) with an optional note.
                  </p>
                  <span className="na-bar-track" aria-hidden="true">
                    <span className="na-bar-fill is-teal" style={{ width: '90%' }} />
                  </span>
                </div>
              </li>
            </ol>

            {rows[0] && (
              <button
                type="button"
                className="ov-manage-btn"
                onClick={() => choose(rows[0]!)}
              >
                Inspect first session →
              </button>
            )}
          </aside>
        )}
      </div>
    </section>
  );
}
