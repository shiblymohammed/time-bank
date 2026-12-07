'use client';
import React, { useEffect, useState } from 'react';
import { ApiError, backend } from '@/lib/api';
import type { Action, Field } from '@/lib/admin-types';
import { indiaTime } from '@/lib/request-utils';
import { Icon } from '@/components/shared/icons';

export type Ward = {
  id: string;
  wardNumber: string;
  name: string;
  representativeTitle: 'COUNCILLOR' | 'WARD_MEMBER';
  representativeName: string;
  representativePhone?: string | null;
  officeAddress: string | null;
  status: 'ACTIVE' | 'INACTIVE';
};

export type Noc = {
  id: string;
  status: 'PENDING' | 'APPROVED' | 'REJECTED' | 'SUPERSEDED';
  notes: string | null;
  wardId: string | null;
  contentType: string | null;
  sizeBytes: number | null;
  uploadedAt: string;
  reviewedAt: string | null;
};

export const TITLE: Record<Ward['representativeTitle'], string> = {
  COUNCILLOR: 'Councillor',
  WARD_MEMBER: 'Ward member',
};

export const NOC_STATUS: Record<Noc['status'], string> = {
  PENDING: 'Waiting for approval',
  APPROVED: 'Accepted',
  REJECTED: 'Not accepted',
  SUPERSEDED: 'Replaced',
};

export const wardLabel = (ward: Pick<Ward, 'wardNumber' | 'name'>) =>
  `Ward ${ward.wardNumber}, ${ward.name}`;

function wardFields(ward?: Ward): Field[] {
  return [
    { key: 'wardNumber', label: 'Ward number', value: ward?.wardNumber ?? '', maxLength: 20 },
    { key: 'name', label: 'Ward name', value: ward?.name ?? '', minLength: 2, maxLength: 120 },
    {
      key: 'representativeTitle',
      label: 'Represented by',
      choices: [
        { value: 'COUNCILLOR', label: 'Councillor' },
        { value: 'WARD_MEMBER', label: 'Ward member' },
      ],
      value: ward?.representativeTitle ?? 'COUNCILLOR',
    },
    {
      key: 'representativeName',
      label: 'Their name',
      value: ward?.representativeName ?? '',
      minLength: 2,
      maxLength: 120,
    },
    {
      key: 'representativePhone',
      label: 'Their phone (staff only)',
      value: ward?.representativePhone ?? '',
      optional: true,
      maxLength: 20,
    },
    {
      key: 'officeAddress',
      label: 'Office address (members see this)',
      value: ward?.officeAddress ?? '',
      optional: true,
      maxLength: 300,
    },
  ];
}

