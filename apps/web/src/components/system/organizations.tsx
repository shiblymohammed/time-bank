'use client';

import type React from 'react';
import { useEffect, useState } from 'react';
import { WardsPanel } from '@/components/people/wards';
import { Icon } from '@/components/shared/icons';
import { ApiManagement } from '@/components/system/api-management';
import type { Action } from '@/lib/admin-types';
import type { AdminTabId } from '@/lib/admin-workspaces';
import { ApiError, backend } from '@/lib/api';

export type OrganizationItem = {
  id: string;
  code: string;
  name: string;
  type: string;
  status: string;
  district: string;
  branding?: { appDisplayName: string; primaryColor: string; secondaryColor: string } | null;
};

export type OrganizationsProps = {
  organizations: OrganizationItem[];
  wardCounts: Record<string, number | null>;
  tenant: string;
  isGlobal: boolean;
  localRoles: string[];
  pending: boolean;
  revision: number;
  managed: string | null;
  wardsFor: { id: string; name: string } | null;
  onSetManaged: (id: string | null) => void;
  onSetWardsFor: (target: { id: string; name: string } | null) => void;
  onChangeScope: (orgId: string) => void;
  onChangeTab: (tab: AdminTabId) => void;
  onSetStatusFilter: (status: string) => void;
  onBumpRevision: () => void;
  openAction: (action: Action) => void;
  onExpired: () => void;
  formatLabel: (value: string) => string;
};

