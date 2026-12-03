'use client';
import { useEffect, useRef, useState } from 'react';
import { ApiError, backend } from '@/lib/api';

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
const stamp = (time: string) => new Date(time).toLocaleString('en-IN');

export function MerchantClaims({
  base,
  onExpired,
  onApproved,
}: {
  base: string;
  onExpired: () => void;
  onApproved: () => void;
}) {
  const [activity, setActivity] = useState<Activity | null>(null);
  const [now, setNow] = useState(Date.now);
  const clockOffset = useRef(0);
  const [revision, setRevision] = useState(0);
  const [working, setWorking] = useState('');
  const [error, setError] = useState('');
  const [fetchError, setFetchError] = useState('');
  const [receipt, setReceipt] = useState('');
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
  return (
    <>
      <section className="na-card cu-section-card" aria-labelledby="pending-claims">
        <header className="cu-card-head">
          <h3 id="pending-claims">Pending claims</h3>
        </header>
        <div className="cu-card-body">
          {fetchError && <p role="alert">{fetchError}</p>}
          {error && <p role="alert">{error}</p>}
          {receipt && (
            <p className="ih-banner is-success" role="status">
              {receipt}
            </p>
          )}
          <p className="help-text" role="status">
            {activity
              ? activity.pending.length
                ? `${activity.pending.length} waiting for approval`
                : 'No claims waiting for approval.'
              : 'Loading shop activity…'}
          </p>
          <div className="cu-mod-list">
            {activity?.pending.map((claim) => {
              const seconds = Math.max(0, Math.ceil((Date.parse(claim.expires_at) - now) / 1000));
              return (
                <article key={claim.id} className="cu-mod-card">
                  <div className="cu-mod-top">
                    <div>
                      <strong>
                        {claim.member_name} · {claim.title}
                      </strong>
                      <div className="help-text">
                        {claim.coins} coins ·{' '}
                        {seconds
                          ? `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')} remaining`
                          : 'Expired'}
                      </div>
                    </div>
                    <button
                      type="button"
                      className="btn btn-primary"
                      disabled={!seconds || !!working}
                      onClick={() => void approve(claim)}
                    >
                      {working === claim.id ? 'Approving…' : 'Approve'}
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      </section>
      {activity && (
        <div className="cu-moderation-grid">
          <section className="na-card cu-section-card">
            <header className="cu-card-head">
              <h3>Recent visitors</h3>
            </header>
            <div className="cu-card-body">
              {activity.visitors.length ? (
                <ul>
                  {activity.visitors.map((visit) => (
                    <li key={visit.id}>
                      <strong>{visit.member_name}</strong> · {stamp(visit.visited_at)}
                    </li>
                  ))}
                </ul>
              ) : (
                <p>No shop scans yet.</p>
              )}
            </div>
          </section>
          <section className="na-card cu-section-card">
            <header className="cu-card-head">
              <h3>Claim history</h3>
            </header>
            <div className="cu-card-body">
              {activity.history.length ? (
                <ul>
                  {activity.history.map((claim) => (
                    <li key={claim.id}>
                      <strong>
                        {claim.member_name} · {claim.title}
                      </strong>
                      <div className="help-text">
                        {claim.coins} coins ·{' '}
                        {claim.status === 'REDEEMED'
                          ? 'Approved'
                          : claim.status === 'CANCELLED'
                            ? 'Cancelled'
                            : 'Expired'}{' '}
                        · {stamp(claim.created_at)}
                      </div>
                    </li>
                  ))}
                </ul>
              ) : (
                <p>No completed claims yet.</p>
              )}
            </div>
          </section>
        </div>
      )}
    </>
  );
}
