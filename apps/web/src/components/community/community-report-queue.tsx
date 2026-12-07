'use client';

import { useEffect, useState } from 'react';
import { backend } from '@/lib/api';
import { Icon } from '@/components/shared/icons';

const reasons: Record<string, string> = {
  INAPPROPRIATE: 'Inappropriate content',
  PRIVACY: 'Shares private information',
  MISLEADING: 'Misleading information',
  HARASSMENT: 'Harassment',
  OTHER: 'Other concern',
};

type Report = {
  id: string;
  reason: string;
  details: string | null;
  created_at: string;
  post_id: string;
  post_body: string;
  post_status: string;
};
type Queue = { items: Report[]; hasMore: boolean };
type Decision = 'DISMISS' | 'REMOVE_POST';

export function CommunityReportQueue({
  organizationId,
  revision,
  announcementRevision,
  onPostRemoved,
  onCountChange,
}: {
  organizationId: string;
  revision: number;
  announcementRevision: number;
  onPostRemoved: () => void;
  onCountChange?: (count: number) => void;
}) {
  const path = `/organizations/${organizationId}/community/reports`;
  const [queue, setQueue] = useState<Queue | null>(null);
  const [refresh, setRefresh] = useState(0);
  const [selection, setSelection] = useState<{ report: Report; decision: Decision } | null>(null);
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState('');
  const [notice, setNotice] = useState('');

  useEffect(() => {
    const controller = new AbortController();
    setQueue(null);
    setProblem('');
    void backend<Queue>(path, 'GET', undefined, controller.signal)
      .then((result) => {
        if (!controller.signal.aborted) {
          setQueue(result);
          onCountChange?.(result.items.length);
        }
      })
      .catch((error: unknown) => {
        if (!controller.signal.aborted)
          setProblem(error instanceof Error ? error.message : 'Could not load reports.');
      });
    return () => controller.abort();
  }, [path, revision, announcementRevision, refresh, onCountChange]);

  async function decide() {
    if (!selection || !note.trim() || busy) return;
    const { report, decision } = selection;
    setBusy(true);
    setProblem('');
    setNotice('');
    try {
      await backend(`${path}/${report.id}/decision`, 'POST', { decision, note: note.trim() });
      setSelection(null);
      setNote('');
      setNotice(
        decision === 'REMOVE_POST'
          ? 'Post removed and its open reports closed.'
          : 'Report dismissed.',
      );
      if (decision === 'REMOVE_POST') onPostRemoved();
      setRefresh((value) => value + 1);
    } catch (error) {
      setProblem(error instanceof Error ? error.message : 'Could not save the decision.');
    } finally {
      setBusy(false);
    }
  }

  function start(report: Report, decision: Decision) {
    setSelection({ report, decision });
    setNote('');
    setProblem('');
    setNotice('');
  }

  const count = queue?.items.length ?? 0;

  return (
    <section
      className="na-card cu-section-card"
      aria-busy={busy || (!queue && !problem)}
    >
      <header className="cu-card-head">
        <div className="cu-head-left">
          <span className="cu-head-icon is-rose" aria-hidden="true">
            <Icon name="safety" size={18} />
          </span>
          <div>
            <h3>Reported Posts</h3>
            <p>Inspect community posts flagged by members for privacy or content concerns.</p>
          </div>
        </div>
        <div className="cu-head-right">
          <span className={`sc-status-pill ${count > 0 ? 'is-inactive' : 'is-active'}`}>
            <i aria-hidden="true" /> {count > 0 ? `${count} open` : '0 open'}
          </span>
          <button
            type="button"
            className="sc-icon-action"
            title="Refresh reports"
            aria-label="Refresh reports"
            disabled={busy || (!queue && !problem)}
            onClick={() => {
              setSelection(null);
              setRefresh((value) => value + 1);
            }}
          >
            <Icon name="refresh" size={15} />
          </button>
        </div>
      </header>

      <div className="cu-card-body">
        {notice && (
          <div className="ih-banner is-success" role="status">
            <Icon name="check" size={16} />
            <span>{notice}</span>
          </div>
        )}
        {problem && (
          <div className="ih-banner is-error" role="alert">
            <Icon name="complaints" size={16} />
            <span>{problem}</span>
          </div>
        )}
        {!queue && !problem && <p className="help-text" role="status">Loading reports…</p>}

        {queue?.items.length === 0 && (
          <div className="cu-empty-inline">
            <span className="cu-empty-badge is-emerald" aria-hidden="true">
              <Icon name="check" size={18} />
            </span>
            <div>
              <strong>No flagged community posts</strong>
              <p>If members report an announcement or post, it will appear here for staff action.</p>
            </div>
          </div>
        )}

        {queue?.hasMore && (
          <p className="help-text">
            Showing the oldest 100 reports. More will appear as these are resolved.
          </p>
        )}

        {queue && queue.items.length > 0 && (
          <div className="cu-mod-list">
            {queue.items.map((report) => (
              <article key={report.id} className="cu-mod-card">
                <div className="cu-mod-top">
                  <span className="sc-spec-chip is-warn">
                    {reasons[report.reason] ?? 'Reported content'}
                  </span>
                  <small className="cu-report-time">
                    <time dateTime={report.created_at}>
                      {new Date(report.created_at).toLocaleString('en-IN', {
                        dateStyle: 'medium',
                        timeStyle: 'short',
                      })}
                    </time>
                    {report.post_status !== 'PUBLISHED' && ' · Already hidden'}
                  </small>
                </div>

                {report.details && <p className="cu-post-copy">{report.details}</p>}

                <blockquote className="cu-quoted-post">{report.post_body}</blockquote>

                {selection?.report.id === report.id ? (
                  <form
                    className="cu-decision-box"
                    onSubmit={(event) => {
                      event.preventDefault();
                      void decide();
                    }}
                  >
                    <div className="cu-field-stack">
                      <label htmlFor={`report-note-${report.id}`}>Reason for this decision</label>
                      <textarea
                        id={`report-note-${report.id}`}
                        className="form-input"
                        required
                        maxLength={500}
                        rows={3}
                        placeholder="Record a brief moderation note…"
                        value={note}
                        onChange={(event) => setNote(event.target.value)}
                        disabled={busy}
                      />
                    </div>
                    {selection.decision === 'REMOVE_POST' && (
                      <p className="help-text">
                        Removes the post from the member feed and closes all open reports on it.
                      </p>
                    )}
                    <div className="cu-action-row">
                      <button
                        type="submit"
                        className={`btn btn-sm ${selection.decision === 'REMOVE_POST' ? 'btn-danger' : 'btn-primary'}`}
                        disabled={busy || !note.trim()}
                      >
                        {selection.decision === 'REMOVE_POST'
                          ? 'Confirm removal'
                          : 'Confirm dismissal'}
                      </button>
                      <button
                        type="button"
                        className="btn btn-secondary btn-sm"
                        disabled={busy}
                        onClick={() => setSelection(null)}
                      >
                        Cancel
                      </button>
                    </div>
                  </form>
                ) : (
                  <div className="cu-action-row">
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      disabled={busy}
                      onClick={() => start(report, 'DISMISS')}
                    >
                      Dismiss report
                    </button>
                    {report.post_status === 'PUBLISHED' && (
                      <button
                        type="button"
                        className="btn btn-secondary btn-sm sc-deactivate-btn"
                        disabled={busy}
                        onClick={() => start(report, 'REMOVE_POST')}
                      >
                        Remove post
                      </button>
                    )}
                  </div>
                )}
              </article>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
