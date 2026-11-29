'use client';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ApiError, backend } from '@/lib/api';
import { Icon } from '@/components/icons';

type Row = Record<string, unknown>;
type OrgOption = { id: string; code: string; name: string; district: string };
const words = (value: unknown) => (value == null ? '' : String(value));
const stamp = (value: unknown) =>
  value ? new Date(String(value)).toLocaleString('en-IN') : 'Not recorded';
const uuid = () => crypto.randomUUID();
function Field({
  label,
  value,
  onChange,
  type = 'text',
  min,
  max,
  placeholder,
}: {
  label: string;
  value: string;
  onChange: (s: string) => void;
  type?: string;
  min?: number;
  max?: number;
  placeholder?: string;
}) {
  return (
    <label className="cu-field-stack">
      <span>{label}</span>
      <input
        className="form-input"
        type={type}
        value={value}
        placeholder={placeholder}
        onChange={(e) => onChange(e.target.value)}
        required
        min={min}
        max={max}
      />
    </label>
  );
}
function Status({ row }: { row: Row }) {
  const s = words(row.status).toUpperCase();
  const tone =
    s === 'APPROVED' || s === 'ACTIVE'
      ? 'is-active'
      : s === 'PENDING'
        ? 'is-paused'
        : s === 'REJECTED' || s === 'SUSPENDED'
          ? 'is-inactive'
          : 'is-draft';
  return (
    <span className={`sc-status-pill ${tone}`}>
      <i aria-hidden="true" /> {s ? s.charAt(0) + s.slice(1).toLowerCase() : 'Recorded'}
    </span>
  );
}

