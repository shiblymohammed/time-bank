'use client';

import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { MemberSkillsDrawerPanel } from '@/components/people/member-skills-drawer-panel';
import { phoneChangeAction } from '@/components/people/phone-recoveries';
import { ServiceOperations } from '@/components/people/service-operations';
import { WardNocSection, type Noc, type Ward } from '@/components/people/wards';
import { Icon } from '@/components/shared/icons';
import type { Action } from '@/lib/admin-types';
import { backend } from '@/lib/api';

type Grant = { id: string; role: string; status: string };

export type MembershipRecord = {
  id: string;
  userId: string;
  organizationId: string;
  status: string;
  membershipNumber?: string | null;
  user?: {
    phoneE164: string;
    fullName?: string | null;
    profilePhotoId?: string | null;
    verifiedIdentity?: {
      verificationStatus: string;
      verifiedAt?: string | null;
      rejectionReason?: string | null;
      documentType?: string | null;
      documentLast4?: string | null;
      verificationNotes?: string | null;
    } | null;
  };
  roleGrants: Grant[];
  rejectionReason?: string | null;
  requestedRole?: string | null;
  ward?: Ward | null;
  noc?: Noc | null;
  nocStatus?: Noc['status'] | null;
  applicationNotes?: string | null;
  applicationDetails?: {
    participationIntent?: 'VOLUNTEER' | 'HELP' | 'BOTH';
    helpFor?: 'BENEFICIARY' | 'CAREGIVER';
    volunteer?: {
      maxTravelRadiusKm: number;
      availableAtShortNotice: boolean;
      usualDays: string[];
      usualTimes: string[];
      skillCodes: string[];
    };
  };
};

export type MembershipDocument = {
  id: string;
  documentType: string;
  storageKey: string;
  reviewStatus: string;
};

const formatPhone = (value?: string) =>
  value && /^\+91\d{10}$/.test(value) ? `+91 ${value.slice(3, 8)} ${value.slice(8)}` : value;

function MemberAvatar({
  organizationId,
  membershipId,
  photoVersion,
  name,
  tone,
  size = 'row',
}: {
  organizationId: string;
  membershipId: string;
  photoVersion?: string | null | undefined;
  name: string;
  tone: 'approved' | 'pending' | 'muted';
  size?: 'row' | 'modal';
}) {
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    setFailed(false);
  }, [membershipId, photoVersion]);
  const initial = (name.trim()[0] ?? 'M').toUpperCase();
  const baseClass =
    size === 'modal'
      ? 'pw-modal-avatar ob-avatar-shell'
      : `ob-avatar ob-avatar-shell is-${tone}`;

  if (photoVersion && !failed && organizationId !== 'GLOBAL') {
    return (
      <span className={baseClass}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={`/api/backend/organizations/${organizationId}/memberships/${membershipId}/photo?v=${encodeURIComponent(photoVersion)}`}
          alt={name}
          className="ob-avatar-img"
          loading="lazy"
          onError={() => setFailed(true)}
        />
      </span>
    );
  }

  return (
    <span className={baseClass} aria-hidden="true">
      {initial}
    </span>
  );
}

function StatusBadge({ value, formatLabel }: { value: string; formatLabel: (v: string) => string }) {
  const tone =
    value === 'ACTIVE' || value === 'APPROVED' || value === 'VERIFIED'
      ? 'badge-success'
      : value === 'REJECTED' || value === 'SUSPENDED' || value === 'ARCHIVED'
        ? 'badge-danger'
        : value === 'DRAFT'
          ? 'badge-neutral'
          : 'badge-warning';
  return <span className={`badge ${tone}`}>{formatLabel(value)}</span>;
}

export type MembershipsSectionProps = {
  tenant: string;
  organizations: { id: string; code: string; name: string; district: string }[];
  selectedOrg?: { id: string; name: string } | undefined;
  memberships: MembershipRecord[];
  total: number;
  status: string;
  searchText: string;
  pendingSkillReviews: number;
  isGlobal: boolean;
  isStaffScope: boolean;
  canManageRoles: boolean;
  initialRoles: string[];
  profileId?: string | undefined;
  theme?: 'light' | 'dark' | 'system' | null | undefined;
  revision: number;
  pending: boolean;
  loading: boolean;
  error: string;
  action: Action | null;
  detail: { membership: MembershipRecord; documents: MembershipDocument[] } | null;
  onChangeScope: (orgId: string) => void;
  onSetStatus: (status: string) => void;
  onSetSearchText: (text: string) => void;
  onSetOffset: (offset: number) => void;
  onReview: (member: { id: string; organizationId: string }) => void;
  onCloseDetail: () => void;
  onBumpRevision: () => void;
  onOperationsError: (error: unknown) => void;
  openAction: (action: Action) => void;
  onExpired: () => void;
  formatLabel: (value: string) => string;
};

