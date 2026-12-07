'use client';

import { useEffect, useState } from 'react';
import { backend } from '@/lib/api';
import { Icon } from '@/components/shared/icons';

type Post = {
  id: string;
  post_type: string;
  body: string;
  created_at: string;
  author_name: string | null;
  is_own_post: boolean;
  content_version: number;
  photo_version: number | null;
};
type Queue = { items: Post[]; hasMore: boolean };
type Decision = 'PUBLISHED' | 'REJECTED';

const postTypes: Record<string, string> = {
  ANNOUNCEMENT: 'Announcement',
  OPPORTUNITY: 'Opportunity',
  STORY: 'Community story',
  RECOGNITION: 'Recognition',
};

export function CommunityPendingPosts({
  organizationId,
  revision,
  onCountChange,
}: {
  organizationId: string;
  revision: number;
  onCountChange?: (count: number) => void;
}) {
  const path = `/organizations/${organizationId}/community/posts`;
  const [queue, setQueue] = useState<Queue | null>(null);
  const [refresh, setRefresh] = useState(0);
  const [selection, setSelection] = useState<{
    id: string;
    version: number;
    decision: Decision;
  } | null>(null);
  const [note, setNote] = useState('');
  const [saving, setSaving] = useState(false);
  const [loadError, setLoadError] = useState('');
  const [decisionError, setDecisionError] = useState('');
  const [notice, setNotice] = useState('');

  useEffect(() => {
    const controller = new AbortController();
    setQueue(null);
    setLoadError('');
    void backend<Queue>(`${path}/pending`, 'GET', undefined, controller.signal)
      .then((data) => {
        if (!controller.signal.aborted) {
          setQueue(data);
          onCountChange?.(data.items.length);
        }
      })
      .catch((error: unknown) => {
        if (!controller.signal.aborted)
          setLoadError(error instanceof Error ? error.message : 'Could not load pending posts.');
      });
    return () => controller.abort();
  }, [path, revision, refresh, onCountChange]);

  function start(post: Post, decision: Decision) {
    setSelection({ id: post.id, version: post.content_version, decision });
    setNote('');
    setDecisionError('');
    setNotice('');
  }

  async function save() {
    if (!selection || saving || (selection.decision === 'REJECTED' && !note.trim())) return;
    setSaving(true);
    setDecisionError('');
    try {
      await backend(`${path}/${selection.id}/decision`, 'POST', {
        status: selection.decision,
        version: selection.version,
        ...(selection.decision === 'REJECTED' ? { note: note.trim() } : {}),
      });
      setSelection(null);
      setNotice(selection.decision === 'PUBLISHED' ? 'Post approved and published.' : 'Post declined.');
      setRefresh((value) => value + 1);
    } catch (error) {
      setDecisionError(error instanceof Error ? error.message : 'Could not save the decision.');
    } finally {
      setSaving(false);
    }
  }

  const loading = !queue && !loadError;
  const count = queue?.items.length ?? 0;

  return (
    <section className="na-card cu-section-card" aria-busy={loading || saving}>
      <header className="cu-card-head">
        <div className="cu-head-left">
          <span className="cu-head-icon is-amber" aria-hidden="true">
            <Icon name="inbox" size={18} />
          </span>
          <div>
            <h3>Pending Member Posts</h3>
            <p>Review community stories, opportunities, and recognitions before publishing.</p>
          </div>
        </div>
        <div className="cu-head-right">
          <span className={`sc-status-pill ${count > 0 ? 'is-paused' : 'is-active'}`}>
            <i aria-hidden="true" /> {count > 0 ? `${count} awaiting review` : '0 pending'}
          </span>
          <button
            type="button"
            className="sc-icon-action"
            title="Refresh pending posts"
            aria-label="Refresh pending posts"
            disabled={loading || saving}
            onClick={() => {
              setSelection(null);
              setDecisionError('');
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
        {loadError && (
          <div className="ih-banner is-error" role="alert">
            <Icon name="complaints" size={16} />
            <span>{loadError}</span>
          </div>
        )}
        {loading && <p className="help-text" role="status">Loading pending posts…</p>}

        {queue?.items.length === 0 && (
          <div className="cu-empty-inline">
            <span className="cu-empty-badge is-emerald" aria-hidden="true">
              <Icon name="check" size={18} />
            </span>
            <div>
              <strong>All caught up — no pending posts</strong>
              <p>New member stories or community posts awaiting moderation will appear here.</p>
            </div>
          </div>
        )}

        {queue?.hasMore && <p className="help-text">Showing the oldest 100 pending posts.</p>}

        {queue && queue.items.length > 0 && (
          <div className="cu-mod-list">
            {queue.items.map((post) => (
              <article key={post.id} className="cu-mod-card">
                <div className="cu-mod-top">
                  <div className="cu-author-row">
                    <span className="cu-author-avatar" aria-hidden="true">
                      {(post.author_name || 'M')[0]?.toUpperCase()}
                    </span>
                    <div>
                      <strong>{post.author_name || 'Community member'}</strong>
                      <small>
                        <time dateTime={post.created_at}>
                          {new Date(post.created_at).toLocaleString('en-IN', {
                            dateStyle: 'medium',
                            timeStyle: 'short',
                          })}
                        </time>
                      </small>
                    </div>
                  </div>
                  <span className="sc-spec-chip is-skill">
                    {postTypes[post.post_type] ?? 'Community update'}
                  </span>
                </div>

                <p className="cu-post-copy">{post.body}</p>

                {post.photo_version !== null && (
                  <ReviewPhoto
                    key={post.photo_version}
                    path={`${path}/${post.id}/photo?v=${post.photo_version}`}
                  />
                )}

                {post.is_own_post ? (
                  <div className="cu-own-post-note">
                    <Icon name="clock" size={14} />
                    <span>Submitted by you — another staff member must approve this post.</span>
                  </div>
                ) : selection?.id === post.id ? (
                  <form
                    className="cu-decision-box"
                    onSubmit={(event) => {
                      event.preventDefault();
                      void save();
                    }}
                  >
                    {selection.decision === 'REJECTED' ? (
                      <div className="cu-field-stack">
                        <label htmlFor={`post-feedback-${post.id}`}>
                          Feedback shared with the member
                        </label>
                        <textarea
                          id={`post-feedback-${post.id}`}
                          className="form-input"
                          rows={3}
                          required
                          maxLength={500}
                          placeholder="Explain why this post could not be published…"
                          value={note}
                          disabled={saving}
                          onChange={(event) => setNote(event.target.value)}
                        />
                      </div>
                    ) : (
                      <p className="cu-confirm-copy">
                        Publish this post so all members in this municipality can view it?
                      </p>
                    )}

                    {decisionError && (
                      <p className="error-message" role="alert">
                        {decisionError}
                      </p>
                    )}

                    <div className="cu-action-row">
                      <button
                        className={`btn btn-sm ${selection.decision === 'PUBLISHED' ? 'btn-primary' : 'btn-danger'}`}
                        type="submit"
                        disabled={saving || (selection.decision === 'REJECTED' && !note.trim())}
                      >
                        {saving
                          ? 'Saving…'
                          : selection.decision === 'PUBLISHED'
                            ? 'Confirm & publish'
                            : 'Confirm decline'}
                      </button>
                      <button
                        className="btn btn-secondary btn-sm"
                        type="button"
                        disabled={saving}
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
                      className="btn btn-primary btn-sm"
                      disabled={saving}
                      onClick={() => start(post, 'PUBLISHED')}
                    >
                      <Icon name="check" size={14} /> Approve &amp; publish
                    </button>
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm sc-deactivate-btn"
                      disabled={saving}
                      onClick={() => start(post, 'REJECTED')}
                    >
                      Decline
                    </button>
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

function ReviewPhoto({ path }: { path: string }) {
  const [state, setState] = useState<'loading' | 'ready' | 'failed'>('loading');
  const [retry, setRetry] = useState(0);
  return (
    <div>
      {state === 'loading' && <p role="status">Loading attached photo…</p>}
      {state === 'failed' && (
        <button
          className="btn btn-secondary"
          onClick={() => {
            setState('loading');
            setRetry((value) => value + 1);
          }}
        >
          Retry photo preview
        </button>
      )}
      {/* eslint-disable-next-line @next/next/no-img-element -- The original requires the reviewer’s private session. */}
      <img
        src={`/api/backend${path}&retry=${retry}`}
        alt="Photo attached by the member"
        hidden={state !== 'ready'}
        onLoad={() => setState('ready')}
        onError={() => setState('failed')}
        style={{ maxWidth: '100%', maxHeight: 440, borderRadius: 12, objectFit: 'contain' }}
      />
    </div>
  );
}