export function Loyalty({
  organizationId: org,
  organizations = [],
  onSelectOrganization,
  isGlobal,
  canManage,
  canProposeAwards,
  isMerchant,
  onExpired,
  dashboardRevision,
}: {
  organizationId: string | null;
  organizations?: OrgOption[];
  onSelectOrganization?: (orgId: string) => void;
  isGlobal: boolean;
  canManage: boolean;
  canProposeAwards: boolean;
  isMerchant: boolean;
  onExpired: () => void;
  dashboardRevision: number;
}) {
  const [revision, revise] = useState(0),
    [busy, setBusy] = useState(false),
    [loading, setLoading] = useState(true),
    [error, setError] = useState(''),
    [notice, setNotice] = useState('');
  const [program, setProgram] = useState({ enabled: false, leaderboardEnabled: false });
  const [policies, setPolicies] = useState<Row[]>([]),
    [review, setReview] = useState<{ merchants: Row[]; offers: Row[] }>({
      merchants: [],
      offers: [],
    });
  const [own, setOwn] = useState<{
    merchant: Row | null;
    offers: Row[];
    receipts: Row[];
    volume: Row;
  }>({
    merchant: null,
    offers: [],
    receipts: [],
    volume: {},
  });
  const [ownerSearch, setOwnerSearch] = useState('');
  const [owners, setOwners] = useState<Row[]>([]);
  const [ownerFound, setOwnerFound] = useState(false);
  const [onboarding, setOnboarding] = useState({
    membershipId: '',
    name: '',
    address: '',
    phone: '',
  });
  const [shopQr, setShopQr] = useState<{
    id: string;
    code: string;
    qrSvg: string;
    offers: Row[];
  } | null>(null);
  const [campaigns, setCampaigns] = useState<Row[]>([]),
    [engagement, setEngagement] = useState<Row[]>([]);
  const keys = useRef(new Map<string, string>());
  const alive = useRef(true);
  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
    };
  }, []);
  const retryKey = (kind: string, data: unknown) => {
    const key = kind + JSON.stringify(data);
    if (!keys.current.has(key)) keys.current.set(key, uuid());
    return keys.current.get(key)!;
  };
  const base = org ? `/organizations/${org}/loyalty` : '';
  const pending = busy || loading;
  async function findOwners() {
    const search = ownerSearch.trim();
    if (!org || !search) return;
    const params = new URLSearchParams({ status: 'APPROVED', search, limit: '20' });
    const result = await backend<{ memberships: Row[] }>(
      `/organizations/${org}/memberships?${params}`,
      'GET',
    );
    setOwners(result.memberships);
    setOwnerFound(true);
    setOnboarding((form) => ({ ...form, membershipId: '' }));
  }
  async function loadShopQr(id: string) {
    const [qr, shop] = await Promise.all([
      backend<{ code: string; qrSvg: string }>(`${base}/shops/${id}/qr`, 'GET'),
      backend<{ offers: Row[] }>(`${base}/shops/${id}/offers`, 'GET'),
    ]);
    if (alive.current) setShopQr({ ...qr, id, offers: shop.offers });
  }
  function qrControls(id: string) {
    const selected = shopQr?.id === id ? shopQr : null;
    const src = selected ? `data:image/svg+xml,${encodeURIComponent(selected.qrSvg)}` : null;
    return (
      <div className="detail-section">
        <button
          className="btn btn-secondary"
          disabled={pending}
          onClick={() => void run(() => loadShopQr(id), false)}
        >
          {selected ? 'Refresh shop QR and offers' : 'Show shop QR'}
        </button>
        {selected && src && (
          <div>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={src} width={200} height={200} alt="Shop QR to scan in the Time Bank Wallet" />
            <p>
              <a href={src} download="timebank-shop-qr.svg">
                Download printable shop QR
              </a>
            </p>
            <p>
              Shop code <code>{selected.code}</code>
            </p>
            <h3>Offers customers can see</h3>
            {selected.offers.length ? (
              <ul>
                {selected.offers.map((offer) => (
                  <li key={words(offer.id)}>
                    {words(offer.title)} · {words(offer.coins)} coins · {words(offer.remaining)}{' '}
                    left
                  </li>
                ))}
              </ul>
            ) : (
              <p>There are no available offers right now.</p>
            )}
          </div>
        )}
      </div>
    );
  }
  const load = useCallback(
    async (signal: AbortSignal) => {
      const [policies, settings, review, campaigns, engagement, own] = await Promise.all([
        isGlobal ? backend<Row[]>('/admin/loyalty/policies', 'GET', undefined, signal) : null,
        org ? backend<{ program: { enabled: boolean; leaderboard_enabled: boolean } }>(
          base + '/settings', 'GET', undefined, signal,
        ) : null,
        org && canManage ? backend<{ merchants: Row[]; offers: Row[] }>(
          base + '/review', 'GET', undefined, signal,
        ) : null,
        org && canManage ? backend<Row[]>(base + '/campaigns', 'GET', undefined, signal) : null,
        org && canProposeAwards ? backend<Row[]>(base + '/engagement', 'GET', undefined, signal) : null,
        org && isMerchant ? backend<{
          merchant: Row | null; offers: Row[]; receipts: Row[]; volume: Row;
        }>(base + '/merchant', 'GET', undefined, signal) : null,
      ]);
      if (signal.aborted) return;
      if (policies) setPolicies(policies);
      if (settings) setProgram({
        enabled: settings.program.enabled,
        leaderboardEnabled: settings.program.leaderboard_enabled,
      });
      if (review) setReview(review);
      if (campaigns) setCampaigns(campaigns);
      if (engagement) setEngagement(engagement);
      if (own) setOwn(own);
    },
    [org, base, isGlobal, canManage, canProposeAwards, isMerchant],
  );
  useEffect(() => {
    const abort = new AbortController();
    setLoading(true);
    setError('');
    void load(abort.signal)
      .catch((cause: unknown) => {
        if (abort.signal.aborted) return;
        if (cause instanceof ApiError && cause.status === 401) onExpired();
        else setError(cause instanceof Error ? cause.message : 'Unable to load loyalty');
      })
      .finally(() => {
        if (!abort.signal.aborted) setLoading(false);
      });
    return () => abort.abort();
  }, [load, revision, dashboardRevision, onExpired]);
  async function run(action: () => Promise<unknown>, writes = true) {
    if (pending) return;
    setBusy(true);
    setError('');
    setNotice('');
    try {
      await action();
      if (!alive.current || !writes) return;
      keys.current.clear();
      setNotice('Saved.');
      revise((n) => n + 1);
    } catch (cause) {
      if (!alive.current) return;
      if (cause instanceof ApiError && cause.status === 401) onExpired();
      else setError(cause instanceof Error ? cause.message : 'Unable to save');
    } finally {
      if (alive.current) setBusy(false);
    }
  }
  const post = (path: string, body?: unknown) => backend(base + path, 'POST', body ?? {});
  const [enabled, setEnabled] = useState(false),
    [rate, setRate] = useState('0'),
    [cap, setCap] = useState('0'),
    [campaignCap, setCampaignCap] = useState('0');
  const [milestones, setMilestones] = useState<{ name: string; hours: string; coins: string }[]>(
    [],
  );
  const policyVersion = useRef<unknown>(null);
  useEffect(() => {
    const current = policies[0];
    if (!current || current.id === policyVersion.current) return;
    policyVersion.current = current.id;
    setEnabled(current.enabled === true);
    setRate(words(current.coins_per_hour));
    setCap(words(current.engagement_cap));
    setCampaignCap(words(current.campaign_cap_per_hour));
    setMilestones(
      Array.isArray(current.milestones)
        ? (current.milestones as Row[]).map((m) => ({
            name: words(m.name),
            hours: words(Number(m.minutes) / 60),
            coins: words(m.coins),
          }))
        : [],
    );
  }, [policies]);
  const [business, setBusiness] = useState({ name: '', address: '', phone: '' });
  const [offer, setOffer] = useState({
    title: '',
    description: '',
    terms: '',
    coins: '',
    startsAt: '',
    endsAt: '',
    redemptionLimit: '',
  });
  const [previousOffer, setPreviousOffer] = useState('');
  const [campaign, setCampaign] = useState({
    title: '',
    bonusPerHour: '',
    startsAt: '',
    endsAt: '',
  });
  const [award, setAward] = useState({ member: '', coins: '', reason: '' });
  const [token, setToken] = useState('');
  const [receipt, setReceipt] = useState<Row | null>(null);
  const iso = (value: string) => new Date(value).toISOString();
  async function consume(value: string) {
    const result = (await post('/redemptions/consume', { token: value })) as Row;
    setReceipt(result);
    setToken('');
  }
  async function scan(file: File) {
    const Detector = (
      window as unknown as {
        BarcodeDetector?: new (options: { formats: string[] }) => {
          detect: (source: ImageBitmap) => Promise<{ rawValue: string }[]>;
        };
      }
    ).BarcodeDetector;
    if (!Detector)
      throw new Error(
        'Camera QR reading is unavailable in this browser. Enter the member’s one-time code.',
      );
    const image = await createImageBitmap(file);
    try {
      const found = await new Detector({ formats: ['qr_code'] }).detect(image);
      if (!found[0])
        throw new Error('No QR code found. Try a clearer photo or enter the one-time code.');
      await consume(found[0].rawValue);
    } finally {
      image.close();
    }
  }
  const decide = (kind: string, id: unknown, approve: boolean) =>
    run(() => post(`/${kind}/${words(id)}/decide`, { approve }));
  const actionButtons = (kind: string, row: Row, allowed: boolean) =>
    row.status === 'PENDING' && allowed ? (
      <div className="cu-action-row">
        <button
          type="button"
          className="btn btn-primary btn-sm"
          disabled={pending}
          onClick={() => void decide(kind, row.id, true)}
        >
          <Icon name="check" size={14} /> Approve
        </button>
        <button
          type="button"
          className="btn btn-secondary btn-sm sc-deactivate-btn"
          disabled={pending}
          onClick={() => void decide(kind, row.id, false)}
        >
          Refuse
        </button>
      </div>
    ) : null;

  const isMerchantOnly = isMerchant && !canManage && !canProposeAwards && !isGlobal;
  const defaultSection = isMerchantOnly
    ? 'portal'
    : !org
      ? 'settings'
      : canManage
        ? 'merchants'
        : canProposeAwards
          ? 'awards'
          : 'settings';
  const [section, setSection] = useState<'settings' | 'merchants' | 'awards' | 'portal'>(
    defaultSection,
  );
  const [showOnboard, setShowOnboard] = useState(false);

  const pendingMerchantsCount = review.merchants.filter((m) => m.status === 'PENDING').length;
  const pendingOffersCount = review.offers.filter((o) => o.status === 'PENDING').length;
  const pendingAwardsCount =
    engagement.filter((a) => a.status === 'PENDING').length +
    campaigns.filter((c) => c.status === 'PENDING').length;

  return (
    <div className="loyalty-workspace request-workspace ly-dashboard">
      {/* Row 1: 4 Role-Aware Summary KPI Cards */}
      {isMerchantOnly ? (
        <div className="coordinator-kpi-row">
          <div
            className="modern-kpi-card kpi-tone-blue"
            style={{ '--kpi-color': '#2f63e6', '--kpi-glow': 'rgba(47, 99, 230, 0.10)' } as React.CSSProperties}
          >
            <div className="kpi-card-header">
              <span className="kpi-card-label">Shop Status</span>
              <div className="kpi-card-icon" aria-hidden="true">
                <Icon name="organizations" size={18} />
              </div>
            </div>
            <div className="kpi-card-body">
              <strong className="kpi-card-value">
                {own.merchant ? words(own.merchant.status) : 'Unregistered'}
              </strong>
            </div>
            <div className="kpi-card-footer">
              <span className="kpi-card-pill">
                <span className="kpi-pill-dot" aria-hidden="true" />
                {own.merchant ? words(own.merchant.name) : 'Submit shop details below'}
              </span>
            </div>
          </div>

          <div
            className="modern-kpi-card kpi-tone-purple"
            style={{ '--kpi-color': '#7c3aed', '--kpi-glow': 'rgba(124, 58, 237, 0.10)' } as React.CSSProperties}
          >
            <div className="kpi-card-header">
              <span className="kpi-card-label">Your Offers</span>
              <div className="kpi-card-icon" aria-hidden="true">
                <Icon name="catalogue" size={18} />
              </div>
            </div>
            <div className="kpi-card-body">
              <strong className="kpi-card-value">{own.offers.length.toLocaleString('en-IN')}</strong>
            </div>
            <div className="kpi-card-footer">
              <span className="kpi-card-pill">
                <span className="kpi-pill-dot" aria-hidden="true" />
                Active &amp; proposed promotions
              </span>
            </div>
          </div>

          <div
            className="modern-kpi-card kpi-tone-emerald"
            style={{ '--kpi-color': '#16a34a', '--kpi-glow': 'rgba(22, 163, 74, 0.10)' } as React.CSSProperties}
          >
            <div className="kpi-card-header">
              <span className="kpi-card-label">Completed Redemptions</span>
              <div className="kpi-card-icon" aria-hidden="true">
                <Icon name="check" size={18} />
              </div>
            </div>
            <div className="kpi-card-body">
              <strong className="kpi-card-value">
                {words(own.volume?.redemptions ?? 0)}
              </strong>
            </div>
            <div className="kpi-card-footer">
              <span className="kpi-card-pill">
                <span className="kpi-pill-dot" aria-hidden="true" />
                Verified customer visits
              </span>
            </div>
          </div>

          <div
            className="modern-kpi-card kpi-tone-amber"
            style={{ '--kpi-color': '#d97706', '--kpi-glow': 'rgba(217, 119, 6, 0.10)' } as React.CSSProperties}
          >
            <div className="kpi-card-header">
              <span className="kpi-card-label">Coins Redeemed</span>
              <div className="kpi-card-icon" aria-hidden="true">
                <Icon name="wallet" size={18} />
              </div>
            </div>
            <div className="kpi-card-body">
              <strong className="kpi-card-value">{words(own.volume?.coins ?? 0)}</strong>
            </div>
            <div className="kpi-card-footer">
              <span className="kpi-card-pill">
                <span className="kpi-pill-dot" aria-hidden="true" />
                Community reward coins
              </span>
            </div>
          </div>
        </div>
      ) : (
        <div className="coordinator-kpi-row">
          <button
            type="button"
            className="modern-kpi-card kpi-tone-blue org-kpi-btn"
            style={{ '--kpi-color': '#2f63e6', '--kpi-glow': 'rgba(47, 99, 230, 0.10)' } as React.CSSProperties}
            onClick={() => setSection('settings')}
          >
            <div className="kpi-card-header">
              <span className="kpi-card-label">
                {org ? 'Community Program' : 'Central Policy'}
              </span>
              <div className="kpi-card-icon" aria-hidden="true">
                <Icon name="wallet" size={18} />
              </div>
            </div>
            <div className="kpi-card-body">
              <strong className="kpi-card-value">
                {org
                  ? program.enabled
                    ? 'Active'
                    : 'Paused'
                  : policies[0]
                    ? `v${words(policies[0].version)}`
                    : 'Draft'}
              </strong>
            </div>
            <div className="kpi-card-footer">
              <span className="kpi-card-pill">
                <span className="kpi-pill-dot" aria-hidden="true" />
                {org
                  ? program.leaderboardEnabled
                    ? 'Leaderboard enabled'
                    : 'Standard local rewards'
                  : `${policies.length} policy version(s)`}
              </span>
            </div>
          </button>

          <button
            type="button"
            className="modern-kpi-card kpi-tone-emerald org-kpi-btn"
            style={{ '--kpi-color': '#16a34a', '--kpi-glow': 'rgba(22, 163, 74, 0.10)' } as React.CSSProperties}
            onClick={() => org && canManage && setSection('merchants')}
          >
            <div className="kpi-card-header">
              <span className="kpi-card-label">Local Merchants</span>
              <div className="kpi-card-icon" aria-hidden="true">
                <Icon name="organizations" size={18} />
              </div>
            </div>
            <div className="kpi-card-body">
              <strong className="kpi-card-value">
                {org && canManage ? review.merchants.length.toLocaleString('en-IN') : '—'}
              </strong>
            </div>
            <div className="kpi-card-footer">
              <span className="kpi-card-pill">
                <span className="kpi-pill-dot" aria-hidden="true" />
                {pendingMerchantsCount > 0
                  ? `${pendingMerchantsCount} awaiting approval →`
                  : 'Registered local shops'}
              </span>
            </div>
          </button>

          <button
            type="button"
            className="modern-kpi-card kpi-tone-amber org-kpi-btn"
            style={{ '--kpi-color': '#d97706', '--kpi-glow': 'rgba(217, 119, 6, 0.10)' } as React.CSSProperties}
            onClick={() => org && canManage && setSection('merchants')}
          >
            <div className="kpi-card-header">
              <span className="kpi-card-label">Merchant Offers</span>
              <div className="kpi-card-icon" aria-hidden="true">
                <Icon name="catalogue" size={18} />
              </div>
            </div>
            <div className="kpi-card-body">
              <strong className="kpi-card-value">
                {org && canManage ? review.offers.length.toLocaleString('en-IN') : '—'}
              </strong>
            </div>
            <div className="kpi-card-footer">
              <span className="kpi-card-pill">
                <span className="kpi-pill-dot" aria-hidden="true" />
                {pendingOffersCount > 0
                  ? `${pendingOffersCount} offers to review →`
                  : 'Member reward promotions'}
              </span>
            </div>
          </button>

          <button
            type="button"
            className="modern-kpi-card kpi-tone-purple org-kpi-btn"
            style={{ '--kpi-color': '#7c3aed', '--kpi-glow': 'rgba(124, 58, 237, 0.10)' } as React.CSSProperties}
            onClick={() => org && (canProposeAwards || canManage) && setSection('awards')}
          >
            <div className="kpi-card-header">
              <span className="kpi-card-label">Awards &amp; Campaigns</span>
              <div className="kpi-card-icon" aria-hidden="true">
                <Icon name="crown" size={18} />
              </div>
            </div>
            <div className="kpi-card-body">
              <strong className="kpi-card-value">
                {org ? (engagement.length + campaigns.length).toLocaleString('en-IN') : '—'}
              </strong>
            </div>
            <div className="kpi-card-footer">
              <span className="kpi-card-pill">
                <span className="kpi-pill-dot" aria-hidden="true" />
                {pendingAwardsCount > 0
                  ? `${pendingAwardsCount} pending approval →`
                  : 'Civic recognition & bonuses'}
              </span>
            </div>
          </button>
        </div>
      )}

      {/* Policy Explanation Banner */}
      <div className="tc-policy-banner">
        <span className="tc-policy-icon" aria-hidden="true">
          <Icon name="wallet" size={18} />
        </span>
        <div>
          <strong>Local reward coins are separate from universal time credits</strong>
          <p>
            Merchants voluntarily sponsor every local promotion; the platform makes no cash reimbursement.
          </p>
        </div>
      </div>

      {/* Row 2: Role-Aware Segmented Tabs & Actions */}
      <div className="sc-action-bar">
        <div className="sc-bar-left">
          <div className="ops-segmented-tabs sc-mode-tabs" role="tablist" aria-label="Loyalty sections">
            {(isGlobal || canManage || !org) && (
              <button
                type="button"
                role="tab"
                className="ops-segmented-tab"
                aria-selected={section === 'settings'}
                aria-pressed={section === 'settings'}
                onClick={() => setSection('settings')}
              >
                Program &amp; Policy
              </button>
            )}
            {org && canManage && (
              <button
                type="button"
                role="tab"
                className="ops-segmented-tab"
                aria-selected={section === 'merchants'}
                aria-pressed={section === 'merchants'}
                onClick={() => setSection('merchants')}
              >
                Merchants &amp; Offers
                {pendingMerchantsCount + pendingOffersCount > 0 && (
                  <span className="sc-tab-badge">
                    {pendingMerchantsCount + pendingOffersCount}
                  </span>
                )}
              </button>
            )}
            {org && (canProposeAwards || canManage) && (
              <button
                type="button"
                role="tab"
                className="ops-segmented-tab"
                aria-selected={section === 'awards'}
                aria-pressed={section === 'awards'}
                onClick={() => setSection('awards')}
              >
                Awards &amp; Campaigns
                {pendingAwardsCount > 0 && (
                  <span className="sc-tab-badge">{pendingAwardsCount}</span>
                )}
              </button>
            )}
            {org && isMerchant && (
              <button
                type="button"
                role="tab"
                className="ops-segmented-tab"
                aria-selected={section === 'portal'}
                aria-pressed={section === 'portal'}
                onClick={() => setSection('portal')}
              >
                Merchant Portal
              </button>
            )}
          </div>
        </div>

        <div className="sc-bar-right">
          <button
            type="button"
            className="btn btn-secondary"
            disabled={pending}
            onClick={() => {
              setError('');
              revise((n) => n + 1);
            }}
          >
            <Icon name="refresh" size={15} /> Refresh
          </button>
          {org && canManage && section === 'merchants' && (
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => setShowOnboard((v) => !v)}
            >
              <Icon name="plus" size={16} /> {showOnboard ? 'Hide onboarding' : 'Onboard merchant'}
            </button>
          )}
        </div>
      </div>

      {error && (
        <div className="ih-banner is-error" role="alert">
          <Icon name="complaints" size={16} />
          <span>{error}</span>
        </div>
      )}
      {notice && (
        <div className="ih-banner is-success" role="status">
          <Icon name="check" size={16} />
          <span>{notice}</span>
        </div>
      )}

      {/* TAB 1: PROGRAM & CENTRAL POLICY */}
      {section === 'settings' && (
        <div className="tc-stack">
          {!org && organizations.length > 0 && onSelectOrganization && (
            <section className="na-org-picker-card" aria-labelledby="ly-picker-title">
              <div className="na-picker-head">
                <span className="na-picker-icon" aria-hidden="true">
                  <Icon name="organizations" size={20} />
                </span>
                <div>
                  <h2 id="ly-picker-title">Select a municipality to manage local merchants &amp; offers</h2>
                  <p>
                    Configure central coin policy below, or pick a municipality to manage its local merchants, offers, and awards.
                  </p>
                </div>
              </div>
              <div className="na-picker-grid">
                {organizations.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    className="na-picker-item"
                    onClick={() => onSelectOrganization(item.id)}
                  >
                    <span className="na-picker-mark" aria-hidden="true">
                      <Icon name="organizations" size={18} />
                    </span>
                    <span className="na-picker-copy">
                      <strong>{item.name}</strong>
                      <small>
                        {item.district} · {item.code}
                      </small>
                    </span>
                    <span className="na-picker-cta">
                      Open loyalty <Icon name="arrowRight" size={14} />
                    </span>
                  </button>
                ))}
              </div>
            </section>
          )}

          {org && canManage && (
            <section className="na-card cu-section-card">
              <header className="cu-card-head">
                <div className="cu-head-left">
                  <span className="cu-head-icon is-emerald" aria-hidden="true">
                    <Icon name="organizations" size={18} />
                  </span>
                  <div>
                    <h3>Municipality Program Settings</h3>
                    <p>Control local reward coin earning, merchant redemptions, and opt-in leaderboards.</p>
                  </div>
                </div>
                <span className={`sc-status-pill ${program.enabled ? 'is-active' : 'is-paused'}`}>
                  <i aria-hidden="true" /> {program.enabled ? 'Program enabled' : 'Program paused'}
                </span>
              </header>

              <div className="cu-card-body">
                <form
                  className="tc-stack"
                  onSubmit={(e) => {
                    e.preventDefault();
                    void run(() => post('/settings', program));
                  }}
                >
                  <div className="cu-form-grid-2">
                    <label className="cu-credit-toggle">
                      <input
                        type="checkbox"
                        checked={program.enabled}
                        onChange={(e) => setProgram({ ...program, enabled: e.target.checked })}
                      />
                      <div>
                        <strong>Enable local loyalty earning &amp; redemption</strong>
                        <small>Allows volunteers to earn reward coins and redeem merchant offers.</small>
                      </div>
                    </label>

                    <label className="cu-credit-toggle">
                      <input
                        type="checkbox"
                        checked={program.leaderboardEnabled}
                        onChange={(e) =>
                          setProgram({ ...program, leaderboardEnabled: e.target.checked })
                        }
                      />
                      <div>
                        <strong>Enable opt-in community leaderboard</strong>
                        <small>Members can voluntarily appear on the chapter recognition board.</small>
                      </div>
                    </label>
                  </div>

                  <div className="cu-action-row">
                    <button className="btn btn-primary" disabled={pending}>
                      Save municipality settings
                    </button>
                  </div>
                </form>
              </div>
            </section>
          )}

          {isGlobal && (
            <section className="na-card cu-section-card">
              <header className="cu-card-head">
                <div className="cu-head-left">
                  <span className="cu-head-icon is-blue" aria-hidden="true">
                    <Icon name="crown" size={18} />
                  </span>
                  <div>
                    <h3>Central Earning Policy</h3>
                    <p>Platform-wide coin earning rates, engagement caps, and recognition milestones.</p>
                  </div>
                </div>
                <span className="sc-code-tag">
                  Version {words(policies[0]?.version) || 'Draft'}
                </span>
              </header>

              <div className="cu-card-body">
                <form
                  className="tc-stack"
                  onSubmit={(e) => {
                    e.preventDefault();
                    void run(() =>
                      backend('/admin/loyalty/policies', 'POST', {
                        enabled,
                        coinsPerHour: Number(rate),
                        engagementCap: Number(cap),
                        campaignCapPerHour: Number(campaignCap),
                        milestones: milestones.map((m) => ({
                          minutes: Math.round(Number(m.hours) * 60),
                          name: m.name,
                          coins: Number(m.coins),
                        })),
                      }),
                    );
                  }}
                >
                  <label className="cu-credit-toggle">
                    <input
                      type="checkbox"
                      checked={enabled}
                      onChange={(e) => setEnabled(e.target.checked)}
                    />
                    <div>
                      <strong>Enable platform-wide coin earning</strong>
                      <small>Earning starts only when both this central policy and the local chapter program are enabled.</small>
                    </div>
                  </label>

                  <div className="cu-form-grid-3">
                    <Field
                      label="Coins per verified hour"
                      type="number"
                      min={0}
                      max={1000000}
                      value={rate}
                      onChange={setRate}
                    />
                    <Field
                      label="Max coins per engagement award"
                      type="number"
                      min={0}
                      max={1000000}
                      value={cap}
                      onChange={setCap}
                    />
                    <Field
                      label="Max bonus campaign coins / hr"
                      type="number"
                      min={0}
                      max={1000000}
                      value={campaignCap}
                      onChange={setCampaignCap}
                    />
                  </div>

                  <div className="tc-stack">
                    <div className="cu-feed-top">
                      <strong>Recognition Milestones ({milestones.length})</strong>
                      <button
                        className="btn btn-secondary btn-sm"
                        type="button"
                        disabled={milestones.length >= 20}
                        onClick={() =>
                          setMilestones((all) => [...all, { name: '', hours: '', coins: '0' }])
                        }
                      >
                        <Icon name="plus" size={14} /> Add milestone
                      </button>
                    </div>

                    {milestones.map((m, index) => (
                      <fieldset className="cu-location-fieldset" key={index}>
                        <legend>Milestone {index + 1}</legend>
                        <div className="cu-form-grid-3">
                          {(['name', 'hours', 'coins'] as const).map((key) => (
                            <Field
                              key={key}
                              label={
                                key === 'name'
                                  ? 'Achievement name'
                                  : key === 'hours'
                                    ? 'Verified whole hours'
                                    : 'Bonus coins'
                              }
                              type={key === 'name' ? 'text' : 'number'}
                              min={key === 'hours' ? 1 : 0}
                              value={m[key]}
                              onChange={(value) =>
                                setMilestones((all) =>
                                  all.map((item, i) => (i === index ? { ...item, [key]: value } : item)),
                                )
                              }
                            />
                          ))}
                        </div>
                        <div className="cu-action-row" style={{ marginTop: '10px' }}>
                          <button
                            className="btn btn-secondary btn-sm sc-deactivate-btn"
                            type="button"
                            onClick={() => setMilestones((all) => all.filter((_, i) => i !== index))}
                          >
                            Remove milestone
                          </button>
                        </div>
                      </fieldset>
                    ))}
                  </div>

                  <div className="cu-action-row">
                    <button className="btn btn-primary" disabled={pending}>
                      Publish new policy version
                    </button>
                  </div>
                </form>

                {policies.length > 1 && (
                  <div className="sc-local-callout">
                    <strong>Recent versions: </strong>
                    {policies
                      .slice(1, 5)
                      .map(
                        (p) =>
                          `v${words(p.version)} (${p.enabled ? 'enabled' : 'disabled'}, ${words(p.coins_per_hour)} coins/hr)`,
                      )
                      .join(' · ')}
                  </div>
                )}
              </div>
            </section>
          )}
        </div>
      )}

      {/* TAB 2: MERCHANTS & OFFERS (ADMIN / MUNICIPALITY ADMIN) */}
      {org && canManage && section === 'merchants' && (
        <div className="tc-stack">
          {showOnboard && (
            <section className="na-card cu-section-card">
              <header className="cu-card-head">
                <div className="cu-head-left">
                  <span className="cu-head-icon is-blue" aria-hidden="true">
                    <Icon name="plus" size={18} />
                  </span>
                  <div>
                    <h3>Onboard Local Merchant</h3>
                    <p>Search for an approved chapter member to link as shop owner.</p>
                  </div>
                </div>
              </header>
              <div className="cu-card-body">
                <form
                  className="cu-action-row"
                  onSubmit={(e) => {
                    e.preventDefault();
                    void run(findOwners, false);
                  }}
                >
                  <div className="sc-search-box">
                    <Icon name="search" size={16} />
                    <input
                      type="search"
                      placeholder="Find approved member by name, phone, or member number…"
                      value={ownerSearch}
                      onChange={(e) => {
                        setOwnerSearch(e.target.value);
                        setOwners([]);
                        setOwnerFound(false);
                        setOnboarding((form) => ({ ...form, membershipId: '' }));
                      }}
                    />
                  </div>
                  <button className="btn btn-secondary" disabled={pending || !ownerSearch.trim()}>
                    Find member
                  </button>
                </form>

                {ownerFound && owners.length === 0 && (
                  <p className="help-text">No approved members matched your search.</p>
                )}

                {owners.length > 0 && (
                  <form
                    className="tc-stack"
                    onSubmit={(e) => {
                      e.preventDefault();
                      void run(async () => {
                        await post('/merchant/onboard', onboarding);
                        setOnboarding({ membershipId: '', name: '', address: '', phone: '' });
                        setOwnerSearch('');
                        setOwners([]);
                        setOwnerFound(false);
                        setShowOnboard(false);
                      });
                    }}
                  >
                    <div className="cu-form-grid-2">
                      <label className="cu-field-stack">
                        <span>Shop owner</span>
                        <select
                          className="form-input"
                          required
                          value={onboarding.membershipId}
                          onChange={(e) =>
                            setOnboarding({ ...onboarding, membershipId: e.target.value })
                          }
                        >
                          <option value="">Choose an approved member…</option>
                          {owners.map((member) => {
                            const user = member.user as Row | undefined;
                            return (
                              <option key={words(member.id)} value={words(member.id)}>
                                {words(user?.fullName || user?.phoneE164)} ·{' '}
                                {words(member.membershipNumber)}
                              </option>
                            );
                          })}
                        </select>
                      </label>

                      <Field
                        label="Business name"
                        value={onboarding.name}
                        onChange={(name) => setOnboarding({ ...onboarding, name })}
                      />
                      <Field
                        label="Public business address"
                        value={onboarding.address}
                        onChange={(address) => setOnboarding({ ...onboarding, address })}
                      />
                      <Field
                        label="Public phone (+country code)"
                        value={onboarding.phone}
                        onChange={(phone) => setOnboarding({ ...onboarding, phone })}
                      />
                    </div>
                    <div className="cu-action-row">
                      <button
                        className="btn btn-primary"
                        disabled={pending || !onboarding.membershipId}
                      >
                        Add merchant for review
                      </button>
                    </div>
                  </form>
                )}
              </div>
            </section>
          )}

          <div className="cu-moderation-grid">
            {/* Merchants Column */}
            <section className="na-card cu-section-card">
              <header className="cu-card-head">
                <div className="cu-head-left">
                  <span className="cu-head-icon is-emerald" aria-hidden="true">
                    <Icon name="organizations" size={18} />
                  </span>
                  <div>
                    <h3>Merchant Directory &amp; Applications</h3>
                    <p>Approve local shops, generate counter QR codes, or pause businesses.</p>
                  </div>
                </div>
                <span className="sc-code-tag">{review.merchants.length} total</span>
              </header>

              <div className="cu-card-body">
                {review.merchants.length === 0 ? (
                  <div className="cu-empty-inline">
                    <span className="cu-empty-badge is-emerald" aria-hidden="true">
                      <Icon name="organizations" size={18} />
                    </span>
                    <div>
                      <strong>No merchants registered yet</strong>
                      <p>Use &ldquo;Onboard merchant&rdquo; above to add a local community business.</p>
                    </div>
                  </div>
                ) : (
                  <div className="cu-mod-list">
                    {review.merchants.map((m) => (
                      <article key={words(m.id)} className="cu-mod-card">
                        <div className="cu-mod-top">
                          <div>
                            <strong>{words(m.name)}</strong>
                            <div className="help-text">
                              {words(m.address)} · {words(m.phone)}
                            </div>
                          </div>
                          <Status row={m} />
                        </div>

                        {actionButtons('merchants', m, true)}

                        {m.status === 'APPROVED' && (
                          <div className="cu-action-row">
                            <button
                              type="button"
                              className="btn btn-secondary btn-sm sc-deactivate-btn"
                              disabled={pending}
                              onClick={() =>
                                void run(() => post(`/merchants/${words(m.id)}/suspend`))
                              }
                            >
                              Suspend business
                            </button>
                          </div>
                        )}
                        {m.status === 'APPROVED' && qrControls(words(m.id))}

                        {m.status === 'SUSPENDED' && (
                          <div className="cu-action-row">
                            <button
                              type="button"
                              className="btn btn-primary btn-sm"
                              disabled={pending}
                              onClick={() => void decide('merchants', m.id, true)}
                            >
                              Restore business
                            </button>
                          </div>
                        )}
                      </article>
                    ))}
                  </div>
                )}
              </div>
            </section>

            {/* Offers Publication Column */}
            <section className="na-card cu-section-card">
              <header className="cu-card-head">
                <div className="cu-head-left">
                  <span className="cu-head-icon is-amber" aria-hidden="true">
                    <Icon name="catalogue" size={18} />
                  </span>
                  <div>
                    <h3>Merchant Offer Proposals</h3>
                    <p>Review terms, coin prices, and limits before publishing to members.</p>
                  </div>
                </div>
                <span className="sc-code-tag">{review.offers.length} total</span>
              </header>

              <div className="cu-card-body">
                {review.offers.length === 0 ? (
                  <div className="cu-empty-inline">
                    <span className="cu-empty-badge is-emerald" aria-hidden="true">
                      <Icon name="check" size={18} />
                    </span>
                    <div>
                      <strong>No offers awaiting review</strong>
                      <p>Approved merchants can submit reward offers from their Merchant Portal.</p>
                    </div>
                  </div>
                ) : (
                  <div className="cu-mod-list">
                    {review.offers.map((o) => (
                      <article className="cu-mod-card" key={words(o.id)}>
                        <div className="cu-mod-top">
                          <div>
                            <strong>{words(o.title)}</strong>
                            <div className="help-text">{words(o.merchant_name)}</div>
                          </div>
                          <Status row={o} />
                        </div>

                        <p className="cu-post-copy">{words(o.description)}</p>
                        {Boolean(o.terms) && (
                          <div className="sc-local-callout">
                            <strong>Terms:</strong> {words(o.terms)}
                          </div>
                        )}

                        <div className="mbr-roles-wrap">
                          <span className="sc-spec-chip is-skill">{words(o.coins)} coins</span>
                          <span className="sc-spec-chip">
                            Limit: {words(o.redemption_limit)}
                          </span>
                          <span className="sc-spec-chip">
                            {stamp(o.starts_at)} – {stamp(o.ends_at)}
                          </span>
                        </div>

                        {actionButtons('offers', o, true)}
                      </article>
                    ))}
                  </div>
                )}
              </div>
            </section>
          </div>
        </div>
      )}

      {/* TAB 3: ENGAGEMENT AWARDS & BONUS CAMPAIGNS */}
      {org && (canProposeAwards || canManage) && section === 'awards' && (
        <div className="cu-moderation-grid">
          {canProposeAwards && (
            <section className="na-card cu-section-card">
              <header className="cu-card-head">
                <div className="cu-head-left">
                  <span className="cu-head-icon is-purple" aria-hidden="true">
                    <Icon name="crown" size={18} />
                  </span>
                  <div>
                    <h3>Civic Engagement Awards</h3>
                    <p>Propose coin recognition for verified community work (dual-control approval).</p>
                  </div>
                </div>
              </header>

              <div className="cu-card-body">
                <form
                  className="cu-decision-box"
                  onSubmit={(e) => {
                    e.preventDefault();
                    const data = { ...award, coins: Number(award.coins) };
                    void run(() =>
                      post('/engagement', { ...data, clientOperationId: retryKey('award', data) }),
                    );
                  }}
                >
                  <div className="cu-form-grid-2">
                    <Field
                      label="Member phone or membership code"
                      value={award.member}
                      onChange={(value) => setAward({ ...award, member: value })}
                    />
                    <Field
                      label="Coins"
                      type="number"
                      min={1}
                      max={1000000}
                      value={award.coins}
                      onChange={(value) => setAward({ ...award, coins: value })}
                    />
                  </div>
                  <Field
                    label="Verified activity &amp; reason"
                    value={award.reason}
                    onChange={(value) => setAward({ ...award, reason: value })}
                  />
                  <div className="cu-action-row">
                    <button className="btn btn-primary btn-sm" disabled={pending}>
                      Propose award
                    </button>
                  </div>
                </form>

                {engagement.length === 0 ? (
                  <p className="help-text">No engagement awards proposed yet.</p>
                ) : (
                  <div className="cu-mod-list">
                    {engagement.map((a) => (
                      <article key={words(a.id)} className="cu-mod-card">
                        <div className="cu-mod-top">
                          <div>
                            <strong>
                              {words(a.member_name) ||
                                words(a.membership_number) ||
                                words(a.member_phone)}
                            </strong>
                            <div className="help-text">{words(a.member_phone)}</div>
                          </div>
                          <Status row={a} />
                        </div>
                        <p className="cu-post-copy">{words(a.reason)}</p>
                        <div className="mbr-roles-wrap">
                          <span className="sc-spec-chip is-skill">{words(a.coins)} coins</span>
                        </div>
                        {actionButtons('engagement', a, canManage)}
                      </article>
                    ))}
                  </div>
                )}
              </div>
            </section>
          )}

          {canManage && (
            <section className="na-card cu-section-card">
              <header className="cu-card-head">
                <div className="cu-head-left">
                  <span className="cu-head-icon is-blue" aria-hidden="true">
                    <Icon name="lightning" size={18} />
                  </span>
                  <div>
                    <h3>Local Bonus Campaigns</h3>
                    <p>Propose temporary hourly coin multipliers (requires Super Admin approval).</p>
                  </div>
                </div>
              </header>

              <div className="cu-card-body">
                <form
                  className="cu-decision-box"
                  onSubmit={(e) => {
                    e.preventDefault();
                    const data = {
                      ...campaign,
                      bonusPerHour: Number(campaign.bonusPerHour),
                      startsAt: iso(campaign.startsAt),
                      endsAt: iso(campaign.endsAt),
                    };
                    void run(() =>
                      post('/campaigns', {
                        ...data,
                        clientOperationId: retryKey('campaign', data),
                      }),
                    );
                  }}
                >
                  <div className="cu-form-grid-2">
                    <Field
                      label="Campaign name"
                      value={campaign.title}
                      onChange={(value) => setCampaign({ ...campaign, title: value })}
                    />
                    <Field
                      label="Extra coins / verified hour"
                      type="number"
                      min={1}
                      max={1000000}
                      value={campaign.bonusPerHour}
                      onChange={(value) => setCampaign({ ...campaign, bonusPerHour: value })}
                    />
                    <Field
                      label="Starts (local time)"
                      type="datetime-local"
                      value={campaign.startsAt}
                      onChange={(value) => setCampaign({ ...campaign, startsAt: value })}
                    />
                    <Field
                      label="Ends (local time)"
                      type="datetime-local"
                      value={campaign.endsAt}
                      onChange={(value) => setCampaign({ ...campaign, endsAt: value })}
                    />
                  </div>
                  <div className="cu-action-row">
                    <button className="btn btn-primary btn-sm" disabled={pending}>
                      Submit campaign for approval
                    </button>
                  </div>
                </form>

                {campaigns.length === 0 ? (
                  <p className="help-text">No bonus campaigns submitted yet.</p>
                ) : (
                  <div className="cu-mod-list">
                    {campaigns.map((c) => (
                      <article key={words(c.id)} className="cu-mod-card">
                        <div className="cu-mod-top">
                          <strong>{words(c.title)}</strong>
                          <Status row={c} />
                        </div>
                        <div className="mbr-roles-wrap">
                          <span className="sc-spec-chip is-open">
                            +{words(c.bonus_per_hour)} coins / hr
                          </span>
                          <span className="sc-spec-chip">
                            {stamp(c.starts_at)} – {stamp(c.ends_at)}
                          </span>
                        </div>
                        {actionButtons('campaigns', c, isGlobal)}
                      </article>
                    ))}
                  </div>
                )}
              </div>
            </section>
          )}
        </div>
      )}

      {/* TAB 4: MERCHANT ROLE PORTAL */}
      {org && isMerchant && section === 'portal' && (
        <div className="tc-stack">
          {!own.merchant || own.merchant.status === 'REJECTED' ? (
            <section className="na-card cu-section-card">
              <header className="cu-card-head">
                <div className="cu-head-left">
                  <span className="cu-head-icon is-blue" aria-hidden="true">
                    <Icon name="organizations" size={18} />
                  </span>
                  <div>
                    <h3>Register Your Business</h3>
                    <p>Submit your shop details for Municipality Admin approval before posting offers.</p>
                  </div>
                </div>
              </header>
              <div className="cu-card-body">
                <form
                  className="tc-stack"
                  onSubmit={(e) => {
                    e.preventDefault();
                    void run(() => post('/merchant', business));
                  }}
                >
                  <div className="cu-form-grid-3">
                    <Field
                      label="Business name"
                      value={business.name}
                      onChange={(value) => setBusiness({ ...business, name: value })}
                    />
                    <Field
                      label="Public business address"
                      value={business.address}
                      onChange={(value) => setBusiness({ ...business, address: value })}
                    />
                    <Field
                      label="Public phone (+country code)"
                      value={business.phone}
                      onChange={(value) => setBusiness({ ...business, phone: value })}
                    />
                  </div>
                  <div className="cu-action-row">
                    <button className="btn btn-primary" disabled={pending}>
                      Submit shop for approval
                    </button>
                  </div>
                </form>
              </div>
            </section>
          ) : (
            <section className="na-card cu-section-card">
              <header className="cu-card-head">
                <div className="cu-head-left">
                  <span className="cu-head-icon is-emerald" aria-hidden="true">
                    <Icon name="organizations" size={18} />
                  </span>
                  <div>
                    <h3>{words(own.merchant.name)}</h3>
                    <p>{words(own.merchant.address)}</p>
                  </div>
                </div>
                <Status row={own.merchant} />
              </header>
              {own.merchant.status === 'APPROVED' && (
                <div className="cu-card-body">
                  <p className="help-text">
                    Print your counter QR code so members can browse and redeem your offers in the Time Bank Wallet.
                  </p>
                  {qrControls(words(own.merchant.id))}
                </div>
              )}
            </section>
          )}

          {own.merchant?.status === 'APPROVED' && (
            <div className="cu-moderation-grid">
              {/* Redeem Customer Offer */}
              <section className="na-card cu-section-card">
                <header className="cu-card-head">
                  <div className="cu-head-left">
                    <span className="cu-head-icon is-emerald" aria-hidden="true">
                      <Icon name="check" size={18} />
                    </span>
                    <div>
                      <h3>Redeem Customer Offer</h3>
                      <p>Enter the member’s one-time code or scan their QR code at checkout.</p>
                    </div>
                  </div>
                </header>
                <div className="cu-card-body">
                  <form
                    className="tc-stack"
                    onSubmit={(e) => {
                      e.preventDefault();
                      void run(() => consume(token));
                    }}
                  >
                    <Field
                      label="One-time code or scanned QR token"
                      placeholder="Enter customer redemption code…"
                      value={token}
                      onChange={setToken}
                    />
                    <div className="cu-action-row">
                      <button className="btn btn-primary" disabled={pending || !token.trim()}>
                        Provide offer &amp; redeem
                      </button>
                      <label className="btn btn-secondary" style={{ cursor: 'pointer' }}>
                        Scan QR photo
                        <input
                          type="file"
                          accept="image/*"
                          capture="environment"
                          disabled={pending}
                          style={{ display: 'none' }}
                          onChange={(e) => {
                            const file = e.target.files?.[0];
                            e.target.value = '';
                            if (file) void run(() => scan(file));
                          }}
                        />
                      </label>
                    </div>
                  </form>

                  {receipt && (
                    <div className="ih-banner is-success" role="status">
                      <Icon name="check" size={16} />
                      <span>
                        Redemption confirmed: <strong>{words(receipt.coins)} coins</strong> · Receipt{' '}
                        <code>{words(receipt.id)}</code>
                      </span>
                    </div>
                  )}
                </div>
              </section>

              {/* Propose Offer */}
              <section className="na-card cu-section-card">
                <header className="cu-card-head">
                  <div className="cu-head-left">
                    <span className="cu-head-icon is-purple" aria-hidden="true">
                      <Icon name="plus" size={18} />
                    </span>
                    <div>
                      <h3>Propose New Offer</h3>
                      <p>Create or update a reward promotion for chapter approval.</p>
                    </div>
                  </div>
                </header>
                <div className="cu-card-body">
                  <form
                    className="tc-stack"
                    onSubmit={(e) => {
                      e.preventDefault();
                      const data = {
                        ...offer,
                        coins: Number(offer.coins),
                        redemptionLimit: Number(offer.redemptionLimit),
                        startsAt: iso(offer.startsAt),
                        endsAt: iso(offer.endsAt),
                        ...(previousOffer ? { previousOfferId: previousOffer } : {}),
                      };
                      void run(() =>
                        post('/offers', { ...data, clientOperationId: retryKey('offer', data) }),
                      );
                    }}
                  >
                    <Field
                      label="Offer title"
                      value={offer.title}
                      onChange={(value) => setOffer({ ...offer, title: value })}
                    />
                    <Field
                      label="Description"
                      value={offer.description}
                      onChange={(value) => setOffer({ ...offer, description: value })}
                    />
                    <Field
                      label="Terms &amp; conditions"
                      value={offer.terms}
                      onChange={(value) => setOffer({ ...offer, terms: value })}
                    />
                    <div className="cu-form-grid-2">
                      <Field
                        label="Coin cost"
                        type="number"
                        min={1}
                        max={1000000}
                        value={offer.coins}
                        onChange={(value) => setOffer({ ...offer, coins: value })}
                      />
                      <Field
                        label="Total available redemptions"
                        type="number"
                        min={1}
                        max={1000000}
                        value={offer.redemptionLimit}
                        onChange={(value) => setOffer({ ...offer, redemptionLimit: value })}
                      />
                      <Field
                        label="Starts at"
                        type="datetime-local"
                        value={offer.startsAt}
                        onChange={(value) => setOffer({ ...offer, startsAt: value })}
                      />
                      <Field
                        label="Ends at"
                        type="datetime-local"
                        value={offer.endsAt}
                        onChange={(value) => setOffer({ ...offer, endsAt: value })}
                      />
                    </div>
                    <label className="cu-field-stack">
                      <span>Replace a published offer (optional)</span>
                      <select
                        className="form-input"
                        value={previousOffer}
                        onChange={(e) => setPreviousOffer(e.target.value)}
                      >
                        <option value="">New offer</option>
                        {own.offers
                          .filter((o) => o.status === 'APPROVED')
                          .map((o) => (
                            <option key={words(o.id)} value={words(o.id)}>
                              {words(o.title)}
                            </option>
                          ))}
                      </select>
                    </label>
                    <div className="cu-action-row">
                      <button className="btn btn-primary" disabled={pending}>
                        Submit offer for approval
                      </button>
                    </div>
                  </form>
                </div>
              </section>
            </div>
          )}

          {/* Merchant Offers & Receipts Ledger */}
          <section className="na-card cu-section-card">
            <header className="cu-card-head">
              <div className="cu-head-left">
                <span className="cu-head-icon is-amber" aria-hidden="true">
                  <Icon name="audit" size={18} />
                </span>
                <div>
                  <h3>Your Offers &amp; Recent Receipts</h3>
                  <p>
                    {words(own.volume?.redemptions ?? 0)} completed redemptions ·{' '}
                    {words(own.volume?.coins ?? 0)} coins redeemed in this municipality.
                  </p>
                </div>
              </div>
            </header>

            <div className="cu-card-body">
              {own.offers.length > 0 && (
                <div className="cu-mod-list">
                  {own.offers.map((o) => (
                    <article key={words(o.id)} className="cu-mod-card">
                      <div className="cu-mod-top">
                        <div>
                          <strong>{words(o.title)}</strong>
                          <div className="help-text">{words(o.coins)} coins</div>
                        </div>
                        <div className="cu-action-row">
                          <Status row={o} />
                          {['PENDING', 'APPROVED'].includes(words(o.status)) && (
                            <button
                              type="button"
                              className="btn btn-secondary btn-sm sc-deactivate-btn"
                              disabled={pending}
                              onClick={() => void run(() => post(`/offers/${words(o.id)}/withdraw`))}
                            >
                              Withdraw
                            </button>
                          )}
                        </div>
                      </div>
                    </article>
                  ))}
                </div>
              )}

              {own.receipts.length > 0 ? (
                <div className="table-container glass-panel">
                  <table className="custom-table">
                    <thead>
                      <tr>
                        <th>Offer</th>
                        <th>Coins</th>
                        <th>Redeemed At</th>
                        <th>Receipt ID</th>
                      </tr>
                    </thead>
                    <tbody>
                      {own.receipts.map((r) => (
                        <tr key={words(r.id)}>
                          <td>
                            <strong>{words(r.title)}</strong>
                          </td>
                          <td>
                            <span className="sc-spec-chip is-skill">{words(r.coins)} coins</span>
                          </td>
                          <td>{stamp(r.redeemed_at)}</td>
                          <td>
                            <code className="sc-code-tag">{words(r.id)}</code>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <p className="help-text">No customer redemptions recorded yet.</p>
              )}
            </div>
          </section>
        </div>
      )}
    </div>
  );
}
