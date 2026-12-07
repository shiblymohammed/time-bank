'use client';

import { useEffect, useRef, useState, type FormEvent } from 'react';
import { backend, backendFormData } from '@/lib/api';
import { Icon } from '@/components/shared/icons';

type CommunityEvent = {
  id: string;
  title: string;
  description: string;
  venue: string;
  starts_at: string;
  ends_at: string;
  cancelled_at: string | null;
  cancellation_reason: string | null;
  attendees: number;
  capacity: number | null;
  earns_credits: boolean;
  confirmed_attendees: number;
  checked_in_attendees?: number;
  /** Set when members check in at a place, which is when the event has a QR code. */
  latitude?: number | null;
  /** Set when the event has a cover image; changes only if the image does. */
  photo_version?: string | null;
};
const PHOTO_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
const PHOTO_MAX_BYTES = 5 * 1024 * 1024;
type EventPage = { items: CommunityEvent[]; nextOffset: number | null };
type Attendee = {
  membershipId: string;
  membershipNumber: string | null;
  name: string;
  checkedInAt: string | null;
  checkInDistanceMeters: number | null;
  limitMinutes: number;
  attendedMinutes: number | null;
  confirmedAt: string | null;
  creditsEarned: number | null;
  creditsHeld: boolean | null;
};
type Roster = {
  earnsCredits: boolean;
  ended: boolean;
  cancelled: boolean;
  usesCheckIn: boolean;
  checkInRadiusMeters: number;
  durationMinutes: number;
  items: Attendee[];
};
const emptyEvent = {
  title: '',
  description: '',
  venue: '',
  startsAt: '',
  endsAt: '',
  capacity: '',
  latitude: '',
  longitude: '',
  radius: '200',
};