/** The wards of one municipality and who signs each ward's NOC. */
export function WardsPanel({
  organizationId,
  organizationName,
  canEdit,
  revision,
  pending,
  openAction,
  onClose,
  onExpired,
}: {
  organizationId: string;
  organizationName: string;
  canEdit: boolean;
  revision: number;
  pending: boolean;
  openAction: (action: Action) => void;
  onClose?: () => void;
  onExpired: () => void;
}) {
  const [wards, setWards] = useState<Ward[] | null>(null);
  const [error, setError] = useState('');
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'ACTIVE' | 'INACTIVE'>('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const base = `/organizations/${organizationId}/wards`;

  useEffect(() => {
    const controller = new AbortController();
    setError('');
    backend<Ward[]>(`${base}/manage`, 'GET', undefined, controller.signal)
      .then(setWards)
      .catch((cause) => {
        if (controller.signal.aborted) return;
        if (cause instanceof ApiError && cause.status === 401) onExpired();
        else setError(cause instanceof Error ? cause.message : 'Could not load the wards');
      });
    return () => controller.abort();
  }, [base, revision, onExpired]);

  const add = () =>
    openAction({
      title: `Add a ward: ${organizationName}`,
      description:
        'Members choose their ward when they join and ask its councillor or ward member for a signed NOC.',
      submitLabel: 'Add ward',
      fields: wardFields(),
      submit: (values) => backend(base, 'POST', values),
      successMessage: () => 'Ward added.',
    });

  const edit = (ward: Ward) =>
    openAction({
      title: `Edit ${wardLabel(ward)}`,
      submitLabel: 'Save ward',
      fields: wardFields(ward),
      submit: (values) => backend(`${base}/${ward.id}`, 'PATCH', values),
      successMessage: () => 'Ward saved.',
    });

  const toggle = (ward: Ward) =>
    openAction({
      title:
        ward.status === 'ACTIVE' ? `Switch off ${wardLabel(ward)}` : `Switch on ${wardLabel(ward)}`,
      description:
        ward.status === 'ACTIVE'
          ? 'New members can no longer choose this ward. Members already in it keep it.'
          : 'New members can choose this ward again.',
      submitLabel: ward.status === 'ACTIVE' ? 'Switch off' : 'Switch on',
      fields: [],
      submit: () =>
        backend(`${base}/${ward.id}`, 'PATCH', {
          status: ward.status === 'ACTIVE' ? 'INACTIVE' : 'ACTIVE',
        }),
      successMessage: () => 'Ward saved.',
    });

  const allWards = wards ?? [];
  const activeCount = allWards.filter((w) => w.status === 'ACTIVE').length;
  const inactiveCount = allWards.filter((w) => w.status !== 'ACTIVE').length;
  const q = searchQuery.trim().toLowerCase();
  const filteredWards = allWards.filter((w) => {
    if (statusFilter !== 'ALL' && w.status !== statusFilter) return false;
    if (!q) return true;
    return (
      w.wardNumber.toLowerCase().includes(q) ||
      w.name.toLowerCase().includes(q) ||
      w.representativeName.toLowerCase().includes(q) ||
      (w.representativePhone ?? '').toLowerCase().includes(q) ||
      (w.officeAddress ?? '').toLowerCase().includes(q)
    );
  });

  return (
    <section className="wz-panel" aria-label={`Wards of ${organizationName}`}>
      {/* Flush 3-Stat Hairline Strip */}
      <div className="pw-stat-strip wz-stat-strip-3" role="region" aria-label="Ward summary">
        <button
          type="button"
          className={`pw-stat-cell ${statusFilter === 'ALL' ? 'is-selected' : ''}`}
          onClick={() => setStatusFilter('ALL')}
        >
          <span className="pw-stat-label">Total wards</span>
          <strong className="pw-stat-value">{allWards.length.toLocaleString('en-IN')}</strong>
        </button>
        <button
          type="button"
          className={`pw-stat-cell is-emerald ${statusFilter === 'ACTIVE' ? 'is-selected' : ''}`}
          onClick={() => setStatusFilter(statusFilter === 'ACTIVE' ? 'ALL' : 'ACTIVE')}
        >
          <span className="pw-stat-label">Active wards</span>
          <strong className="pw-stat-value">{activeCount.toLocaleString('en-IN')}</strong>
        </button>
        <button
          type="button"
          className={`pw-stat-cell is-amber ${statusFilter === 'INACTIVE' ? 'is-selected' : ''}`}
          onClick={() => setStatusFilter(statusFilter === 'INACTIVE' ? 'ALL' : 'INACTIVE')}
        >
          <span className="pw-stat-label">Inactive wards</span>
          <strong className="pw-stat-value">{inactiveCount.toLocaleString('en-IN')}</strong>
        </button>
      </div>

      {/* Single-Row Filter & Action Toolbar */}
      <div className="pw-filter-bar">
        <div className="pw-status-pills" role="group" aria-label="Filter wards by status">
          {(
            [
              { value: 'ALL', label: 'All' },
              { value: 'ACTIVE', label: 'Active' },
              { value: 'INACTIVE', label: 'Inactive' },
            ] as const
          ).map((item) => (
            <button
              key={item.value}
              type="button"
              className="pw-pill-btn"
              aria-pressed={statusFilter === item.value}
              onClick={() => setStatusFilter(item.value)}
            >
              {item.label}
            </button>
          ))}
        </div>

        <div className="pw-filter-right">
          <label className="pw-search-wrap">
            <Icon name="search" size={14} />
            <input
              type="search"
              placeholder="Search ward #, name, councillor…"
              aria-label="Search wards"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
            {searchQuery && (
              <button
                type="button"
                className="pw-clear-x"
                aria-label="Clear search"
                onClick={() => setSearchQuery('')}
              >
                <Icon name="close" size={13} />
              </button>
            )}
          </label>
          <span className="pw-count-meta">
            {filteredWards.length} of {allWards.length}
          </span>
          {canEdit && (
            <button type="button" className="btn btn-primary btn-sm" disabled={pending} onClick={add}>
              <Icon name="plus" size={14} /> Add ward
            </button>
          )}
          {onClose && (
            <button type="button" className="btn btn-secondary btn-sm" onClick={onClose}>
              Close
            </button>
          )}
        </div>
      </div>

      {error && (
        <div className="wz-inline-msg">
          <p className="error-message" role="alert" style={{ margin: 0 }}>{error}</p>
        </div>
      )}

      {!wards && !error ? (
        <div className="wz-empty-box" role="status">Loading ward directory…</div>
      ) : allWards.length === 0 ? (
        <div className="wz-empty-box">
          <strong>No wards added in {organizationName} yet</strong>
          <p>Members choose their ward during onboarding to request a signed NOC.</p>
          {canEdit && (
            <button type="button" className="btn btn-primary btn-sm" disabled={pending} onClick={add}>
              <Icon name="plus" size={14} /> Add the first ward
            </button>
          )}
        </div>
      ) : filteredWards.length === 0 ? (
        <div className="wz-empty-box">
          <strong>No wards match your filter</strong>
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={() => {
              setStatusFilter('ALL');
              setSearchQuery('');
            }}
          >
            Reset filters
          </button>
        </div>
      ) : (
        <div className="pw-table-wrap">
          <table className="pw-table">
            <thead>
              <tr>
                <th>Ward</th>
                <th>Representative (NOC Signatory)</th>
                <th>Office Address</th>
                <th>Status</th>
                {canEdit && <th style={{ textAlign: 'right' }}>Actions</th>}
              </tr>
            </thead>
            <tbody>
              {filteredWards.map((ward) => (
                <tr key={ward.id} className="pw-row">
                  <td>
                    <div className="wz-ward-cell">
                      <span className="wz-ward-num">#{ward.wardNumber}</span>
                      <div className="wz-cell-stack">
                        <strong>{ward.name}</strong>
                        <span className="wz-cell-sub">Ward {ward.wardNumber}</span>
                      </div>
                    </div>
                  </td>
                  <td>
                    <div className="wz-cell-stack">
                      <strong>{ward.representativeName}</strong>
                      <span className="wz-cell-sub">
                        {TITLE[ward.representativeTitle]}
                        {ward.representativePhone ? ` · ${ward.representativePhone}` : ''}
                      </span>
                    </div>
                  </td>
                  <td>
                    <span className="wz-address-cell">
                      {ward.officeAddress || 'Not provided'}
                    </span>
                  </td>
                  <td>
                    <span className={`sc-status-pill ${ward.status === 'ACTIVE' ? 'is-active' : 'is-inactive'}`}>
                      <i aria-hidden="true" /> {ward.status === 'ACTIVE' ? 'Active' : 'Inactive'}
                    </span>
                  </td>
                  {canEdit && (
                    <td style={{ textAlign: 'right' }}>
                      <div className="wz-row-actions">
                        <button
                          type="button"
                          className="btn btn-secondary btn-sm"
                          disabled={pending}
                          onClick={() => edit(ward)}
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          className={`btn btn-sm ${ward.status === 'ACTIVE' ? 'btn-danger' : 'btn-primary'}`}
                          disabled={pending}
                          onClick={() => toggle(ward)}
                        >
                          {ward.status === 'ACTIVE' ? 'Deactivate' : 'Activate'}
                        </button>
                      </div>
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}

/** Opens an uploaded file in a new tab, through the panel's own gateway. */
async function openFile(path: string) {
  // Opened first, so the browser does not block it as a pop-up.
  const tab = window.open('', '_blank');
  const response = await fetch('/api/backend' + path, {
    credentials: 'same-origin',
    cache: 'no-store',
  });
  if (!response.ok) {
    tab?.close();
    const result = await response.json().catch(() => ({}));
    throw new ApiError(
      typeof result.message === 'string' ? result.message : 'Could not open the file',
      response.status,
    );
  }
  const url = URL.createObjectURL(await response.blob());
  if (tab) tab.location.href = url;
  else window.location.assign(url);
  setTimeout(() => URL.revokeObjectURL(url), 60_000);
}

/** The member's ward and ward NOC, in the membership drawer. */
export function WardNocSection({
  organizationId,
  ward,
  noc,
  canReview,
  openAction,
  onExpired,
}: {
  organizationId: string;
  ward: Ward | null | undefined;
  noc: Noc | null | undefined;
  canReview: boolean;
  openAction: (action: Action) => void;
  onExpired: () => void;
}) {
  const [error, setError] = useState('');
  const review = (status: 'APPROVED' | 'REJECTED') =>
    openAction({
      title: status === 'APPROVED' ? 'Accept this NOC' : 'Do not accept this NOC',
      description:
        status === 'APPROVED'
          ? `Accept only if it is signed by ${ward ? `${ward.representativeName}, ${TITLE[ward.representativeTitle].toLowerCase()} for ${wardLabel(ward)}` : 'the member’s ward councillor or ward member'}. You can then approve the membership.`
          : 'The member sees your reason in the app and can send a new NOC.',
      submitLabel: status === 'APPROVED' ? 'Accept NOC' : 'Do not accept',
      fields:
        status === 'APPROVED'
          ? [{ key: 'notes', label: 'Notes', optional: true, maxLength: 500 }]
          : [
              {
                key: 'notes',
                label: 'Reason the member will see',
                type: 'textarea',
                minLength: 3,
                maxLength: 500,
              },
            ],
      submit: (values) =>
        backend(
          `/organizations/${organizationId}/memberships/documents/${noc!.id}/review`,
          'PATCH',
          { status, ...(values['notes']?.trim() ? { notes: values['notes'].trim() } : {}) },
        ),
      successMessage: () => (status === 'APPROVED' ? 'NOC accepted.' : 'NOC not accepted.'),
    });

  const nocBadgeTone =
    noc?.status === 'APPROVED'
      ? 'is-active'
      : noc?.status === 'PENDING'
        ? 'is-paused'
        : noc?.status === 'REJECTED'
          ? 'is-inactive'
          : 'is-draft';
  const nocBadgeText = noc ? NOC_STATUS[noc.status] : 'Awaiting upload';

  return (
    <section className="drawer-section mbr-section-card">
      <div className="mbr-card-head">
        <div className="mbr-card-title">
          <span className="mbr-card-icon is-blue" aria-hidden="true">
            <Icon name="mapPin" size={16} />
          </span>
          <div>
            <h3>Ward &amp; NOC Verification</h3>
            <p>Municipal ward assignment and councillor / ward member NOC</p>
          </div>
        </div>
        <span className={`sc-status-pill ${nocBadgeTone}`}>
          <i aria-hidden="true" /> {nocBadgeText}
        </span>
      </div>

      <div className="mbr-checklist">
        <div className="mbr-check-row">
          <span className={`mbr-check-dot ${ward ? 'is-done' : 'is-empty'}`} aria-hidden="true">
            <Icon name={ward ? 'check' : 'organizations'} size={14} />
          </span>
          <div className="mbr-check-copy">
            <strong>{ward ? wardLabel(ward) : 'No ward selected yet'}</strong>
            <span>
              {ward
                ? `${TITLE[ward.representativeTitle]}: ${ward.representativeName}${ward.representativePhone ? ` · ${ward.representativePhone}` : ''}`
                : 'Applicant has not chosen a municipal ward in the app yet.'}
            </span>
          </div>
        </div>

        <div className="mbr-check-row">
          <span
            className={`mbr-check-dot ${noc?.status === 'APPROVED' ? 'is-done' : noc ? 'is-pending' : 'is-empty'}`}
            aria-hidden="true"
          >
            <Icon name={noc?.status === 'APPROVED' ? 'check' : 'audit'} size={14} />
          </span>
          <div className="mbr-check-copy">
            {!noc ? (
              <>
                <strong>No Ward NOC uploaded yet</strong>
                <span>
                  Once the applicant uploads a signed NOC in the mobile app, you can inspect and approve it here.
                </span>
              </>
            ) : (
              <>
                <strong>Signed NOC ({NOC_STATUS[noc.status]})</strong>
                <span>
                  Uploaded {indiaTime(noc.uploadedAt)}
                  {noc.sizeBytes ? ` · ${Math.max(1, Math.round(noc.sizeBytes / 1024))} KB` : ''}
                  {noc.contentType === 'application/pdf' ? ' · PDF document' : ' · Photo'}
                </span>
                {noc.notes && <span className="mbr-noc-note">Note: {noc.notes}</span>}
                {noc.wardId && ward && noc.wardId !== ward.id && (
                  <span className="mbr-noc-mismatch">
                    Warning: This NOC was uploaded for a different ward.
                  </span>
                )}
              </>
            )}
          </div>

          {noc && (
            <div className="mbr-check-actions">
              <button
                type="button"
                className="btn btn-sm btn-secondary"
                onClick={() =>
                  openFile(
                    `/organizations/${organizationId}/memberships/documents/${noc.id}/file`,
                  ).catch((cause) => {
                    if (cause instanceof ApiError && cause.status === 401) onExpired();
                    else setError(cause instanceof Error ? cause.message : 'Could not open the file');
                  })
                }
              >
                Open NOC
              </button>
              {canReview && noc.status === 'PENDING' && (
                <button
                  type="button"
                  className="btn btn-sm btn-secondary sc-deactivate-btn"
                  onClick={() => review('REJECTED')}
                >
                  Request new NOC
                </button>
              )}
            </div>
          )}
        </div>
      </div>

      {error && <p className="error-message">{error}</p>}
    </section>
  );
}