export function OrganizationsSection({
  organizations,
  wardCounts,
  tenant,
  isGlobal,
  localRoles,
  pending,
  revision,
  managed,
  wardsFor,
  onSetManaged,
  onSetWardsFor,
  onChangeScope,
  onChangeTab,
  onSetStatusFilter,
  onBumpRevision,
  openAction,
  onExpired,
  formatLabel,
}: OrganizationsProps) {
  const [orgSearch, setOrgSearch] = useState('');
  const [orgStatusFilter, setOrgStatusFilter] = useState<'ALL' | 'ACTIVE' | 'DRAFT' | 'PAUSED'>('ALL');
  const [orgTypeFilter, setOrgTypeFilter] = useState('ALL');
  const [orgViewMode, setOrgViewMode] = useState<'cards' | 'table'>('cards');
  const [orgMenu, setOrgMenu] = useState<{
    orgId: string;
    top?: number;
    bottom?: number;
    right: number;
  } | null>(null);

  useEffect(() => {
    if (!orgMenu) return;
    const close = () => setOrgMenu(null);
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOrgMenu(null);
    };
    window.addEventListener('scroll', close, true);
    window.addEventListener('resize', close);
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('scroll', close, true);
      window.removeEventListener('resize', close);
      window.removeEventListener('keydown', onKey);
    };
  }, [orgMenu]);

  function toggleOrgMenu(orgId: string, trigger: HTMLButtonElement) {
    if (orgMenu?.orgId === orgId) {
      setOrgMenu(null);
      return;
    }
    const rect = trigger.getBoundingClientRect();
    const right = Math.max(16, window.innerWidth - rect.right);
    const spaceBelow = window.innerHeight - rect.bottom;
    if (spaceBelow < 280 && rect.top > 280) {
      setOrgMenu({ orgId, bottom: window.innerHeight - rect.top + 6, right });
    } else {
      setOrgMenu({ orgId, top: rect.bottom + 6, right });
    }
  }

  function openBrandingEditor(organization: OrganizationItem) {
    setOrgMenu(null);
    openAction({
      title: `Edit branding: ${organization.name}`,
      submitLabel: 'Save branding',
      fields: [
        {
          key: 'appDisplayName',
          label: 'App display name',
          value: organization.branding?.appDisplayName ?? organization.name,
        },
        {
          key: 'primaryColor',
          label: 'Primary color',
          type: 'color',
          value: organization.branding?.primaryColor ?? '#2F63E6',
        },
        {
          key: 'secondaryColor',
          label: 'Secondary color',
          type: 'color',
          value: organization.branding?.secondaryColor ?? '#F59E0B',
        },
      ],
      submit: (values) =>
        backend(`/v1/organizations/${organization.id}/branding`, 'PUT', values),
    });
  }

  function openStatusEditor(organization: OrganizationItem) {
    setOrgMenu(null);
    openAction({
      title: `Change status: ${organization.name}`,
      submitLabel: 'Update status',
      fields: [
        {
          key: 'status',
          label: 'Status',
          options: ['ACTIVE', 'DRAFT', 'SUSPENDED', 'ARCHIVED'],
          value: organization.status,
        },
        { key: 'reason', label: 'Reason for status change' },
      ],
      submit: (values) =>
        backend(`/admin/organizations/${organization.id}/status`, 'PATCH', values),
    });
  }

  const shownOrgs = organizations.filter(
    (organization) => tenant === 'GLOBAL' || organization.id === tenant,
  );
  const activeOrgsCount = shownOrgs.filter((o) => o.status === 'ACTIVE').length;
  const draftOrgsCount = shownOrgs.filter((o) => o.status === 'DRAFT').length;
  const pausedOrgsCount = shownOrgs.filter(
    (o) => o.status !== 'ACTIVE' && o.status !== 'DRAFT',
  ).length;
  const inactiveOrgsCount = shownOrgs.length - activeOrgsCount;
  const totalWardsCount =
    shownOrgs.length > 0 &&
    shownOrgs.every(
      (organization) =>
        wardCounts[organization.id] !== undefined && wardCounts[organization.id] !== null,
    )
      ? shownOrgs.reduce((total, organization) => total + (wardCounts[organization.id] ?? 0), 0)
      : null;
  const hasOrgFilters = Boolean(
    orgSearch.trim() || orgStatusFilter !== 'ALL' || orgTypeFilter !== 'ALL',
  );
  const filteredOrgs = shownOrgs.filter((organization) => {
    const matchesStatus =
      orgStatusFilter === 'ALL' ||
      (orgStatusFilter === 'ACTIVE' && organization.status === 'ACTIVE') ||
      (orgStatusFilter === 'DRAFT' && organization.status === 'DRAFT') ||
      (orgStatusFilter === 'PAUSED' &&
        organization.status !== 'ACTIVE' &&
        organization.status !== 'DRAFT');
    const matchesType = orgTypeFilter === 'ALL' || organization.type === orgTypeFilter;
    const q = orgSearch.trim().toLowerCase();
    if (!q) return matchesStatus && matchesType;
    const hay =
      `${organization.name} ${organization.code} ${organization.district} ${formatLabel(organization.type)} ${organization.branding?.appDisplayName ?? ''}`.toLowerCase();
    return matchesStatus && matchesType && hay.includes(q);
  });
  const focusedOrg =
    organizations.find((o) => o.id === (managed ?? wardsFor?.id ?? '')) ?? null;
  const menuOrg = orgMenu ? organizations.find((o) => o.id === orgMenu.orgId) ?? null : null;

  if (managed || wardsFor) {
    return (
      <div className="org-subview-shell">
        <div className="na-card org-subview-bar">
          <div className="org-subview-left">
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => {
                onSetManaged(null);
                onSetWardsFor(null);
              }}
            >
              <Icon name="chevronLeft" size={15} /> All organizations
            </button>
            <div className="org-subview-crumb">
              <strong>{focusedOrg?.name ?? wardsFor?.name ?? 'Organization'}</strong>
              {focusedOrg && (
                <span>
                  {focusedOrg.code} · {focusedOrg.district} ·{' '}
                  {wardsFor ? 'Ward directory & NOC signatories' : 'API keys & mobile app builds'}
                </span>
              )}
            </div>
          </div>

          {focusedOrg && (
            <div className="ops-segmented-tabs sc-mode-tabs" role="tablist" aria-label="Organization detail view">
              <button
                type="button"
                role="tab"
                className="ops-segmented-tab"
                aria-selected={Boolean(wardsFor)}
                aria-pressed={Boolean(wardsFor)}
                onClick={() => {
                  onSetManaged(null);
                  onSetWardsFor({ id: focusedOrg.id, name: focusedOrg.name });
                }}
              >
                Wards ({wardCounts[focusedOrg.id] ?? '…'})
              </button>
              {isGlobal && (
                <button
                  type="button"
                  role="tab"
                  className="ops-segmented-tab"
                  aria-selected={Boolean(managed)}
                  aria-pressed={Boolean(managed)}
                  onClick={() => {
                    onSetWardsFor(null);
                    onSetManaged(focusedOrg.id);
                  }}
                >
                  Settings &amp; app builds
                </button>
              )}
            </div>
          )}
        </div>

        {managed && (
          <ApiManagement
            key={managed}
            target={{ kind: 'organization', organizationId: managed, id: managed }}
            onClose={() => onSetManaged(null)}
            onChanged={onBumpRevision}
            onError={(cause) => {
              if (cause instanceof ApiError && cause.status === 401) onExpired();
            }}
          />
        )}

        {wardsFor && (
          <WardsPanel
            key={wardsFor.id}
            organizationId={wardsFor.id}
            organizationName={wardsFor.name}
            canEdit={
              isGlobal || (wardsFor.id === tenant && localRoles.includes('MUNICIPALITY_ADMIN'))
            }
            revision={revision}
            pending={pending}
            openAction={openAction}
            onClose={() => onSetWardsFor(null)}
            onExpired={onExpired}
          />
        )}
      </div>
    );
  }

  return (
    <div className="org-ws-dashboard">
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
          onClick={() => setOrgStatusFilter('ALL')}
        >
          <div className="kpi-card-header">
            <span className="kpi-card-label">Total Chapters</span>
            <div className="kpi-card-icon" aria-hidden="true">
              <Icon name="organizations" size={18} />
            </div>
          </div>
          <div className="kpi-card-body">
            <strong className="kpi-card-value">{shownOrgs.length.toLocaleString('en-IN')}</strong>
          </div>
          <div className="kpi-card-footer">
            <span className="kpi-card-pill">
              <span className="kpi-pill-dot" aria-hidden="true" />
              {tenant === 'GLOBAL' ? 'Registered municipalities' : 'Selected municipality'}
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
          onClick={() =>
            setOrgStatusFilter(orgStatusFilter === 'ACTIVE' ? 'ALL' : 'ACTIVE')
          }
        >
          <div className="kpi-card-header">
            <span className="kpi-card-label">Active Organizations</span>
            <div className="kpi-card-icon" aria-hidden="true">
              <Icon name="check" size={18} />
            </div>
          </div>
          <div className="kpi-card-body">
            <strong className="kpi-card-value">{activeOrgsCount.toLocaleString('en-IN')}</strong>
          </div>
          <div className="kpi-card-footer">
            <span className="kpi-card-pill">
              <span className="kpi-pill-dot" aria-hidden="true" />
              Live in mobile app &amp; ledger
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
          onClick={() =>
            setOrgStatusFilter(
              draftOrgsCount > 0 && orgStatusFilter !== 'DRAFT'
                ? 'DRAFT'
                : pausedOrgsCount > 0 && orgStatusFilter !== 'PAUSED'
                  ? 'PAUSED'
                  : 'ALL',
            )
          }
        >
          <div className="kpi-card-header">
            <span className="kpi-card-label">Draft / Paused</span>
            <div className="kpi-card-icon" aria-hidden="true">
              <Icon name="clock" size={18} />
            </div>
          </div>
          <div className="kpi-card-body">
            <strong className="kpi-card-value">{inactiveOrgsCount.toLocaleString('en-IN')}</strong>
          </div>
          <div className="kpi-card-footer">
            <span className="kpi-card-pill">
              <span className="kpi-pill-dot" aria-hidden="true" />
              {inactiveOrgsCount === 0
                ? 'All chapters operational'
                : `${draftOrgsCount} draft · ${pausedOrgsCount} suspended`}
            </span>
          </div>
        </button>

        <div
          className="modern-kpi-card kpi-tone-purple"
          style={
            {
              '--kpi-color': '#7c3aed',
              '--kpi-glow': 'rgba(124, 58, 237, 0.10)',
            } as React.CSSProperties
          }
        >
          <div className="kpi-card-header">
            <span className="kpi-card-label">Configured Wards</span>
            <div className="kpi-card-icon" aria-hidden="true">
              <Icon name="globe" size={18} />
            </div>
          </div>
          <div className="kpi-card-body">
            <strong className="kpi-card-value">
              {totalWardsCount !== null ? totalWardsCount.toLocaleString('en-IN') : '—'}
            </strong>
          </div>
          <div className="kpi-card-footer">
            <span className="kpi-card-pill">
              <span className="kpi-pill-dot" aria-hidden="true" />
              {tenant === 'GLOBAL' ? 'Across listed chapters' : 'In this municipality'}
            </span>
          </div>
        </div>
      </div>

      <div className="sc-action-bar">
        <div className="sc-bar-title">
          <h2>Network Chapters &amp; Municipalities</h2>
          <p>
            Manage local chapters, ward directories, mobile app branding, and administrative access.
          </p>
        </div>

        <div className="sc-bar-right">
          <div className="sc-view-switch" role="group" aria-label="Organization display layout">
            <button
              type="button"
              aria-pressed={orgViewMode === 'cards'}
              onClick={() => setOrgViewMode('cards')}
            >
              Cards
            </button>
            <button
              type="button"
              aria-pressed={orgViewMode === 'table'}
              onClick={() => setOrgViewMode('table')}
            >
              Table
            </button>
          </div>

          {isGlobal && (
            <button
              type="button"
              className="btn btn-primary"
              disabled={pending}
              onClick={() =>
                openAction({
                  title: 'Create organization',
                  description:
                    'Register a new municipality, corporation, or panchayat chapter on the shared time-credit network.',
                  submitLabel: 'Create organization',
                  fields: [
                    { key: 'code', label: 'Organization code (e.g. KOTTAKKAL)', pattern: '[A-Z0-9_-]{2,50}' },
                    { key: 'name', label: 'Organization name' },
                    { key: 'district', label: 'District' },
                    {
                      key: 'type',
                      label: 'Organization type',
                      options: [
                        'MUNICIPALITY',
                        'MUNICIPAL_CORPORATION',
                        'GRAMA_PANCHAYAT',
                        'SPECIAL_ADMINISTRATIVE_ZONE',
                      ],
                    },
                    { key: 'appDisplayName', label: 'Mobile app display name' },
                    {
                      key: 'primaryColor',
                      label: 'Primary brand color',
                      type: 'color',
                      value: '#2F63E6',
                    },
                    {
                      key: 'secondaryColor',
                      label: 'Secondary accent color',
                      type: 'color',
                      value: '#F59E0B',
                    },
                  ],
                  submit: (values) =>
                    backend('/v1/organizations', 'POST', {
                      code: values['code'],
                      name: values['name'],
                      district: values['district'],
                      type: values['type'],
                      branding: {
                        appDisplayName: values['appDisplayName'],
                        primaryColor: values['primaryColor'],
                        secondaryColor: values['secondaryColor'],
                      },
                    }),
                })
              }
            >
              <Icon name="plus" size={16} /> Create organization
            </button>
          )}
        </div>
      </div>

      <div className="na-card sc-filter-card">
        <div className="sc-category-strip" role="group" aria-label="Filter organizations by status">
          <button
            type="button"
            className="sc-cat-pill"
            aria-pressed={orgStatusFilter === 'ALL'}
            onClick={() => setOrgStatusFilter('ALL')}
          >
            All chapters <span>{shownOrgs.length}</span>
          </button>
          <button
            type="button"
            className="sc-cat-pill"
            aria-pressed={orgStatusFilter === 'ACTIVE'}
            onClick={() => setOrgStatusFilter('ACTIVE')}
          >
            Active <span>{activeOrgsCount}</span>
          </button>
          <button
            type="button"
            className="sc-cat-pill"
            aria-pressed={orgStatusFilter === 'DRAFT'}
            onClick={() => setOrgStatusFilter('DRAFT')}
          >
            Draft setup <span>{draftOrgsCount}</span>
          </button>
          <button
            type="button"
            className="sc-cat-pill"
            aria-pressed={orgStatusFilter === 'PAUSED'}
            onClick={() => setOrgStatusFilter('PAUSED')}
          >
            Suspended / Archived <span>{pausedOrgsCount}</span>
          </button>
        </div>

        <div className="sc-filter-controls">
          <div className="sc-search-box">
            <Icon name="search" size={16} />
            <input
              type="search"
              aria-label="Search organizations"
              placeholder="Search by municipality name, code, district, or app name…"
              value={orgSearch}
              onChange={(e) => setOrgSearch(e.target.value)}
            />
            {orgSearch && (
              <button
                type="button"
                className="sc-clear-icon"
                title="Clear search"
                aria-label="Clear search"
                onClick={() => setOrgSearch('')}
              >
                <Icon name="close" size={14} />
              </button>
            )}
          </div>

          <div className="sc-dropdown-group">
            <select
              className="form-input"
              aria-label="Organization type"
              value={orgTypeFilter}
              onChange={(e) => setOrgTypeFilter(e.target.value)}
            >
              <option value="ALL">All local body types</option>
              <option value="MUNICIPALITY">Municipality</option>
              <option value="MUNICIPAL_CORPORATION">Municipal Corporation</option>
              <option value="GRAMA_PANCHAYAT">Grama Panchayat</option>
              <option value="SPECIAL_ADMINISTRATIVE_ZONE">Special Admin Zone</option>
            </select>

            {hasOrgFilters && (
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => {
                  setOrgSearch('');
                  setOrgStatusFilter('ALL');
                  setOrgTypeFilter('ALL');
                }}
              >
                Reset
              </button>
            )}
          </div>

          <span className="sc-match-count">
            Showing <strong>{filteredOrgs.length}</strong> of {shownOrgs.length}
          </span>
        </div>
      </div>

      {filteredOrgs.length === 0 && (
        <div className="na-card na-all-clear">
          <span className="na-clear-badge" aria-hidden="true">
            <Icon name="organizations" size={22} />
          </span>
          <strong>
            {hasOrgFilters
              ? 'No organizations match your current filters'
              : 'No organizations registered yet'}
          </strong>
          <p>
            {hasOrgFilters
              ? 'Try clearing your search query or switching back to All chapters.'
              : 'Create your first municipality or panchayat chapter to configure wards, members, and services.'}
          </p>
          <div className="na-clear-actions">
            {hasOrgFilters && (
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => {
                  setOrgSearch('');
                  setOrgStatusFilter('ALL');
                  setOrgTypeFilter('ALL');
                }}
              >
                Reset filters
              </button>
            )}
          </div>
        </div>
      )}

      {filteredOrgs.length > 0 && orgViewMode === 'cards' && (
        <div className="org-cards-grid">
          {filteredOrgs.map((organization) => {
            const primaryHex = organization.branding?.primaryColor || '#2f63e6';
            const secondaryHex = organization.branding?.secondaryColor || '#f59e0b';
            const wardCount = wardCounts[organization.id];
            const isSelectedScope = tenant === organization.id;
            const canManageWards =
              isGlobal ||
              (organization.id === tenant &&
                (localRoles.includes('MUNICIPALITY_ADMIN') ||
                  localRoles.includes('COORDINATOR')));
            const canEditBranding =
              isGlobal ||
              (organization.id === tenant && localRoles.includes('MUNICIPALITY_ADMIN'));
            const statusTone =
              organization.status === 'ACTIVE'
                ? 'is-active'
                : organization.status === 'DRAFT'
                  ? 'is-draft'
                  : organization.status === 'SUSPENDED'
                    ? 'is-paused'
                    : 'is-inactive';

            return (
              <article
                key={organization.id}
                className={`na-card org-ws-card${isSelectedScope ? ' is-selected-scope' : ''}`}
                style={{ '--org-brand': primaryHex } as React.CSSProperties}
              >
                <div className="org-card-accent" aria-hidden="true" />

                <header className="org-card-head">
                  <div className="org-card-identity">
                    <span
                      className="org-brand-emblem"
                      style={{
                        background: `color-mix(in srgb, ${primaryHex} 14%, var(--admin-panel))`,
                        borderColor: `color-mix(in srgb, ${primaryHex} 30%, var(--admin-line))`,
                        color: primaryHex,
                      }}
                      aria-hidden="true"
                    >
                      <Icon name="organizations" size={20} />
                    </span>
                    <div className="org-card-title-wrap">
                      <div className="org-card-name-row">
                        <h3>{organization.name}</h3>
                        {isSelectedScope && (
                          <span className="org-scope-tag">Current scope</span>
                        )}
                      </div>
                      <div className="org-card-sub">
                        <code className="sc-code-tag">{organization.code}</code>
                        <span>{formatLabel(organization.type)}</span>
                      </div>
                    </div>
                  </div>

                  <span className={`sc-status-pill ${statusTone}`}>
                    <i aria-hidden="true" /> {formatLabel(organization.status)}
                  </span>
                </header>

                <div className="org-card-facts">
                  <div className="org-fact-box">
                    <span className="org-fact-label">District</span>
                    <strong>{organization.district}</strong>
                    <small>{formatLabel(organization.type)}</small>
                  </div>

                  <button
                    type="button"
                    className="org-fact-box is-interactive"
                    disabled={!canManageWards || pending}
                    onClick={() =>
                      onSetWardsFor({ id: organization.id, name: organization.name })
                    }
                  >
                    <span className="org-fact-label">Wards &amp; NOC</span>
                    <strong>
                      {wardCount !== undefined && wardCount !== null
                        ? `${wardCount} ${wardCount === 1 ? 'ward' : 'wards'}`
                        : 'Loading…'}
                    </strong>
                    <small>
                      {wardCount === 0 ? 'Click to add wards →' : 'Manage ward directory →'}
                    </small>
                  </button>

                  <button
                    type="button"
                    className="org-fact-box is-interactive"
                    disabled={!canEditBranding || pending}
                    onClick={() => openBrandingEditor(organization)}
                  >
                    <span className="org-fact-label">Mobile Branding</span>
                    {organization.branding ? (
                      <>
                        <div className="org-swatch-row">
                          <span
                            className="org-swatch-dot"
                            style={{ background: primaryHex }}
                            title={`Primary: ${primaryHex}`}
                          />
                          <span
                            className="org-swatch-dot"
                            style={{ background: secondaryHex }}
                            title={`Secondary: ${secondaryHex}`}
                          />
                          <strong>{organization.branding.appDisplayName}</strong>
                        </div>
                        <small>Edit theme colors →</small>
                      </>
                    ) : (
                      <>
                        <strong>Not configured</strong>
                        <small>Set up app theme →</small>
                      </>
                    )}
                  </button>
                </div>

                <footer className="org-card-footer">
                  <div className="org-footer-bar">
                    <div className="org-footer-main">
                      {!isSelectedScope ? (
                        <button
                          type="button"
                          className="btn btn-primary btn-sm"
                          disabled={pending}
                          onClick={() => onChangeScope(organization.id)}
                        >
                          Switch to chapter
                        </button>
                      ) : (
                        <button
                          type="button"
                          className="btn btn-primary btn-sm"
                          disabled={pending}
                          onClick={() => onChangeTab('memberships')}
                        >
                          <Icon name="users" size={14} /> Members
                        </button>
                      )}

                      {canManageWards && (
                        <button
                          type="button"
                          className="btn btn-secondary btn-sm"
                          disabled={pending}
                          onClick={() =>
                            onSetWardsFor({ id: organization.id, name: organization.name })
                          }
                        >
                          <Icon name="mapPin" size={14} /> Wards
                          {wardCount !== undefined && wardCount !== null
                            ? ` (${wardCount})`
                            : ''}
                        </button>
                      )}
                    </div>

                    {(isGlobal || canEditBranding) && (
                      <button
                        type="button"
                        className="org-manage-trigger"
                        aria-haspopup="menu"
                        aria-expanded={orgMenu?.orgId === organization.id}
                        disabled={pending}
                        onClick={(e) => toggleOrgMenu(organization.id, e.currentTarget)}
                      >
                        <Icon name="sliders" size={14} />
                        <span>Manage</span>
                        <Icon name="chevronDown" size={13} />
                      </button>
                    )}
                  </div>
                </footer>
              </article>
            );
          })}
        </div>
      )}

      {filteredOrgs.length > 0 && orgViewMode === 'table' && (
        <div className="table-container glass-panel modern-table-container">
          <table className="custom-table organization-table">
            <thead>
              <tr>
                <th style={{ width: '26%' }}>Organization</th>
                <th style={{ width: '16%' }}>District &amp; Type</th>
                <th style={{ width: '14%' }}>Wards</th>
                <th style={{ width: '18%' }}>App Branding</th>
                <th style={{ width: '10%' }}>Status</th>
                <th style={{ width: '16%', textAlign: 'right' }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredOrgs.map((organization) => {
                const wardCount = wardCounts[organization.id];
                const isSelectedScope = tenant === organization.id;
                const canManageWards =
                  isGlobal ||
                  (organization.id === tenant &&
                    (localRoles.includes('MUNICIPALITY_ADMIN') ||
                      localRoles.includes('COORDINATOR')));
                const canEditBranding =
                  isGlobal ||
                  (organization.id === tenant &&
                    localRoles.includes('MUNICIPALITY_ADMIN'));
                const statusTone =
                  organization.status === 'ACTIVE'
                    ? 'is-active'
                    : organization.status === 'DRAFT'
                      ? 'is-draft'
                      : organization.status === 'SUSPENDED'
                        ? 'is-paused'
                        : 'is-inactive';

                return (
                  <tr key={organization.id}>
                    <td className="primary-cell">
                      <div className="organization-identity">
                        <span
                          className="organization-mark"
                          style={
                            organization.branding?.primaryColor
                              ? {
                                  color: organization.branding.primaryColor,
                                  borderColor: `color-mix(in srgb, ${organization.branding.primaryColor} 30%, var(--admin-line))`,
                                }
                              : undefined
                          }
                          aria-hidden="true"
                        >
                          <Icon name="organizations" />
                        </span>
                        <span>
                          <span className="org-table-name-row">
                            <strong>{organization.name}</strong>
                            {isSelectedScope && (
                              <span className="org-scope-tag">Selected</span>
                            )}
                          </span>
                          <span className="organization-code">{organization.code}</span>
                        </span>
                      </div>
                    </td>
                    <td>
                      <strong>{organization.district}</strong>
                      <div className="help-text">{formatLabel(organization.type)}</div>
                    </td>
                    <td>
                      {canManageWards ? (
                        <button
                          type="button"
                          className="org-inline-cell-btn"
                          disabled={pending}
                          onClick={() =>
                            onSetWardsFor({ id: organization.id, name: organization.name })
                          }
                        >
                          <Icon name="mapPin" size={13} />
                          <span>
                            {wardCount !== undefined && wardCount !== null
                              ? `${wardCount} ${wardCount === 1 ? 'ward' : 'wards'}`
                              : '…'}
                          </span>
                        </button>
                      ) : (
                        <span className="sc-spec-chip">
                          {wardCount !== undefined && wardCount !== null
                            ? `${wardCount} ${wardCount === 1 ? 'ward' : 'wards'}`
                            : '…'}
                        </span>
                      )}
                    </td>
                    <td>
                      {organization.branding ? (
                        <button
                          type="button"
                          className="org-inline-branding-btn"
                          disabled={!canEditBranding || pending}
                          onClick={() => openBrandingEditor(organization)}
                        >
                          <span
                            className="swatch"
                            style={{ background: organization.branding.primaryColor }}
                            title={organization.branding.primaryColor}
                          />
                          <span
                            className="swatch"
                            style={{ background: organization.branding.secondaryColor }}
                            title={organization.branding.secondaryColor}
                          />
                          <span>{organization.branding.appDisplayName}</span>
                        </button>
                      ) : canEditBranding ? (
                        <button
                          type="button"
                          className="org-inline-cell-btn is-muted"
                          disabled={pending}
                          onClick={() => openBrandingEditor(organization)}
                        >
                          <Icon name="palette" size={13} />
                          <span>Set up theme</span>
                        </button>
                      ) : (
                        <span className="branding-empty">
                          <i />
                          Not configured
                        </span>
                      )}
                    </td>
                    <td>
                      <span className={`sc-status-pill ${statusTone}`}>
                        <i aria-hidden="true" /> {formatLabel(organization.status)}
                      </span>
                    </td>
                    <td style={{ textAlign: 'right' }}>
                      <div className="org-row-actions">
                        {!isSelectedScope ? (
                          <button
                            type="button"
                            className="btn btn-primary btn-sm"
                            disabled={pending}
                            onClick={() => onChangeScope(organization.id)}
                          >
                            Switch
                          </button>
                        ) : canManageWards ? (
                          <button
                            type="button"
                            className="btn btn-secondary btn-sm"
                            disabled={pending}
                            onClick={() =>
                              onSetWardsFor({ id: organization.id, name: organization.name })
                            }
                          >
                            <Icon name="mapPin" size={14} /> Wards
                          </button>
                        ) : null}

                        {(isGlobal || canEditBranding || canManageWards) && (
                          <button
                            type="button"
                            className="org-manage-trigger"
                            aria-haspopup="menu"
                            aria-expanded={orgMenu?.orgId === organization.id}
                            disabled={pending}
                            onClick={(e) => toggleOrgMenu(organization.id, e.currentTarget)}
                          >
                            <Icon name="sliders" size={14} />
                            <span>Manage</span>
                            <Icon name="chevronDown" size={13} />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {orgMenu && menuOrg && (
        <>
          <div
            className="org-menu-backdrop"
            aria-hidden="true"
            onClick={() => setOrgMenu(null)}
          />
          <div
            className="org-actions-popover"
            role="menu"
            aria-label={`Actions for ${menuOrg.name}`}
            style={{
              top: orgMenu.top,
              bottom: orgMenu.bottom,
              right: orgMenu.right,
            }}
          >
            <div className="org-popover-header">
              <strong>{menuOrg.name}</strong>
              <span>{menuOrg.code} · Chapter settings</span>
            </div>

            {(isGlobal ||
              (menuOrg.id === tenant &&
                (localRoles.includes('MUNICIPALITY_ADMIN') ||
                  localRoles.includes('COORDINATOR')))) && (
              <button
                type="button"
                role="menuitem"
                className="org-popover-item"
                onClick={() => {
                  setOrgMenu(null);
                  onSetWardsFor({ id: menuOrg.id, name: menuOrg.name });
                }}
              >
                <span className="org-popover-icon">
                  <Icon name="mapPin" size={16} />
                </span>
                <div>
                  <strong>Manage wards</strong>
                  <small>Ward directory &amp; NOC signatories</small>
                </div>
              </button>
            )}

            {(isGlobal ||
              (menuOrg.id === tenant && localRoles.includes('MUNICIPALITY_ADMIN'))) && (
              <button
                type="button"
                role="menuitem"
                className="org-popover-item"
                onClick={() => openBrandingEditor(menuOrg)}
              >
                <span className="org-popover-icon">
                  <Icon name="palette" size={16} />
                </span>
                <div>
                  <strong>Mobile app branding</strong>
                  <small>Brand colors &amp; display name</small>
                </div>
              </button>
            )}

            {isGlobal && (
              <>
                <button
                  type="button"
                  role="menuitem"
                  className="org-popover-item"
                  onClick={() => {
                    setOrgMenu(null);
                    onChangeScope(menuOrg.id);
                    onChangeTab('memberships');
                    onSetStatusFilter('APPROVED');
                  }}
                >
                  <span className="org-popover-icon">
                    <Icon name="users" size={16} />
                  </span>
                  <div>
                    <strong>Municipality admins</strong>
                    <small>Assign or review chapter roles</small>
                  </div>
                </button>

                <button
                  type="button"
                  role="menuitem"
                  className="org-popover-item"
                  onClick={() => {
                    setOrgMenu(null);
                    onSetManaged(menuOrg.id);
                  }}
                >
                  <span className="org-popover-icon">
                    <Icon name="operations" size={16} />
                  </span>
                  <div>
                    <strong>API keys &amp; app builds</strong>
                    <small>Keys, webhooks &amp; mobile packages</small>
                  </div>
                </button>

                <div className="org-popover-divider" role="separator" />

                <button
                  type="button"
                  role="menuitem"
                  className="org-popover-item is-warning-item"
                  onClick={() => openStatusEditor(menuOrg)}
                >
                  <span className="org-popover-icon">
                    <Icon name="safety" size={16} />
                  </span>
                  <div>
                    <strong>Change chapter status</strong>
                    <small>Active, draft, suspended or archived</small>
                  </div>
                </button>
              </>
            )}
          </div>
        </>
      )}
    </div>
  );
}
