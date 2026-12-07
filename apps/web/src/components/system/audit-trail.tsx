'use client';

import type React from 'react';
import { Icon, type IconName } from '@/components/shared/icons';

export type AuditRecord = {
  id: string;
  eventType: string;
  actorId?: string | null;
  organizationId?: string | null;
  createdAt: string;
  payload: Record<string, unknown>;
};

export type AuditTrailProps = {
  events: AuditRecord[];
  total: number;
  offset: number;
  tenant: string;
  eventType: string;
  loading: boolean;
  pending: boolean;
  error: string;
  selectedOrg?: { id: string; code: string; name: string } | undefined;
  organizations: { id: string; name: string }[];
  activityIcon: (eventType: string) => IconName;
  eventLabel: (value: string) => string;
  onChangeEventType: (value: string) => void;
};

export function AuditTrailSection({
  events,
  total,
  offset,
  tenant,
  eventType,
  loading,
  pending,
  error,
  selectedOrg,
  organizations,
  activityIcon,
  eventLabel,
  onChangeEventType,
}: AuditTrailProps) {
  return (
    <>
      <div className="coordinator-kpi-row">
        {[
          {
            name: 'Total Audit Events',
            val: total.toLocaleString('en-IN'),
            icon: 'audit' as IconName,
            color: 'var(--admin-link, #2f63e6)',
            glow: 'rgba(47, 99, 230, 0.10)',
            tone: 'blue',
            pill: 'Recorded in ledger',
          },
          {
            name: 'Current Page',
            val: events.length.toLocaleString('en-IN'),
            icon: 'check' as IconName,
            color: 'var(--admin-success, #16a34a)',
            glow: 'rgba(22, 163, 74, 0.10)',
            tone: 'emerald',
            pill: total > 0 ? `Offset ${offset + 1}` : 'No records',
          },
          {
            name: 'Scope',
            val: selectedOrg ? selectedOrg.code : 'GLOBAL',
            icon: (selectedOrg ? 'organizations' : 'globe') as IconName,
            color: '#7c3aed',
            glow: 'rgba(124, 58, 237, 0.10)',
            tone: 'purple',
            pill: selectedOrg?.name ?? 'All municipalities',
          },
          {
            name: 'Active Filter',
            val: eventType ? 1 : 0,
            icon: 'search' as IconName,
            color: '#d97706',
            glow: 'rgba(217, 119, 6, 0.10)',
            tone: 'amber',
            pill: eventType || 'Showing all event types',
          },
        ].map((kpi) => (
          <div
            className={`modern-kpi-card kpi-tone-${kpi.tone}`}
            key={kpi.name}
            style={{ '--kpi-color': kpi.color, '--kpi-glow': kpi.glow } as React.CSSProperties}
          >
            <div className="kpi-card-header">
              <span className="kpi-card-label">{kpi.name}</span>
              <div className="kpi-card-icon" aria-hidden="true">
                <Icon name={kpi.icon} size={18} />
              </div>
            </div>
            <div className="kpi-card-body">
              <strong className="kpi-card-value">{kpi.val}</strong>
            </div>
            <div className="kpi-card-footer">
              <span className="kpi-card-pill">
                <span className="kpi-pill-dot" aria-hidden="true" />
                {kpi.pill}
              </span>
            </div>
          </div>
        ))}
      </div>

      <div className="coordinator-filter-toolbar">
        <div className="filter-left">
          <div className="filter-group">
            <label className="filter-label" htmlFor="audit-event-filter">Event type</label>
            <input
              id="audit-event-filter"
              className="form-input"
              value={eventType}
              placeholder="e.g. MEMBERSHIP_APPROVED"
              disabled={pending}
              style={{ minWidth: '240px' }}
              onChange={(event) => onChangeEventType(event.target.value.trim().toUpperCase())}
            />
          </div>
          <div className="audit-filter-chips" role="group" aria-label="Quick event filters">
            {[
              { label: 'All', value: '' },
              { label: 'Membership', value: 'MEMBERSHIP_APPROVED' },
              { label: 'Requests', value: 'SERVICE_REQUEST_CREATED' },
              { label: 'Organizations', value: 'ORGANIZATION_CREATED' },
            ].map((preset) => (
              <button
                key={preset.label}
                type="button"
                className="audit-chip"
                aria-pressed={eventType === preset.value}
                disabled={pending}
                onClick={() => onChangeEventType(preset.value)}
              >
                {preset.label}
              </button>
            ))}
          </div>
        </div>
        <div className="filter-right">
          <span className="record-count">
            {tenant === 'GLOBAL'
              ? `${total.toLocaleString('en-IN')} platform events`
              : `${total.toLocaleString('en-IN')} events in ${selectedOrg?.name ?? 'organization'}`}
          </span>
        </div>
      </div>

      <div className="table-container glass-panel">
        <table className="custom-table audit-table">
          <thead>
            <tr>
              <th style={{ width: '28%' }}>Event</th>
              <th style={{ width: '16%' }}>Actor</th>
              <th style={{ width: '22%' }}>Organization</th>
              <th style={{ width: '18%' }}>Timestamp</th>
              <th style={{ width: '16%' }}>Payload</th>
            </tr>
          </thead>
          <tbody>
            {events.map((event) => {
              const icon = activityIcon(event.eventType);
              const when = new Date(event.createdAt);
              const orgName =
                organizations.find((organization) => organization.id === event.organizationId)?.name ??
                event.organizationId ??
                'Platform-wide';
              return (
                <tr key={event.id}>
                  <td>
                    <div className="audit-event-cell" data-accent={icon}>
                      <span className="audit-event-icon" aria-hidden="true">
                        <Icon name={icon} size={16} />
                      </span>
                      <span className="audit-event-copy">
                        <strong>{eventLabel(event.eventType)}</strong>
                        <small className="mono">{event.eventType}</small>
                      </span>
                    </div>
                  </td>
                  <td>
                    <span className="audit-actor-chip mono">
                      {event.actorId ? `#${event.actorId.slice(0, 8)}` : 'System'}
                    </span>
                  </td>
                  <td>
                    <span className="audit-org-label">{orgName}</span>
                  </td>
                  <td>
                    <div className="audit-time-cell">
                      <strong>{when.toLocaleDateString('en-IN', { dateStyle: 'medium' })}</strong>
                      <small>{when.toLocaleTimeString('en-IN', { timeStyle: 'short' })}</small>
                    </div>
                  </td>
                  <td>
                    <details className="audit-payload">
                      <summary>Inspect JSON</summary>
                      <pre>{JSON.stringify(event.payload, null, 2)}</pre>
                    </details>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
        {!loading && !error && total === 0 && (
          <p className="empty-state">No events match this scope and filter.</p>
        )}
      </div>
    </>
  );
}
