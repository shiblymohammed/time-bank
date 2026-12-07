'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { ApiError, backend } from '@/lib/api';
import type { Action, Field } from '@/lib/admin-types';
import { Icon } from '@/components/shared/icons';
import { TITLE, type Ward, wardLabel } from './wards';

interface Zone {
  id: string;
  code: string;
  name: string;
  wardNumbers: string[];
  isActive: boolean;
  nearbyVisible?: boolean;
  centerLat?: number | null;
  centerLng?: number | null;
  radiusKm?: number | null;
}

interface Member {
  id: string;
  user?: {
    phoneE164?: string | null;
    verifiedIdentity?: { fullName?: string | null } | null;
  } | null;
}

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

export function WardsZonesExplorer({
  organizationId,
  organizationName,
  canEdit,
  revision,
  pending,
  openAction,
  onExpired,
}: {
  organizationId: string;
  organizationName: string;
  canEdit: boolean;
  revision: number;
  pending: boolean;
  openAction: (action: Action) => void;
  onExpired: () => void;
}) {
  const [viewMode, setViewMode] = useState<'wards' | 'zones'>('wards');
  const [wards, setWards] = useState<Ward[]>([]);
  const [zones, setZones] = useState<Zone[]>([]);
  const [members, setMembers] = useState<Member[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [localRev, setLocalRev] = useState(0);

  const [statusFilter, setStatusFilter] = useState<'ALL' | 'ACTIVE' | 'INACTIVE' | 'NEARBY'>('ALL');
  const [search, setSearch] = useState('');
  const [selectedWardId, setSelectedWardId] = useState<string | null>(null);
  const [selectedZoneId, setSelectedZoneId] = useState<string | null>(null);
  const [toolsOpen, setToolsOpen] = useState(false);
  const [modalMode, setModalMode] = useState<
    'none' | 'createZone' | 'assignVolunteer' | 'setCentre' | 'coverage'
  >('none');

  const [zoneForm, setZoneForm] = useState({ code: '', name: '', wards: '' });
  const [assignForm, setAssignForm] = useState({ zoneId: '', membershipId: '' });
  const [centreForm, setCentreForm] = useState({
    zoneId: '',
    lat: '11.0018',
    lng: '76.0044',
    radius: '5',
  });
  const [coverageMemberId, setCoverageMemberId] = useState('');
  const [volunteer, setVolunteer] = useState<{
    id: string;
    availability: {
      isAvailableImmediate: boolean;
      maxTravelRadiusKm: number;
      preferredWardNumbers: string[];
    };
    skills: { id: string; skillCode: string; status: string }[];
    zones: { id: string; zoneId: string; zone?: { name: string } }[];
  } | null>(null);

  const wardsBase = `/organizations/${organizationId}/wards`;
  const orgBase = `/organizations/${organizationId}`;

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError('');
    Promise.all([
      backend<Ward[]>(`${wardsBase}/manage`, 'GET', undefined, controller.signal),
      backend<Zone[]>(`${orgBase}/zones`, 'GET', undefined, controller.signal).catch(
        () => [] as Zone[],
      ),
      backend<{ memberships?: Member[] }>(
        `${orgBase}/memberships?status=APPROVED&limit=100`,
        'GET',
        undefined,
        controller.signal,
      ).catch(() => ({ memberships: [] as Member[] })),
    ])
      .then(([wardRows, zoneRows, memberRes]) => {
        if (controller.signal.aborted) return;
        const safeWards = Array.isArray(wardRows) ? wardRows : [];
        const safeZones = Array.isArray(zoneRows) ? zoneRows : [];
        const safeMembers = Array.isArray(memberRes?.memberships) ? memberRes.memberships : [];
        setWards(safeWards);
        setZones(safeZones);
        setMembers(safeMembers);
        setSelectedWardId((prev) =>
          prev && safeWards.some((w) => w.id === prev) ? prev : safeWards[0]?.id ?? null,
        );
        setSelectedZoneId((prev) =>
          prev && safeZones.some((z) => z.id === prev) ? prev : safeZones[0]?.id ?? null,
        );
        if (!assignForm.zoneId && safeZones[0]) {
          setAssignForm((f) => ({ ...f, zoneId: safeZones[0]!.id }));
        }
        if (!centreForm.zoneId && safeZones[0]) {
          setCentreForm((f) => ({ ...f, zoneId: safeZones[0]!.id }));
        }
      })
      .catch((cause) => {
        if (controller.signal.aborted) return;
        if (cause instanceof ApiError && cause.status === 401) onExpired();
        else setError(cause instanceof Error ? cause.message : 'Unable to load wards and zones.');
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [wardsBase, orgBase, revision, localRev, onExpired]);

  useEffect(() => {
    if (modalMode === 'none') return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setModalMode('none');
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [modalMode]);

  const runMutation = useCallback(
    async (fn: () => Promise<unknown>, successText: string) => {
      setBusy(true);
      setError('');
      setNotice('');
      try {
        await fn();
        setNotice(successText);
        setLocalRev((v) => v + 1);
      } catch (cause) {
        if (cause instanceof ApiError && cause.status === 401) onExpired();
        else setError(cause instanceof Error ? cause.message : 'Unable to save changes.');
      } finally {
        setBusy(false);
      }
    },
    [onExpired],
  );

  const openAddWard = () =>
    openAction({
      title: `Add a ward: ${organizationName}`,
      description:
        'Members choose their ward when they join and ask its councillor or ward member for a signed NOC.',
      submitLabel: 'Add ward',
      fields: wardFields(),
      submit: (values) => backend(wardsBase, 'POST', values),
      successMessage: () => 'Ward added.',
    });

  const openEditWard = (ward: Ward) =>
    openAction({
      title: `Edit ${wardLabel(ward)}`,
      submitLabel: 'Save ward',
      fields: wardFields(ward),
      submit: (values) => backend(`${wardsBase}/${ward.id}`, 'PATCH', values),
      successMessage: () => 'Ward saved.',
    });

  const openToggleWard = (ward: Ward) =>
    openAction({
      title:
        ward.status === 'ACTIVE'
          ? `Switch off ${wardLabel(ward)}`
          : `Switch on ${wardLabel(ward)}`,
      description:
        ward.status === 'ACTIVE'
          ? 'New members can no longer choose this ward. Members already in it keep it.'
          : 'New members can choose this ward again.',
      submitLabel: ward.status === 'ACTIVE' ? 'Switch off' : 'Switch on',
      fields: [],
      submit: () =>
        backend(`${wardsBase}/${ward.id}`, 'PATCH', {
          status: ward.status === 'ACTIVE' ? 'INACTIVE' : 'ACTIVE',
        }),
      successMessage: () => 'Ward updated.',
    });

  const query = search.trim().toLowerCase();

  const filteredWards = useMemo(
    () =>
      wards.filter((w) => {
        if (statusFilter === 'ACTIVE' && w.status !== 'ACTIVE') return false;
        if (statusFilter === 'INACTIVE' && w.status === 'ACTIVE') return false;
        if (!query) return true;
        return (
          w.wardNumber.toLowerCase().includes(query) ||
          w.name.toLowerCase().includes(query) ||
          w.representativeName.toLowerCase().includes(query) ||
          (w.officeAddress ?? '').toLowerCase().includes(query)
        );
      }),
    [wards, statusFilter, query],
  );

  const filteredZones = useMemo(
    () =>
      zones.filter((z) => {
        if (statusFilter === 'ACTIVE' && !z.isActive) return false;
        if (statusFilter === 'INACTIVE' && z.isActive) return false;
        if (statusFilter === 'NEARBY' && !z.nearbyVisible) return false;
        if (!query) return true;
        return (
          z.name.toLowerCase().includes(query) ||
          z.code.toLowerCase().includes(query) ||
          z.wardNumbers.some((w) => w.toLowerCase().includes(query))
        );
      }),
    [zones, statusFilter, query],
  );

  const selectedWard =
    filteredWards.find((w) => w.id === selectedWardId) ??
    wards.find((w) => w.id === selectedWardId) ??
    null;
  const selectedZone =
    filteredZones.find((z) => z.id === selectedZoneId) ??
    zones.find((z) => z.id === selectedZoneId) ??
    null;

  const wardLinkedZones = useMemo(() => {
    if (!selectedWard) return [];
    return zones.filter((z) => z.wardNumbers.includes(selectedWard.wardNumber));
  }, [selectedWard, zones]);

  const memberLabel = (m: Member) =>
    `${m.user?.verifiedIdentity?.fullName ?? 'Member'} · ${m.user?.phoneE164 ?? m.id.slice(0, 8)}`;

  const activeWardsCount = wards.filter((w) => w.status === 'ACTIVE').length;
  const inactiveWardsCount = wards.length - activeWardsCount;
  const activeZonesCount = zones.filter((z) => z.isActive).length;
  const nearbyZonesCount = zones.filter((z) => z.nearbyVisible).length;
  const activeListCount = viewMode === 'wards' ? filteredWards.length : filteredZones.length;

  return (
    <div className="ls-split ls-split-detail">
      {/* LEFT PANE: Searchable Card Stack (exact LoadSwift left panel) */}
      <aside className="ls-list-pane" aria-label="Wards and Zones list">
        <div className="ls-list-head">
          <h1>{viewMode === 'wards' ? 'Wards' : 'Zones'}</h1>
          <div className="ls-mode-pill" role="tablist" aria-label="Switch between Wards and Zones">
            <button
              type="button"
              role="tab"
              aria-selected={viewMode === 'wards'}
              className={viewMode === 'wards' ? 'active' : ''}
              onClick={() => {
                setViewMode('wards');
                setStatusFilter('ALL');
              }}
            >
              Wards
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={viewMode === 'zones'}
              className={viewMode === 'zones' ? 'active' : ''}
              onClick={() => {
                setViewMode('zones');
                setStatusFilter('ALL');
              }}
            >
              Zones
            </button>
          </div>
        </div>

        {/* "Showing for:" Dropdown Bar */}
        <label className="ls-scope-bar">
          <span className="ls-scope-prefix">
            {viewMode === 'wards' ? 'Wards for:' : 'Zones for:'}
          </span>
          <select
            className="ls-scope-select"
            aria-label="Filter items"
            value={statusFilter}
            onChange={(e) =>
              setStatusFilter(e.target.value as 'ALL' | 'ACTIVE' | 'INACTIVE' | 'NEARBY')
            }
          >
            <option value="ALL">{organizationName} (All)</option>
            <option value="ACTIVE">Active only</option>
            <option value="INACTIVE">Inactive only</option>
            {viewMode === 'zones' && <option value="NEARBY">Shown in Nearby</option>}
          </select>
        </label>

        {/* Search + Two Square Action Buttons */}
        <div className="ls-search-row">
          <label className="ls-search-box">
            <Icon name="search" size={15} />
            <input
              type="search"
              placeholder={
                viewMode === 'wards' ? 'Search ward, councillor…' : 'Search zone, code, ward…'
              }
              aria-label="Search list"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </label>
          {canEdit && (
            <button
              type="button"
              className="ls-icon-sq is-primary"
              title={viewMode === 'wards' ? 'Add ward' : 'Create operational zone'}
              aria-label={viewMode === 'wards' ? 'Add ward' : 'Create operational zone'}
              disabled={pending || busy}
              onClick={() => {
                if (viewMode === 'wards') openAddWard();
                else setModalMode('createZone');
              }}
            >
              <Icon name="plus" size={16} />
            </button>
          )}
          <button
            type="button"
            className="ls-icon-sq"
            title="Zone & volunteer tools"
            aria-label="Zone & volunteer tools"
            aria-expanded={toolsOpen}
            onClick={() => setToolsOpen((open) => !open)}
          >
            <Icon name="operations" size={16} />
          </button>
        </div>

        {toolsOpen && (
          <div className="ls-tools-strip">
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => {
                setToolsOpen(false);
                setModalMode('createZone');
              }}
            >
              New zone
            </button>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => {
                setToolsOpen(false);
                setModalMode('assignVolunteer');
              }}
            >
              Assign volunteer
            </button>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => {
                setToolsOpen(false);
                setModalMode('setCentre');
              }}
            >
              Set area centre
            </button>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => {
                setToolsOpen(false);
                setModalMode('coverage');
              }}
            >
              Volunteer coverage
            </button>
          </div>
        )}

        {error && (
          <div className="mp-banner is-error" role="alert">
            <Icon name="complaints" size={14} />
            <span>{error}</span>
          </div>
        )}
        {notice && (
          <div className="mp-banner is-success" role="status">
            <Icon name="check" size={14} />
            <span>{notice}</span>
          </div>
        )}

        {/* Section Count Row */}
        <div className="ls-count-row">
          <div className="ls-count-left">
            <span>{viewMode === 'wards' ? 'Municipality wards' : 'Operational zones'}</span>
            <span className="ls-yellow-badge">{activeListCount}</span>
          </div>
          {loading && <span className="mp-live-hint">Loading…</span>}
        </div>

        {/* Scrollable Card Stack */}
        <div className="ls-cards-scroll">
          {viewMode === 'wards' ? (
            filteredWards.length === 0 && !loading ? (
              <div className="wz-empty-box">
                <strong>No wards found</strong>
                <p>Adjust your search or add a new ward for {organizationName}.</p>
              </div>
            ) : (
              filteredWards.map((ward) => {
                const isSelected = ward.id === selectedWardId;
                return (
                  <button
                    key={ward.id}
                    type="button"
                    className={`ls-item-card ${isSelected ? 'is-selected' : ''}`}
                    onClick={() => setSelectedWardId(ward.id)}
                  >
                    <div className="ls-card-top">
                      <div className="ls-card-title">
                        <Icon name="organizations" size={14} />
                        <span>{ward.name}</span>
                      </div>
                      <div className="ls-card-chips">
                        <span className="ls-chip">
                          WARD: <strong>{ward.wardNumber}</strong>
                        </span>
                        <span className="ls-chip">
                          <strong>{TITLE[ward.representativeTitle]}</strong>
                        </span>
                      </div>
                    </div>
                    <div className="ls-card-metrics">
                      <span className="ls-metric">
                        Rep: <strong>{ward.representativeName}</strong>
                      </span>
                      <span
                        className={`ls-metric ${ward.status === 'ACTIVE' ? 'is-green' : 'is-red'}`}
                      >
                        Status: <strong>{ward.status === 'ACTIVE' ? 'Active' : 'Inactive'}</strong>
                      </span>
                    </div>
                  </button>
                );
              })
            )
          ) : filteredZones.length === 0 && !loading ? (
            <div className="wz-empty-box">
              <strong>No zones configured</strong>
              <p>Click + above to create your first operational zone.</p>
            </div>
          ) : (
            filteredZones.map((zone) => {
              const isSelected = zone.id === selectedZoneId;
              return (
                <button
                  key={zone.id}
                  type="button"
                  className={`ls-item-card ${isSelected ? 'is-selected' : ''}`}
                  onClick={() => setSelectedZoneId(zone.id)}
                >
                  <div className="ls-card-top">
                    <div className="ls-card-title">
                      <Icon name="overview" size={14} />
                      <span>{zone.name}</span>
                    </div>
                    <div className="ls-card-chips">
                      <span className="ls-chip">
                        CODE: <strong>{zone.code}</strong>
                      </span>
                      <span className="ls-chip">
                        <strong>{zone.wardNumbers.length} wards</strong>
                      </span>
                    </div>
                  </div>
                  <div className="ls-card-metrics">
                    <span className="ls-metric">
                      Wards: <strong>{zone.wardNumbers.slice(0, 4).join(', ') || 'None'}</strong>
                    </span>
                    <span className={`ls-metric ${zone.nearbyVisible ? 'is-green' : 'is-yellow'}`}>
                      Nearby: <strong>{zone.nearbyVisible ? 'Shown' : 'Hidden'}</strong>
                    </span>
                    <span className={`ls-metric ${zone.isActive ? 'is-green' : 'is-red'}`}>
                      <strong>{zone.isActive ? 'Active' : 'Off'}</strong>
                    </span>
                  </div>
                </button>
              );
            })
          )}
        </div>
      </aside>

      {/* RIGHT PANE: Clean Ward / Zone Inspector & Operations Desk (no map) */}
      <section className="ls-detail-pane" aria-label="Selected ward or zone details">
        {/* Top Summary Strip + Quick Operations Bar */}
        <div className="ls-detail-summary">
          <div className="ls-detail-stats">
            {viewMode === 'wards' ? (
              <>
                <div className="ls-mini-stat">
                  <span>Total wards</span>
                  <strong>{wards.length}</strong>
                </div>
                <div className="ls-mini-stat is-green">
                  <span>Active</span>
                  <strong>{activeWardsCount}</strong>
                </div>
                <div className="ls-mini-stat is-red">
                  <span>Inactive</span>
                  <strong>{inactiveWardsCount}</strong>
                </div>
              </>
            ) : (
              <>
                <div className="ls-mini-stat">
                  <span>Total zones</span>
                  <strong>{zones.length}</strong>
                </div>
                <div className="ls-mini-stat is-green">
                  <span>Active</span>
                  <strong>{activeZonesCount}</strong>
                </div>
                <div className="ls-mini-stat is-yellow">
                  <span>Shown in Nearby</span>
                  <strong>{nearbyZonesCount}</strong>
                </div>
              </>
            )}
          </div>

          <div className="ls-detail-toolbar">
            {viewMode === 'wards' && canEdit && (
              <button
                type="button"
                className="btn btn-primary btn-sm"
                disabled={pending}
                onClick={openAddWard}
              >
                <Icon name="plus" size={14} /> Add ward
              </button>
            )}
            {viewMode === 'zones' && (
              <>
                <button
                  type="button"
                  className="btn btn-primary btn-sm"
                  onClick={() => setModalMode('createZone')}
                >
                  <Icon name="plus" size={14} /> New zone
                </button>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() => setModalMode('assignVolunteer')}
                >
                  Assign volunteer
                </button>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() => setModalMode('coverage')}
                >
                  Volunteer coverage
                </button>
              </>
            )}
          </div>
        </div>

        {/* Main Inspector Card */}
        <div className="ls-detail-body">
          {viewMode === 'wards' ? (
            selectedWard ? (
              <article className="ls-inspector-card">
                <header className="ls-inspector-head">
                  <div className="ls-inspector-title">
                    <span className="wz-ward-num">#{selectedWard.wardNumber}</span>
                    <div>
                      <h2>{selectedWard.name}</h2>
                      <p>
                        Ward {selectedWard.wardNumber} · {organizationName}
                      </p>
                    </div>
                  </div>
                  <span
                    className={`sc-status-pill ${
                      selectedWard.status === 'ACTIVE' ? 'is-active' : 'is-inactive'
                    }`}
                  >
                    <i aria-hidden="true" />{' '}
                    {selectedWard.status === 'ACTIVE' ? 'Active' : 'Inactive'}
                  </span>
                </header>

                <div className="ls-inspector-grid">
                  <div className="ls-kv-box">
                    <span>NOC Signatory</span>
                    <strong>{selectedWard.representativeName}</strong>
                    <small>{TITLE[selectedWard.representativeTitle]}</small>
                  </div>
                  <div className="ls-kv-box">
                    <span>Staff Contact Phone</span>
                    <strong>{selectedWard.representativePhone || 'Not provided'}</strong>
                    <small>Visible to staff only</small>
                  </div>
                  <div className="ls-kv-box ls-kv-wide">
                    <span>Public Office Address</span>
                    <strong>{selectedWard.officeAddress || 'Not provided'}</strong>
                    <small>Shown to members requesting a signed NOC</small>
                  </div>
                  <div className="ls-kv-box ls-kv-wide">
                    <span>Assigned Operational Zones</span>
                    {wardLinkedZones.length > 0 ? (
                      <div className="pw-roles-inline" style={{ marginTop: 4 }}>
                        {wardLinkedZones.map((z) => (
                          <button
                            key={z.id}
                            type="button"
                            className="ls-chip"
                            onClick={() => {
                              setViewMode('zones');
                              setSelectedZoneId(z.id);
                            }}
                          >
                            <strong>{z.name}</strong> ({z.code})
                          </button>
                        ))}
                      </div>
                    ) : (
                      <strong>Not grouped into an operational zone yet</strong>
                    )}
                  </div>
                </div>

                {canEdit && (
                  <footer className="ls-inspector-foot">
                    <button
                      type="button"
                      className="btn btn-secondary"
                      disabled={pending}
                      onClick={() => openEditWard(selectedWard)}
                    >
                      Edit ward details
                    </button>
                    <button
                      type="button"
                      className={`btn ${
                        selectedWard.status === 'ACTIVE' ? 'btn-danger' : 'btn-primary'
                      }`}
                      disabled={pending}
                      onClick={() => openToggleWard(selectedWard)}
                    >
                      {selectedWard.status === 'ACTIVE' ? 'Deactivate ward' : 'Activate ward'}
                    </button>
                  </footer>
                )}
              </article>
            ) : (
              <div className="wz-empty-box">
                <strong>Select a ward from the list</strong>
                <p>Click any ward on the left to inspect its NOC signatory, office address, and status.</p>
              </div>
            )
          ) : selectedZone ? (
            <article className="ls-inspector-card">
              <header className="ls-inspector-head">
                <div className="ls-inspector-title">
                  <span className="wz-ward-num">{selectedZone.wardNumbers.length}W</span>
                  <div>
                    <h2>{selectedZone.name}</h2>
                    <p>
                      Code <code>{selectedZone.code}</code> · {organizationName}
                    </p>
                  </div>
                </div>
                <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                  <span
                    className={`sc-status-pill ${
                      selectedZone.nearbyVisible ? 'is-active' : 'is-paused'
                    }`}
                  >
                    <i aria-hidden="true" />{' '}
                    {selectedZone.nearbyVisible ? 'Shown in Nearby' : 'Hidden'}
                  </span>
                  <span
                    className={`sc-status-pill ${
                      selectedZone.isActive ? 'is-active' : 'is-inactive'
                    }`}
                  >
                    <i aria-hidden="true" /> {selectedZone.isActive ? 'Active' : 'Inactive'}
                  </span>
                </div>
              </header>

              <div className="ls-inspector-grid">
                <div className="ls-kv-box ls-kv-wide">
                  <span>Covered Wards ({selectedZone.wardNumbers.length})</span>
                  {selectedZone.wardNumbers.length > 0 ? (
                    <div className="pw-roles-inline" style={{ marginTop: 4 }}>
                      {selectedZone.wardNumbers.map((num) => (
                        <span key={num} className="pw-role-tag">
                          Ward {num}
                        </span>
                      ))}
                    </div>
                  ) : (
                    <strong>No wards assigned yet</strong>
                  )}
                </div>

                <div className="ls-kv-box">
                  <span>Area Coordinates</span>
                  <strong>
                    {typeof selectedZone.centerLat === 'number' &&
                    typeof selectedZone.centerLng === 'number'
                      ? `${selectedZone.centerLat.toFixed(4)}, ${selectedZone.centerLng.toFixed(4)}`
                      : 'Not configured'}
                  </strong>
                  <small>
                    {selectedZone.radiusKm
                      ? `Radius: ${selectedZone.radiusKm} km`
                      : 'Used for Nearby discovery'}
                  </small>
                </div>

                <div className="ls-kv-box">
                  <span>Nearby Discovery</span>
                  <strong>{selectedZone.nearbyVisible ? 'Visible to members' : 'Hidden from Nearby'}</strong>
                  <small>Toggle visibility below</small>
                </div>
              </div>

              <footer className="ls-inspector-foot">
                <button
                  type="button"
                  className="btn btn-secondary"
                  disabled={busy}
                  onClick={() => {
                    setCentreForm((f) => ({
                      ...f,
                      zoneId: selectedZone.id,
                      lat:
                        typeof selectedZone.centerLat === 'number'
                          ? String(selectedZone.centerLat)
                          : f.lat,
                      lng:
                        typeof selectedZone.centerLng === 'number'
                          ? String(selectedZone.centerLng)
                          : f.lng,
                      radius:
                        typeof selectedZone.radiusKm === 'number'
                          ? String(selectedZone.radiusKm)
                          : f.radius,
                    }));
                    setModalMode('setCentre');
                  }}
                >
                  Set area centre
                </button>
                <button
                  type="button"
                  className="btn btn-secondary"
                  disabled={busy}
                  onClick={() =>
                    void runMutation(
                      () =>
                        backend(`${orgBase}/community/nearby/areas/${selectedZone.id}`, 'PUT', {
                          visible: !selectedZone.nearbyVisible,
                        }),
                      selectedZone.nearbyVisible
                        ? 'Zone hidden from Nearby.'
                        : 'Zone shown in Nearby.',
                    )
                  }
                >
                  {selectedZone.nearbyVisible ? 'Hide from Nearby' : 'Show in Nearby'}
                </button>
                <button
                  type="button"
                  className={`btn ${selectedZone.isActive ? 'btn-danger' : 'btn-primary'}`}
                  disabled={busy}
                  onClick={() =>
                    void runMutation(
                      () =>
                        backend(`${orgBase}/zones/${selectedZone.id}`, 'PUT', {
                          isActive: !selectedZone.isActive,
                        }),
                      'Zone status updated.',
                    )
                  }
                >
                  {selectedZone.isActive ? 'Deactivate zone' : 'Activate zone'}
                </button>
              </footer>
            </article>
          ) : (
            <div className="wz-empty-box">
              <strong>Select a zone from the list</strong>
              <p>Click any operational zone on the left to manage covered wards, Nearby visibility, and volunteers.</p>
            </div>
          )}
        </div>
      </section>

      {/* CENTERED MODALS FOR ZONE OPERATIONS */}
      {modalMode !== 'none' && (
        <div
          className="pw-modal-backdrop"
          role="presentation"
          onClick={(e) => {
            if (e.target === e.currentTarget) setModalMode('none');
          }}
        >
          <div className="pw-modal mp-offer-modal" role="dialog" aria-modal="true">
            <header className="pw-modal-head">
              <div className="pw-modal-head-left">
                <div className="pw-modal-avatar" aria-hidden="true">
                  <Icon
                    name={modalMode === 'coverage' ? 'memberships' : 'organizations'}
                    size={18}
                  />
                </div>
                <div className="pw-modal-title-block">
                  <h2>
                    {modalMode === 'createZone'
                      ? 'Create Operational Zone'
                      : modalMode === 'assignVolunteer'
                        ? 'Assign Volunteer to Zone'
                        : modalMode === 'setCentre'
                          ? 'Set Area Centre'
                          : 'Volunteer Coverage Lookup'}
                  </h2>
                  <span className="pw-modal-sub">{organizationName}</span>
                </div>
              </div>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => setModalMode('none')}
              >
                Close
              </button>
            </header>

            <div className="pw-modal-body">
              {modalMode === 'createZone' && (
                <form
                  id="ls-create-zone-form"
                  className="mp-modal-fields"
                  onSubmit={(e) => {
                    e.preventDefault();
                    void runMutation(
                      () =>
                        backend(`${orgBase}/zones`, 'POST', {
                          code: zoneForm.code.trim().toUpperCase(),
                          name: zoneForm.name.trim(),
                          wardNumbers: zoneForm.wards
                            .split(',')
                            .map((s) => s.trim())
                            .filter(Boolean),
                        }),
                      'Operational zone created.',
                    ).then(() => {
                      setZoneForm({ code: '', name: '', wards: '' });
                      setModalMode('none');
                    });
                  }}
                >
                  <label className="cu-field-stack">
                    <span>Zone Code (e.g. ZN_NORTH_01)</span>
                    <input
                      className="form-input"
                      required
                      maxLength={50}
                      value={zoneForm.code}
                      onChange={(e) => setZoneForm({ ...zoneForm, code: e.target.value })}
                    />
                  </label>
                  <label className="cu-field-stack">
                    <span>Zone Name</span>
                    <input
                      className="form-input"
                      required
                      maxLength={100}
                      value={zoneForm.name}
                      onChange={(e) => setZoneForm({ ...zoneForm, name: e.target.value })}
                    />
                  </label>
                  <label className="cu-field-stack">
                    <span>Ward Numbers (comma-separated, e.g. 1, 2, 3)</span>
                    <input
                      className="form-input"
                      required
                      value={zoneForm.wards}
                      onChange={(e) => setZoneForm({ ...zoneForm, wards: e.target.value })}
                    />
                  </label>
                </form>
              )}

              {modalMode === 'assignVolunteer' && (
                <form
                  id="ls-assign-vol-form"
                  className="mp-modal-fields"
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (!assignForm.zoneId || !assignForm.membershipId) return;
                    void runMutation(
                      () =>
                        backend(`${orgBase}/zones/${assignForm.zoneId}/volunteers`, 'POST', {
                          membershipId: assignForm.membershipId,
                        }),
                      'Volunteer assigned to zone.',
                    ).then(() => setModalMode('none'));
                  }}
                >
                  <label className="cu-field-stack">
                    <span>Select Active Zone</span>
                    <select
                      className="form-input"
                      required
                      value={assignForm.zoneId}
                      onChange={(e) => setAssignForm({ ...assignForm, zoneId: e.target.value })}
                    >
                      <option value="">Choose a zone…</option>
                      {zones
                        .filter((z) => z.isActive)
                        .map((z) => (
                          <option key={z.id} value={z.id}>
                            {z.name}
                          </option>
                        ))}
                    </select>
                  </label>
                  <label className="cu-field-stack">
                    <span>Volunteer Member</span>
                    <select
                      className="form-input"
                      required
                      value={assignForm.membershipId}
                      onChange={(e) =>
                        setAssignForm({ ...assignForm, membershipId: e.target.value })
                      }
                    >
                      <option value="">Choose a member…</option>
                      {members.map((m) => (
                        <option key={m.id} value={m.id}>
                          {memberLabel(m)}
                        </option>
                      ))}
                    </select>
                  </label>
                </form>
              )}

              {modalMode === 'setCentre' && (
                <form
                  id="ls-centre-form"
                  className="mp-modal-fields"
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (!centreForm.zoneId) return;
                    void runMutation(
                      () =>
                        backend(`${orgBase}/zones/${centreForm.zoneId}`, 'PUT', {
                          centerLat: Number(centreForm.lat),
                          centerLng: Number(centreForm.lng),
                          radiusKm: Number(centreForm.radius),
                        }),
                      'Area centre updated.',
                    ).then(() => setModalMode('none'));
                  }}
                >
                  <label className="cu-field-stack">
                    <span>Select Zone</span>
                    <select
                      className="form-input"
                      required
                      value={centreForm.zoneId}
                      onChange={(e) => setCentreForm({ ...centreForm, zoneId: e.target.value })}
                    >
                      <option value="">Choose a zone…</option>
                      {zones.map((z) => (
                        <option key={z.id} value={z.id}>
                          {z.name}
                        </option>
                      ))}
                    </select>
                  </label>
                  <div className="cu-form-grid-2">
                    <label className="cu-field-stack">
                      <span>Latitude (8–38)</span>
                      <input
                        className="form-input"
                        type="number"
                        step="any"
                        min={8}
                        max={38}
                        required
                        value={centreForm.lat}
                        onChange={(e) => setCentreForm({ ...centreForm, lat: e.target.value })}
                      />
                    </label>
                    <label className="cu-field-stack">
                      <span>Longitude (68–98)</span>
                      <input
                        className="form-input"
                        type="number"
                        step="any"
                        min={68}
                        max={98}
                        required
                        value={centreForm.lng}
                        onChange={(e) => setCentreForm({ ...centreForm, lng: e.target.value })}
                      />
                    </label>
                  </div>
                  <label className="cu-field-stack">
                    <span>Radius in km (0.5–50)</span>
                    <input
                      className="form-input"
                      type="number"
                      step="any"
                      min={0.5}
                      max={50}
                      required
                      value={centreForm.radius}
                      onChange={(e) => setCentreForm({ ...centreForm, radius: e.target.value })}
                    />
                  </label>
                </form>
              )}

              {modalMode === 'coverage' && (
                <div className="mp-modal-fields">
                  <div style={{ display: 'flex', gap: 8, alignItems: 'flex-end' }}>
                    <label className="cu-field-stack" style={{ flex: 1 }}>
                      <span>Select Volunteer Member</span>
                      <select
                        className="form-input"
                        value={coverageMemberId}
                        onChange={(e) => setCoverageMemberId(e.target.value)}
                      >
                        <option value="">Choose a member…</option>
                        {members.map((m) => (
                          <option key={m.id} value={m.id}>
                            {memberLabel(m)}
                          </option>
                        ))}
                      </select>
                    </label>
                    <button
                      type="button"
                      className="btn btn-primary"
                      disabled={!coverageMemberId || busy}
                      onClick={() => {
                        if (!coverageMemberId) return;
                        void runMutation(async () => {
                          const [availability, skills, assignedZones] = await Promise.all([
                            backend<{
                              isAvailableImmediate: boolean;
                              maxTravelRadiusKm: number;
                              preferredWardNumbers: string[];
                            }>(`${orgBase}/volunteers/${coverageMemberId}/availability`, 'GET'),
                            backend<{ id: string; skillCode: string; status: string }[]>(
                              `${orgBase}/volunteers/${coverageMemberId}/skills`,
                              'GET',
                            ),
                            backend<{ id: string; zoneId: string; zone?: { name: string } }[]>(
                              `${orgBase}/volunteers/${coverageMemberId}/zones`,
                              'GET',
                            ),
                          ]);
                          setVolunteer({
                            id: coverageMemberId,
                            availability,
                            skills,
                            zones: assignedZones,
                          });
                        }, 'Coverage loaded.');
                      }}
                    >
                      Load
                    </button>
                  </div>

                  {volunteer && (
                    <div className="mp-card">
                      <div className="mp-card-body">
                        <div className="ls-popover-rows">
                          <div className="ls-popover-row">
                            <span>Dispatch mode:</span>
                            <strong>
                              {volunteer.availability.isAvailableImmediate
                                ? 'Immediate'
                                : 'Scheduled'}
                            </strong>
                          </div>
                          <div className="ls-popover-row">
                            <span>Travel radius:</span>
                            <strong>{volunteer.availability.maxTravelRadiusKm} km</strong>
                          </div>
                          <div className="ls-popover-row">
                            <span>Preferred wards:</span>
                            <strong>
                              {volunteer.availability.preferredWardNumbers.join(', ') || 'Any ward'}
                            </strong>
                          </div>
                          <div className="ls-popover-row">
                            <span>Assigned zones:</span>
                            <strong>
                              {volunteer.zones.map((z) => z.zone?.name ?? z.zoneId).join(', ') ||
                                'None'}
                            </strong>
                          </div>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>

            {modalMode !== 'coverage' && (
              <footer className="pw-modal-footer">
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => setModalMode('none')}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  form={
                    modalMode === 'createZone'
                      ? 'ls-create-zone-form'
                      : modalMode === 'assignVolunteer'
                        ? 'ls-assign-vol-form'
                        : 'ls-centre-form'
                  }
                  className="btn btn-primary"
                  disabled={busy}
                >
                  {modalMode === 'createZone'
                    ? 'Create Zone'
                    : modalMode === 'assignVolunteer'
                      ? 'Assign Volunteer'
                      : 'Save Centre'}
                </button>
              </footer>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