export function MembershipsSection({
  tenant,
  organizations,
  selectedOrg,
  memberships,
  total,
  status,
  searchText,
  pendingSkillReviews,
  isGlobal,
  isStaffScope,
  canManageRoles,
  initialRoles,
  profileId,
  theme,
  revision,
  pending,
  loading,
  error,
  action,
  detail,
  onChangeScope,
  onSetStatus,
  onSetSearchText,
  onSetOffset,
  onReview,
  onCloseDetail,
  onBumpRevision,
  onOperationsError,
  openAction,
  onExpired,
  formatLabel,
}: MembershipsSectionProps) {
  const [memberRoleFilter, setMemberRoleFilter] = useState('ALL');
  const [memberNocFilter, setMemberNocFilter] = useState('ALL');
  const [memberVerifiedOnly, setMemberVerifiedOnly] = useState(false);
  const [drawerTab, setDrawerTab] = useState<'application' | 'roles' | 'skills'>('application');
  const [pendingSkillsModalOpen, setPendingSkillsModalOpen] = useState(false);

  const detailMembershipId = detail?.membership.id;
  useEffect(() => {
    setDrawerTab('application');
  }, [detailMembershipId]);

  const listed = (values: string[] = []) =>
    values.length ? values.map((value) => formatLabel(value)).join(', ') : 'Not given';

  const pendingMembersOnPage = memberships.filter((m) =>
    ['APPLIED', 'PENDING_REVIEW'].includes(m.status),
  ).length;
  const activeMembersOnPage = memberships.filter((m) => m.status === 'APPROVED').length;
  const hasMemberFilters = Boolean(
    status ||
      searchText.trim() ||
      memberRoleFilter !== 'ALL' ||
      memberNocFilter !== 'ALL' ||
      memberVerifiedOnly,
  );
  const filteredMemberships = memberships.filter((member) => {
    if (
      memberVerifiedOnly &&
      member.user?.verifiedIdentity?.verificationStatus !== 'VERIFIED'
    ) {
      return false;
    }
    if (memberRoleFilter !== 'ALL') {
      const activeRoles = member.roleGrants
        .filter((grant) => grant.status === 'ACTIVE')
        .map((grant) => grant.role);
      if (memberRoleFilter === 'NONE' && activeRoles.length > 0) return false;
      if (memberRoleFilter !== 'NONE' && !activeRoles.includes(memberRoleFilter)) return false;
    }
    if (memberNocFilter !== 'ALL') {
      if (memberNocFilter === 'NONE' && member.nocStatus) return false;
      if (memberNocFilter !== 'NONE' && member.nocStatus !== memberNocFilter) return false;
    }
    return true;
  });

  const membershipBase = detail
    ? `/organizations/${detail.membership.organizationId}/memberships/${detail.membership.id}`
    : '';

  const resetAllFilters = () => {
    onSetStatus('');
    onSetSearchText('');
    setMemberRoleFilter('ALL');
    setMemberNocFilter('ALL');
    setMemberVerifiedOnly(false);
    onSetOffset(0);
  };

  return (
    <div className="mbr-dashboard">
      {tenant === 'GLOBAL' ? (
        <section className="na-org-picker-card" aria-labelledby="mbr-picker-title">
          <div className="na-picker-head">
            <span className="na-picker-icon" aria-hidden="true">
              <Icon name="memberships" size={20} />
            </span>
            <div>
              <h2 id="mbr-picker-title">Select a municipality to manage memberships</h2>
              <p>
                Choose an organization below to review applications, verify ward NOCs, and manage volunteer or staff roles.
              </p>
            </div>
          </div>
          {organizations.length > 0 ? (
            <div className="na-picker-grid">
              {organizations.map((org) => (
                <button
                  key={org.id}
                  type="button"
                  className="na-picker-item"
                  onClick={() => onChangeScope(org.id)}
                >
                  <span className="na-picker-mark" aria-hidden="true">
                    <Icon name="organizations" size={18} />
                  </span>
                  <span className="na-picker-copy">
                    <strong>{org.name}</strong>
                    <small>
                      {org.district} · {org.code}
                    </small>
                  </span>
                  <span className="na-picker-cta">
                    Open directory <Icon name="arrowRight" size={14} />
                  </span>
                </button>
              ))}
            </div>
          ) : (
            <p className="help-text">No municipalities registered yet.</p>
          )}
        </section>
      ) : (
        <>
          <div className="pw-stat-strip" role="group" aria-label="Membership summary">
            <button
              type="button"
              className={`pw-stat-cell ${status === '' && !memberVerifiedOnly ? 'is-selected' : ''}`}
              onClick={() => {
                onSetStatus('');
                setMemberVerifiedOnly(false);
                onSetOffset(0);
              }}
            >
              <span className="pw-stat-label">Total members</span>
              <strong className="pw-stat-value">{total.toLocaleString('en-IN')}</strong>
            </button>

            <button
              type="button"
              className={`pw-stat-cell is-amber ${status === 'APPLIED' ? 'is-selected' : ''}`}
              onClick={() => {
                onSetStatus(status === 'APPLIED' ? '' : 'APPLIED');
                onSetOffset(0);
              }}
            >
              <span className="pw-stat-label">Awaiting review</span>
              <strong className="pw-stat-value">{pendingMembersOnPage.toLocaleString('en-IN')}</strong>
            </button>

            <button
              type="button"
              className={`pw-stat-cell is-emerald ${status === 'APPROVED' ? 'is-selected' : ''}`}
              onClick={() => {
                onSetStatus(status === 'APPROVED' ? '' : 'APPROVED');
                onSetOffset(0);
              }}
            >
              <span className="pw-stat-label">Active members</span>
              <strong className="pw-stat-value">{activeMembersOnPage.toLocaleString('en-IN')}</strong>
            </button>

            <button
              type="button"
              className={`pw-stat-cell is-blue ${pendingSkillsModalOpen ? 'is-selected' : ''}`}
              onClick={() => setPendingSkillsModalOpen(true)}
            >
              <span className="pw-stat-label">Pending skills</span>
              <strong className="pw-stat-value">{pendingSkillReviews.toLocaleString('en-IN')}</strong>
            </button>
          </div>

          {pendingSkillsModalOpen && (
            <div
              className="pw-modal-backdrop"
              role="presentation"
              onClick={(event) => {
                if (event.target === event.currentTarget) setPendingSkillsModalOpen(false);
              }}
            >
              <div
                className="pw-modal"
                role="dialog"
                aria-modal="true"
                aria-labelledby="pending-skills-modal-title"
              >
                <header className="pw-modal-head">
                  <div className="pw-modal-head-left">
                    <div className="pw-modal-avatar" aria-hidden="true">
                      <Icon name="check" size={18} />
                    </div>
                    <div className="pw-modal-title-block">
                      <h2 id="pending-skills-modal-title">Skill Reviews</h2>
                      <span className="pw-modal-sub">
                        Approve pending mobile skill requests or update a volunteer&apos;s skill manually.
                      </span>
                    </div>
                  </div>
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    onClick={() => setPendingSkillsModalOpen(false)}
                  >
                    Close
                  </button>
                </header>
                <div className="pw-modal-body">
                  <ServiceOperations
                    key={`skills-modal-${tenant}`}
                    mode="skills"
                    organizationId={tenant === 'GLOBAL' ? null : tenant}
                    organizations={organizations}
                    onSelectOrganization={onChangeScope}
                    isGlobal={isGlobal}
                    dashboardRevision={revision}
                    onError={onOperationsError}
                  />
                </div>
              </div>
            </div>
          )}

          <div className="pw-filter-bar">
            <div className="pw-status-pills" role="group" aria-label="Filter memberships by status">
              {[
                { value: '', text: 'All' },
                { value: 'APPLIED', text: 'Applied' },
                { value: 'PENDING_REVIEW', text: 'Pending' },
                { value: 'APPROVED', text: 'Approved' },
                { value: 'REJECTED', text: 'Rejected' },
                { value: 'SUSPENDED', text: 'Suspended' },
              ].map((item) => (
                <button
                  key={item.value || 'ALL'}
                  type="button"
                  className="pw-pill-btn"
                  disabled={pending}
                  aria-pressed={status === item.value}
                  onClick={() => {
                    onSetStatus(item.value);
                    onSetOffset(0);
                  }}
                >
                  {item.text}
                </button>
              ))}
            </div>

            <div className="pw-filter-right">
              <div className="pw-search-wrap">
                <Icon name="search" size={14} />
                <input
                  type="search"
                  aria-label="Search memberships"
                  placeholder="Name, #ID, or phone…"
                  value={searchText}
                  onChange={(event) => onSetSearchText(event.target.value)}
                />
                {searchText && (
                  <button
                    type="button"
                    className="pw-clear-x"
                    title="Clear search"
                    aria-label="Clear search"
                    onClick={() => onSetSearchText('')}
                  >
                    <Icon name="close" size={13} />
                  </button>
                )}
              </div>

              <select
                className="pw-select"
                aria-label="Filter by role"
                value={memberRoleFilter}
                onChange={(e) => setMemberRoleFilter(e.target.value)}
              >
                <option value="ALL">All roles</option>
                <option value="VOLUNTEER">Volunteer</option>
                <option value="BENEFICIARY">Beneficiary</option>
                <option value="COORDINATOR">Coordinator</option>
                <option value="MUNICIPALITY_ADMIN">Municipality Admin</option>
                <option value="NONE">No role</option>
              </select>

              <select
                className="pw-select"
                aria-label="Filter by NOC status"
                value={memberNocFilter}
                onChange={(e) => setMemberNocFilter(e.target.value)}
              >
                <option value="ALL">All NOC</option>
                <option value="APPROVED">NOC accepted</option>
                <option value="PENDING">NOC pending</option>
                <option value="REJECTED">NOC rejected</option>
                <option value="NONE">No NOC</option>
              </select>

              {hasMemberFilters && (
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={resetAllFilters}
                >
                  Reset
                </button>
              )}

              <span className="pw-count-meta">
                <strong>{filteredMemberships.length}</strong>/{total.toLocaleString('en-IN')}
              </span>
            </div>
          </div>

          <div className="ob-list-wrap">
            <div className="ob-list-header" aria-hidden="true">
              <span>Member Name</span>
              <span>Ward &amp; NOC</span>
              <span>Role</span>
              <span>Status</span>
              <span style={{ textAlign: 'right' }}>Action</span>
            </div>

            <div className="ob-list-rows" role="list" aria-label="Organization members">
              {filteredMemberships.map((member) => {
                const isPendingReview = ['APPLIED', 'PENDING_REVIEW'].includes(member.status);
                const isApproved = member.status === 'APPROVED';
                const avatarTone: 'approved' | 'pending' | 'muted' = isApproved
                  ? 'approved'
                  : isPendingReview
                    ? 'pending'
                    : 'muted';
                const activeRoles = member.roleGrants.filter((grant) => grant.status === 'ACTIVE');
                const pendingRoles = member.roleGrants.filter(
                  (grant) => grant.status === 'PENDING_APPROVAL',
                );
                const primaryRole = activeRoles[0]?.role ?? pendingRoles[0]?.role ?? null;
                const extraRoleCount = Math.max(0, activeRoles.length + pendingRoles.length - 1);
                const nocClass =
                  member.nocStatus === 'APPROVED'
                    ? 'is-green'
                    : member.nocStatus === 'PENDING'
                      ? 'is-yellow'
                      : 'is-red';
                const nocShort =
                  member.nocStatus === 'APPROVED'
                    ? 'Accepted'
                    : member.nocStatus === 'PENDING'
                      ? 'Pending'
                      : member.nocStatus === 'REJECTED'
                        ? 'Rejected'
                        : 'Missing';
                const statusClass = isApproved
                  ? 'is-green'
                  : isPendingReview
                    ? 'is-yellow'
                    : 'is-red';
                const displayName = member.user?.fullName || 'Name pending';

                return (
                  <div
                    key={member.id}
                    role="listitem"
                    tabIndex={0}
                    className="ob-member-row"
                    onClick={() => onReview(member)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        onReview(member);
                      }
                    }}
                  >
                    <div className="ob-col-member">
                      <MemberAvatar
                        organizationId={tenant}
                        membershipId={member.id}
                        photoVersion={member.user?.profilePhotoId}
                        name={displayName}
                        tone={avatarTone}
                      />
                      <div className="ob-member-copy">
                        <div className="ob-member-name-line">
                          <strong>{displayName}</strong>
                          {member.membershipNumber && (
                            <code className="ob-member-num">#{member.membershipNumber}</code>
                          )}
                        </div>
                        <span className="ob-member-sub mono">
                          {formatPhone(member.user?.phoneE164) ?? 'Unknown phone'}
                        </span>
                      </div>
                    </div>

                    <div className="ob-col-timeline">
                      <span className={`ob-tl-left ${member.ward ? '' : 'is-red'}`}>
                        {member.ward ? `Ward ${member.ward.wardNumber}` : 'No ward'}
                      </span>
                      <span className="ob-tl-bridge" aria-hidden="true">
                        <i className="ob-tl-dot" />
                        <span className="ob-tl-line" />
                        <span className="ob-tl-mid">NOC</span>
                        <span className="ob-tl-line" />
                        <i className="ob-tl-dot" />
                      </span>
                      <span className={`ob-tl-right ${nocClass}`}>{nocShort}</span>
                    </div>

                    <div className="ob-col-role">
                      {primaryRole ? (
                        <span className="ob-role-text">
                          <span className="ob-role-prefix">
                            {pendingRoles.length > 0 && activeRoles.length === 0 ? 'Req' : 'TB'}
                          </span>
                          <strong>{formatLabel(primaryRole)}</strong>
                          {extraRoleCount > 0 && (
                            <span className="ob-role-more">+{extraRoleCount}</span>
                          )}
                        </span>
                      ) : (
                        <span className="ob-role-prefix">No role yet</span>
                      )}
                    </div>

                    <div className="ob-col-status">
                      <span className={`ob-status-text ${statusClass}`}>
                        <i aria-hidden="true" />
                        {formatLabel(member.status)}
                      </span>
                    </div>

                    <div className="ob-col-action" onClick={(e) => e.stopPropagation()}>
                      <button
                        type="button"
                        className={`btn btn-sm ${isPendingReview ? 'btn-primary' : 'btn-secondary'}`}
                        disabled={pending}
                        onClick={() => onReview(member)}
                      >
                        {isPendingReview ? 'Review' : 'Manage'}
                      </button>
                    </div>
                  </div>
                );
              })}

              {!loading && !error && filteredMemberships.length === 0 && (
                <div className="ob-member-row" style={{ display: 'flex', justifyContent: 'center', gap: 12 }}>
                  <strong>
                    {hasMemberFilters
                      ? 'No members match these filters'
                      : 'No members in this municipality yet'}
                  </strong>
                  {hasMemberFilters && (
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      onClick={resetAllFilters}
                    >
                      Reset filters
                    </button>
                  )}
                </div>
              )}
            </div>
          </div>
        </>
      )}

      {detail &&
        createPortal(
          (() => {
            const m = detail.membership;
            const isPendingApp = ['APPLIED', 'PENDING_REVIEW'].includes(m.status);
            const recoveryMember = m.membershipNumber || m.user?.phoneE164;
            const isIdVerified = m.user?.verifiedIdentity?.verificationStatus === 'VERIFIED';
            const activeRoles = m.roleGrants.filter((grant) => grant.status === 'ACTIVE');
            const pendingRoles = m.roleGrants.filter(
              (grant) => grant.status === 'PENDING_APPROVAL',
            );
            const extraDocs = detail.documents.filter((d) => d.documentType !== 'WARD_NOC');
            const orgLabel =
              organizations.find((o) => o.id === m.organizationId)?.name ??
              selectedOrg?.name ??
              'Municipality';
            const statusTone =
              m.status === 'APPROVED'
                ? 'is-active'
                : isPendingApp
                  ? 'is-paused'
                  : m.status === 'SUSPENDED'
                    ? 'is-inactive'
                    : 'is-draft';

            return (
              <div
                className="pw-modal-backdrop"
                data-admin-theme={theme ?? 'light'}
                onClick={(event) => {
                  if (event.target === event.currentTarget && !pending) onCloseDetail();
                }}
              >
                <div
                  className="pw-modal"
                  role="dialog"
                  aria-modal="true"
                  aria-labelledby="membership-title"
                  inert={action !== null}
                  onKeyDown={(event) => {
                    if (event.key === 'Escape' && !pending) onCloseDetail();
                  }}
                >
                  <div className="pw-modal-header">
                    <div className="pw-modal-identity">
                      <MemberAvatar
                        organizationId={tenant}
                        membershipId={m.id}
                        photoVersion={m.user?.profilePhotoId}
                        name={m.user?.fullName || m.membershipNumber || 'Member'}
                        tone={m.status === 'APPROVED' ? 'approved' : 'pending'}
                        size="modal"
                      />
                      <div className="pw-modal-title-group">
                        <div className="pw-modal-title-row">
                          <h2 id="membership-title">
                            {m.user?.fullName ?? formatPhone(m.user?.phoneE164) ?? 'Member'}
                          </h2>
                          <button
                            type="button"
                            className="pw-inline-edit-btn"
                            onClick={() =>
                              openAction({
                                title: 'Edit member name',
                                description: 'Their full name as it appears on their ID.',
                                fields: [
                                  {
                                    key: 'fullName',
                                    label: 'Full name',
                                    value: m.user?.fullName ?? '',
                                    minLength: 2,
                                    maxLength: 100,
                                  },
                                ],
                                submit: (values) =>
                                  backend(`${membershipBase}/name`, 'PATCH', values),
                                successMessage: () => 'Name saved.',
                              })
                            }
                          >
                            Edit
                          </button>
                          <span className={`sc-status-pill ${statusTone}`}>
                            <i aria-hidden="true" /> {formatLabel(m.status)}
                          </span>
                          {isIdVerified && (
                            <span className="mbr-verified-pill">
                              <Icon name="check" size={11} /> ID verified
                            </span>
                          )}
                        </div>
                        <div className="pw-modal-submeta">
                          <span>{orgLabel}</span>
                          {m.membershipNumber && (
                            <code className="mono">#{m.membershipNumber}</code>
                          )}
                          {m.user?.phoneE164 && (
                            <span className="mono">{formatPhone(m.user.phoneE164)}</span>
                          )}
                          {recoveryMember &&
                            isStaffScope &&
                            m.userId !== profileId &&
                            ['APPROVED', 'SUSPENDED'].includes(m.status) && (
                              <button
                                type="button"
                                className="pw-inline-edit-btn"
                                disabled={pending}
                                onClick={() =>
                                  openAction(phoneChangeAction(m.organizationId, recoveryMember))
                                }
                              >
                                Change phone number
                              </button>
                            )}
                        </div>
                      </div>
                    </div>
                    <button
                      className="icon-button pw-modal-close"
                      aria-label="Close member modal"
                      title="Close"
                      disabled={pending}
                      autoFocus
                      onClick={onCloseDetail}
                    >
                      <Icon name="close" size={16} />
                    </button>
                  </div>

                  <div
                    className="pw-modal-tabs"
                    role="tablist"
                    aria-label="Member review sections"
                  >
                    <button
                      type="button"
                      role="tab"
                      className={`pw-modal-tab ${drawerTab === 'application' ? 'active' : ''}`}
                      aria-selected={drawerTab === 'application'}
                      onClick={() => setDrawerTab('application')}
                    >
                      Overview &amp; NOC
                    </button>
                    <button
                      type="button"
                      role="tab"
                      className={`pw-modal-tab ${drawerTab === 'roles' ? 'active' : ''}`}
                      aria-selected={drawerTab === 'roles'}
                      onClick={() => setDrawerTab('roles')}
                    >
                      Roles &amp; Account
                      {activeRoles.length + pendingRoles.length > 0 && (
                        <span className="pw-modal-tab-count">
                          {activeRoles.length + pendingRoles.length}
                        </span>
                      )}
                    </button>
                    <button
                      type="button"
                      role="tab"
                      className={`pw-modal-tab ${drawerTab === 'skills' ? 'active' : ''}`}
                      aria-selected={drawerTab === 'skills'}
                      onClick={() => setDrawerTab('skills')}
                    >
                      Skills
                    </button>
                  </div>

                  <div className="pw-modal-body">
                    {drawerTab === 'application' ? (
                      <div className="pw-modal-grid">
                        <div className="pw-modal-col">
                          {isPendingApp && (
                            <div className="mbr-pipeline" aria-label="Onboarding verification steps">
                              <div className="mbr-pipe-step is-done">
                                <span className="mbr-pipe-badge" aria-hidden="true">
                                  <Icon name="check" size={13} />
                                </span>
                                <div className="mbr-pipe-copy">
                                  <strong>Identity &amp; Phone</strong>
                                  <small>{isIdVerified ? 'Gov ID verified' : 'Phone verified'}</small>
                                </div>
                              </div>

                              <div
                                className={`mbr-pipe-line ${m.noc ? 'is-done' : ''}`}
                                aria-hidden="true"
                              />

                              <div
                                className={`mbr-pipe-step ${m.noc?.status === 'APPROVED' ? 'is-done' : m.noc ? 'is-active' : 'is-waiting'}`}
                              >
                                <span className="mbr-pipe-badge" aria-hidden="true">
                                  <Icon
                                    name={
                                      m.noc?.status === 'APPROVED'
                                        ? 'check'
                                        : m.noc
                                          ? 'audit'
                                          : 'clock'
                                    }
                                    size={13}
                                  />
                                </span>
                                <div className="mbr-pipe-copy">
                                  <strong>Ward NOC</strong>
                                  <small>
                                    {m.noc?.status === 'APPROVED'
                                      ? 'NOC accepted'
                                      : m.noc
                                        ? 'Ready to inspect'
                                        : 'Awaiting upload'}
                                  </small>
                                </div>
                              </div>

                              <div
                                className={`mbr-pipe-line ${m.noc ? 'is-done' : ''}`}
                                aria-hidden="true"
                              />

                              <div className={`mbr-pipe-step ${m.noc ? 'is-active' : 'is-locked'}`}>
                                <span className="mbr-pipe-badge" aria-hidden="true">
                                  3
                                </span>
                                <div className="mbr-pipe-copy">
                                  <strong>Approval</strong>
                                  <small>{m.noc ? 'Ready to approve' : 'Unlocks with NOC'}</small>
                                </div>
                              </div>
                            </div>
                          )}

                          <section className="drawer-section mbr-section-card">
                            <div className="mbr-card-head">
                              <div className="mbr-card-title">
                                <span className="mbr-card-icon is-indigo" aria-hidden="true">
                                  <Icon name="requests" size={16} />
                                </span>
                                <div>
                                  <h3>Application &amp; Preferences</h3>
                                  <p>Requested role, availability, and community intent</p>
                                </div>
                              </div>
                            </div>

                            <div className="mbr-facts-grid">
                              <div className="mbr-spec-card">
                                <span className="mbr-spec-icon is-blue" aria-hidden="true">
                                  <Icon name="users" size={16} />
                                </span>
                                <div className="mbr-spec-copy">
                                  <span>Requested role</span>
                                  <strong>
                                    {m.requestedRole
                                      ? formatLabel(m.requestedRole)
                                      : 'Volunteer (default)'}
                                  </strong>
                                  <small>Initial chapter membership</small>
                                </div>
                              </div>

                              <div className="mbr-spec-card">
                                <span className="mbr-spec-icon is-emerald" aria-hidden="true">
                                  <Icon name="lightning" size={16} />
                                </span>
                                <div className="mbr-spec-copy">
                                  <span>Participation</span>
                                  <strong>
                                    {m.applicationDetails?.participationIntent === 'BOTH'
                                      ? 'Give & receive help'
                                      : m.applicationDetails?.participationIntent === 'HELP'
                                        ? 'Request help'
                                        : m.applicationDetails?.participationIntent === 'VOLUNTEER'
                                          ? 'Give time (Volunteer)'
                                          : 'Standard member'}
                                  </strong>
                                  <small>
                                    {m.applicationDetails?.helpFor
                                      ? m.applicationDetails.helpFor === 'CAREGIVER'
                                        ? 'For someone they care for'
                                        : 'For the applicant'
                                      : 'Time-bank exchange'}
                                  </small>
                                </div>
                              </div>

                              {m.applicationDetails?.volunteer && (
                                <>
                                  <div className="mbr-spec-card">
                                    <span className="mbr-spec-icon is-purple" aria-hidden="true">
                                      <Icon name="mapPin" size={16} />
                                    </span>
                                    <div className="mbr-spec-copy">
                                      <span>Travel radius</span>
                                      <strong>
                                        Up to {m.applicationDetails.volunteer.maxTravelRadiusKm} km
                                      </strong>
                                      <small>
                                        {m.applicationDetails.volunteer.availableAtShortNotice
                                          ? 'Available at short notice'
                                          : 'Scheduled visits'}
                                      </small>
                                    </div>
                                  </div>

                                  <div className="mbr-spec-card">
                                    <span className="mbr-spec-icon is-amber" aria-hidden="true">
                                      <Icon name="calendar" size={16} />
                                    </span>
                                    <div className="mbr-spec-copy">
                                      <span>Usual schedule</span>
                                      <strong>
                                        {listed(m.applicationDetails.volunteer.usualDays)}
                                      </strong>
                                      <small>
                                        {listed(m.applicationDetails.volunteer.usualTimes)}
                                      </small>
                                    </div>
                                  </div>
                                </>
                              )}
                            </div>

                            {m.applicationDetails?.volunteer &&
                              m.applicationDetails.volunteer.skillCodes.length > 0 && (
                                <div className="mbr-drawer-subblock">
                                  <span className="mbr-subblock-label">Notes / interests</span>
                                  <div className="mbr-roles-wrap">
                                    {m.applicationDetails.volunteer.skillCodes.map((code) => (
                                      <span key={code} className="sc-spec-chip is-skill">
                                        {formatLabel(code)}
                                      </span>
                                    ))}
                                  </div>
                                </div>
                              )}

                            {m.applicationNotes && (
                              <div className="mbr-note-box">
                                <span className="mbr-note-icon" aria-hidden="true">
                                  <Icon name="complaints" size={15} />
                                </span>
                                <div>
                                  <span>Applicant&apos;s note</span>
                                  <p>{m.applicationNotes}</p>
                                </div>
                              </div>
                            )}

                            {m.rejectionReason && (
                              <div className="mbr-rejection-callout">
                                <strong>Rejection reason:</strong> {m.rejectionReason}
                              </div>
                            )}
                          </section>

                          {extraDocs.length > 0 && (
                            <section className="drawer-section mbr-section-card">
                              <div className="mbr-card-head">
                                <div className="mbr-card-title">
                                  <span className="mbr-card-icon is-emerald" aria-hidden="true">
                                    <Icon name="audit" size={16} />
                                  </span>
                                  <div>
                                    <h3>Supporting Documents</h3>
                                    <p>Additional files attached to this application</p>
                                  </div>
                                </div>
                                <span className="sc-code-tag">{extraDocs.length}</span>
                              </div>

                              <div className="mbr-checklist">
                                {extraDocs.map((document) => (
                                  <div className="mbr-check-row" key={document.id}>
                                    <span className="mbr-check-dot is-pending" aria-hidden="true">
                                      <Icon name="audit" size={14} />
                                    </span>
                                    <div className="mbr-check-copy">
                                      <div className="mbr-doc-title">
                                        <strong>{formatLabel(document.documentType)}</strong>
                                        <StatusBadge
                                          value={document.reviewStatus}
                                          formatLabel={formatLabel}
                                        />
                                      </div>
                                      <span className="mono">{document.storageKey}</span>
                                    </div>
                                    <button
                                      type="button"
                                      className="btn btn-sm btn-secondary"
                                      onClick={() =>
                                        openAction({
                                          title: 'Review document',
                                          fields: [
                                            {
                                              key: 'status',
                                              label: 'Review decision',
                                              options: ['APPROVED', 'REJECTED'],
                                            },
                                            {
                                              key: 'notes',
                                              label: 'Review notes',
                                              optional: true,
                                            },
                                          ],
                                          submit: (values) =>
                                            backend(
                                              `/organizations/${m.organizationId}/memberships/documents/${document.id}/review`,
                                              'PATCH',
                                              values,
                                            ),
                                        })
                                      }
                                    >
                                      Review
                                    </button>
                                  </div>
                                ))}
                              </div>
                            </section>
                          )}
                        </div>
                        <div className="pw-modal-col">
                          <WardNocSection
                            organizationId={m.organizationId}
                            ward={m.ward}
                            noc={m.noc}
                            canReview={
                              m.userId !== profileId &&
                              ['APPLIED', 'PENDING_REVIEW', 'REJECTED', 'APPROVED'].includes(
                                m.status,
                              )
                            }
                            openAction={openAction}
                            onExpired={onExpired}
                          />
                        </div>
                      </div>
                    ) : drawerTab === 'skills' ? (
                      <MemberSkillsDrawerPanel
                        organizationId={m.organizationId}
                        membershipId={m.id}
                        isSelf={m.userId === profileId}
                        revision={revision}
                        onChanged={onBumpRevision}
                        onExpired={onExpired}
                      />
                    ) : (
                      <div className="pw-modal-grid">
                        <section className="drawer-section mbr-section-card">
                          <div className="mbr-card-head">
                            <div className="mbr-card-title">
                              <span className="mbr-card-icon is-blue" aria-hidden="true">
                                <Icon name="crown" size={16} />
                              </span>
                              <div>
                                <h3>Organization Roles</h3>
                                <p>Chapter permissions and administrative grants</p>
                              </div>
                            </div>
                            {canManageRoles && m.status === 'APPROVED' && (
                              <button
                                type="button"
                                className="btn btn-sm btn-primary"
                                onClick={() =>
                                  openAction({
                                    title: 'Grant organization role',
                                    fields: [
                                      {
                                        key: 'role',
                                        label: 'Role',
                                        options: initialRoles,
                                      },
                                    ],
                                    submit: (values) =>
                                      backend(`${membershipBase}/roles`, 'POST', values),
                                  })
                                }
                              >
                                <Icon name="plus" size={14} /> Grant role
                              </button>
                            )}
                          </div>

                          {activeRoles.length === 0 && pendingRoles.length === 0 && (
                            <div className="mbr-check-row">
                              <span className="mbr-check-dot is-empty" aria-hidden="true">
                                <Icon name="users" size={14} />
                              </span>
                              <div className="mbr-check-copy">
                                <strong>No active roles assigned yet</strong>
                                <span>
                                  {m.status === 'APPROVED'
                                    ? 'Use "Grant role" above to assign Volunteer, Coordinator, or Municipality Admin access.'
                                    : 'Initial role is automatically granted as soon as this membership is approved.'}
                                </span>
                              </div>
                            </div>
                          )}

                          {activeRoles.map((grant) => (
                            <div className="document-row membership-role-row" key={grant.id}>
                              <span className="sc-spec-chip is-skill">
                                {formatLabel(grant.role)}
                              </span>
                              {canManageRoles &&
                                grant.role !== 'SUPER_ADMIN' &&
                                (isGlobal || grant.role !== 'MUNICIPALITY_ADMIN') && (
                                  <button
                                    type="button"
                                    className="btn btn-sm btn-secondary sc-deactivate-btn"
                                    onClick={() =>
                                      openAction({
                                        title: `Revoke ${formatLabel(grant.role)} role`,
                                        description:
                                          grant.role === 'MERCHANT'
                                            ? 'Confirm removal of merchant access for this municipality. The shop and offers will be hidden from members. Existing records are kept, and pending claims can no longer be approved by this merchant.'
                                            : 'Confirm removal of this role from the member.',
                                        submitLabel:
                                          grant.role === 'MERCHANT'
                                            ? 'Revoke merchant access'
                                            : 'Revoke role',
                                        ...(grant.role === 'MERCHANT' && {
                                          confirmation:
                                            'Revoke this member’s merchant access? Pending claims stay open until they expire or the member cancels them.',
                                        }),
                                        fields: [{ key: 'reason', label: 'Revocation reason' }],
                                        submit: (values) =>
                                          backend(`${membershipBase}/roles/${grant.id}`, 'DELETE', values),
                                      })
                                    }
                                  >
                                    Revoke
                                  </button>
                                )}
                            </div>
                          ))}

                          {pendingRoles.map((grant) => (
                            <div
                              className="document-row membership-role-row pending-role-row"
                              key={grant.id}
                            >
                              <div className="membership-pending-role-copy">
                                <span className="sc-spec-chip is-warn">
                                  {formatLabel(grant.role)}
                                </span>
                                <span className="membership-role-pending-note">
                                  Waiting for approval by another Super Admin
                                </span>
                              </div>
                              {isGlobal && (
                                <div className="membership-role-actions">
                                  <button
                                    type="button"
                                    className="btn btn-sm btn-primary"
                                    onClick={() =>
                                      openAction({
                                        title: 'Approve Super Admin',
                                        submitLabel: 'Approve',
                                        description:
                                          'This person gets full platform access. Only a Super Admin other than the one who asked can approve.',
                                        fields: [],
                                        submit: () =>
                                          backend(
                                            `/admin/organizations/${m.organizationId}/roles/${grant.id}/approve`,
                                            'POST',
                                            {},
                                          ),
                                      })
                                    }
                                  >
                                    Approve
                                  </button>
                                  <button
                                    type="button"
                                    className="btn btn-sm btn-secondary sc-deactivate-btn"
                                    onClick={() =>
                                      openAction({
                                        title: 'Cancel Super Admin request',
                                        submitLabel: 'Cancel request',
                                        fields: [{ key: 'reason', label: 'Reason' }],
                                        submit: (values) =>
                                          backend(
                                            `/admin/organizations/${m.organizationId}/roles/${grant.id}`,
                                            'DELETE',
                                            values,
                                          ),
                                      })
                                    }
                                  >
                                    Cancel
                                  </button>
                                </div>
                              )}
                            </div>
                          ))}
                        </section>

                        <section className="drawer-section mbr-section-card">
                          <div className="mbr-card-head">
                            <div className="mbr-card-title">
                              <span className="mbr-card-icon is-indigo" aria-hidden="true">
                                <Icon name="phoneRecovery" size={16} />
                              </span>
                              <div>
                                <h3>Account &amp; Staff Security</h3>
                                <p>System identifier and admin panel verification email</p>
                              </div>
                            </div>
                            {isGlobal && (
                              <button
                                type="button"
                                className="btn btn-sm btn-secondary"
                                onClick={() =>
                                  openAction({
                                    title: 'Set staff sign-in email',
                                    fields: [
                                      {
                                        key: 'email',
                                        label: 'Email (leave empty to remove)',
                                        type: 'email',
                                        optional: true,
                                        maxLength: 254,
                                      },
                                    ],
                                    submit: (values) =>
                                      backend(`/admin/users/${m.userId}/email`, 'PUT', {
                                        email: values['email'] || null,
                                      }),
                                  })
                                }
                              >
                                Set staff email
                              </button>
                            )}
                          </div>

                          <div className="mbr-account-meta">
                            <span>Account UUID</span>
                            <code className="sc-code-tag">{m.userId}</code>
                          </div>
                          {isGlobal && (
                            <p className="help-text" style={{ marginTop: '10px' }}>
                              Coordinators and admins receive a one-time verification code at their staff email each time they sign into this panel.
                            </p>
                          )}
                        </section>
                      </div>
                    )}
                  </div>

                  <div className="pw-modal-footer">
                    {isPendingApp ? (
                      <>
                        <button
                          type="button"
                          className="btn mbr-reject-btn"
                          onClick={() =>
                            openAction({
                              title: 'Reject membership',
                              submitLabel: 'Reject application',
                              fields: [{ key: 'reason', label: 'Rejection reason' }],
                              submit: (values) =>
                                backend(`${membershipBase}/reject`, 'POST', values),
                            })
                          }
                        >
                          Reject
                        </button>

                        <span className="mbr-footer-hint">
                          <Icon name={m.noc ? 'check' : 'clock'} size={14} />
                          {m.noc
                            ? `Ready · Approves as ${formatLabel(m.requestedRole && initialRoles.includes(m.requestedRole) ? m.requestedRole : 'VOLUNTEER')}`
                            : 'Awaiting Ward NOC upload'}
                        </span>

                        <button
                          type="button"
                          className="btn mbr-approve-btn"
                          disabled={!m.noc}
                          onClick={() => {
                            const requested = m.requestedRole;
                            const initialRole =
                              requested && initialRoles.includes(requested)
                                ? requested
                                : 'VOLUNTEER';
                            openAction({
                              title: 'Approve membership',
                              submitLabel: 'Approve',
                              description: `Approve as ${formatLabel(initialRole)}. This also accepts their ward NOC.`,
                              fields: [],
                              submit: () =>
                                backend(`${membershipBase}/approve`, 'POST', { initialRole }),
                              successMessage: () => 'Membership approved.',
                            });
                          }}
                        >
                          <Icon name="check" size={15} />
                          Approve membership
                        </button>
                      </>
                    ) : (
                      <button
                        type="button"
                        className="btn btn-secondary btn-sm"
                        style={{ marginLeft: 'auto' }}
                        onClick={onCloseDetail}
                      >
                        Close
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })(),
          document.body,
        )}
    </div>
  );
}
