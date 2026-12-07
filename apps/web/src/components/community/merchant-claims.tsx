'use client';
import React, { useEffect, useRef, useState } from 'react';
import { ApiError, backend } from '@/lib/api';
import { Icon } from '@/components/shared/icons';

type Claim = {
  id: string;
  title: string;
  coins: number;
  member_name: string;
  created_at: string;
  expires_at: string;
  status: string;
};
type Visit = { id: string; member_name: string; visited_at: string };
type Activity = { pending: Claim[]; history: Claim[]; visitors: Visit[]; serverTime: string };

const stamp = (time: string) =>
  new Date(time).toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  });

export function MerchantClaims({
  base,
  onExpired,
  onApproved,
  leftBottom,
  rightTop,
}: {
  base: string;
  onExpired: () => void;
  onApproved: () => void;
  leftBottom?: React.ReactNode;
  rightTop?: React.ReactNode;
}) {
  const [activity, setActivity] = useState<Activity | null>(null);
  const [now, setNow] = useState(Date.now);
  const clockOffset = useRef(0);
  const [revision, setRevision] = useState(0);
  const [working, setWorking] = useState('');
  const [error, setError] = useState('');
  const [fetchError, setFetchError] = useState('');
  const [receipt, setReceipt] = useState('');
  const [feedTab, setFeedTab] = useState<'visitors' | 'history'>('visitors');

  useEffect(() => {
    const abort = new AbortController();
    let retry: ReturnType<typeof setTimeout>;
    async function refresh() {
      try {
        const next = await backend<Activity>(
          base + '/merchant/activity',
          'GET',
          undefined,
          abort.signal,
        );
        if (abort.signal.aborted) return;
        clockOffset.current = Date.parse(next.serverTime) - Date.now();
        setNow(Date.now() + clockOffset.current);
        setActivity(next);
        setFetchError('');
      } catch (cause) {
        if (abort.signal.aborted) return;
        if (cause instanceof ApiError && cause.status === 401) {
          onExpired();
          return;
        }
        if (cause instanceof ApiError && (cause.status === 403 || cause.status === 404))
          setActivity(null);
        setFetchError('Could not refresh shop activity. Reconnecting…');
      }
      if (!abort.signal.aborted) retry = setTimeout(refresh, 3000);
    }
    void refresh();
    const clock = setInterval(() => setNow(Date.now() + clockOffset.current), 1000);
    return () => {
      abort.abort();
      clearTimeout(retry);
      clearInterval(clock);
    };
  }, [base, revision, onExpired]);

  async function approve(claim: Claim) {
    setWorking(claim.id);
    setError('');
    setReceipt('');
    try {
      const result = await backend<{ id: string }>(
        base + '/claims/' + claim.id + '/approve',
        'POST',
        {},
      );
      setReceipt(`Approved · ${claim.title} for ${claim.member_name} · Receipt ${result.id}`);
      setActivity(
        (previous) =>
          previous && {
            ...previous,
            pending: previous.pending.filter((row) => row.id !== claim.id),
          },
      );
      onApproved();
    } catch (cause) {
      if (cause instanceof ApiError && cause.status === 401) onExpired();
      else
        setError(cause instanceof Error ? cause.message : 'Check claim history before retrying.');
    } finally {
      setRevision((value) => value + 1);
      setWorking('');
    }
  }

  const pendingCount = activity?.pending.length ?? 0;
  const visitorsCount = activity?.visitors.length ?? 0;
  const historyCount = activity?.history.length ?? 0;

  const queueSection = (
    <section className="mp-card" aria-labelledby="pending-claims">
      <header className="mp-card-head">
        <div className="mp-card-title-row">
          <span className="mp-live-dot" aria-hidden="true" />
          <h2 id="pending-claims">Pending Claims</h2>
          <span className={`mp-count-pill ${pendingCount > 0 ? 'is-warn' : ''}`}>
            {pendingCount}
          </span>
        </div>
        <span className="mp-live-hint">Auto-refreshes every 3s</span>
      </header>

      <div className="mp-card-body">
        {fetchError && (
          <div className="mp-banner is-error" role="alert">
            <Icon name="complaints" size={15} />
            <span>{fetchError}</span>
          </div>
        )}
        {error && (
          <div className="mp-banner is-error" role="alert">
            <Icon name="complaints" size={15} />
            <span>{error}</span>
          </div>
        )}
        {receipt && (
          <div className="mp-banner is-success" role="status">
            <Icon name="check" size={15} />
            <span>{receipt}</span>
          </div>
        )}

        {!activity ? (
          <p className="mp-empty-copy" role="status">
            Loading live counter claims…
          </p>
        ) : activity.pending.length === 0 ? (
          <div className="mp-empty-state" role="status">
            <span className="mp-empty-icon" aria-hidden="true">
              <Icon name="check" size={18} />
            </span>
            <div>
              <strong>No claims waiting for approval</strong>
              <p>When a member scans your counter QR and redeems an offer, it appears here immediately.</p>
            </div>
          </div>
        ) : (
          <div className="mp-claim-list">
            {activity.pending.map((claim) => {
              const seconds = Math.max(
                0,
                Math.ceil((Date.parse(claim.expires_at) - now) / 1000),
              );
              const urgent = seconds > 0 && seconds <= 30;
              const expired = seconds === 0;
              const timerLabel = expired
                ? 'Expired'
                : `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')} left`;

              return (
                <article
                  key={claim.id}
                  className={`mp-claim-row ${urgent ? 'is-urgent' : ''} ${expired ? 'is-expired' : ''}`}
                >
                  <div className="mp-claim-info">
                    <div className="mp-claim-top">
                      <strong>{claim.member_name}</strong>
                      <span className="mp-coin-chip">{claim.coins} coins</span>
                      <span
                        className={`mp-timer-chip ${
                          expired || urgent ? 'is-danger' : 'is-warn'
                        }`}
                      >
                        {timerLabel}
                      </span>
                    </div>
                    <div className="mp-claim-sub">{claim.title}</div>
                  </div>
                  <button
                    type="button"
                    className="btn btn-primary"
                    disabled={expired || !!working}
                    onClick={() => void approve(claim)}
                  >
                    <Icon name="check" size={15} />
                    {working === claim.id ? 'Approving…' : 'Approve'}
                  </button>
                </article>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );

  const activitySection = activity ? (
    <section className="mp-card" aria-label="Shop visitors and claim history">
      <header className="mp-card-head mp-card-head-tabs">
        <div className="mp-mini-tabs" role="tablist" aria-label="Shop activity feed">
          <button
            type="button"
            role="tab"
            aria-selected={feedTab === 'visitors'}
            className={`mp-mini-tab ${feedTab === 'visitors' ? 'active' : ''}`}
            onClick={() => setFeedTab('visitors')}
          >
            Recent Visitors
            <span className="mp-mini-tab-count">{visitorsCount}</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={feedTab === 'history'}
            className={`mp-mini-tab ${feedTab === 'history' ? 'active' : ''}`}
            onClick={() => setFeedTab('history')}
          >
            Claim History
            <span className="mp-mini-tab-count">{historyCount}</span>
          </button>
        </div>
      </header>

      <div className="mp-card-body mp-card-body-flush">
        {feedTab === 'visitors' ? (
          activity.visitors.length > 0 ? (
            <ul className="mp-feed-list">
              {activity.visitors.map((visit) => (
                <li key={visit.id} className="mp-feed-row">
                  <div className="mp-feed-main">
                    <strong>{visit.member_name}</strong>
                    <span className="mp-feed-meta">Scanned shop QR</span>
                  </div>
                  <span className="mp-feed-time">{stamp(visit.visited_at)}</span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="mp-empty-copy mp-pad">No shop scans recorded yet.</p>
          )
        ) : activity.history.length > 0 ? (
          <ul className="mp-feed-list">
            {activity.history.map((claim) => {
              const statusLabel =
                claim.status === 'REDEEMED'
                  ? 'Approved'
                  : claim.status === 'CANCELLED'
                    ? 'Cancelled'
                    : 'Expired';
              const pillTone =
                claim.status === 'REDEEMED'
                  ? 'is-active'
                  : claim.status === 'CANCELLED'
                    ? 'is-inactive'
                    : 'is-paused';
              return (
                <li key={claim.id} className="mp-feed-row">
                  <div className="mp-feed-main">
                    <div className="mp-feed-title-line">
                      <strong>{claim.member_name}</strong>
                      <span className={`sc-status-pill ${pillTone}`}>
                        <i aria-hidden="true" /> {statusLabel}
                      </span>
                    </div>
                    <span className="mp-feed-meta">
                      {claim.title} · {claim.coins} coins
                    </span>
                  </div>
                  <span className="mp-feed-time">{stamp(claim.created_at)}</span>
                </li>
              );
            })}
          </ul>
        ) : (
          <p className="mp-empty-copy mp-pad">No completed claims yet.</p>
        )}
      </div>
    </section>
  ) : null;

  if (leftBottom || rightTop) {
    return (
      <div className="mp-grid">
        <div className="mp-col">
          {queueSection}
          {leftBottom}
        </div>
        <div className="mp-col">
          {rightTop}
          {activitySection}
        </div>
      </div>
    );
  }

  return (
    <div className="mp-stack">
      {queueSection}
      {activitySection}
    </div>
  );
}