/** The QR code staff show at the venue. Members scan it in the app to check in on the spot. */
function EventCheckInQr({ path, title }: { path: string; title: string }) {
  const [qr, setQr] = useState<{
    code: string;
    qrSvg: string;
    radiusMeters: number;
    venue: string;
  } | null>(null);
  const [problem, setProblem] = useState('');

  useEffect(() => {
    const controller = new AbortController();
    setProblem('');
    void backend<NonNullable<typeof qr>>(`${path}/check-in-qr`, 'GET', undefined, controller.signal)
      .then((value) => {
        if (!controller.signal.aborted) setQr(value);
      })
      .catch((error: unknown) => {
        if (!controller.signal.aborted)
          setProblem(error instanceof Error ? error.message : 'Could not load the check-in QR.');
      });
    return () => controller.abort();
  }, [path]);

  if (problem)
    return (
      <p role="alert" className="error-message">
        {problem}
      </p>
    );
  if (!qr) return <p role="status">Loading the check-in QR…</p>;
  const src = `data:image/svg+xml,${encodeURIComponent(qr.qrSvg)}`;
  return (
    <div className="cu-qr-panel">
      <div className="cu-qr-frame">
        {/* eslint-disable-next-line @next/next/no-img-element -- The QR is an inline SVG data URL. */}
        <img src={src} width={180} height={180} alt={`Check-in QR code for ${title}`} />
      </div>
      <div className="cu-qr-copy">
        <strong>Venue Check-In QR · {qr.venue}</strong>
        <p>
          Display this QR at the venue while the event is running. Members open{' '}
          <strong>Community Events</strong> in the app and scan within{' '}
          <strong>{qr.radiusMeters} m</strong> of the check-in point.
        </p>
        <div className="cu-action-row">
          <a href={src} download="event-check-in-qr.svg" className="btn btn-primary btn-sm">
            Download printable QR
          </a>
        </div>
        <details className="cu-qr-fallback">
          <summary>Camera not working? Show manual check-in code</summary>
          <code className="sc-code-tag">{qr.code}</code>
        </details>
      </div>
    </div>
  );
}
/** Staff confirm who attended an ended credit-earning event; each confirmation pays once. */
function EventAttendance({ path, onChanged }: { path: string; onChanged: () => void }) {
  const [roster, setRoster] = useState<Roster | null>(null);
  const [minutes, setMinutes] = useState<Record<string, string>>({});
  const [loadError, setLoadError] = useState('');
  const [rowError, setRowError] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState<string | null>(null);
  const [revision, setRevision] = useState(0);
  const [cap, setCap] = useState('');
  const [allNotice, setAllNotice] = useState('');
  const [allError, setAllError] = useState('');

  async function confirmAll() {
    if (saving) return;
    setSaving('all');
    setAllError('');
    setAllNotice('');
    try {
      const result = await backend<{ confirmed: number; creditsEarned: number }>(
        `${path}/attendees/confirm-all`,
        'POST',
        cap ? { maxMinutes: Number(cap) } : {},
      );
      setAllNotice(
        result.confirmed
          ? `Approved ${result.confirmed} ${result.confirmed === 1 ? 'person' : 'people'} for ${result.creditsEarned} credits in total.`
          : 'Everyone who checked in is already approved.',
      );
      setRevision((current) => current + 1);
      onChanged();
    } catch (error) {
      setAllError(error instanceof Error ? error.message : 'Could not approve attendance.');
    } finally {
      setSaving(null);
    }
  }

  useEffect(() => {
    const controller = new AbortController();
    setLoadError('');
    void backend<Roster>(`${path}/attendees`, 'GET', undefined, controller.signal)
      .then((value) => {
        if (controller.signal.aborted) return;
        setRoster(value);
        setMinutes((current) => {
          const next = { ...current };
          for (const person of value.items)
            if (person.limitMinutes > 0) next[person.membershipId] ??= String(person.limitMinutes);
          return next;
        });
      })
      .catch((error: unknown) => {
        if (!controller.signal.aborted)
          setLoadError(error instanceof Error ? error.message : 'Could not load attendees.');
      });
    return () => controller.abort();
  }, [path, revision]);

  useEffect(() => {
    const id = window.setInterval(() => {
      if (document.visibilityState !== 'visible' || saving) return;
      void backend<Roster>(`${path}/attendees`, 'GET')
        .then((value) => {
          setRoster(value);
          setMinutes((current) => {
            const next = { ...current };
            for (const person of value.items)
              if (person.limitMinutes > 0) next[person.membershipId] ??= String(person.limitMinutes);
            return next;
          });
        })
        .catch(() => {
          /* Quiet background poll: keep current roster on transient errors. */
        });
    }, 5000);
    return () => window.clearInterval(id);
  }, [path, saving]);

  async function confirm(person: Attendee) {
    if (saving) return;
    const value = Number(minutes[person.membershipId]);
    setSaving(person.membershipId);
    setRowError((current) => ({ ...current, [person.membershipId]: '' }));
    try {
      await backend(`${path}/attendees/${person.membershipId}/confirm`, 'POST', {
        minutes: value,
      });
      setRevision((current) => current + 1);
      onChanged();
    } catch (error) {
      setRowError((current) => ({
        ...current,
        [person.membershipId]:
          error instanceof Error ? error.message : 'Could not confirm attendance.',
      }));
    } finally {
      setSaving(null);
    }
  }

  if (loadError)
    return (
      <div className="ih-banner is-error" role="alert">
        <Icon name="complaints" size={16} />
        <span>{loadError}</span>
      </div>
    );
  if (!roster) return <p className="help-text" role="status">Loading event roster…</p>;
  if (!roster.items.length)
    return (
      <div className="cu-empty-inline">
        <span className="cu-empty-badge is-emerald" aria-hidden="true">
          <Icon name="users" size={18} />
        </span>
        <div>
          <strong>No sign-ups recorded for this event</strong>
          <p>Nobody signed up before this event ended.</p>
        </div>
      </div>
    );
  const checkedIn = roster.items.filter((person) => person.checkedInAt).length;
  const waiting = roster.items.filter(
    (person) => person.checkedInAt && !person.confirmedAt && person.limitMinutes > 0,
  ).length;
  return (
    <div className="cu-att-panel">
      <div className="cu-att-head">
        <div className="cu-att-intro">
          <span className="cu-head-icon is-blue" aria-hidden="true">
            <Icon name="users" size={17} />
          </span>
          <div>
            <strong>Attendance &amp; Credit Roster</strong>
            <p>
              {roster.usesCheckIn
                ? `${checkedIn} of ${roster.items.length} signed-up members checked in within ${roster.checkInRadiusMeters} m. Rate: 1 credit / hour (final once approved).`
                : `Confirm each attendee (1 credit / hour, up to ${roster.durationMinutes} mins; final once approved).`}
            </p>
          </div>
        </div>

        {roster.usesCheckIn && waiting > 0 && (
          <div className="cu-att-bulk">
            <label className="cu-att-cap">
              <span>Cap mins (optional)</span>
              <input
                className="form-input"
                type="number"
                min={1}
                max={1440}
                placeholder="Max"
                value={cap}
                disabled={saving !== null}
                onChange={(event) => setCap(event.target.value)}
              />
            </label>
            <button
              className="btn btn-primary btn-sm"
              type="button"
              disabled={saving !== null}
              onClick={() => void confirmAll()}
            >
              <Icon name="check" size={14} />{' '}
              {saving === 'all' ? 'Approving…' : `Approve all ${waiting} checked-in`}
            </button>
          </div>
        )}
      </div>

      {allNotice && (
        <div className="ih-banner is-success" role="status">
          <Icon name="check" size={16} />
          <span>{allNotice}</span>
        </div>
      )}
      {allError && (
        <div className="ih-banner is-error" role="alert">
          <Icon name="complaints" size={16} />
          <span>{allError}</span>
        </div>
      )}

      <div className="cu-att-table-wrap">
        <table className="custom-table cu-att-table">
          <thead>
            <tr>
              <th scope="col" style={{ width: roster.usesCheckIn ? '32%' : '42%' }}>
                Member
              </th>
              {roster.usesCheckIn && (
                <th scope="col" style={{ width: '24%' }}>
                  On-Site Check-In
                </th>
              )}
              <th scope="col" style={{ width: '26%' }}>
                Minutes Attended
              </th>
              <th scope="col" style={{ width: '18%', textAlign: 'right' }}>
                Credits
              </th>
            </tr>
          </thead>
          <tbody>
            {roster.items.map((person) => {
              const didCheckIn = Boolean(person.checkedInAt);
              const isConfirmed = Boolean(person.confirmedAt);
              return (
                <tr key={person.membershipId}>
                  <td>
                    <div className="mbr-identity">
                      <div
                        className={`mbr-avatar ${isConfirmed ? 'is-approved' : didCheckIn ? 'is-pending' : 'is-muted'}`}
                        aria-hidden="true"
                      >
                        {(person.name || 'M')[0]?.toUpperCase()}
                      </div>
                      <div className="mbr-identity-copy">
                        <strong>{person.name}</strong>
                        {person.membershipNumber && (
                          <code className="sc-code-tag">{person.membershipNumber}</code>
                        )}
                      </div>
                    </div>
                  </td>

                  {roster.usesCheckIn && (
                    <td>
                      {person.checkedInAt ? (
                        <div className="mbr-ward-cell">
                          <span className="mbr-noc-chip is-open">
                            <i aria-hidden="true" />
                            {new Date(person.checkedInAt).toLocaleTimeString('en-IN', {
                              timeStyle: 'short',
                            })}
                          </span>
                          <small className="help-text">
                            {person.checkInDistanceMeters} m from venue
                          </small>
                        </div>
                      ) : (
                        <span className="mbr-noc-chip">
                          <i aria-hidden="true" /> Did not check in
                        </span>
                      )}
                    </td>
                  )}

                  <td>
                    {person.confirmedAt ? (
                      <span className="sc-spec-chip is-open">
                        <Icon name="clock" size={12} /> {person.attendedMinutes} mins
                      </span>
                    ) : person.limitMinutes < 1 ? (
                      <span className="mbr-unassigned">Cannot be paid</span>
                    ) : (
                      <div className="cu-att-inline-confirm">
                        <input
                          className="form-input cu-att-min-input"
                          type="number"
                          min={1}
                          max={person.limitMinutes}
                          aria-label={`Minutes ${person.name} attended, up to ${person.limitMinutes}`}
                          value={minutes[person.membershipId] ?? ''}
                          disabled={saving !== null}
                          onChange={(event) =>
                            setMinutes({ ...minutes, [person.membershipId]: event.target.value })
                          }
                        />
                        <button
                          className="btn btn-primary btn-sm"
                          type="button"
                          disabled={saving !== null || !minutes[person.membershipId]}
                          onClick={() => void confirm(person)}
                        >
                          {saving === person.membershipId ? 'Saving…' : 'Confirm'}
                        </button>
                      </div>
                    )}
                    {rowError[person.membershipId] && (
                      <p role="alert" className="error-message" style={{ marginTop: '6px' }}>
                        {rowError[person.membershipId]}
                      </p>
                    )}
                  </td>

                  <td style={{ textAlign: 'right' }}>
                    {person.confirmedAt ? (
                      <span
                        className={`sc-status-pill ${person.creditsHeld ? 'is-paused' : 'is-active'}`}
                      >
                        <i aria-hidden="true" /> {person.creditsEarned ?? 0} hrs{' '}
                        {person.creditsHeld ? '(held)' : 'paid'}
                      </span>
                    ) : (
                      <span className="sc-status-pill is-draft">
                        <i aria-hidden="true" /> Not confirmed
                      </span>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export function CommunityEvents({
  organizationId,
  revision,
  composerOpen = false,
  onComposerChange,
  onCountChange,
}: {
  organizationId: string;
  revision: number;
  composerOpen?: boolean;
  onComposerChange?: (open: boolean) => void;
  onCountChange?: (count: number) => void;
}) {
  const path = `/organizations/${organizationId}/community/events`;
  const [fields, setFields] = useState(emptyEvent);
  const [publishAttempt, setPublishAttempt] = useState<{ key: string; id: string } | null>(null);
  const [events, setEvents] = useState<CommunityEvent[]>([]);
  const [next, setNext] = useState<number | null>(null);
  const [offset, setOffset] = useState(0);
  const [refresh, setRefresh] = useState(0);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [loadError, setLoadError] = useState('');
  const [actionError, setActionError] = useState('');
  const [notice, setNotice] = useState('');
  const [cancelId, setCancelId] = useState<string | null>(null);
  const [reason, setReason] = useState('');
  const [timezone, setTimezone] = useState('');
  const [earnsCredits, setEarnsCredits] = useState(false);
  const [attendanceId, setAttendanceId] = useState<string | null>(null);
  const [qrId, setQrId] = useState<string | null>(null);
  const [photo, setPhoto] = useState<File | null>(null);
  const [photoPreview, setPhotoPreview] = useState<string | null>(null);
  const [photoProblem, setPhotoProblem] = useState('');
  const [eventFilter, setEventFilter] = useState<'ALL' | 'UPCOMING' | 'LIVE' | 'PAST' | 'CANCELLED'>('ALL');
  const photoInput = useRef<HTMLInputElement>(null);

  useEffect(() => setTimezone(Intl.DateTimeFormat().resolvedOptions().timeZone), []);
  useEffect(() => {
    if (!composerOpen) return;
    const prev = document.body.style.overflow;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !busy) onComposerChange?.(false);
    };
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener('keydown', onKey);
    };
  }, [composerOpen, busy, onComposerChange]);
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
    const controller = new AbortController();
    setLoading(true);
    setLoadError('');
    void backend<EventPage>(
      `${path}?view=staff&offset=${offset}`,
      'GET',
      undefined,
      controller.signal,
    )
      .then((page) => {
        if (controller.signal.aborted) return;
        setEvents((current) => {
          const updated =
            offset === 0
              ? page.items
              : [
                  ...current,
                  ...page.items.filter((item) => !current.some((event) => event.id === item.id)),
                ];
          onCountChange?.(updated.filter((ev) => !ev.cancelled_at && Date.parse(ev.ends_at) > Date.now()).length);
          return updated;
        });
        setNext(page.nextOffset);
      })
      .catch((error: unknown) => {
        if (!controller.signal.aborted)
          setLoadError(error instanceof Error ? error.message : 'Could not load events.');
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [path, revision, offset, refresh, onCountChange]);

  function reload() {
    setOffset(0);
    setRefresh((value) => value + 1);
  }

  async function run(action: () => Promise<void>) {
    if (busy) return;
    setBusy(true);
    setActionError('');
    setNotice('');
    try {
      await action();
      reload();
    } catch (error) {
      setActionError(error instanceof Error ? error.message : 'Could not save the event.');
    } finally {
      setBusy(false);
    }
  }

  function publish(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void run(async () => {
      const startsAt = new Date(fields.startsAt),
        endsAt = new Date(fields.endsAt);
      if (
        !Number.isFinite(startsAt.getTime()) ||
        !Number.isFinite(endsAt.getTime()) ||
        endsAt <= startsAt
      ) {
        throw new Error('Choose a start time and a later end time.');
      }
      const values = {
        title: fields.title.trim(),
        description: fields.description.trim(),
        venue: fields.venue.trim(),
        startsAt: startsAt.toISOString(),
        endsAt: endsAt.toISOString(),
        ...(fields.capacity ? { capacity: Number(fields.capacity) } : {}),
        earnsCredits,
        ...(earnsCredits
          ? {
              latitude: Number(fields.latitude),
              longitude: Number(fields.longitude),
              checkInRadiusMeters: Number(fields.radius),
            }
          : {}),
      };
      if (
        earnsCredits &&
        (!Number.isFinite(values.latitude) ||
          !Number.isFinite(values.longitude) ||
          !fields.latitude.trim() ||
          !fields.longitude.trim())
      ) {
        throw new Error('Enter the event location so members can check in.');
      }
      // A retry of the same form (same details and same image) reuses the event id, so a
      // dropped connection can never publish the event twice.
      const key = JSON.stringify([
        values,
        photo ? [photo.name, photo.size, photo.lastModified] : null,
      ]);
      const id = publishAttempt?.key === key ? publishAttempt.id : crypto.randomUUID();
      setPublishAttempt({ key, id });
      if (photo) {
        const form = new FormData();
        form.set('id', id);
        for (const [name, value] of Object.entries(values)) form.set(name, String(value));
        form.set('file', photo);
        await backendFormData(path, form);
      } else {
        await backend(path, 'POST', { id, ...values });
      }
      setFields(emptyEvent);
      setEarnsCredits(false);
      setPhoto(null);
      setPhotoProblem('');
      if (photoInput.current) photoInput.current.value = '';
      setPublishAttempt(null);
      // The QR code is the first thing the organiser needs once the event exists.
      if (earnsCredits) setQrId(id);
      onComposerChange?.(false);
      setNotice(
        earnsCredits
          ? 'Event published. Show its check-in QR code at the venue. Members earn credits once you approve their attendance.'
          : 'Event published. Members can now sign up.',
      );
    });
  }

  const now = Date.now();
  const getEventState = (ev: CommunityEvent): 'CANCELLED' | 'UPCOMING' | 'LIVE' | 'PAST' => {
    if (ev.cancelled_at) return 'CANCELLED';
    if (Date.parse(ev.starts_at) > now) return 'UPCOMING';
    if (Date.parse(ev.ends_at) > now) return 'LIVE';
    return 'PAST';
  };
  const filteredEvents = events.filter((ev) =>
    eventFilter === 'ALL' ? true : getEventState(ev) === eventFilter,
  );
  const upcomingCount = events.filter((ev) => getEventState(ev) === 'UPCOMING').length;
  const liveCount = events.filter((ev) => getEventState(ev) === 'LIVE').length;
  const pastCount = events.filter((ev) => getEventState(ev) === 'PAST').length;
  const cancelledCount = events.filter((ev) => getEventState(ev) === 'CANCELLED').length;

  return (
    <div className="cu-events-shell" aria-busy={busy || loading}>
      {notice && (
        <div className="ih-banner is-success" role="status">
          <Icon name="check" size={16} />
          <span>{notice}</span>
        </div>
      )}
      {actionError && !composerOpen && (
        <div className="ih-banner is-error" role="alert">
          <Icon name="complaints" size={16} />
          <span>{actionError}</span>
        </div>
      )}

      {/* Event Filter Bar */}
      <div className="na-card sc-filter-card">
        <div className="cu-events-toolbar">
          <div className="sc-proposal-pills" role="group" aria-label="Filter community events">
            <button
              type="button"
              className="sc-cat-pill"
              aria-pressed={eventFilter === 'ALL'}
              onClick={() => setEventFilter('ALL')}
            >
              All events <span>{events.length}</span>
            </button>
            <button
              type="button"
              className="sc-cat-pill"
              aria-pressed={eventFilter === 'UPCOMING'}
              onClick={() => setEventFilter('UPCOMING')}
            >
              Upcoming <span>{upcomingCount}</span>
            </button>
            <button
              type="button"
              className="sc-cat-pill"
              aria-pressed={eventFilter === 'LIVE'}
              onClick={() => setEventFilter('LIVE')}
            >
              In progress <span>{liveCount}</span>
            </button>
            <button
              type="button"
              className="sc-cat-pill"
              aria-pressed={eventFilter === 'PAST'}
              onClick={() => setEventFilter('PAST')}
            >
              Completed <span>{pastCount}</span>
            </button>
            {cancelledCount > 0 && (
              <button
                type="button"
                className="sc-cat-pill"
                aria-pressed={eventFilter === 'CANCELLED'}
                onClick={() => setEventFilter('CANCELLED')}
              >
                Cancelled <span>{cancelledCount}</span>
              </button>
            )}
          </div>

          <button
            type="button"
            className="btn btn-secondary btn-sm"
            disabled={loading || busy}
            onClick={reload}
          >
            <Icon name="refresh" size={14} /> Refresh
          </button>
        </div>
      </div>

      {loading && (
        <div className="na-loading-card" role="status">
          <Icon name="refresh" size={18} />
          <span>Loading community events…</span>
        </div>
      )}

      {loadError && (
        <div className="ih-banner is-error" role="alert">
          <Icon name="complaints" size={16} />
          <span>{loadError}</span>
        </div>
      )}

      {!loading && !loadError && filteredEvents.length === 0 && (
        <div className="na-card na-all-clear">
          <span className="na-clear-badge" aria-hidden="true">
            <Icon name="calendar" size={22} />
          </span>
          <strong>
            {eventFilter === 'ALL'
              ? 'No community events scheduled yet'
              : 'No events match this status filter'}
          </strong>
          <p>
            {eventFilter === 'ALL'
              ? 'Organize clean-up drives, skill workshops, or neighbourhood meetups — with optional QR check-in for volunteer time credits.'
              : 'Try switching back to All events to view the full event calendar.'}
          </p>
          <div className="na-clear-actions">
            {eventFilter !== 'ALL' ? (
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => setEventFilter('ALL')}
              >
                Show all events
              </button>
            ) : (
              <button
                type="button"
                className="btn btn-primary btn-sm"
                onClick={() => {
                  setActionError('');
                  onComposerChange?.(true);
                }}
              >
                <Icon name="plus" size={15} /> Create community event
              </button>
            )}
          </div>
        </div>
      )}

      {filteredEvents.length > 0 && (
        <div className="cu-events-list">
          {filteredEvents.map((event) => {
            const state = getEventState(event);
            const statusTone =
              state === 'LIVE'
                ? 'is-active'
                : state === 'UPCOMING'
                  ? 'is-paused'
                  : state === 'CANCELLED'
                    ? 'is-inactive'
                    : 'is-draft';
            const statusLabel =
              state === 'LIVE'
                ? 'In progress'
                : state === 'UPCOMING'
                  ? 'Upcoming'
                  : state === 'CANCELLED'
                    ? 'Cancelled'
                    : 'Completed';

            return (
              <article key={event.id} className="na-card cu-event-item">
                {event.photo_version && (
                  <a
                    href={`/api/backend${path}/${event.id}/photo?v=${event.photo_version}`}
                    target="_blank"
                    rel="noreferrer"
                    className="cu-event-cover"
                    aria-label={`Open image for ${event.title}`}
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element -- Authenticated event photo route. */}
                    <img
                      src={`/api/backend${path}/${event.id}/photo?v=${event.photo_version}`}
                      alt={event.title}
                      loading="lazy"
                    />
                  </a>
                )}

                <div className="cu-event-content">
                  <div className="cu-event-top">
                    <div>
                      <h3>{event.title}</h3>
                      <div className="cu-event-meta-row">
                        <span>
                          <Icon name="mapPin" size={13} /> {event.venue}
                        </span>
                        <span>
                          <Icon name="calendar" size={13} />{' '}
                          {new Date(event.starts_at).toLocaleString('en-IN', {
                            dateStyle: 'medium',
                            timeStyle: 'short',
                          })}{' '}
                          –{' '}
                          {new Date(event.ends_at).toLocaleString('en-IN', {
                            dateStyle: 'medium',
                            timeStyle: 'short',
                          })}
                        </span>
                      </div>
                    </div>

                    <div className="cu-event-badges">
                      {event.earns_credits && (
                        <span className="sc-spec-chip is-skill">
                          <Icon name="clock" size={12} /> Earns credits
                        </span>
                      )}
                      <span className={`sc-status-pill ${statusTone}`}>
                        <i aria-hidden="true" /> {statusLabel}
                      </span>
                    </div>
                  </div>

                  <p className="cu-post-copy">{event.description}</p>

                  <div className="cu-event-stats-strip">
                    <span className="sc-spec-chip">
                      <Icon name="users" size={13} />
                      {event.attendees}
                      {event.capacity !== null ? ` / ${event.capacity}` : ''} signed up
                    </span>
                    {event.earns_credits && (
                      <>
                        <span className="sc-spec-chip">
                          {event.checked_in_attendees ?? 0} checked in
                        </span>
                        <span className="sc-spec-chip is-open">
                          {event.confirmed_attendees} approved
                        </span>
                      </>
                    )}
                  </div>

                  {event.cancelled_at && (
                    <div className="mbr-rejection-callout">
                      <strong>Cancelled:</strong> {event.cancellation_reason || 'Event cancelled.'}
                    </div>
                  )}

                  {qrId === event.id && (
                    <div className="cu-event-expand">
                      <EventCheckInQr path={`${path}/${event.id}`} title={event.title} />
                    </div>
                  )}

                  {attendanceId === event.id && (
                    <div className="cu-event-expand">
                      <EventAttendance path={`${path}/${event.id}`} onChanged={reload} />
                    </div>
                  )}

                  {cancelId === event.id && !event.cancelled_at && (
                    <form
                      className="cu-decision-box"
                      onSubmit={(submission) => {
                        submission.preventDefault();
                        void run(async () => {
                          await backend(`${path}/${event.id}/cancel`, 'POST', {
                            reason: reason.trim(),
                          });
                          setCancelId(null);
                          setNotice(
                            'Event cancelled. Signed-up members can see the reason in My events.',
                          );
                        });
                      }}
                    >
                      <div className="cu-field-stack">
                        <label htmlFor={`cancel-reason-${event.id}`}>
                          Cancellation reason visible to signed-up members
                        </label>
                        <textarea
                          id={`cancel-reason-${event.id}`}
                          className="form-input"
                          required
                          rows={3}
                          maxLength={500}
                          placeholder="Explain why this event is being cancelled…"
                          value={reason}
                          disabled={busy}
                          onChange={(change) => setReason(change.target.value)}
                        />
                      </div>
                      <div className="cu-action-row">
                        <button
                          className="btn btn-danger btn-sm"
                          type="submit"
                          disabled={busy || !reason.trim()}
                        >
                          Confirm cancellation
                        </button>
                        <button
                          className="btn btn-secondary btn-sm"
                          type="button"
                          disabled={busy}
                          onClick={() => setCancelId(null)}
                        >
                          Keep event
                        </button>
                      </div>
                    </form>
                  )}

                  {!event.cancelled_at && cancelId !== event.id && (
                    <div className="cu-event-actions">
                      {event.earns_credits &&
                        event.latitude != null &&
                        Date.parse(event.ends_at) > Date.now() && (
                          <button
                            type="button"
                            className={`btn btn-sm ${qrId === event.id ? 'btn-secondary' : 'btn-primary'}`}
                            disabled={busy}
                            onClick={() => setQrId(qrId === event.id ? null : event.id)}
                          >
                            {qrId === event.id ? 'Hide check-in QR' : 'Show check-in QR'}
                          </button>
                        )}

                      {event.earns_credits && Date.parse(event.ends_at) <= Date.now() && (
                        <button
                          type="button"
                          className={`btn btn-sm ${attendanceId === event.id ? 'btn-secondary' : 'btn-primary'}`}
                          disabled={busy}
                          onClick={() =>
                            setAttendanceId(attendanceId === event.id ? null : event.id)
                          }
                        >
                          {attendanceId === event.id
                            ? 'Close attendance'
                            : 'Review & approve attendance'}
                        </button>
                      )}

                      {Date.parse(event.ends_at) > Date.now() && (
                        <button
                          type="button"
                          className="btn btn-secondary btn-sm sc-deactivate-btn"
                          disabled={busy}
                          onClick={() => {
                            setCancelId(event.id);
                            setReason('');
                            setActionError('');
                          }}
                        >
                          Cancel event
                        </button>
                      )}
                    </div>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}

      {next !== null && (
        <div className="cu-load-more">
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            disabled={loading || busy}
            onClick={() => {
              if (offset === next) setRefresh((value) => value + 1);
              else setOffset(next);
            }}
          >
            Load older events
          </button>
        </div>
      )}

      {/* Create Community Event Modal */}
      {composerOpen && (
        <div
          className="modal-backdrop community-composer-backdrop"
          onMouseDown={(ev) => {
            if (ev.target === ev.currentTarget && !busy) onComposerChange?.(false);
          }}
        >
          <section
            className="modal-content community-composer-modal cu-event-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="cu-event-modal-title"
          >
            <div className="community-composer-header">
              <div>
                <span className="community-section-kicker">COMMUNITY CALENDAR</span>
                <h2 id="cu-event-modal-title">Create Community Event</h2>
                <p>Schedule a local gathering, workshop, or volunteer drive.</p>
              </div>
              <button
                type="button"
                className="icon-button"
                aria-label="Close event form"
                disabled={busy}
                onClick={() => onComposerChange?.(false)}
              >
                <Icon name="close" size={17} />
              </button>
            </div>

            <form className="cu-event-modal-form" onSubmit={publish}>
              <div className="cu-form-grid-2">
                <label className="community-event-field">
                  <span>Event title</span>
                  <input
                    className="form-input"
                    type="text"
                    required
                    maxLength={120}
                    placeholder="e.g. Ward 5 Clean-Up Drive"
                    value={fields.title}
                    disabled={busy}
                    onChange={(event) => setFields({ ...fields, title: event.target.value })}
                  />
                </label>

                <label className="community-event-field">
                  <span>Venue or meeting point</span>
                  <input
                    className="form-input"
                    type="text"
                    required
                    maxLength={200}
                    placeholder="e.g. Municipal Town Hall"
                    value={fields.venue}
                    disabled={busy}
                    onChange={(event) => setFields({ ...fields, venue: event.target.value })}
                  />
                </label>

                <label className="community-event-field">
                  <span>Starts</span>
                  <input
                    className="form-input"
                    type="datetime-local"
                    required
                    value={fields.startsAt}
                    disabled={busy}
                    onChange={(event) => setFields({ ...fields, startsAt: event.target.value })}
                  />
                </label>

                <label className="community-event-field">
                  <span>Ends</span>
                  <input
                    className="form-input"
                    type="datetime-local"
                    required
                    value={fields.endsAt}
                    disabled={busy}
                    onChange={(event) => setFields({ ...fields, endsAt: event.target.value })}
                  />
                </label>
              </div>

              {timezone && (
                <p className="help-text">Times use your browser time zone ({timezone}).</p>
              )}

              <div className="cu-form-grid-2">
                <label className="community-event-field">
                  <span>Capacity (optional)</span>
                  <input
                    className="form-input"
                    type="number"
                    min={1}
                    max={10000}
                    placeholder="Unlimited if left empty"
                    value={fields.capacity}
                    disabled={busy}
                    onChange={(event) => setFields({ ...fields, capacity: event.target.value })}
                  />
                </label>
              </div>

              <label className="community-event-field">
                <span>Description</span>
                <textarea
                  className="form-input"
                  required
                  maxLength={2000}
                  rows={3}
                  placeholder="Share what members will do, what to bring, and who can join…"
                  value={fields.description}
                  disabled={busy}
                  onChange={(event) => setFields({ ...fields, description: event.target.value })}
                />
              </label>

              <div className="community-event-field">
                <span className="community-field-label">Cover image (optional)</span>
                <label className={`community-upload-dropzone ${photo ? 'has-file' : ''}`}>
                  <input
                    ref={photoInput}
                    className="community-file-input"
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    aria-label="Event image"
                    disabled={busy}
                    onChange={(change) => {
                      const selected = change.currentTarget.files?.[0] ?? null;
                      if (selected && !PHOTO_TYPES.includes(selected.type)) {
                        setPhotoProblem('Choose a JPEG, PNG or WebP image.');
                        change.currentTarget.value = '';
                        return;
                      }
                      if (selected && selected.size > PHOTO_MAX_BYTES) {
                        setPhotoProblem('The image must be 5 MB or smaller.');
                        change.currentTarget.value = '';
                        return;
                      }
                      setPhotoProblem('');
                      setPhoto(selected);
                    }}
                  />
                  <span className="community-upload-icon" aria-hidden="true">
                    <Icon name="plus" size={18} />
                  </span>
                  <span className="community-upload-copy">
                    <strong>{photo?.name ?? 'Attach a cover photo'}</strong>
                    <small>JPEG, PNG or WebP · Up to 5 MB</small>
                  </span>
                  <span className="community-upload-action">Browse</span>
                </label>
                {photoProblem && (
                  <p className="error-message" role="alert">
                    {photoProblem}
                  </p>
                )}
                {photoPreview && (
                  <div className="community-announcement-photo-preview">
                    {/* eslint-disable-next-line @next/next/no-img-element -- Local object URL preview. */}
                    <img src={photoPreview} alt="Event image preview" />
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

              <label className="cu-credit-toggle">
                <input
                  type="checkbox"
                  checked={earnsCredits}
                  disabled={busy}
                  onChange={(event) => setEarnsCredits(event.target.checked)}
                />
                <div>
                  <strong>Award volunteer time credits (1 credit / hour)</strong>
                  <small>
                    Generates a venue QR code for on-site check-in; credits are paid once you confirm attendance.
                  </small>
                </div>
              </label>

              {earnsCredits && (
                <fieldset className="cu-location-fieldset">
                  <legend>Check-in GPS Coordinates</legend>
                  <div className="cu-form-grid-3">
                    {(
                      [
                        ['latitude', 'Latitude', -90, 90, 'any'],
                        ['longitude', 'Longitude', -180, 180, 'any'],
                        ['radius', 'Range (metres)', 50, 1000, '10'],
                      ] as const
                    ).map(([key, lbl, min, max, step]) => (
                      <label className="community-event-field" key={key}>
                        <span>{lbl}</span>
                        <input
                          className="form-input"
                          type="number"
                          required
                          min={min}
                          max={max}
                          step={step}
                          value={fields[key]}
                          disabled={busy}
                          onChange={(event) => setFields({ ...fields, [key]: event.target.value })}
                        />
                      </label>
                    ))}
                  </div>
                  <div className="cu-action-row" style={{ marginTop: '10px' }}>
                    <button
                      className="btn btn-secondary btn-sm"
                      type="button"
                      disabled={busy || typeof navigator === 'undefined' || !navigator.geolocation}
                      onClick={() =>
                        navigator.geolocation.getCurrentPosition(
                          (position) =>
                            setFields((current) => ({
                              ...current,
                              latitude: position.coords.latitude.toFixed(6),
                              longitude: position.coords.longitude.toFixed(6),
                            })),
                          () => setActionError('Could not read this device’s location.'),
                          { enableHighAccuracy: true, timeout: 15000 },
                        )
                      }
                    >
                      <Icon name="mapPin" size={14} /> Use current location
                    </button>
                    {fields.latitude && fields.longitude && (
                      <a
                        className="btn btn-secondary btn-sm"
                        target="_blank"
                        rel="noreferrer"
                        href={`https://www.google.com/maps?q=${encodeURIComponent(fields.latitude)},${encodeURIComponent(fields.longitude)}`}
                      >
                        Preview on map ↗
                      </a>
                    )}
                  </div>
                </fieldset>
              )}

              {actionError && (
                <p role="alert" className="error-message">
                  {actionError}
                </p>
              )}

              <div className="community-compose-footer">
                <p>Published events appear immediately in the mobile app for chapter members.</p>
                <div className="community-composer-actions">
                  <button
                    type="button"
                    className="btn btn-secondary"
                    disabled={busy}
                    onClick={() => onComposerChange?.(false)}
                  >
                    Cancel
                  </button>
                  <button className="btn btn-primary" type="submit" disabled={busy}>
                    {busy ? 'Publishing…' : 'Publish event'}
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
