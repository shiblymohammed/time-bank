'use client';

import { useEffect, useRef, useState } from 'react';
import { backend, backendFormData } from '@/lib/api';
import { Icon } from '@/components/shared/icons';
import { CommunityEvents } from './community-events';
import { CommunityImpact } from './community-impact';
import { CommunityPendingPosts } from './community-pending-posts';
import { CommunityReportQueue } from './community-report-queue';

type Announcement = {
  id: string;
  body: string;
  author_name: string | null;
  published_at: string;
  photo_version: number | null;
};
type Page = { items: Announcement[]; nextCursor: string | null };

export function CommunityAnnouncements({
  organizationId,
  revision,
}: {
  organizationId: string;
  revision: number;
}) {
  const path = `/organizations/${organizationId}/community/announcements`;
  const [posts, setPosts] = useState<Announcement[]>([]);
  const [cursor, setCursor] = useState<string | null>(null);
  const [body, setBody] = useState('');
  const [photo, setPhoto] = useState<File | null>(null);
  const [photoPreview, setPhotoPreview] = useState<string | null>(null);
  const photoInput = useRef<HTMLInputElement>(null);
  const [removing, setRemoving] = useState<string | null>(null);
  const [composerOpen, setComposerOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(true);
  const [reload, setReload] = useState(0);
  const [announcementRevision, setAnnouncementRevision] = useState(0);
  const [problem, setProblem] = useState('');
  const [notice, setNotice] = useState('');
  const [tab, setTab] = useState<'posts' | 'moderation' | 'events' | 'impact'>('posts');
  const [postSearch, setPostSearch] = useState('');
  const [pendingCount, setPendingCount] = useState(0);
  const [reportCount, setReportCount] = useState(0);
  const [activeEventCount, setActiveEventCount] = useState<number | null>(null);
  const [eventComposerOpen, setEventComposerOpen] = useState(false);

  useEffect(() => {
    if (!photo) {
      setPhotoPreview(null);
      return;
    }
    const preview = URL.createObjectURL(photo);
    setPhotoPreview(preview);
    return () => URL.revokeObjectURL(preview);
  }, [photo]);

  useEffect(() => {
    if (!composerOpen) return;
    const previousOverflow = document.body.style.overflow;
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !busy) setComposerOpen(false);
    };
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', closeOnEscape);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', closeOnEscape);
    };
  }, [composerOpen, busy]);

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setProblem('');
    void backend<Page>(path, 'GET', undefined, controller.signal)
      .then((page) => {
        if (controller.signal.aborted) return;
        setPosts(page.items);
        setCursor(page.nextCursor);
      })
      .catch((error: unknown) => {
        if (!controller.signal.aborted)
          setProblem(error instanceof Error ? error.message : 'Could not load announcements.');
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [path, revision, reload]);

  async function run(action: () => Promise<void>) {
    setBusy(true);
    setProblem('');
    setNotice('');
    try {
      await action();
    } catch (error) {
      setProblem(error instanceof Error ? error.message : 'Could not complete the action.');
    } finally {
      setBusy(false);
    }
  }

  const moderationTotal = pendingCount + reportCount;
  const filteredPosts = posts.filter((post) => {
    const q = postSearch.trim().toLowerCase();
    if (!q) return true;
    return `${post.body} ${post.author_name ?? ''}`.toLowerCase().includes(q);
  });

  return (
    <div className="request-workspace cu-dashboard">
      {/* Row 1: 4 Interactive Summary KPI Cards */}
      <div className="coordinator-kpi-row">
        <button
          type="button"
          className="modern-kpi-card kpi-tone-blue org-kpi-btn"
          style={
            {
              '--kpi-color': '#2f63e6',
              '--kpi-glow': 'rgba(47, 99, 230, 0.10)',
            } as React.CSSProperties
          }
          onClick={() => setTab('posts')}
        >
          <div className="kpi-card-header">
            <span className="kpi-card-label">Published Announcements</span>
            <div className="kpi-card-icon" aria-hidden="true">
              <Icon name="bell" size={18} />
            </div>
          </div>
          <div className="kpi-card-body">
            <strong className="kpi-card-value">{posts.length.toLocaleString('en-IN')}</strong>
          </div>
          <div className="kpi-card-footer">
            <span className="kpi-card-pill">
              <span className="kpi-pill-dot" aria-hidden="true" />
              Live in member feed
            </span>
          </div>
        </button>

        <button
          type="button"
          className="modern-kpi-card kpi-tone-amber org-kpi-btn"
          style={
            {
              '--kpi-color': '#d97706',
              '--kpi-glow': 'rgba(217, 119, 6, 0.10)',
            } as React.CSSProperties
          }
          onClick={() => setTab('moderation')}
        >
          <div className="kpi-card-header">
            <span className="kpi-card-label">Pending Moderation</span>
            <div className="kpi-card-icon" aria-hidden="true">
              <Icon name="inbox" size={18} />
            </div>
          </div>
          <div className="kpi-card-body">
            <strong className="kpi-card-value">{pendingCount.toLocaleString('en-IN')}</strong>
          </div>
          <div className="kpi-card-footer">
            <span className="kpi-card-pill">
              <span className="kpi-pill-dot" aria-hidden="true" />
              {pendingCount > 0 ? 'Member posts awaiting review →' : 'All member posts reviewed'}
            </span>
          </div>
        </button>

        <button
          type="button"
          className="modern-kpi-card kpi-tone-purple org-kpi-btn"
          style={
            {
              '--kpi-color': '#e11d48',
              '--kpi-glow': 'rgba(225, 29, 72, 0.10)',
            } as React.CSSProperties
          }
          onClick={() => setTab('moderation')}
        >
          <div className="kpi-card-header">
            <span className="kpi-card-label">Flagged Reports</span>
            <div className="kpi-card-icon" aria-hidden="true">
              <Icon name="safety" size={18} />
            </div>
          </div>
          <div className="kpi-card-body">
            <strong className="kpi-card-value">{reportCount.toLocaleString('en-IN')}</strong>
          </div>
          <div className="kpi-card-footer">
            <span className="kpi-card-pill">
              <span className="kpi-pill-dot" aria-hidden="true" />
              {reportCount > 0 ? 'Open reports to resolve →' : 'Zero open content reports'}
            </span>
          </div>
        </button>

        <button
          type="button"
          className="modern-kpi-card kpi-tone-emerald org-kpi-btn"
          style={
            {
              '--kpi-color': '#16a34a',
              '--kpi-glow': 'rgba(22, 163, 74, 0.10)',
            } as React.CSSProperties
          }
          onClick={() => setTab(tab === 'events' ? 'impact' : 'events')}
        >
          <div className="kpi-card-header">
            <span className="kpi-card-label">Events &amp; Impact</span>
            <div className="kpi-card-icon" aria-hidden="true">
              <Icon name="calendar" size={18} />
            </div>
          </div>
          <div className="kpi-card-body">
            <strong className="kpi-card-value">
              {activeEventCount !== null ? activeEventCount.toLocaleString('en-IN') : '—'}
            </strong>
          </div>
          <div className="kpi-card-footer">
            <span className="kpi-card-pill">
              <span className="kpi-pill-dot" aria-hidden="true" />
              {activeEventCount !== null ? 'Upcoming / live events →' : 'Manage events & goals →'}
            </span>
          </div>
        </button>
      </div>

      {/* Row 2: Top Segmented Mode Bar & Contextual Action */}
      <div className="sc-action-bar">
        <div className="sc-bar-left">
          <div className="ops-segmented-tabs sc-mode-tabs" role="tablist" aria-label="Community workspace">
            <button
              type="button"
              role="tab"
              className="ops-segmented-tab"
              aria-selected={tab === 'posts'}
              aria-pressed={tab === 'posts'}
              onClick={() => setTab('posts')}
            >
              Announcements ({posts.length})
            </button>
            <button
              type="button"
              role="tab"
              className="ops-segmented-tab"
              aria-selected={tab === 'moderation'}
              aria-pressed={tab === 'moderation'}
              onClick={() => setTab('moderation')}
            >
              Moderation
              {moderationTotal > 0 && <span className="sc-tab-badge">{moderationTotal}</span>}
            </button>
            <button
              type="button"
              role="tab"
              className="ops-segmented-tab"
              aria-selected={tab === 'events'}
              aria-pressed={tab === 'events'}
              onClick={() => setTab('events')}
            >
              Events
            </button>
            <button
              type="button"
              role="tab"
              className="ops-segmented-tab"
              aria-selected={tab === 'impact'}
              aria-pressed={tab === 'impact'}
              onClick={() => setTab('impact')}
            >
              Monthly Impact
            </button>
          </div>
        </div>

        <div className="sc-bar-right">
          {tab === 'events' ? (
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => setEventComposerOpen(true)}
            >
              <Icon name="plus" size={16} /> Create event
            </button>
          ) : (
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => {
                setProblem('');
                setComposerOpen(true);
              }}
            >
              <Icon name="plus" size={16} /> Publish announcement
            </button>
          )}
        </div>
      </div>

      {notice && (
        <div className="ih-banner is-success" role="status">
          <Icon name="check" size={16} />
          <span>{notice}</span>
        </div>
      )}

      {problem && !composerOpen && (
        <div className="ih-banner is-error" role="alert">
          <Icon name="complaints" size={16} />
          <span>{problem}</span>
        </div>
      )}

      {/* TAB 3: COMMUNITY EVENTS (Kept mounted to track upcoming event count) */}
      <div hidden={tab !== 'events'} style={tab !== 'events' ? { display: 'none' } : undefined}>
        <CommunityEvents
          organizationId={organizationId}
          revision={revision}
          composerOpen={eventComposerOpen}
          onComposerChange={setEventComposerOpen}
          onCountChange={setActiveEventCount}
        />
      </div>

      {/* TAB 4: MONTHLY IMPACT */}
      {tab === 'impact' && <CommunityImpact organizationId={organizationId} revision={revision} />}

      {/* TAB 2: MODERATION QUEUE (Kept mounted so KPI badges stay live) */}
      <div
        className="cu-moderation-grid"
        hidden={tab !== 'moderation'}
        style={tab !== 'moderation' ? { display: 'none' } : undefined}
      >
        <CommunityPendingPosts
          organizationId={organizationId}
          revision={revision}
          onCountChange={setPendingCount}
        />
        <CommunityReportQueue
          organizationId={organizationId}
          revision={revision}
          announcementRevision={announcementRevision}
          onPostRemoved={() => setReload((value) => value + 1)}
          onCountChange={setReportCount}
        />
      </div>

      {/* TAB 1: PUBLISHED ANNOUNCEMENTS FEED */}
      {tab === 'posts' && (
        <section className="na-card cu-section-card" aria-busy={loading || busy}>
          <header className="cu-card-head">
            <div className="cu-head-left">
              <span className="cu-head-icon is-blue" aria-hidden="true">
                <Icon name="bell" size={18} />
              </span>
              <div>
                <h3>Published Announcements</h3>
                <p>Official notices and community updates visible to members in the app.</p>
              </div>
            </div>

            <div className="cu-head-right">
              {posts.length > 0 && (
                <div className="sc-search-box cu-feed-search">
                  <Icon name="search" size={15} />
                  <input
                    type="search"
                    aria-label="Search announcements"
                    placeholder="Search announcements…"
                    value={postSearch}
                    onChange={(e) => setPostSearch(e.target.value)}
                  />
                  {postSearch && (
                    <button
                      type="button"
                      className="sc-clear-icon"
                      aria-label="Clear search"
                      onClick={() => setPostSearch('')}
                    >
                      <Icon name="close" size={13} />
                    </button>
                  )}
                </div>
              )}

              <button
                type="button"
                className="sc-icon-action"
                title="Refresh announcements"
                aria-label="Refresh announcements"
                disabled={busy || loading}
                onClick={() => setReload((value) => value + 1)}
              >
                <Icon name="refresh" size={15} />
              </button>
            </div>
          </header>

          <div className="cu-card-body">
            {loading && <p className="help-text" role="status">Loading announcements…</p>}

            {!loading && !problem && filteredPosts.length === 0 && (
              <div className="na-all-clear">
                <span className="na-clear-badge" aria-hidden="true">
                  <Icon name="bell" size={22} />
                </span>
                <strong>
                  {postSearch.trim()
                    ? 'No announcements match your search'
                    : 'No announcements published yet'}
                </strong>
                <p>
                  {postSearch.trim()
                    ? 'Try clearing your search query to see all published community notices.'
                    : 'Share important local updates, volunteer calls, or municipal notices directly with your community.'}
                </p>
                <div className="na-clear-actions">
                  {postSearch.trim() ? (
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      onClick={() => setPostSearch('')}
                    >
                      Clear search
                    </button>
                  ) : (
                    <button
                      type="button"
                      className="btn btn-primary btn-sm"
                      onClick={() => {
                        setProblem('');
                        setComposerOpen(true);
                      }}
                    >
                      <Icon name="plus" size={15} /> Publish first announcement
                    </button>
                  )}
                </div>
              </div>
            )}

            {filteredPosts.length > 0 && (
              <div className="cu-feed-list">
                {filteredPosts.map((post) => (
                  <article key={post.id} className="cu-feed-card">
                    <div className="cu-feed-top">
                      <div className="cu-author-row">
                        <span className="cu-author-avatar is-staff" aria-hidden="true">
                          {(post.author_name || 'S')[0]?.toUpperCase()}
                        </span>
                        <div>
                          <strong>{post.author_name || 'Municipality Staff'}</strong>
                          <small>
                            <time dateTime={post.published_at}>
                              {new Date(post.published_at).toLocaleString('en-IN', {
                                dateStyle: 'medium',
                                timeStyle: 'short',
                              })}
                            </time>
                          </small>
                        </div>
                      </div>

                      {removing !== post.id && (
                        <button
                          type="button"
                          className="btn btn-secondary btn-sm sc-deactivate-btn"
                          disabled={busy}
                          onClick={() => setRemoving(post.id)}
                        >
                          Remove
                        </button>
                      )}
                    </div>

                    <p className="cu-post-copy">{post.body}</p>

                    {post.photo_version != null && (
                      // eslint-disable-next-line @next/next/no-img-element -- Authenticated community photo route.
                      <img
                        className="cu-feed-photo"
                        src={`/api/backend/organizations/${organizationId}/community/posts/${post.id}/photo?v=${post.photo_version}`}
                        alt="Image attached to this community announcement"
                        loading="lazy"
                      />
                    )}

                    {removing === post.id && (
                      <div className="cu-remove-confirm">
                        <span>Remove this announcement from the member feed?</span>
                        <div className="cu-action-row">
                          <button
                            type="button"
                            className="btn btn-danger btn-sm"
                            disabled={busy}
                            onClick={() =>
                              void run(async () => {
                                await backend(`${path}/${post.id}`, 'DELETE');
                                setPosts((current) =>
                                  current.filter((item) => item.id !== post.id),
                                );
                                setAnnouncementRevision((value) => value + 1);
                                setRemoving(null);
                                setNotice('Announcement removed.');
                              })
                            }
                          >
                            Confirm removal
                          </button>
                          <button
                            type="button"
                            className="btn btn-secondary btn-sm"
                            disabled={busy}
                            onClick={() => setRemoving(null)}
                          >
                            Cancel
                          </button>
                        </div>
                      </div>
                    )}
                  </article>
                ))}
              </div>
            )}

            {cursor && (
              <div className="cu-load-more">
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  disabled={busy || loading}
                  onClick={() =>
                    void run(async () => {
                      const page = await backend<Page>(
                        `${path}?before=${encodeURIComponent(cursor)}`,
                      );
                      setPosts((current) => [
                        ...current,
                        ...page.items.filter((item) => !current.some((post) => post.id === item.id)),
                      ]);
                      setCursor(page.nextCursor);
                    })
                  }
                >
                  Load older announcements
                </button>
              </div>
            )}
          </div>
        </section>
      )}

      {/* Publish Announcement Modal */}
      {composerOpen && (
        <div
          className="modal-backdrop community-composer-backdrop"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget && !busy) setComposerOpen(false);
          }}
        >
          <section
            className="modal-content community-composer-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="community-composer-title"
          >
            <div className="community-composer-header">
              <div>
                <span className="community-section-kicker">COMMUNITY ANNOUNCEMENT</span>
                <h2 id="community-composer-title">Publish Announcement</h2>
                <p>Share an official update with members of this municipality.</p>
              </div>
              <button
                type="button"
                className="icon-button"
                aria-label="Close announcement form"
                disabled={busy}
                onClick={() => setComposerOpen(false)}
              >
                <Icon name="close" size={17} />
              </button>
            </div>
            <form
              className="community-announcement-form"
              onSubmit={(event) => {
                event.preventDefault();
                if (!body.trim() || busy) return;
                void run(async () => {
                  const form = new FormData();
                  form.set('body', body.trim());
                  if (photo) form.set('file', photo);
                  await backendFormData(path, form);
                  setBody('');
                  setPhoto(null);
                  if (photoInput.current) photoInput.current.value = '';
                  setComposerOpen(false);
                  setNotice('Announcement published to the member feed.');
                  setReload((value) => value + 1);
                });
              }}
            >
              <div className="community-form-field">
                <label htmlFor="community-announcement">Message for members</label>
                <textarea
                  id="community-announcement"
                  className="form-input community-announcement-message"
                  value={body}
                  onChange={(event) => setBody(event.target.value)}
                  rows={5}
                  maxLength={2000}
                  required
                  disabled={busy}
                  placeholder="Write a clear update for your community…"
                />
                <span className="community-character-count">{body.length} / 2,000</span>
              </div>
              <div className="community-form-field">
                <span className="community-field-label">Image (optional)</span>
                <label className={`community-upload-dropzone ${photo ? 'has-file' : ''}`}>
                  <input
                    id="community-announcement-photo"
                    ref={photoInput}
                    className="community-file-input"
                    type="file"
                    accept="image/jpeg,image/png"
                    disabled={busy}
                    onChange={(event) => {
                      const selected = event.currentTarget.files?.[0] ?? null;
                      if (selected && !['image/jpeg', 'image/png'].includes(selected.type)) {
                        setProblem('Choose a JPEG or PNG image.');
                        event.currentTarget.value = '';
                        return;
                      }
                      if (selected && selected.size > 5 * 1024 * 1024) {
                        setProblem('The image must be 5 MB or smaller.');
                        event.currentTarget.value = '';
                        return;
                      }
                      setProblem('');
                      setPhoto(selected);
                    }}
                  />
                  <span className="community-upload-icon" aria-hidden="true">
                    <Icon name="plus" size={18} />
                  </span>
                  <span className="community-upload-copy">
                    <strong>{photo?.name ?? 'Choose an image to attach'}</strong>
                    <small>JPEG or PNG · Up to 5 MB</small>
                  </span>
                  <span className="community-upload-action">Browse files</span>
                </label>
                {photoPreview && (
                  <div className="community-announcement-photo-preview">
                    {/* eslint-disable-next-line @next/next/no-img-element -- Local object URL preview. */}
                    <img src={photoPreview} alt="Announcement image preview" />
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      disabled={busy}
                      onClick={() => {
                        setPhoto(null);
                        if (photoInput.current) photoInput.current.value = '';
                      }}
                    >
                      Remove image
                    </button>
                  </div>
                )}
              </div>
              {problem && (
                <p className="error-message" role="alert">
                  {problem}
                </p>
              )}
              <div className="community-compose-footer">
                <p>
                  Visible to all chapter members. Avoid sharing private beneficiary details.
                </p>
                <div className="community-composer-actions">
                  <button
                    type="button"
                    className="btn btn-secondary"
                    disabled={busy}
                    onClick={() => setComposerOpen(false)}
                  >
                    Cancel
                  </button>
                  <button type="submit" className="btn btn-primary" disabled={busy || !body.trim()}>
                    {busy ? 'Publishing…' : 'Publish post'}
                  </button>
                </div>
              </div>
            </form>
          </section>
        </div>
      )}
    </div>
  );
}
