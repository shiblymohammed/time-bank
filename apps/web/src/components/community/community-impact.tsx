'use client';

import { useEffect, useState, type FormEvent } from 'react';
import { backend } from '@/lib/api';
import { Icon } from '@/components/shared/icons';

type Impact = {
  month: string;
  verifiedMinutes: number;
  completedVisits: number;
  targetHours: number | null;
};
const indiaMonth = (date: Date) =>
  new Intl.DateTimeFormat('sv-SE', {
    timeZone: 'Asia/Kolkata',
    year: 'numeric',
    month: '2-digit',
  }).format(date);

export function CommunityImpact({
  organizationId,
  revision,
}: {
  organizationId: string;
  revision: number;
}) {
  const [month, setMonth] = useState(() => indiaMonth(new Date()));
  const [data, setData] = useState<Impact | null>(null);
  const [hours, setHours] = useState('');
  const [refresh, setRefresh] = useState(0);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const path = `/organizations/${organizationId}/community/impact`;
  const current = data?.month === month ? data : null;

  useEffect(() => {
    const request = new AbortController();
    setData(null);
    setError('');
    if (!/^20\d{2}-(0[1-9]|1[0-2])$/.test(month)) return;
    void backend<Impact>(`${path}?month=${month}`, 'GET', undefined, request.signal)
      .then((result) => {
        if (request.signal.aborted) return;
        setData(result);
        setHours(result.targetHours?.toString() ?? '');
      })
      .catch((cause: unknown) => {
        if (!request.signal.aborted)
          setError(cause instanceof Error ? cause.message : 'Could not load impact.');
      });
    return () => request.abort();
  }, [path, month, revision, refresh]);

  async function save(event: FormEvent) {
    event.preventDefault();
    if (!current || saving || !hours) return;
    setSaving(true);
    setError('');
    setNotice('');
    try {
      const saved = await backend<{ targetHours: number }>(`${path}/goal`, 'PUT', {
        month,
        targetHours: Number(hours),
      });
      setData({ ...current, targetHours: saved.targetHours });
      setNotice('Monthly community goal updated.');
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Could not save the goal.');
    } finally {
      setSaving(false);
    }
  }

  const formatter = new Intl.NumberFormat('en-IN', { maximumFractionDigits: 2 });
  const verifiedHrs = current ? current.verifiedMinutes / 60 : 0;
  const pct =
    current?.targetHours && current.targetHours > 0
      ? Math.min(100, Math.round((verifiedHrs / current.targetHours) * 100))
      : 0;

  return (
    <section className="na-card cu-section-card">
      <header className="cu-card-head">
        <div className="cu-head-left">
          <span className="cu-head-icon is-emerald" aria-hidden="true">
            <Icon name="reports" size={18} />
          </span>
          <div>
            <h3>Community Impact &amp; Monthly Goal</h3>
            <p>Track verified volunteer hours and set monthly participation targets.</p>
          </div>
        </div>

        <label className="cu-month-picker">
          <span>Reporting month (IST)</span>
          <input
            className="form-input"
            type="month"
            min="2000-01"
            max="2099-12"
            value={month}
            disabled={saving}
            onChange={(event) => {
              setNotice('');
              setMonth(event.target.value);
            }}
          />
        </label>
      </header>

      <div className="cu-card-body">
        {notice && (
          <div className="ih-banner is-success" role="status">
            <Icon name="check" size={16} />
            <span>{notice}</span>
          </div>
        )}
        {error && (
          <div className="ih-banner is-error" role="alert">
            <Icon name="complaints" size={16} />
            <span>{error}</span>
          </div>
        )}
        {!current && error && (
          <div>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => setRefresh((value) => value + 1)}
            >
              Retry loading impact
            </button>
          </div>
        )}
        {!current && month && !error && (
          <p className="help-text" role="status">Loading community impact…</p>
        )}

        {current && (
          <>
            <div className="cu-impact-grid">
              <article className="cu-impact-tile">
                <span className="cu-head-icon is-blue" aria-hidden="true">
                  <Icon name="clock" size={18} />
                </span>
                <div>
                  <span className="cu-tile-label">Verified Volunteer Hours</span>
                  <strong>{formatter.format(verifiedHrs)} hrs</strong>
                  <small>Completed &amp; verified this month</small>
                </div>
              </article>

              <article className="cu-impact-tile">
                <span className="cu-head-icon is-emerald" aria-hidden="true">
                  <Icon name="check" size={18} />
                </span>
                <div>
                  <span className="cu-tile-label">Completed Visits</span>
                  <strong>{formatter.format(current.completedVisits)}</strong>
                  <small>Assistance visits recorded</small>
                </div>
              </article>

              <article className="cu-impact-tile">
                <span className="cu-head-icon is-purple" aria-hidden="true">
                  <Icon name="crown" size={18} />
                </span>
                <div>
                  <span className="cu-tile-label">Monthly Goal</span>
                  <strong>
                    {current.targetHours !== null
                      ? `${formatter.format(current.targetHours)} hrs`
                      : 'Not set'}
                  </strong>
                  <small>
                    {current.targetHours !== null ? `${pct}% of target reached` : 'Set a goal below'}
                  </small>
                </div>
              </article>
            </div>

            {current.targetHours !== null && (
              <div className="cu-goal-meter">
                <div className="cu-goal-meter-head">
                  <strong>Monthly Goal Progress</strong>
                  <span>
                    {formatter.format(verifiedHrs)} of {formatter.format(current.targetHours)} hrs ({pct}%)
                  </span>
                </div>
                <div
                  className="cu-goal-track"
                  role="progressbar"
                  aria-valuemin={0}
                  aria-valuemax={current.targetHours * 60}
                  aria-valuenow={Math.min(current.verifiedMinutes, current.targetHours * 60)}
                >
                  <div className="cu-goal-fill" style={{ width: `${pct}%` }} />
                </div>
              </div>
            )}

            {month >= indiaMonth(new Date()) ? (
              <form className="cu-goal-form" onSubmit={(event) => void save(event)}>
                <div className="cu-goal-form-copy">
                  <h4>Set Monthly Volunteer Goal</h4>
                  <p>Shown to members in the mobile app to inspire community participation.</p>
                </div>
                <div className="cu-goal-form-controls">
                  <label className="cu-goal-input-wrap">
                    <span>Target hours</span>
                    <input
                      className="form-input"
                      type="number"
                      required
                      min={1}
                      max={1000000}
                      placeholder="e.g. 100"
                      value={hours}
                      disabled={saving}
                      onChange={(event) => setHours(event.target.value)}
                    />
                  </label>
                  <button
                    type="submit"
                    className="btn btn-primary"
                    disabled={saving || !hours || Number(hours) === current.targetHours}
                  >
                    {saving ? 'Saving…' : 'Save goal'}
                  </button>
                </div>
              </form>
            ) : (
              <p className="help-text">
                {current.targetHours === null
                  ? 'No volunteer goal was set for this past reporting month.'
                  : 'This reporting month has ended.'}
              </p>
            )}
          </>
        )}
      </div>
    </section>
  );
}
