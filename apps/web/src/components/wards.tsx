'use client';
import React, { useEffect, useState } from 'react';
import { ApiError, backend } from '@/lib/api';
import type { Action, Field } from '@/lib/admin-types';
import { indiaTime } from '@/lib/request-utils';
import { Icon } from '@/components/icons';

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
  onClose: () => void;
  onExpired: () => void;
}) {
  const [wards, setWards] = useState<Ward[] | null>(null);
  const [error, setError] = useState('');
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

  return (
    <section className="glass-panel wards-panel" aria-label={`Wards of ${organizationName}`}>
      <div className="section-heading wards-heading">
        <div>
          <span className="wards-kicker">LOCAL ADMINISTRATION</span>
          <h3>Wards in {organizationName}</h3>
          <p className="help-text">
            Members see the ward, its councillor or ward member and the office address. The phone
            number is for staff only.
          </p>
        </div>
        <div className="action-row">
          {canEdit && (
            <button className="btn btn-primary" disabled={pending} onClick={add}>
              Add ward
            </button>
          )}
          <button className="btn btn-secondary" onClick={onClose}>
            Close
          </button>
        </div>
      </div>
      {error && <p className="error-message">{error}</p>}
      {!wards && !error && (
        <div className="wards-loading" role="status">Loading ward details…</div>
      )}
      {wards && wards.length === 0 && (
        <div className="wards-empty">
          <span className="wards-empty-icon"><Icon name="organizations" /></span>
          <div>
            <strong>No wards have been added</strong>
            <p>Members can join without choosing a ward until you add one.</p>
          </div>
          {canEdit && <button className="btn btn-primary" disabled={pending} onClick={add}>Add the first ward</button>}
        </div>
      )}
      {wards && wards.length > 0 && (
        <div className="wards-grid">
          {wards.map((ward) => (
            <article className={`ward-card ${ward.status === 'ACTIVE' ? 'is-active' : 'is-inactive'}`} key={ward.id}>
              <div className="ward-card-top">
                <div className="ward-identity">
                  <span className="ward-number">{ward.wardNumber}</span>
                  <div>
                    <h4>{ward.name}</h4>
                    <span className="ward-caption">Ward {ward.wardNumber}</span>
                  </div>
                </div>
                <span className={`ward-status ${ward.status === 'ACTIVE' ? 'active' : 'inactive'}`}>
                  <i aria-hidden="true" />{ward.status === 'ACTIVE' ? 'Active' : 'Inactive'}
                </span>
              </div>
              <div className="ward-detail-row">
                <span className="ward-detail-icon"><Icon name="users" /></span>
                <div><small>Ward representative</small><strong>{ward.representativeName}</strong><span>{TITLE[ward.representativeTitle]}{ward.representativePhone ? ` · ${ward.representativePhone}` : ''}</span></div>
              </div>
              <div className="ward-detail-row">
                <span className="ward-detail-icon"><Icon name="organizations" /></span>
                <div><small>Office address</small><strong>{ward.officeAddress || 'Not provided'}</strong></div>
              </div>
              {canEdit && (
                <div className="ward-card-actions">
                  <button className="btn ward-edit-button" disabled={pending} onClick={() => edit(ward)}>Edit details</button>
                  <button className={`btn ${ward.status === 'ACTIVE' ? 'ward-disable-button' : 'ward-enable-button'}`} disabled={pending} onClick={() => toggle(ward)}>
                    {ward.status === 'ACTIVE' ? 'Deactivate' : 'Activate'}
                  </button>
                </div>
              )}
            </article>
          ))}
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
